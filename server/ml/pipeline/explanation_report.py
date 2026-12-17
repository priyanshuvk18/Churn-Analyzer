import json

from datetime import datetime, timezone

import numpy as np

from .config import (
    REPORTS_DIR,
    RANDOM_STATE,
)
from .data_loader import load_dataset
from .splitter import split_dataset
from .explainability import ChurnExplainer


def generate_explanation_report(sample_size=30):

    X, y = load_dataset()

    splits = split_dataset(X, y)

    X_val, _ = splits["validation"]

    sample = X_val.sample(
        n=min(sample_size, len(X_val)),
        random_state=RANDOM_STATE,
    )

    explainer = ChurnExplainer()

    results = []

    for index, (_, customer) in enumerate(
        sample.iterrows(), start=1
    ):

        result = explainer.explain_customer(
            customer.to_dict()
        )

        results.append(result)

        print(
            f"Explained {index}/{len(sample)} customers"
        )

    importance = {
        feature: []
        for feature in explainer.features
    }

    risk_distribution = {
        "LOW": 0,
        "MEDIUM": 0,
        "HIGH": 0,
        "CRITICAL": 0,
    }

    for result in results:

        risk_distribution[
            result["risk_level"]
        ] += 1

        for contribution in result[
            "feature_contributions"
        ]:

            importance[
                contribution["feature"]
            ].append(
                abs(contribution["shap_value"])
            )

    ranking = [
        {
            "feature": feature,
            "mean_absolute_shap": float(
                np.mean(values)
            ),
        }
        for feature, values in importance.items()
    ]

    ranking.sort(
        key=lambda item: item["mean_absolute_shap"],
        reverse=True,
    )

    report = {
        "generated_at": datetime.now(
            timezone.utc
        ).isoformat(),
        "model": explainer.bundle["model_name"],
        "pipeline_version": explainer.bundle[
            "pipeline_version"
        ],
        "method": "permutation_shap",
        "dataset": "validation",
        "sample_size": len(sample),
        "global_feature_importance": ranking,
        "risk_distribution": risk_distribution,
        "additivity_verified": all(
            r["additivity_verified"]
            for r in results
        ),
    }

    report_path = (
        REPORTS_DIR / "explainability_report.json"
    )

    report_path.write_text(
        json.dumps(
            report,
            indent=4,
            allow_nan=False,
        ),
        encoding="utf-8",
    )

    print("\nGLOBAL FEATURE IMPORTANCE")

    for index, item in enumerate(
        ranking, start=1
    ):

        print(
            f"{index}. "
            f"{item['feature']:22s} "
            f"{item['mean_absolute_shap']:.6f}"
        )

    print("\nRisk distribution:")

    print(json.dumps(
        risk_distribution,
        indent=4,
    ))

    print("Report saved:", report_path)

    print("GLOBAL EXPLAINABILITY SUCCESSFUL")

    return report


if __name__ == "__main__":

    generate_explanation_report()
