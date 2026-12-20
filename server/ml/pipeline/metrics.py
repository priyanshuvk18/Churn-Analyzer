from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    log_loss,
    brier_score_loss,
)

import numpy as np


SCORING_METRICS = {
    "accuracy": "accuracy",
    "balanced_accuracy": "balanced_accuracy",
    "precision": "precision",
    "recall": "recall",
    "f1": "f1",
    "roc_auc": "roc_auc",
    "average_precision": "average_precision",
}


def evaluate_predictions(
    y_true,
    probabilities,
    threshold=0.50,
):
    probabilities = np.asarray(
        probabilities,
        dtype=float,
    )

    if not 0 <= threshold <= 1:
        raise ValueError("Invalid threshold")

    if probabilities.ndim != 1:
        raise ValueError("Expected 1D probabilities")

    if len(y_true) != len(probabilities):
        raise ValueError("Prediction length mismatch")

    if not np.isfinite(probabilities).all():
        raise ValueError("Invalid probabilities")

    if not (
        (probabilities >= 0)
        & (probabilities <= 1)
    ).all():
        raise ValueError("Probabilities out of range")

    predictions = (
        probabilities >= threshold
    ).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y_true,
        predictions,
        labels=[0, 1],
    ).ravel()

    return {
        "threshold": float(threshold),

        "accuracy": float(
            accuracy_score(y_true, predictions)
        ),

        "balanced_accuracy": float(
            balanced_accuracy_score(
                y_true, predictions
            )
        ),

        "precision": float(
            precision_score(
                y_true,
                predictions,
                zero_division=0,
            )
        ),

        "recall": float(
            recall_score(
                y_true,
                predictions,
                zero_division=0,
            )
        ),

        "f1": float(
            f1_score(
                y_true,
                predictions,
                zero_division=0,
            )
        ),

        "roc_auc": float(
            roc_auc_score(y_true, probabilities)
        ),

        "average_precision": float(
            average_precision_score(
                y_true, probabilities
            )
        ),

        "log_loss": float(
            log_loss(
                y_true,
                probabilities,
                labels=[0, 1],
            )
        ),

        "brier_score": float(
            brier_score_loss(
                y_true, probabilities
            )
        ),

        "confusion_matrix": {
            "true_negative": int(tn),
            "false_positive": int(fp),
            "false_negative": int(fn),
            "true_positive": int(tp),
        },
    }


if __name__ == "__main__":

    import json

    y_true = [0, 0, 1, 1]
    probabilities = [0.1, 0.3, 0.8, 0.9]

    result = evaluate_predictions(
        y_true,
        probabilities,
    )

    assert result["accuracy"] == 1.0
    assert result["precision"] == 1.0
    assert result["recall"] == 1.0
    assert result["f1"] == 1.0
    assert result["roc_auc"] == 1.0

    print(json.dumps(result, indent=4))

    print("METRICS MODULE SUCCESSFUL")
