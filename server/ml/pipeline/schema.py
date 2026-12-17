import re

# Canonical feature names
NUMERIC_FEATURES = [
    "seniorCitizen",
    "tenure",
    "monthlyCharges",
    "totalCharges",
]

CATEGORICAL_FEATURES = [
    "gender",
    "partner",
    "dependents",
    "phoneService",
    "multipleLines",
    "internetService",
    "onlineSecurity",
    "onlineBackup",
    "deviceProtection",
    "techSupport",
    "streamingTV",
    "streamingMovies",
    "contract",
    "paperlessBilling",
    "paymentMethod",
]

FEATURE_COLUMNS = [
    "gender",
    "seniorCitizen",
    "partner",
    "dependents",
    "tenure",
    "phoneService",
    "multipleLines",
    "internetService",
    "onlineSecurity",
    "onlineBackup",
    "deviceProtection",
    "techSupport",
    "streamingTV",
    "streamingMovies",
    "contract",
    "paperlessBilling",
    "paymentMethod",
    "monthlyCharges",
    "totalCharges",
]

TARGET_COLUMN = "churn"

NUMERIC_RANGES = {
    "seniorCitizen": (0, 1),
    "tenure": (0, None),
    "monthlyCharges": (0, None),
    "totalCharges": (0, None),
}

CATEGORICAL_VALUES = {
    "gender": ("Male", "Female"),
    "partner": ("Yes", "No"),
    "dependents": ("Yes", "No"),
    "phoneService": ("Yes", "No"),
    "multipleLines": ("Yes", "No", "No phone service"),
    "internetService": ("DSL", "Fiber optic", "No"),
    "onlineSecurity": ("Yes", "No", "No internet service"),
    "onlineBackup": ("Yes", "No", "No internet service"),
    "deviceProtection": ("Yes", "No", "No internet service"),
    "techSupport": ("Yes", "No", "No internet service"),
    "streamingTV": ("Yes", "No", "No internet service"),
    "streamingMovies": ("Yes", "No", "No internet service"),
    "contract": (
        "Month-to-month",
        "One year",
        "Two year",
    ),
    "paperlessBilling": ("Yes", "No"),
    "paymentMethod": (
        "Electronic check",
        "Mailed check",
        "Bank transfer (automatic)",
        "Credit card (automatic)",
    ),
}


def normalize_key(value):
    return re.sub(r"[^a-z0-9]", "", str(value).lower())


COLUMN_ALIASES = {
    normalize_key(column): column
    for column in FEATURE_COLUMNS + [TARGET_COLUMN]
}

COLUMN_ALIASES["target"] = TARGET_COLUMN


def normalize_column_name(column):
    key = normalize_key(column)
    return COLUMN_ALIASES.get(key, column)


EXCLUDED_COLUMNS = {
    "id",
    "customerid",
    "createdat",
    "updatedat",
    "prediction",
    "predictionprobability",
    "risklevel",
}


def is_excluded_column(column):
    return normalize_key(column) in EXCLUDED_COLUMNS


TARGET_MAPPING = {
    "yes": 1,
    "true": 1,
    "1": 1,
    "1.0": 1,
    "no": 0,
    "false": 0,
    "0": 0,
    "0.0": 0,
}
