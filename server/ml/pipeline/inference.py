import json
import sys
from functools import lru_cache

import numpy as np
import pandas as pd

from .data_loader import (
    normalize_dataframe,
    validate_features,
)
from .registry import load_model_bundle
from .risk import classify_risk


class ChurnInferenceEngine:

    def __init__(self):

        self.bundle = load_model_bundle()
        self.model = self.bundle["model"]
        self.features = self.bundle["feature_names"]
        self.threshold = self.bundle["threshold"]
        self._explainer = None

    def prepare_input(self, customers):

        if not isinstance(customers, list):
            raise ValueError("Customers must be a list")

        if not customers:
            raise ValueError("Customer list is empty")

        if len(customers) > 1000:
            raise ValueError("Maximum batch size is 1000")

        if not all(isinstance(c, dict) for c in customers):
            raise ValueError("Invalid customer object")

        rows = []

        for customer in customers:

            frame = normalize_dataframe(
                pd.DataFrame([customer])
            )

            frame = validate_features(frame)

            rows.append(frame[self.features])

        return pd.concat(rows, ignore_index=True)

    def predict_batch(self, customers):

        frame = self.prepare_input(customers)

        probabilities = self.model.predict_proba(
            frame
        )[:, 1]

        if not np.isfinite(probabilities).all():
            raise RuntimeError(
                "Model returned invalid probabilities"
            )

        results = []

        for probability in probabilities:

            result = classify_risk(
                float(probability),
                self.threshold,
            )

            result.update({
                "model": self.bundle["model_name"],
                "pipeline_version": self.bundle[
                    "pipeline_version"
                ],
                "calibration_method": self.bundle[
                    "calibration_method"
                ],
            })

            results.append(result)

        return results

    def predict_customer(
        self,
        customer,
        explain=False,
    ):

        if not explain:
            return self.predict_batch([customer])[0]

        frame = self.prepare_input([customer])

        if self._explainer is None:

            from .explainability import ChurnExplainer

            self._explainer = ChurnExplainer()

        return self._explainer.explain_customer(
            frame.iloc[0].to_dict()
        )


@lru_cache(maxsize=1)
def get_inference_engine():

    return ChurnInferenceEngine()


def main():

    try:

        payload = json.load(sys.stdin)

        if not isinstance(payload, dict):
            raise ValueError("Invalid request payload")

        engine = get_inference_engine()

        if "customers" in payload:

            results = engine.predict_batch(
                payload["customers"]
            )

            response = {
                "success": True,
                "count": len(results),
                "predictions": results,
            }

        elif "customer" in payload:

            explain = payload.get("explain", False)

            if not isinstance(explain, bool):
                raise ValueError(
                    "Explain must be a boolean"
                )

            result = engine.predict_customer(
                payload["customer"],
                explain=explain,
            )

            response = {
                "success": True,
                "prediction": result,
            }

        else:

            raise ValueError(
                "Customer or customers field required"
            )

        print(json.dumps(
            response,
            allow_nan=False,
        ))

        return 0

    except ValueError as exc:

        print(json.dumps({
            "success": False,
            "error": {
                "code": "VALIDATION_ERROR",
                "message": str(exc),
            },
        }))

        return 2

    except Exception as exc:

        print(
            f"Inference error: {exc}",
            file=sys.stderr,
        )

        print(json.dumps({
            "success": False,
            "error": {
                "code": "INFERENCE_ERROR",
                "message": "Prediction failed",
            },
        }))

        return 1


if __name__ == "__main__":

    sys.exit(main())
