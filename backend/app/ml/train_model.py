"""
============================================================
PhishNix Backend - ML Model Training Script
============================================================
Generates a synthetic phishing URL dataset, trains a Random
Forest classifier, evaluates performance, and saves the
model artifacts (model + scaler) using Joblib.

Usage:
    python -m app.ml.train_model

The synthetic dataset simulates realistic feature distributions
for both legitimate and phishing URLs. For production, replace
with a real dataset (e.g., PhishTank + Alexa Top Sites).
"""

import os
import sys
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, classification_report, confusion_matrix
)
import joblib

# Import from the canonical source
try:
    from app.ml.feature_extractor import FEATURE_COLUMNS
except ImportError:
    # Fallback when running as standalone script
    FEATURE_COLUMNS = [
        "url_length", "has_ip", "num_dots", "has_at_symbol",
        "has_hyphen", "has_https", "url_depth", "num_subdomains",
        "is_shortened", "special_char_count", "suspicious_keywords",
        "is_free_domain", "double_slash_redirect", "domain_age_days",
        "has_number_replacement"
    ]


def generate_synthetic_dataset(n_samples=5000, phishing_ratio=0.4):
    """
    Generate a synthetic dataset with realistic feature distributions
    for both legitimate (0) and phishing (1) URLs.

    Args:
        n_samples (int): Total number of samples to generate
        phishing_ratio (float): Fraction of phishing samples

    Returns:
        pd.DataFrame: Dataset with features and 'label' column
    """
    np.random.seed(42)

    n_phishing = int(n_samples * phishing_ratio)
    n_legitimate = n_samples - n_phishing

    data = []

    # ── Generate Legitimate URL features ───────────────────
    for _ in range(n_legitimate):
        url_length = int(np.random.normal(45, 15))
        url_length = max(15, min(url_length, 120))

        features = {
            "url_length": url_length,
            "has_ip": np.random.choice([0, 1], p=[0.98, 0.02]),
            "num_dots": int(np.random.choice([2, 3, 4], p=[0.5, 0.35, 0.15])),
            "has_at_symbol": np.random.choice([0, 1], p=[0.99, 0.01]),
            "has_hyphen": np.random.choice([0, 1], p=[0.75, 0.25]),
            "has_https": np.random.choice([0, 1], p=[0.1, 0.9]),
            "url_depth": int(np.random.choice([0, 1, 2, 3], p=[0.15, 0.4, 0.3, 0.15])),
            "num_subdomains": int(np.random.choice([0, 1], p=[0.6, 0.4])),
            "is_shortened": np.random.choice([0, 1], p=[0.97, 0.03]),
            "special_char_count": int(np.random.poisson(0.5)),
            "suspicious_keywords": int(np.random.choice([0, 1], p=[0.8, 0.2])),
            "is_free_domain": np.random.choice([0, 1], p=[0.97, 0.03]),
            "double_slash_redirect": np.random.choice([0, 1], p=[0.98, 0.02]),
            "domain_age_days": int(np.random.exponential(2000)) + 180,
            "has_number_replacement": np.random.choice([0, 1], p=[0.98, 0.02]),
            "label": 0
        }

        # Cap domain age at reasonable max
        features["domain_age_days"] = min(features["domain_age_days"], 12000)
        features["special_char_count"] = min(features["special_char_count"], 5)

        data.append(features)

    # ── Generate Phishing URL features ─────────────────────
    for _ in range(n_phishing):
        url_length = int(np.random.normal(75, 25))
        url_length = max(25, min(url_length, 250))

        features = {
            "url_length": url_length,
            "has_ip": np.random.choice([0, 1], p=[0.75, 0.25]),
            "num_dots": int(np.random.choice([3, 4, 5, 6, 7], p=[0.2, 0.3, 0.25, 0.15, 0.1])),
            "has_at_symbol": np.random.choice([0, 1], p=[0.85, 0.15]),
            "has_hyphen": np.random.choice([0, 1], p=[0.35, 0.65]),
            "has_https": np.random.choice([0, 1], p=[0.55, 0.45]),
            "url_depth": int(np.random.choice([1, 2, 3, 4, 5], p=[0.15, 0.25, 0.3, 0.2, 0.1])),
            "num_subdomains": int(np.random.choice([0, 1, 2, 3, 4], p=[0.1, 0.25, 0.3, 0.25, 0.1])),
            "is_shortened": np.random.choice([0, 1], p=[0.8, 0.2]),
            "special_char_count": int(np.random.poisson(2.5)),
            "suspicious_keywords": int(np.random.choice([1, 2, 3, 4], p=[0.3, 0.35, 0.25, 0.1])),
            "is_free_domain": np.random.choice([0, 1], p=[0.5, 0.5]),
            "double_slash_redirect": np.random.choice([0, 1], p=[0.8, 0.2]),
            "domain_age_days": int(np.random.exponential(30)) + 1,
            "has_number_replacement": np.random.choice([0, 1], p=[0.6, 0.4]),
            "label": 1
        }

        # Cap values
        features["domain_age_days"] = min(features["domain_age_days"], 500)
        features["special_char_count"] = min(features["special_char_count"], 15)

        data.append(features)

    df = pd.DataFrame(data)

    # Shuffle the dataset
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)

    return df


