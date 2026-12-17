import numpy as np
import pandas as pd

from .config import DATASET_PATH
from .schema import (
    FEATURE_COLUMNS,
    NUMERIC_FEATURES,
    CATEGORICAL_FEATURES,
    NUMERIC_RANGES,
    CATEGORICAL_VALUES,
    TARGET_COLUMN,
    TARGET_MAPPING,
    normalize_column_name,
    is_excluded_column,
)


def normalize_dataframe(df):
    df = df.copy()

    excluded = [
        column for column in df.columns
        if is_excluded_column(column)
    ]

    df = df.drop(columns=excluded)

    df.columns = [
        normalize_column_name(column)
        for column in df.columns
    ]

    if df.columns.duplicated().any():
        duplicates = df.columns[
            df.columns.duplicated()
        ].tolist()

        raise ValueError(
            f"Duplicate columns: {duplicates}"
        )

    return df


def validate_features(df):
    df = df.copy()

    missing = [
        column for column in FEATURE_COLUMNS
        if column not in df.columns
    ]

    if missing:
        raise ValueError(
            f"Missing required features: {missing}"
        )

    unexpected = [
        column for column in df.columns
        if column not in FEATURE_COLUMNS
    ]

    if unexpected:
        raise ValueError(
            f"Unexpected features: {unexpected}"
        )

    # Validate numerical features
    for column in NUMERIC_FEATURES:
        values = pd.to_numeric(
            df[column], errors="coerce"
        )

        if values.isna().any():
            raise ValueError(
                f"Missing or invalid numeric values in {column}"
            )

        if not np.isfinite(values.to_numpy(dtype=float)).all():
            raise ValueError(
                f"Non-finite values in {column}"
            )

        minimum, maximum = NUMERIC_RANGES[column]

        if minimum is not None:
            if (values < minimum).any():
                raise ValueError(
                    f"Values below minimum in {column}"
                )

        if maximum is not None:
            if (values > maximum).any():
                raise ValueError(
                    f"Values above maximum in {column}"
                )

        if column in ("seniorCitizen", "tenure"):
            if (values % 1 != 0).any():
                raise ValueError(
                    f"Expected integer values in {column}"
                )

        df[column] = values

    # Validate categorical features
    for column in CATEGORICAL_FEATURES:
        if df[column].isna().any():
            raise ValueError(
                f"Missing categorical values in {column}"
            )

        allowed = {
            value.casefold(): value
            for value in CATEGORICAL_VALUES[column]
        }

        normalized = (
            df[column]
            .astype(str)
            .str.strip()
            .str.casefold()
        )

        invalid = normalized[
            ~normalized.isin(allowed.keys())
        ].unique().tolist()

        if invalid:
            raise ValueError(
                f"Invalid categories in {column}: {invalid}"
            )

        df[column] = normalized.map(allowed)

    return df[FEATURE_COLUMNS].copy()


def encode_target(series):
    normalized = (
        series.astype(str)
        .str.strip()
        .str.lower()
    )

    encoded = normalized.map(TARGET_MAPPING)

    if encoded.isna().any():
        invalid = normalized[
            encoded.isna()
        ].unique().tolist()

        raise ValueError(
            f"Invalid target values: {invalid}"
        )

    encoded = encoded.astype(int)

    if encoded.nunique() != 2:
        raise ValueError(
            "Dataset must contain both churn classes"
        )

    return encoded


def load_dataset(path=DATASET_PATH):
    if not path.exists():
        raise FileNotFoundError(
            f"Dataset not found: {path}"
        )

    df = pd.read_csv(path)

    if df.empty:
        raise ValueError("Dataset is empty")

    df = normalize_dataframe(df)

    if TARGET_COLUMN not in df.columns:
        raise ValueError(
            f"Target column missing: {TARGET_COLUMN}"
        )

    y = encode_target(df[TARGET_COLUMN])

    X = validate_features(
        df.drop(columns=[TARGET_COLUMN])
    )

    return X, y


def dataset_summary(X, y):
    combined = X.assign(churn=y)

    return {
        "total_records": int(len(X)),
        "total_features": int(X.shape[1]),
        "numeric_features": len(NUMERIC_FEATURES),
        "categorical_features": len(CATEGORICAL_FEATURES),
        "missing_values": int(X.isna().sum().sum()),
        "identical_feature_target_rows": int(
            combined.duplicated().sum()
        ),
        "churned_customers": int((y == 1).sum()),
        "non_churned_customers": int((y == 0).sum()),
        "churn_rate": round(float(y.mean()), 6),
    }


if __name__ == "__main__":
    import json

    X, y = load_dataset()

    print(json.dumps(
        dataset_summary(X, y),
        indent=4
    ))

    print("DATASET VALIDATION SUCCESSFUL")
