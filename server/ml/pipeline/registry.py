import hashlib
import json

import joblib
import sklearn

from .config import (
    ARTIFACTS_DIR,
    REPORTS_DIR,
    PIPELINE_VERSION,
)


MODEL_PATH = ARTIFACTS_DIR / "churn_model_v2.joblib"

REPORT_PATH = (
    REPORTS_DIR / "final_evaluation_report.json"
)


def load_model_bundle():

    if not MODEL_PATH.exists():
        raise FileNotFoundError(MODEL_PATH)

    if not REPORT_PATH.exists():
        raise FileNotFoundError(REPORT_PATH)

    report = json.loads(
        REPORT_PATH.read_text(encoding="utf-8")
    )

    actual_hash = hashlib.sha256(
        MODEL_PATH.read_bytes()
    ).hexdigest()

    expected_hash = report["artifact"]["sha256"]

    if actual_hash != expected_hash:
        raise ValueError(
            "Model artifact checksum mismatch"
        )

    if report["pipeline_version"] != PIPELINE_VERSION:
        raise ValueError(
            "Pipeline version mismatch"
        )

    if report["environment"]["sklearn"] != sklearn.__version__:
        raise RuntimeError(
            "Scikit-learn version mismatch"
        )

    # Only load locally generated, trusted artifacts.
    bundle = joblib.load(MODEL_PATH)

    required_keys = {
        "model",
        "model_name",
        "parameters",
        "calibration_method",
        "threshold",
        "pipeline_version",
        "feature_names",
        "positive_class",
    }

    missing = required_keys - set(bundle)

    if missing:
        raise ValueError(
            f"Missing model metadata: {missing}"
        )

    if bundle["pipeline_version"] != PIPELINE_VERSION:
        raise ValueError("Invalid bundle version")

    if bundle["model_name"] != report["model"]:
        raise ValueError("Model name mismatch")

    if bundle["calibration_method"] != report["calibration_method"]:
        raise ValueError("Calibration mismatch")

    if bundle["threshold"] != report["threshold"]:
        raise ValueError("Threshold mismatch")

    if not 0 < bundle["threshold"] < 1:
        raise ValueError("Invalid model threshold")

    if bundle["positive_class"] != 1:
        raise ValueError("Invalid positive class")

    if list(bundle["model"].classes_) != [0, 1]:
        raise ValueError("Unexpected model classes")

    return bundle


def get_model_metadata():

    bundle = load_model_bundle()

    return {
        "model_name": bundle["model_name"],
        "pipeline_version": bundle["pipeline_version"],
        "calibration_method": bundle["calibration_method"],
        "threshold": bundle["threshold"],
        "feature_count": len(bundle["feature_names"]),
        "feature_names": bundle["feature_names"],
        "artifact_size_bytes": MODEL_PATH.stat().st_size,
        "integrity_verified": True,
    }


if __name__ == "__main__":

    print(json.dumps(
        get_model_metadata(),
        indent=4,
    ))

    print("MODEL REGISTRY SUCCESSFUL")
