import argparse
import json
import time

from datetime import datetime, timezone

import numpy as np
import optuna

from sklearn.model_selection import (
    StratifiedKFold,
    cross_val_score,
)

from .config import (
    RANDOM_STATE,
    CV_FOLDS,
    PRIMARY_METRIC,
    PIPELINE_VERSION,
    REPORTS_DIR,
    DEFAULT_THRESHOLD,
    ensure_directories,
)

from .data_loader import load_dataset
from .splitter import split_dataset

from .model_factory import (
    create_pipeline,
    get_supported_models,
)

from .search_space import suggest_parameters
from .metrics import evaluate_predictions


def optimize_model(
    model_name,
    X_train,
    y_train,
    X_val,
    y_val,
    baseline,
    n_trials,
):

    start = time.perf_counter()

    cv = StratifiedKFold(
        n_splits=CV_FOLDS,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    def objective(trial):

        parameters = suggest_parameters(
            trial, model_name
        )

        pipeline = create_pipeline(
            model_name,
            **parameters,
        )

        scores = cross_val_score(
            pipeline,
            X_train,
            y_train,
            cv=cv,
            scoring=PRIMARY_METRIC,
            n_jobs=1,
            error_score="raise",
        )

        if not np.isfinite(scores).all():
            raise ValueError("Invalid CV scores")

        trial.set_user_attr(
            "parameters", parameters
        )

        trial.set_user_attr(
            "cv_std", float(np.std(scores))
        )

        trial.set_user_attr(
            "fold_scores", scores.tolist()
        )

        return float(np.mean(scores))

    sampler = optuna.samplers.TPESampler(
        seed=RANDOM_STATE
    )

    study = optuna.create_study(
        direction="maximize",
        sampler=sampler,
        study_name=f"churn_{model_name}",
    )

    print("\n" + "=" * 65)
    print("OPTIMIZING:", model_name)
    print("Trials:", n_trials)
    print("=" * 65)

    study.optimize(
        objective,
        n_trials=n_trials,
        n_jobs=1,
        show_progress_bar=True,
    )

    best_trial = study.best_trial

    tuned_parameters = best_trial.user_attrs[
        "parameters"
    ]

    tuned_cv_ap = float(study.best_value)

    baseline_cv_ap = float(
        baseline["cross_validation"]
        [PRIMARY_METRIC]["mean"]
    )

    # Keep the baseline if tuning does not improve it.
    if tuned_cv_ap > baseline_cv_ap:

        selected_parameters = tuned_parameters
        selected_cv_ap = tuned_cv_ap
        selected_cv_std = best_trial.user_attrs[
            "cv_std"
        ]
        selected_source = "optimized"

    else:

        selected_parameters = {}
        selected_cv_ap = baseline_cv_ap
        selected_cv_std = baseline[
            "cross_validation"
        ][PRIMARY_METRIC]["std"]
        selected_source = "baseline"

    pipeline = create_pipeline(
        model_name,
        **selected_parameters,
    )

    pipeline.fit(X_train, y_train)

    probabilities = pipeline.predict_proba(
        X_val
    )[:, 1]

    validation = evaluate_predictions(
        y_val,
        probabilities,
        threshold=DEFAULT_THRESHOLD,
    )

    elapsed = time.perf_counter() - start

    improvement = (
        selected_cv_ap - baseline_cv_ap
    )

    result = {
        "model": model_name,
        "trials": n_trials,
        "completed_trials": sum(
            t.state == optuna.trial.TrialState.COMPLETE
            for t in study.trials
        ),
        "baseline_cv_ap": baseline_cv_ap,
        "best_tuned_cv_ap": tuned_cv_ap,
        "selected_cv_ap": selected_cv_ap,
        "selected_cv_std": selected_cv_std,
        "selected_source": selected_source,
        "improvement": float(improvement),
        "best_trial_number": best_trial.number,
        "best_tuned_parameters": tuned_parameters,
        "selected_parameters": selected_parameters,
        "validation": validation,
        "elapsed_seconds": float(elapsed),
        "trial_history": [
            {
                "number": t.number,
                "state": t.state.name,
                "value": t.value,
                "parameters": t.user_attrs.get(
                    "parameters", t.params
                ),
            }
            for t in study.trials
        ],
    }

    print("\nBaseline CV AP:", round(
        baseline_cv_ap, 4
    ))

    print("Best tuned CV AP:", round(
        tuned_cv_ap, 4
    ))

    print("Selected CV AP:", round(
        selected_cv_ap, 4
    ))

    print("Selected source:", selected_source)

    print("Improvement:", round(
        improvement, 4
    ))

    print("Validation AP:", round(
        validation["average_precision"], 4
    ))

    print("Elapsed seconds:", round(elapsed, 2))
    print("STATUS: PASS")

    return result


def run_optimization(n_trials=20):

    if n_trials < 1:
        raise ValueError("Trials must be positive")

    ensure_directories()

    baseline_path = (
        REPORTS_DIR
        / "baseline_training_report.json"
    )

    if not baseline_path.exists():
        raise FileNotFoundError(
            "Run the baseline training engine first"
        )

    baseline_report = json.loads(
        baseline_path.read_text(
            encoding="utf-8"
        )
    )

    expected_config = {
        "pipeline_version": PIPELINE_VERSION,
        "random_state": RANDOM_STATE,
        "cv_folds": CV_FOLDS,
        "primary_metric": PRIMARY_METRIC,
    }

    for key, expected in expected_config.items():

        if baseline_report.get(key) != expected:
            raise ValueError(
                f"Baseline configuration mismatch: {key}"
            )

    baseline_results = {
        result["model"]: result
        for result in baseline_report["results"]
    }

    X, y = load_dataset()
    splits = split_dataset(X, y)

    X_train, y_train = splits["train"]
    X_val, y_val = splits["validation"]

    models = [
        name
        for name in get_supported_models()
        if name != "dummy"
    ]

    results = []

    optuna.logging.set_verbosity(
        optuna.logging.WARNING
    )

    for model_name in models:

        result = optimize_model(
            model_name,
            X_train,
            y_train,
            X_val,
            y_val,
            baseline_results[model_name],
            n_trials,
        )

        results.append(result)

    results.sort(
        key=lambda r: r["selected_cv_ap"],
        reverse=True,
    )

    report = {
        "pipeline_version": PIPELINE_VERSION,
        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "random_state": RANDOM_STATE,
        "primary_metric": PRIMARY_METRIC,
        "cv_folds": CV_FOLDS,
        "trials_per_model": n_trials,
        "models_optimized": len(results),
        "total_trials": sum(
            r["completed_trials"]
            for r in results
        ),
        "best_candidate": results[0]["model"],
        "best_parameters": results[0][
            "selected_parameters"
        ],
        "best_cv_ap": results[0][
            "selected_cv_ap"
        ],
        "test_evaluated": False,
        "results": results,
    }

    report_path = (
        REPORTS_DIR
        / "optimization_report.json"
    )

    report_path.write_text(
        json.dumps(
            report,
            indent=4,
            allow_nan=False,
        ),
        encoding="utf-8",
    )

    print("\n" + "=" * 85)
    print("OPTIMIZATION LEADERBOARD")
    print("=" * 85)

    for rank, result in enumerate(
        results, start=1
    ):

        print(
            f"{rank}. "
            f"{result['model']:22s} | "
            f"Baseline: "
            f"{result['baseline_cv_ap']:.4f} | "
            f"Selected: "
            f"{result['selected_cv_ap']:.4f} | "
            f"Gain: "
            f"{result['improvement']:+.4f}"
        )

    print("\nBest candidate:", report[
        "best_candidate"
    ])

    print("Best CV AP:", report[
        "best_cv_ap"
    ])

    print("Report saved:", report_path)
    print("TEST DATASET REMAINS RESERVED")
    print("HYPERPARAMETER OPTIMIZATION SUCCESSFUL")

    return report


if __name__ == "__main__":

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--trials",
        type=int,
        default=20,
    )

    args = parser.parse_args()

    run_optimization(
        n_trials=args.trials
    )
