from sklearn.model_selection import train_test_split

from .config import (
    TRAIN_SIZE,
    VALIDATION_SIZE,
    TEST_SIZE,
    RANDOM_STATE,
)


def split_dataset(X, y):
    if abs(
        TRAIN_SIZE + VALIDATION_SIZE + TEST_SIZE - 1.0
    ) > 1e-9:
        raise ValueError("Split ratios must sum to 1")

    X_train, X_temp, y_train, y_temp = train_test_split(
        X,
        y,
        test_size=VALIDATION_SIZE + TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=y,
    )

    relative_test_size = (
        TEST_SIZE / (VALIDATION_SIZE + TEST_SIZE)
    )

    X_val, X_test, y_val, y_test = train_test_split(
        X_temp,
        y_temp,
        test_size=relative_test_size,
        random_state=RANDOM_STATE,
        stratify=y_temp,
    )

    return {
        "train": (X_train, y_train),
        "validation": (X_val, y_val),
        "test": (X_test, y_test),
    }


def split_summary(splits):
    summary = {}

    for name, (X, y) in splits.items():
        summary[name] = {
            "records": int(len(X)),
            "churned": int((y == 1).sum()),
            "non_churned": int((y == 0).sum()),
            "churn_rate": round(float(y.mean()), 6),
        }

    return summary


if __name__ == "__main__":
    import json
    from .data_loader import load_dataset

    X, y = load_dataset()

    splits = split_dataset(X, y)

    train_ids = set(splits["train"][0].index)
    val_ids = set(splits["validation"][0].index)
    test_ids = set(splits["test"][0].index)

    assert train_ids.isdisjoint(val_ids)
    assert train_ids.isdisjoint(test_ids)
    assert val_ids.isdisjoint(test_ids)

    assert len(
        train_ids | val_ids | test_ids
    ) == len(X)

    print(json.dumps(
        split_summary(splits),
        indent=4
    ))

    print("NO ROW INDEX OVERLAP")
    print("STRATIFIED SPLITTING SUCCESSFUL")
