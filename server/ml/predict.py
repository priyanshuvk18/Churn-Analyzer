import sys
import json
import pickle
import pandas as pd
import numpy as np

def predict():
    """
    Main prediction logic executed locally by the Node.js backend.
    Takes the path to the trained ML model bundle and a JSON string of customer attributes,
    formats them to match the training data layout, evaluates the probability of churn,
    and returns a JSON-formatted string natively to stdout.
    """
    try:
        # sys.argv[1] represents the path to the .pkl model bundle
        model_path = sys.argv[1]
        
        # sys.argv[2] is the JSON payload containing user data sent from the Express API
        input_json = sys.argv[2]
        
        # Load model bundle
        with open(model_path, 'rb') as f:
            bundle = pickle.load(f)
            model = bundle['model']
            le_dict = bundle.get('encoders', {})
            feature_cols = bundle.get('columns', [])
            
        # Parse input
        input_data = json.loads(input_json)
        df = pd.DataFrame([input_data])
        
        # Preprocess input to match training features
        # 1. Ensure all expected columns exist (fill 0 if missing)
        for col in feature_cols:
            if col not in df.columns:
                df[col] = 0
                
        # 2. Encode categorical
        for col, le in le_dict.items():
            if col in df.columns:
                # Handle unseen labels by assigning a default (e.g. 0) or mode
                # Simple approach: convert to string, map. If not found, use 0.
                df[col] = df[col].astype(str).apply(lambda x: le.transform([x])[0] if x in le.classes_ else 0)
                
        # 3. Select only feature columns in correct order, mimicking exact training schema
        X = df[feature_cols]
        
        # 4. Predict probability using Random Forest predict_proba mechanism:
        # [0][1] extracts the confidence probability of the "1" class (which signifies Churn)
        prediction_prob = model.predict_proba(X)[0][1] # Probability of class 1 (Churn)
        
        # 5. Convert probability to boolean flag threshold
        prediction = bool(prediction_prob > 0.5)
        
        risk_level = "Low"
        if prediction_prob > 0.7:
            risk_level = "High"
        elif prediction_prob > 0.4:
            risk_level = "Medium"
            
        # Feature Importance (Simple approximation using coefficients or feature_importances_)
        impacts = []
        if hasattr(model, 'feature_importances_'):
            importances = model.feature_importances_
            indices = np.argsort(importances)[::-1]
            top_indices = indices[:3]
            for idx in top_indices:
                impacts.append({
                    "feature": feature_cols[idx],
                    "impact": float(importances[idx]),
                    "value": str(input_data.get(feature_cols[idx], ''))
                })
        elif hasattr(model, 'coef_'):
            # Logistic Regression
            coeffs = model.coef_[0]
            indices = np.argsort(np.abs(coeffs))[::-1]
            top_indices = indices[:3]
            for idx in top_indices:
                impacts.append({
                    "feature": feature_cols[idx],
                    "impact": float(abs(coeffs[idx])),
                    "value": str(input_data.get(feature_cols[idx], ''))
                })

        result = {
            "prediction": prediction,
            "probability": float(prediction_prob),
            "riskLevel": risk_level,
            "explanation": impacts
        }
        
        print(json.dumps(result))

    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    predict()
