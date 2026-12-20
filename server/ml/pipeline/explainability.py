import json

import numpy as np
import pandas as pd
import shap

from .config import RANDOM_STATE
from .data_loader import (
    load_dataset,
    validate_features,
)
from .splitter import split_dataset
from .registry import load_model_bundle
from .risk import classify_risk


class ChurnExplainer:

    def __init__(self, background_size=30):

        self.bundle = load_model_bundle()
        self.model = self.bundle["model"]
        self.features = self.bundle["feature_names"]

        X, y = load_dataset()

        splits = split_dataset(X, y)

        X_train, _ = splits["train"]

        X_train = X_train[self.features]

        self.categories = {}

        for column in self.features:

            if not pd.api.types.is_numeric_dtype(
                X_train[column]
            ):

                self.categories[column] = sorted(
                    X_train[column].unique().tolist()
                )

        background = X_train.sample(
            n=min(background_size, len(X_train)),
            random_state=RANDOM_STATE,
        )

        encoded_background = self.encode(background)

        self.explainer = shap.PermutationExplainer(
            self.predict_encoded,
            encoded_background,
            feature_names=self.features,
            seed=RANDOM_STATE,
        )

    def encode(self, frame):

        encoded = frame[self.features].copy()

        for column, categories in self.categories.items():

            mapping = {
                value: index
                for index, value in enumerate(categories)
            }

            encoded[column] = encoded[column].map(mapping)

        if encoded.isna().any().any():
            raise ValueError(
                "Unknown or missing feature value"
            )

        return encoded.to_numpy(dtype=float)

    def decode(self, values):

        frame = pd.DataFrame(
            values,
            columns=self.features,
        )

        for column, categories in self.categories.items():

            indices = np.rint(
                frame[column].to_numpy()
            ).astype(int)

            if (
                (indices < 0).any()
                or (indices >= len(categories)).any()
            ):
                raise ValueError(
                    f"Invalid encoded category: {column}"
                )

            frame[column] = [
                categories[index]
                for index in indices
            ]

        return frame

    def predict_encoded(self, values):

        frame = self.decode(values)

        return self.model.predict_proba(frame)[:, 1]

    def explain_customer(self, customer):

        frame = pd.DataFrame([customer])

        frame = validate_features(frame)

        frame = frame[self.features]

        probability = float(
            self.model.predict_proba(frame)[0, 1]
        )

        encoded = self.encode(frame)

        explanation = self.explainer(
            encoded,
            max_evals=5 * (2 * len(self.features) + 1),
            silent=True,
        )

        impacts = np.asarray(
            explanation.values[0],
            dtype=float,
        ).reshape(-1)

        base_value = float(
            np.asarray(
                explanation.base_values
            ).reshape(-1)[0]
        )

        reconstructed = (
            base_value + float(impacts.sum())
        )

        np.testing.assert_allclose(
            reconstructed,
            probability,
            atol=1e-5,
            rtol=1e-5,
        )

        contributions = []

        for index, feature in enumerate(self.features):

            impact = float(impacts[index])

            value = frame.iloc[0][feature]

            if isinstance(value, np.generic):
                value = value.item()

            contributions.append({
                "feature": feature,
                "value": value,
                "shap_value": impact,
                "impact_percentage_points": impact * 100,
                "direction": (
                    "INCREASES_RISK"
                    if impact > 0
                    else "DECREASES_RISK"
                    if impact < 0
                    else "NEUTRAL"
                ),
            })

        contributions.sort(
            key=lambda item: abs(item["shap_value"]),
            reverse=True,
        )

        risk = classify_risk(
            probability,
            self.bundle["threshold"],
        )

        return {
            **risk,
            "model": self.bundle["model_name"],
            "pipeline_version": self.bundle["pipeline_version"],
            "explanation_method": "permutation_shap",
            "baseline_probability": base_value,
            "reconstructed_probability": reconstructed,
            "additivity_verified": True,
            "top_risk_factors": [
                item for item in contributions
                if item["shap_value"] > 0
            ][:5],
            "top_protective_factors": [
                item for item in contributions
                if item["shap_value"] < 0
            ][:5],
            "feature_contributions": contributions,
        }


if __name__ == "__main__":

    X, y = load_dataset()

    splits = split_dataset(X, y)

    X_val, _ = splits["validation"]

    customer = X_val.iloc[0].to_dict()

    explainer = ChurnExplainer()

    result = explainer.explain_customer(customer)

    assert result["additivity_verified"]

    assert len(
        result["feature_contributions"]
    ) == 19

    print(json.dumps(
        result,
        indent=4,
        allow_nan=False,
    ))

    print("SHAP EXPLAINABILITY SUCCESSFUL")
