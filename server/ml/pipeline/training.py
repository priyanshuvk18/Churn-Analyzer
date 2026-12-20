import json
import time
from datetime import datetime, timezone

import numpy as np

from sklearn.model_selection import (
    StratifiedKFold,
    cross_validate,
)

from sklearn.metrics import (
    make_scorer,
    precision_score,
    recall_score,
    f1_score,
)

from .config import (
    RANDOM_STATE,
    CV_FOLDS,
    PRIMARY_METRIC,
    PIPELINE_VERSION,
    DEFAULT_THRESHOLD,
    REPORTS_DIR,
    ensure_directories,
)

from .data_loader import load_dataset

from .splitter import (
    split_dataset,
    split_summary,
)

from .model_factory import (
    create_pipeline,
    get_supported_models,
)

from .metrics import (
    SCORING_METRICS,
    evaluate_predictions,
)


def build_scoring():

    scoring = SCORING_METRICS.copy()

    scoring["precision"] = make_scorer(
        precision_score,
        zero_division=0,
    )

    scoring["recall"] = make_scorer(
        recall_score,
        zero_division=0,
    )

    scoring["f1"] = make_scorer(
        f1_score,
        zero_division=0,
    )

    return scoring


def summarize_cv(cv_results):

    summary = {}

    for metric in SCORING_METRICS:

        values = cv_results[f"test_{metric}"]

        if not np.isfinite(values).all():
            raise ValueError(
                f"Invalid CV scores: {metric}"
            )

        summary[metric] = {
            "mean": float(np.mean(values)),
            "std": float(np.std(values)),
            "min": float(np.min(values)),
            "max": float(np.max(values)),
            "fold_scores": [
                float(value)
                for value in values
            ],
        }

    return summary


def train_and_evaluate(
    model_name,
    X_train,
    y_train,
    X_val,
    y_val,
):

    print("\n" + "=" * 60)
    print(f"MODEL: {model_name}")
    print("=" * 60)

    start = time.perf_counter()

    pipeline = create_pipeline(model_name)

    cv = StratifiedKFold(
        n_splits=CV_FOLDS,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    print(
        f"Running {CV_FOLDS}-fold "
        "stratified cross-validation..."
    )

    cv_results = cross_validate(
        pipeline,
        X_train,
        y_train,
        cv=cv,
        scoring=build_scoring(),
        n_jobs=1,
        error_score="raise",
        return_train_score=False,
    )

    cv_summary = summarize_cv(cv_results)

    print("Cross-validation completed")

    for metric, values in cv_summary.items():

        print(
            f"{metric:20s}: "
            f"{values['mean']:.4f} "
            f"+/- {values['std']:.4f}"
        )

    print("\nFitting on full training dataset...")

    fit_start = time.perf_counter()

    pipeline.fit(X_train, y_train)

    fit_time = time.perf_counter() - fit_start

    probabilities = pipeline.predict_proba(
        X_val
    )[:, 1]

    validation_metrics = evaluate_predictions(
        y_val,
        probabilities,
        threshold=DEFAULT_THRESHOLD,
    )

    elapsed = time.perf_counter() - start

    print("\nValidation results:")

    for metric in SCORING_METRICS:

        print(
            f"{metric:20s}: "
            f"{validation_metrics[metric]:.4f}"
        )

    print(
        f"Total elapsed time: "
        f"{elapsed:.2f} seconds"
    )

    print("STATUS: PASS")

    return {
        "model": model_name,
        "cross_validation": cv_summary,
        "validation": validation_metrics,
        "mean_cv_fit_seconds": float(
            np.mean(cv_results["fit_time"])
        ),
        "final_fit_seconds": float(fit_time),
        "elapsed_seconds": float(elapsed),
    }


def run_training():

    ensure_directories()

    X, y = load_dataset()

    splits = split_dataset(X, y)

    X_train, y_train = splits["train"]
    X_val, y_val = splits["validation"]

    print("=" * 60)
    print("CHURN ANALYZER - ML PIPELINE")
    print(f"Version: {PIPELINE_VERSION}")
    print(f"Primary metric: {PRIMARY_METRIC}")
    print(f"CV folds: {CV_FOLDS}")
    print("=" * 60)

    print(f"Training records: {len(X_train)}")
    print(f"Validation records: {len(X_val)}")
    print("Test dataset reserved for final evaluation")

    results = []

    for model_name in get_supported_models():

        result = train_and_evaluate(
            model_name,
            X_train,
            y_train,
            X_val,
            y_val,
        )

        results.append(result)

    results.sort(
        key=lambda result: result[
            "cross_validation"
        ][PRIMARY_METRIC]["mean"],
        reverse=True,
    )

    print("\n" + "=" * 85)
    print("CROSS-VALIDATION LEADERBOARD")
    print("=" * 85)

    for rank, result in enumerate(
        results,
        start=1,
    ):

        cv_metric = result[
            "cross_validation"
        ][PRIMARY_METRIC]

        validation = result["validation"]

        print(
            f"{rank}. "
            f"{result['model']:22s} | "
            f"CV AP: {cv_metric['mean']:.4f} | "
            f"STD: {cv_metric['std']:.4f} | "
            f"Val AP: "
            f"{validation['average_precision']:.4f}"
        )

    best_candidate = results[0]["model"]

    report = {
        "pipeline_version": PIPELINE_VERSION,

        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "random_state": RANDOM_STATE,
        "cv_folds": CV_FOLDS,
        "primary_metric": PRIMARY_METRIC,

        "dataset": split_summary(splits),

        "models_evaluated": len(results),

        "best_baseline_candidate": best_candidate,

        "test_evaluated": False,

        "results": results,
    }

    report_path = (
        REPORTS_DIR
        / "baseline_training_report.json"
    )

    report_path.write_text(
        json.dumps(
            report,
            indent=4,
            allow_nan=False,
        ),
        encoding="utf-8",
    )

    print("\nBest baseline candidate:", best_candidate)

    print("Report saved:", report_path)

    print("TEST DATASET NOT USED FOR MODEL FITTING OR SCORING")

    print("ALL MODELS EVALUATED SUCCESSFULLY")

    print("TRAINING ENGINE SUCCESSFUL")

    return report


if __name__ == "__main__":
    run_training()
