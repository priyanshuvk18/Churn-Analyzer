from pathlib import Path
import hashlib
import json
import pandas as pd
import numpy as np

BASE_DIR = Path(__file__).resolve().parent

RAW_PATH = BASE_DIR / "data/raw/telco_customer_churn.csv"
OUTPUT_DIR = BASE_DIR / "data/processed"
OUTPUT_PATH = OUTPUT_DIR / "telco_churn_clean.csv"
REPORT_PATH = OUTPUT_DIR / "data_quality_report.json"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

COLUMN_MAP = {
    "SeniorCitizen": "seniorCitizen",
    "Partner": "partner",
    "Dependents": "dependents",
    "PhoneService": "phoneService",
    "MultipleLines": "multipleLines",
    "InternetService": "internetService",
    "OnlineSecurity": "onlineSecurity",
    "OnlineBackup": "onlineBackup",
    "DeviceProtection": "deviceProtection",
    "TechSupport": "techSupport",
    "StreamingTV": "streamingTV",
    "StreamingMovies": "streamingMovies",
    "Contract": "contract",
    "PaperlessBilling": "paperlessBilling",
    "PaymentMethod": "paymentMethod",
    "MonthlyCharges": "monthlyCharges",
    "TotalCharges": "totalCharges",
    "Churn": "churn"
}

EXPECTED_COLUMNS = [
    "customerID",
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
    "churn"
]


def clean_dataset():

    df = pd.read_csv(RAW_PATH, low_memory=False)

    original_rows = len(df)

    df = df.rename(columns=COLUMN_MAP)

    missing_columns = set(EXPECTED_COLUMNS) - set(df.columns)

    if missing_columns:
        raise ValueError(
            f"Missing columns: {missing_columns}"
        )

    df = df[EXPECTED_COLUMNS].copy()

    for col in df.select_dtypes(
        include=["object", "string"]
    ).columns:
        df[col] = df[col].str.strip()

    duplicates = int(df.duplicated().sum())

    df = df.drop_duplicates().copy()

    if df["customerID"].isna().any():
        raise ValueError("Missing customer IDs")

    if df["customerID"].eq("").any():
        raise ValueError("Blank customer IDs")

    if df["customerID"].duplicated().any():
        raise ValueError("Duplicate customer IDs detected")

    df["totalCharges"] = pd.to_numeric(
        df["totalCharges"],
        errors="coerce"
    )

    invalid_charges = int(
        df["totalCharges"].isna().sum()
    )

    zero_tenure_missing = (
        df["totalCharges"].isna()
        & df["tenure"].eq(0)
    )

    df.loc[
        zero_tenure_missing,
        "totalCharges"
    ] = 0.0

    if df["totalCharges"].isna().any():
        raise ValueError(
            "Unresolved TotalCharges values detected"
        )

    df["churn"] = df["churn"].map({
        "Yes": 1,
        "No": 0
    })

    if df["churn"].isna().any():
        raise ValueError("Invalid churn target values")

    df["churn"] = df["churn"].astype(int)

    numeric_columns = [
        "seniorCitizen",
        "tenure",
        "monthlyCharges",
        "totalCharges"
    ]

    for col in numeric_columns:

        df[col] = pd.to_numeric(
            df[col],
            errors="raise"
        )

        if not np.isfinite(df[col]).all():
            raise ValueError(
                f"Invalid numeric values in {col}"
            )

        if df[col].lt(0).any():
            raise ValueError(
                f"Negative values in {col}"
            )

    if not df["seniorCitizen"].isin([0, 1]).all():
        raise ValueError("Invalid seniorCitizen values")

    if not df["tenure"].mod(1).eq(0).all():
        raise ValueError("Invalid fractional tenure")

    if df.isna().any().any():
        raise ValueError("Missing values remain")

    for col in df.select_dtypes(
        include=["object", "string"]
    ).columns:
        if df[col].eq("").any():
            raise ValueError(f"Blank values in {col}")

    if set(df["churn"].unique()) != {0, 1}:
        raise ValueError("Both target classes required")

    df = df.drop(columns=["customerID"])

    df.to_csv(OUTPUT_PATH, index=False)

    report = {
        "dataset": "IBM Telco Customer Churn",
        "source_url": (
            "https://raw.githubusercontent.com/IBM/"
            "telco-customer-churn-on-icp4d/master/"
            "data/Telco-Customer-Churn.csv"
        ),
        "source_sha256": hashlib.sha256(
            RAW_PATH.read_bytes()
        ).hexdigest(),
        "original_rows": original_rows,
        "processed_rows": len(df),
        "columns": len(df.columns),
        "features": len(df.columns) - 1,
        "duplicates_removed": duplicates,
        "invalid_total_charges": invalid_charges,
        "zero_tenure_charges_fixed": int(
            zero_tenure_missing.sum()
        ),
        "missing_values": int(
            df.isna().sum().sum()
        ),
        "churned_customers": int(
            df["churn"].sum()
        ),
        "non_churned_customers": int(
            df["churn"].eq(0).sum()
        ),
        "churn_rate": float(
            df["churn"].mean()
        ),
        "feature_columns": [
            col for col in df.columns
            if col != "churn"
        ]
    }

    REPORT_PATH.write_text(
        json.dumps(report, indent=4),
        encoding="utf-8"
    )

    print(json.dumps(report, indent=4))
    print("\nDATA PREPROCESSING COMPLETE")
    print("Dataset:", OUTPUT_PATH)
    print("Report:", REPORT_PATH)


if __name__ == "__main__":
    clean_dataset()