def train_model(dataset=None, save_dir=None):
    """
    Train a Random Forest classifier on phishing URL features.

    Args:
        dataset (pd.DataFrame, optional): Pre-loaded dataset.
            If None, generates synthetic data.
        save_dir (str, optional): Directory to save model artifacts.

    Returns:
        dict: Training results with metrics
    """
    # Determine save directory
    if save_dir is None:
        save_dir = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
            "ml_models"
        )
    os.makedirs(save_dir, exist_ok=True)

    print("=" * 60)
    print("  PhishNix ML Model Training Pipeline")
    print("=" * 60)

    # ── Step 1: Load or Generate Dataset ───────────────────
    if dataset is None:
        print("\n📊 Generating synthetic dataset (5000 samples)...")
        dataset = generate_synthetic_dataset(n_samples=5000, phishing_ratio=0.4)

        # Save dataset for reference
        data_dir = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
            "data"
        )
        os.makedirs(data_dir, exist_ok=True)
        dataset.to_csv(os.path.join(data_dir, "phishing_dataset.csv"), index=False)
        print(f"   Dataset saved to data/phishing_dataset.csv")

    print(f"   Total samples: {len(dataset)}")
    print(f"   Legitimate: {len(dataset[dataset['label'] == 0])}")
    print(f"   Phishing: {len(dataset[dataset['label'] == 1])}")

    # ── Step 2: Prepare Features and Labels ────────────────
    X = dataset[FEATURE_COLUMNS].values
    y = dataset["label"].values

    # Split into train (80%) and test (20%) sets
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print(f"\n🔄 Train/Test Split:")
    print(f"   Training: {len(X_train)} samples")
    print(f"   Testing:  {len(X_test)} samples")

    # ── Step 3: Scale Features ─────────────────────────────
    print("\n⚙️  Scaling features with StandardScaler...")
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # ── Step 4: Train Random Forest ────────────────────────
    print("\n🌳 Training Random Forest Classifier...")
    print("   n_estimators=100, max_depth=15, min_samples_split=5")

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=15,
        min_samples_split=5,
        min_samples_leaf=2,
        max_features="sqrt",
        bootstrap=True,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    )

    model.fit(X_train_scaled, y_train)
    print("   ✅ Training complete!")

    # ── Step 5: Evaluate Model ─────────────────────────────
    print("\n📈 Model Evaluation:")
    y_pred = model.predict(X_test_scaled)
    y_prob = model.predict_proba(X_test_scaled)

    accuracy = accuracy_score(y_test, y_pred)
    precision = precision_score(y_test, y_pred)
    recall = recall_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred)

    print(f"   Accuracy:  {accuracy:.4f}")
    print(f"   Precision: {precision:.4f}")
    print(f"   Recall:    {recall:.4f}")
    print(f"   F1 Score:  {f1:.4f}")

    print(f"\n📊 Classification Report:")
    print(classification_report(y_test, y_pred,
                                target_names=["Legitimate", "Phishing"]))

    print(f"📊 Confusion Matrix:")
    cm = confusion_matrix(y_test, y_pred)
    print(f"   TN={cm[0][0]}  FP={cm[0][1]}")
    print(f"   FN={cm[1][0]}  TP={cm[1][1]}")

    # ── Step 6: Feature Importance ─────────────────────────
    print(f"\n🔍 Feature Importance (Top 10):")
    importances = model.feature_importances_
    feature_importance = sorted(
        zip(FEATURE_COLUMNS, importances),
        key=lambda x: x[1],
        reverse=True
    )
    for i, (feature, importance) in enumerate(feature_importance[:10]):
        bar = "█" * int(importance * 50)
        print(f"   {i+1:2d}. {feature:25s} {importance:.4f} {bar}")

    # ── Step 7: Save Model Artifacts ───────────────────────
    model_path = os.path.join(save_dir, "phishing_model.joblib")
    scaler_path = os.path.join(save_dir, "scaler.joblib")

    joblib.dump(model, model_path)
    joblib.dump(scaler, scaler_path)

    print(f"\n💾 Model saved to: {model_path}")
    print(f"   Scaler saved to: {scaler_path}")
    print("=" * 60)

    return {
        "accuracy": accuracy,
        "precision": precision,
        "recall": recall,
        "f1_score": f1,
        "feature_importance": dict(feature_importance),
        "model_path": model_path,
        "scaler_path": scaler_path,
        "train_size": len(X_train),
        "test_size": len(X_test)
    }


if __name__ == "__main__":
    """Run training when executed directly."""
    # Add project root to path for imports
    project_root = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
    if project_root not in sys.path:
        sys.path.insert(0, project_root)

    results = train_model()
    print(f"\n✅ Training complete! Accuracy: {results['accuracy']:.2%}")
