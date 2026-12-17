import json
import hashlib
import platform

from datetime import datetime, timezone

import joblib
import sklearn
import numpy as np

from sklearn.metrics import fbeta_score

from .config import (
    REPORTS_DIR,
    PIPELINE_VERSION,
    RANDOM_STATE,
    CV_FOLDS,
    PRIMARY_METRIC,
    ensure_directories,
)

from .data_loader import load_dataset
from .splitter import split_dataset
from .calibration import compare_calibration_methods
from .thresholds import optimize_thresholds
from .metrics import evaluate_predictions


def evaluate_with_f2(
    y_true,
    probabilities,
    threshold,
):

    result = evaluate_predictions(
        y_true,
        probabilities,
        threshold=threshold,
    )

    predictions = (
        np.asarray(probabilities) >= threshold
    ).astype(int)

    result["f2"] = float(
        fbeta_score(
            y_true,
            predictions,
            beta=2,
            zero_division=0,
        )
    )

    return result


def run_final_evaluation():

    ensure_directories()

    optimization_path = (
        REPORTS_DIR
        / "optimization_report.json"
    )

    report_path = (
        REPORTS_DIR
        / "final_evaluation_report.json"
    )

    if report_path.exists():

        raise RuntimeError(
            "Final evaluation already exists. "
            "Do not repeatedly tune on test results."
        )

    if not optimization_path.exists():

        raise FileNotFoundError(
            "Run hyperparameter optimization first"
        )

    optimization = json.loads(
        optimization_path.read_text(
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

        if optimization.get(key) != expected:

            raise ValueError(
                f"Configuration mismatch: {key}"
            )

    if optimization["total_trials"] < 100:

        raise ValueError(
            "Complete full optimization first"
        )

    model_name = optimization["best_candidate"]

    parameters = optimization["best_parameters"]

    X, y = load_dataset()

    splits = split_dataset(X, y)

    X_train, y_train = splits["train"]
    X_val, y_val = splits["validation"]

    print("=" * 65)
    print("CHURN ANALYZER - FINAL EVALUATION")
    print("=" * 65)

    print("Selected model:", model_name)

    model, method, calibration_results = (
        compare_calibration_methods(
            model_name,
            parameters,
            X_train,
            y_train,
            X_val,
            y_val,
        )
    )

    val_probabilities = model.predict_proba(
        X_val
    )[:, 1]

    threshold_report = optimize_thresholds(
        y_val,
        val_probabilities,
    )

    threshold = float(
        threshold_report["selected"]["threshold"]
    )

    print("\nSelected calibration:", method)
    print("Selected threshold:", threshold)
    print("Threshold objective: F2")

    artifacts_dir = (
        REPORTS_DIR.parent / "artifacts"
    )

    artifacts_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    model_path = (
        artifacts_dir / "churn_model_v2.joblib"
    )

    bundle = {
        "model": model,
        "model_name": model_name,
        "parameters": parameters,
        "calibration_method": method,
        "threshold": threshold,
        "threshold_objective": "f2",
        "pipeline_version": PIPELINE_VERSION,
        "feature_names": list(X_train.columns),
        "positive_class": 1,
        "sklearn_version": sklearn.__version__,
    }

    # Freeze the model before test evaluation.
    joblib.dump(
        bundle,
        model_path,
        compress=3,
    )

    checksum = hashlib.sha256(
        model_path.read_bytes()
    ).hexdigest()

    restored = joblib.load(model_path)

    restored_probabilities = (
        restored["model"].predict_proba(
            X_val
        )[:, 1]
    )

    np.testing.assert_allclose(
        val_probabilities,
        restored_probabilities,
        rtol=1e-7,
        atol=1e-9,
    )

    print("MODEL SERIALIZATION VERIFIED")

    # Test dataset is accessed only after
    # model and threshold have been frozen.
    X_test, y_test = splits["test"]

    test_probabilities = (
        restored["model"].predict_proba(
            X_test
        )[:, 1]
    )

    test_default = evaluate_with_f2(
        y_test,
        test_probabilities,
        threshold=0.50,
    )

    test_optimized = evaluate_with_f2(
        y_test,
        test_probabilities,
        threshold=threshold,
    )

    report = {
        "pipeline_version": PIPELINE_VERSION,

        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),

        "model": model_name,
        "parameters": parameters,
        "calibration_method": method,
        "threshold": threshold,
        "threshold_objective": "f2",
        "best_cv_ap": optimization["best_cv_ap"],

        "dataset_sizes": {
            "train": len(X_train),
            "validation": len(X_val),
            "test": len(X_test),
        },

        "calibration_comparison": (
            calibration_results
        ),

        "threshold_optimization": (
            threshold_report
        ),

        "test_evaluated": True,

        "test_metrics": {
            "default_threshold": test_default,
            "optimized_threshold": test_optimized,
        },

        "artifact": {
            "filename": model_path.name,
            "sha256": checksum,
            "size_bytes": model_path.stat().st_size,
        },

        "environment": {
            "python": platform.python_version(),
            "sklearn": sklearn.__version__,
            "numpy": np.__version__,
            "joblib": joblib.__version__,
        },
    }

    report_path.write_text(
        json.dumps(
            report,
            indent=4,
            allow_nan=False,
        ),
        encoding="utf-8",
    )

    print("\n" + "=" * 65)
    print("FINAL TEST RESULTS")
    print("=" * 65)

    print(
        f"{'Metric':22s}"
        f"{'Default':>12s}"
        f"{'Optimized':>12s}"
    )

    for metric in (
        "accuracy",
        "balanced_accuracy",
        "precision",
        "recall",
        "f1",
        "f2",
        "roc_auc",
        "average_precision",
        "log_loss",
        "brier_score",
    ):

        print(
            f"{metric:22s}"
            f"{test_default[metric]:12.4f}"
            f"{test_optimized[metric]:12.4f}"
        )

    print("\nConfusion matrix:")

    print(
        json.dumps(
            test_optimized["confusion_matrix"],
            indent=4,
        )
    )

    print("\nModel saved:", model_path)
    print("Report saved:", report_path)
    print("SHA256:", checksum)

    print("FINAL MODEL EVALUATION SUCCESSFUL")

    return report


if __name__ == "__main__":

    run_final_evaluation()
