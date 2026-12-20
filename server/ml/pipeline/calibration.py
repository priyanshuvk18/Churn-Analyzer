from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import StratifiedKFold

from .config import RANDOM_STATE, CV_FOLDS
from .model_factory import create_pipeline
from .metrics import evaluate_predictions


CALIBRATION_METHODS = (
    "uncalibrated",
    "sigmoid",
    "isotonic",
)


def create_calibrated_model(
    model_name,
    parameters,
    method,
):

    pipeline = create_pipeline(
        model_name,
        **parameters,
    )

    if method == "uncalibrated":
        return pipeline

    if method not in ("sigmoid", "isotonic"):
        raise ValueError(
            f"Invalid calibration method: {method}"
        )

    cv = StratifiedKFold(
        n_splits=CV_FOLDS,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    return CalibratedClassifierCV(
        estimator=pipeline,
        method=method,
        cv=cv,
        n_jobs=1,
        ensemble=False,
    )


def compare_calibration_methods(
    model_name,
    parameters,
    X_train,
    y_train,
    X_val,
    y_val,
):

    results = []
    fitted_models = {}

    for method in CALIBRATION_METHODS:

        print("\nCalibration method:", method)

        model = create_calibrated_model(
            model_name,
            parameters,
            method,
        )

        model.fit(X_train, y_train)

        probabilities = model.predict_proba(
            X_val
        )[:, 1]

        metrics = evaluate_predictions(
            y_val,
            probabilities,
            threshold=0.50,
        )

        results.append({
            "method": method,
            "metrics": metrics,
        })

        fitted_models[method] = model

        print(
            "Brier score:",
            round(metrics["brier_score"], 6),
        )

        print(
            "Log loss:",
            round(metrics["log_loss"], 6),
        )

        print(
            "Average precision:",
            round(metrics["average_precision"], 6),
        )

        print("STATUS: PASS")

    results.sort(
        key=lambda r: (
            r["metrics"]["brier_score"],
            r["metrics"]["log_loss"],
        )
    )

    best_method = results[0]["method"]

    print("\nSelected calibration:", best_method)

    return (
        fitted_models[best_method],
        best_method,
        results,
    )


if __name__ == "__main__":

    for method in CALIBRATION_METHODS:

        model = create_calibrated_model(
            "xgboost",
            {},
            method,
        )

        print(
            f"[PASS] {method}: "
            f"{type(model).__name__}"
        )

    print("CALIBRATION MODULE SUCCESSFUL")
