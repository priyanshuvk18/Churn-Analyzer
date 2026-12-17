from pathlib import Path

# Project directories
ML_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = ML_DIR / "data"
PROCESSED_DIR = DATA_DIR / "processed"
ARTIFACTS_DIR = ML_DIR / "artifacts"
REPORTS_DIR = ML_DIR / "reports"

# Dataset configuration
DATASET_PATH = PROCESSED_DIR / "telco_churn_clean.csv"
TARGET_COLUMN = "churn"

# Reproducibility
RANDOM_STATE = 42

# Dataset splitting
TRAIN_SIZE = 0.70
VALIDATION_SIZE = 0.15
TEST_SIZE = 0.15

# Cross-validation
CV_FOLDS = 5
N_JOBS = 2

# Model selection
PRIMARY_METRIC = "average_precision"
DEFAULT_THRESHOLD = 0.50

# Pipeline version
PIPELINE_VERSION = "2.0.0"

# Supported models
SUPPORTED_MODELS = (
    "dummy",
    "logistic_regression",
    "random_forest",
    "xgboost",
    "lightgbm",
    "catboost",
)


def ensure_directories():
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
