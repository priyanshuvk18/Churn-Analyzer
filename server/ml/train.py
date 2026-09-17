import pandas as pd
import sys
import json
import pickle
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from xgboost import XGBClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score

def train():
    try:
        data_path = sys.argv[1]
        model_output_path = sys.argv[2]
        algorithm = sys.argv[3]

        # Load data
        df = pd.read_csv(data_path)
        
        # Preprocessing
        # Drop columns that are not features
        drop_cols = ['id', 'created_at', 'prediction', 'prediction_probability', 'risk_level']
        df = df.drop(columns=[c for c in drop_cols if c in df.columns], errors='ignore')
        
        # Handle 'TotalCharges' - convert to numeric, coerce errors
        if 'total_charges' in df.columns:
             df['total_charges'] = pd.to_numeric(df['total_charges'], errors='coerce').fillna(0)
        
        # Fill missing
        df = df.fillna(0)
        
        # Encode categorical
        le_dict = {}
        for col in df.select_dtypes(include=['object']).columns:
            if col != 'churn': # Churn might be boolean or string
                le = LabelEncoder()
                df[col] = le.fit_transform(df[col].astype(str))
                le_dict[col] = le
        
        # Target
        if 'churn' not in df.columns:
             # Try to find churn column (case insensitive)
             churn_col = next((c for c in df.columns if c.lower() == 'churn'), None)
             if churn_col:
                 df.rename(columns={churn_col: 'churn'}, inplace=True)
             else:
                 print(json.dumps({"error": "Churn column not found"}))
                 sys.exit(1)

        # Convert churn to int
        y = df['churn'].apply(lambda x: 1 if str(x).lower() in ['yes', 'true', '1'] else 0)
        X = df.drop('churn', axis=1)
        
        # Split
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
        
        # Model
        if algorithm == 'LogisticRegression':
            model = LogisticRegression(max_iter=1000)
        elif algorithm == 'XGBoost':
            model = XGBClassifier(use_label_encoder=False, eval_metric='logloss')
        else:
            model = RandomForestClassifier(n_estimators=100)
            
        model.fit(X_train, y_train)
        
        # Evaluate
        y_pred = model.predict(X_test)
        
        metrics = {
            "accuracy": accuracy_score(y_test, y_pred),
            "precision": precision_score(y_test, y_pred, zero_division=0),
            "recall": recall_score(y_test, y_pred, zero_division=0),
            "f1Score": f1_score(y_test, y_pred, zero_division=0),
            "features": list(X.columns)
        }
        
        # Save model and encoders
        with open(model_output_path, 'wb') as f:
            pickle.dump({'model': model, 'encoders': le_dict, 'columns': list(X.columns)}, f)
            
        print(json.dumps(metrics))

    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    train()
