import numpy as np

from sklearn.metrics import fbeta_score

from .metrics import evaluate_predictions


def optimize_thresholds(
    y_true,
    probabilities,
):

    probabilities = np.asarray(
        probabilities,
        dtype=float,
    )

    thresholds = np.linspace(
        0.05,
        0.95,
        91,
    )

    results = []

    for threshold in thresholds:

        threshold = round(
            float(threshold), 2
        )

        metrics = evaluate_predictions(
            y_true,
            probabilities,
            threshold=threshold,
        )

        predictions = (
            probabilities >= threshold
        ).astype(int)

        metrics["f2"] = float(
            fbeta_score(
                y_true,
                predictions,
                beta=2,
                zero_division=0,
            )
        )

        results.append(metrics)

    objectives = (
        "f1",
        "f2",
        "balanced_accuracy",
    )

    best_thresholds = {}

    for objective in objectives:

        best = max(
            results,
            key=lambda r: (
                r[objective],
                r["precision"],
                -abs(r["threshold"] - 0.50),
            ),
        )

        best_thresholds[objective] = best

    default_metrics = evaluate_predictions(
        y_true,
        probabilities,
        threshold=0.50,
    )

    default_metrics["f2"] = float(
        fbeta_score(
            y_true,
            (probabilities >= 0.50).astype(int),
            beta=2,
            zero_division=0,
        )
    )

    return {
        "thresholds_evaluated": len(results),
        "selection_objective": "f2",
        "default_threshold": default_metrics,
        "best_thresholds": best_thresholds,
        "selected": best_thresholds["f2"],
        "threshold_history": results,
    }


if __name__ == "__main__":

    y_true = [0, 0, 0, 1, 1, 1]

    probabilities = [
        0.05,
        0.15,
        0.30,
        0.40,
        0.60,
        0.85,
    ]

    result = optimize_thresholds(
        y_true,
        probabilities,
    )

    assert result["thresholds_evaluated"] == 91

    assert result["selected"]["f2"] == 1.0

    print(
        "Selected threshold:",
        result["selected"]["threshold"],
    )

    print(
        "Best F2:",
        result["selected"]["f2"],
    )

    print("THRESHOLD MODULE SUCCESSFUL")
