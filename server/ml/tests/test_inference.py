import numpy as np
import pytest

from server.ml.pipeline.data_loader import load_dataset
from server.ml.pipeline.splitter import split_dataset
from server.ml.pipeline.registry import load_model_bundle
from server.ml.pipeline.inference import get_inference_engine
from server.ml.pipeline.risk import classify_risk


@pytest.fixture(scope="module")
def customer():

    X, y = load_dataset()

    X_val, _ = split_dataset(X, y)["validation"]

    return X_val.iloc[0].to_dict()


@pytest.fixture(scope="module")
def engine():

    return get_inference_engine()


def test_model_registry():

    bundle = load_model_bundle()

    assert bundle["model_name"] == "xgboost"
    assert bundle["pipeline_version"] == "2.0.0"
    assert len(bundle["feature_names"]) == 19
    assert bundle["threshold"] == 0.13


def test_single_prediction(engine, customer):

    result = engine.predict_customer(customer)

    assert 0 <= result["churn_probability"] <= 1
    assert result["churn_prediction"] in (0, 1)


def test_threshold_consistency(engine, customer):

    result = engine.predict_customer(customer)

    expected = int(
        result["churn_probability"]
        >= result["decision_threshold"]
    )

    assert result["churn_prediction"] == expected


def test_batch_prediction(engine, customer):

    results = engine.predict_batch(
        [customer, customer, customer]
    )

    assert len(results) == 3
    assert results[0] == results[1] == results[2]


def test_single_batch_consistency(engine, customer):

    single = engine.predict_customer(customer)

    batch = engine.predict_batch([customer])[0]

    assert single == batch


def test_missing_feature(engine, customer):

    invalid = customer.copy()
    invalid.pop("tenure")

    with pytest.raises(ValueError):

        engine.predict_customer(invalid)


def test_invalid_category(engine, customer):

    invalid = customer.copy()
    invalid["contract"] = "Invalid contract"

    with pytest.raises(ValueError):

        engine.predict_customer(invalid)


def test_negative_tenure(engine, customer):

    invalid = customer.copy()
    invalid["tenure"] = -10

    with pytest.raises(ValueError):

        engine.predict_customer(invalid)


def test_invalid_numeric_value(engine, customer):

    invalid = customer.copy()
    invalid["monthlyCharges"] = "invalid"

    with pytest.raises(ValueError):

        engine.predict_customer(invalid)


def test_non_finite_value(engine, customer):

    invalid = customer.copy()
    invalid["monthlyCharges"] = float("inf")

    with pytest.raises(ValueError):

        engine.predict_customer(invalid)


def test_empty_batch(engine):

    with pytest.raises(ValueError):

        engine.predict_batch([])


def test_batch_limit(engine, customer):

    with pytest.raises(ValueError):

        engine.predict_batch([customer] * 1001)


@pytest.mark.parametrize(
    "probability,expected",
    [
        (0.00, "LOW"),
        (0.12, "LOW"),
        (0.13, "MEDIUM"),
        (0.49, "MEDIUM"),
        (0.50, "HIGH"),
        (0.74, "HIGH"),
        (0.75, "CRITICAL"),
        (1.00, "CRITICAL"),
    ],
)
def test_risk_boundaries(probability, expected):

    result = classify_risk(
        probability,
        threshold=0.13,
    )

    assert result["risk_level"] == expected


@pytest.mark.parametrize(
    "probability",
    [-0.1, 1.1, float("nan"), float("inf")],
)
def test_invalid_probability(probability):

    with pytest.raises(ValueError):

        classify_risk(probability, 0.13)


def test_shap_explanation(engine, customer):

    normal = engine.predict_customer(customer)

    explained = engine.predict_customer(
        customer,
        explain=True,
    )

    assert explained["additivity_verified"] is True

    assert len(
        explained["feature_contributions"]
    ) == 19

    np.testing.assert_allclose(
        normal["churn_probability"],
        explained["churn_probability"],
        atol=1e-5,
    )


def test_deterministic_prediction(engine, customer):

    first = engine.predict_customer(customer)

    second = engine.predict_customer(customer)

    assert first == second
