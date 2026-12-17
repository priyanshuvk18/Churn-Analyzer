import numpy as np

from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import (
    OneHotEncoder,
    StandardScaler,
)

from .schema import (
    NUMERIC_FEATURES,
    CATEGORICAL_FEATURES,
)


def build_preprocessor():
    """
    Create an unfitted preprocessing pipeline.
    """

    numeric_pipeline = Pipeline(
        steps=[
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            (
                "encoder",
                OneHotEncoder(
                    handle_unknown="ignore",
                    sparse_output=False,
                    dtype=np.float64,
                ),
            ),
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "numeric",
                numeric_pipeline,
                NUMERIC_FEATURES,
            ),
            (
                "categorical",
                categorical_pipeline,
                CATEGORICAL_FEATURES,
            ),
        ],
        remainder="drop",
        verbose_feature_names_out=False,
    )

    return preprocessor


def build_model_pipeline(model):
    """
    Combine preprocessing and an estimator.
    """

    return Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            ("model", model),
        ]
    )


def get_feature_names(preprocessor):
    return (
        preprocessor
        .get_feature_names_out()
        .tolist()
    )


if __name__ == "__main__":
    from .data_loader import load_dataset
    from .splitter import split_dataset

    X, y = load_dataset()

    splits = split_dataset(X, y)

    X_train, y_train = splits["train"]
    X_val, y_val = splits["validation"]
    X_test, y_test = splits["test"]

    preprocessor = build_preprocessor()

    # Fit only on training data
    X_train_transformed = (
        preprocessor.fit_transform(X_train)
    )

    # Never fit on validation or test data
    X_val_transformed = (
        preprocessor.transform(X_val)
    )

    X_test_transformed = (
        preprocessor.transform(X_test)
    )

    feature_names = get_feature_names(
        preprocessor
    )

    print("Original features:", X_train.shape[1])

    print(
        "Transformed features:",
        len(feature_names)
    )

    print(
        "Training shape:",
        X_train_transformed.shape
    )

    print(
        "Validation shape:",
        X_val_transformed.shape
    )

    print(
        "Testing shape:",
        X_test_transformed.shape
    )

    assert (
        X_train_transformed.shape[1]
        == X_val_transformed.shape[1]
        == X_test_transformed.shape[1]
        == len(feature_names)
    )

    assert np.isfinite(
        X_train_transformed
    ).all()

    assert np.isfinite(
        X_val_transformed
    ).all()

    assert np.isfinite(
        X_test_transformed
    ).all()

    print("\nTransformed feature names:")

    for name in feature_names:
        print("-", name)

    print("\nNO INVALID TRANSFORMED VALUES")
    print("TRAINING-ONLY FIT VERIFIED")
    print("PREPROCESSING SUCCESSFUL")
