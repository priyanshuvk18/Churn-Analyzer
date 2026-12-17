def suggest_parameters(trial, model_name):

    if model_name == "logistic_regression":

        return {
            "C": trial.suggest_float(
                "C", 1e-3, 100.0, log=True
            ),
            "class_weight": trial.suggest_categorical(
                "class_weight", [None, "balanced"]
            ),
        }

    if model_name == "random_forest":

        return {
            "n_estimators": trial.suggest_int(
                "n_estimators", 100, 400, step=50
            ),
            "max_depth": trial.suggest_int(
                "max_depth", 4, 20
            ),
            "min_samples_split": trial.suggest_int(
                "min_samples_split", 2, 20
            ),
            "min_samples_leaf": trial.suggest_int(
                "min_samples_leaf", 1, 10
            ),
            "max_features": trial.suggest_categorical(
                "max_features", ["sqrt", "log2", 0.5]
            ),
            "class_weight": trial.suggest_categorical(
                "class_weight",
                [None, "balanced", "balanced_subsample"]
            ),
        }

    if model_name == "xgboost":

        return {
            "n_estimators": trial.suggest_int(
                "n_estimators", 100, 400, step=50
            ),
            "max_depth": trial.suggest_int(
                "max_depth", 2, 7
            ),
            "learning_rate": trial.suggest_float(
                "learning_rate", 0.01, 0.2, log=True
            ),
            "subsample": trial.suggest_float(
                "subsample", 0.6, 1.0
            ),
            "colsample_bytree": trial.suggest_float(
                "colsample_bytree", 0.6, 1.0
            ),
            "min_child_weight": trial.suggest_int(
                "min_child_weight", 1, 10
            ),
            "reg_alpha": trial.suggest_float(
                "reg_alpha", 1e-5, 10.0, log=True
            ),
            "reg_lambda": trial.suggest_float(
                "reg_lambda", 1e-3, 10.0, log=True
            ),
            "scale_pos_weight": trial.suggest_float(
                "scale_pos_weight", 1.0, 3.0
            ),
        }

    if model_name == "lightgbm":

        max_depth = trial.suggest_int(
            "max_depth", 3, 8
        )

        return {
            "n_estimators": trial.suggest_int(
                "n_estimators", 100, 400, step=50
            ),
            "max_depth": max_depth,
            "num_leaves": trial.suggest_int(
                "num_leaves", 7, 2 ** max_depth
            ),
            "learning_rate": trial.suggest_float(
                "learning_rate", 0.01, 0.2, log=True
            ),
            "min_child_samples": trial.suggest_int(
                "min_child_samples", 10, 80
            ),
            "subsample": trial.suggest_float(
                "subsample", 0.6, 1.0
            ),
            "subsample_freq": 1,
            "colsample_bytree": trial.suggest_float(
                "colsample_bytree", 0.6, 1.0
            ),
            "reg_alpha": trial.suggest_float(
                "reg_alpha", 1e-5, 10.0, log=True
            ),
            "reg_lambda": trial.suggest_float(
                "reg_lambda", 1e-3, 10.0, log=True
            ),
        }

    if model_name == "catboost":

        return {
            "iterations": trial.suggest_int(
                "iterations", 100, 400, step=50
            ),
            "depth": trial.suggest_int(
                "depth", 3, 8
            ),
            "learning_rate": trial.suggest_float(
                "learning_rate", 0.01, 0.2, log=True
            ),
            "l2_leaf_reg": trial.suggest_float(
                "l2_leaf_reg", 1.0, 20.0, log=True
            ),
            "random_strength": trial.suggest_float(
                "random_strength", 0.0, 5.0
            ),
        }

    raise ValueError(
        f"No search space for model: {model_name}"
    )


if __name__ == "__main__":

    import optuna

    from .model_factory import (
        create_pipeline,
        get_supported_models,
    )

    optuna.logging.set_verbosity(
        optuna.logging.WARNING
    )

    for model_name in get_supported_models():

        if model_name == "dummy":
            continue

        trial = optuna.trial.FixedTrial({})

        study = optuna.create_study(
            direction="maximize"
        )

        trial = study.ask()

        parameters = suggest_parameters(
            trial, model_name
        )

        pipeline = create_pipeline(
            model_name, **parameters
        )

        assert "model" in pipeline.named_steps
        assert "preprocessor" in pipeline.named_steps

        print(f"\n[PASS] {model_name}")

        for key, value in parameters.items():
            print(f"  {key}: {value}")

        study.tell(trial, 0.0)

    print("\nALL 5 SEARCH SPACES VERIFIED")
    print("HYPERPARAMETER SEARCH SPACE SUCCESSFUL")
