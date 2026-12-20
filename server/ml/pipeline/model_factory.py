from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier

from xgboost import XGBClassifier
from lightgbm import LGBMClassifier
from catboost import CatBoostClassifier

from .config import (
    RANDOM_STATE,
    N_JOBS,
    SUPPORTED_MODELS,
)

from .preprocessing import build_model_pipeline


def create_model(model_name, **overrides):
    """
    Create a fresh classifier with reproducible
    default parameters.
    """

    model_configs = {
        "dummy": (
            DummyClassifier,
            {
                "strategy": "prior",
                "random_state": RANDOM_STATE,
            },
        ),

        "logistic_regression": (
            LogisticRegression,
            {
                "max_iter": 2000,
                "random_state": RANDOM_STATE,
            },
        ),

        "random_forest": (
            RandomForestClassifier,
            {
                "n_estimators": 200,
                "max_depth": 12,
                "min_samples_split": 5,
                "min_samples_leaf": 2,
                "random_state": RANDOM_STATE,
                "n_jobs": N_JOBS,
            },
        ),

        "xgboost": (
            XGBClassifier,
            {
                "n_estimators": 200,
                "max_depth": 4,
                "learning_rate": 0.05,
                "subsample": 0.8,
                "colsample_bytree": 0.8,
                "objective": "binary:logistic",
                "eval_metric": "logloss",
                "random_state": RANDOM_STATE,
                "n_jobs": N_JOBS,
                "verbosity": 0,
            },
        ),

        "lightgbm": (
            LGBMClassifier,
            {
                "n_estimators": 200,
                "learning_rate": 0.05,
                "num_leaves": 31,
                "max_depth": 6,
                "random_state": RANDOM_STATE,
                "n_jobs": N_JOBS,
                "verbosity": -1,
            },
        ),

        "catboost": (
            CatBoostClassifier,
            {
                "iterations": 200,
                "depth": 6,
                "learning_rate": 0.05,
                "loss_function": "Logloss",
                "random_seed": RANDOM_STATE,
                "thread_count": N_JOBS,
                "verbose": False,
                "allow_writing_files": False,
            },
        ),
    }

    if model_name not in model_configs:
        raise ValueError(
            f"Unsupported model: {model_name}. "
            f"Supported models: {SUPPORTED_MODELS}"
        )

    model_class, parameters = model_configs[model_name]

    parameters = {
        **parameters,
        **overrides,
    }

    return model_class(**parameters)


def create_pipeline(model_name, **overrides):
    """
    Create a complete preprocessing and model
    pipeline.
    """

    model = create_model(
        model_name,
        **overrides,
    )

    return build_model_pipeline(model)


def get_supported_models():
    return list(SUPPORTED_MODELS)


if __name__ == "__main__":

    for name in get_supported_models():

        model = create_model(name)

        pipeline = create_pipeline(name)

        assert hasattr(model, "fit")
        assert hasattr(model, "predict")
        assert hasattr(model, "predict_proba")

        assert "preprocessor" in pipeline.named_steps
        assert "model" in pipeline.named_steps

        print(
            f"[PASS] {name}: "
            f"{type(model).__name__}"
        )

    print("\nALL 6 MODELS INITIALIZED")
    print("MODEL FACTORY SUCCESSFUL")
