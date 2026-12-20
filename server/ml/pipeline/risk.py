import math


def classify_risk(probability, threshold):

    probability = float(probability)
    threshold = float(threshold)

    if not math.isfinite(probability):
        raise ValueError("Probability must be finite")

    if not 0 <= probability <= 1:
        raise ValueError(
            "Probability must be between 0 and 1"
        )

    if not 0 < threshold < 0.50:
        raise ValueError(
            "Threshold incompatible with risk policy"
        )

    if probability >= 0.75:
        level = "CRITICAL"
        priority = 4
        action = "Urgent personalized retention review"

    elif probability >= 0.50:
        level = "HIGH"
        priority = 3
        action = "Priority retention intervention"

    elif probability >= threshold:
        level = "MEDIUM"
        priority = 2
        action = "Proactive customer outreach"

    else:
        level = "LOW"
        priority = 1
        action = "Regular customer engagement"

    return {
        "churn_probability": probability,
        "churn_prediction": int(
            probability >= threshold
        ),
        "risk_level": level,
        "priority": priority,
        "recommended_action": action,
        "decision_threshold": threshold,
    }


if __name__ == "__main__":

    cases = [
        (0.00, "LOW"),
        (0.12, "LOW"),
        (0.13, "MEDIUM"),
        (0.49, "MEDIUM"),
        (0.50, "HIGH"),
        (0.74, "HIGH"),
        (0.75, "CRITICAL"),
        (1.00, "CRITICAL"),
    ]

    for probability, expected in cases:

        result = classify_risk(
            probability,
            threshold=0.13,
        )

        assert result["risk_level"] == expected

        print(
            f"[PASS] {probability:.2f}: "
            f"{result['risk_level']}"
        )

    print("RISK SEGMENTATION SUCCESSFUL")
