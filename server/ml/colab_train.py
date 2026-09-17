# ==============================
# 1️⃣ Import Libraries
# ==============================

import pandas as pd
import numpy as np
try:
    from google.colab import files
    IN_COLAB = True
except ImportError:
    IN_COLAB = False

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

import joblib
import os
import sys

# ==============================
# Helper for Local vs Colab
# ==============================
def get_csv_file():
    if IN_COLAB:
        print("Upload your CSV file:")
        uploaded = files.upload()
        if uploaded:
            filename = list(uploaded.keys())[0]
            return filename
        else:
            raise Exception("No file uploaded.")
    else:
        # Check if file was provided via command line argument
        if len(sys.argv) > 1:
            filepath = sys.argv[1]
            if os.path.exists(filepath):
                return filepath
        
        # Default local fallback
        default_path = os.path.join(os.path.dirname(__file__), 'data', 'training_data.csv')
        if os.path.exists(default_path):
            print(f"Using local file: {default_path}")
            return default_path
            
        print("Please provide a filepath as an argument: python colab_train.py <path_to_csv>")
        sys.exit(1)


# ==============================
# 2️⃣ Upload CSV File
# ==============================

try:
    filename = get_csv_file()
    data = pd.read_csv(filename)
    print("File loaded successfully.\n")
except Exception as e:
    print(f"Error loading file: {e}")
    sys.exit(1)


# ==============================
# 3️⃣ Check Data
# ==============================

print("First 5 rows:")
print(data.head())

print("\nColumns:")
print(data.columns)


# ==============================
# 4️⃣ Basic Preprocessing
# ==============================

# Fill missing values
data.fillna(0, inplace=True)

# Encode categorical columns
label_encoder = LabelEncoder()

for column in data.columns:
    if data[column].dtype == 'object':
        data[column] = label_encoder.fit_transform(data[column].astype(str))


# ==============================
# 5️⃣ Define Features & Target
# ==============================

# Automatically detect churn column if 'Target' isn't explicitly named
target_col = "Target"
if target_col not in data.columns:
    if "churn" in data.columns:
        target_col = "churn"
    elif "Churn" in data.columns:
        target_col = "Churn"
    else:
        raise Exception("Column 'Target' or 'churn' not found. Check your dataset.")

X = data.drop(target_col, axis=1)
y = data[target_col]


# ==============================
# 6️⃣ Split Data
# ==============================

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

print("\nData split completed.")


# ==============================
# 7️⃣ Train Model
# ==============================

model = RandomForestClassifier(random_state=42)

model.fit(X_train, y_train)

print("Model trained successfully.\n")


# ==============================
# 8️⃣ Make Predictions
# ==============================

y_pred = model.predict(X_test)


# ==============================
# 9️⃣ Evaluate Model
# ==============================

accuracy = accuracy_score(y_test, y_pred)

print("Accuracy:", accuracy)
print("\nClassification Report:\n")
print(classification_report(y_test, y_pred))

print("Confusion Matrix:\n")
print(confusion_matrix(y_test, y_pred))


# ==============================
# 🔟 Feature Importance
# ==============================

feature_importance = pd.DataFrame({
    'Feature': X.columns,
    'Importance': model.feature_importances_
}).sort_values(by='Importance', ascending=False)

print("\nFeature Importance:\n")
print(feature_importance)


# ==============================
# 1️⃣1️⃣ Save Model
# ==============================

output_model_path = os.path.join(os.path.dirname(__file__), "trained_model.pkl")
joblib.dump(model, output_model_path)

print(f"\nModel saved as {output_model_path}")
