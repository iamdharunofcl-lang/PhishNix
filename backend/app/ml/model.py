"""
============================================================
PhishNix Backend - ML Model Wrapper
============================================================
Loads the trained Random Forest model and provides a clean
prediction interface. Handles model loading, feature scaling,
and score calculation.
"""

import os
import numpy as np
import joblib

from app.ml.feature_extractor import FEATURE_COLUMNS


class PhishingModel:
    """
    Wrapper for the trained phishing detection ML model.
    Provides prediction and scoring methods.
    """

    _instance = None  # Singleton instance

    def __init__(self, model_path=None, scaler_path=None):
        """
        Initialize the model wrapper.

        Args:
            model_path (str, optional): Path to saved model file
            scaler_path (str, optional): Path to saved scaler file
        """
        self.model = None
        self.scaler = None
        self.is_loaded = False

        # Default paths
        if model_path is None:
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
            model_path = os.path.join(base_dir, "ml_models", "phishing_model.joblib")
        if scaler_path is None:
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
            scaler_path = os.path.join(base_dir, "ml_models", "scaler.joblib")

        self.model_path = model_path
        self.scaler_path = scaler_path

        self._load_model()

    @classmethod
    def get_instance(cls, model_path=None, scaler_path=None):
        """
        Get or create the singleton model instance.
        Ensures the model is loaded only once in memory.
        """
        if cls._instance is None or not cls._instance.is_loaded:
            cls._instance = cls(model_path, scaler_path)
        return cls._instance

    def _load_model(self):
        """Load the trained model and scaler from disk."""
        try:
            if os.path.exists(self.model_path) and os.path.exists(self.scaler_path):
                self.model = joblib.load(self.model_path)
                self.scaler = joblib.load(self.scaler_path)
                self.is_loaded = True
                print(f"✅ ML Model loaded from {self.model_path}")
            else:
                print(f"⚠️  ML Model not found at {self.model_path}")
                print("   Run 'python -m app.ml.train_model' to train the model first")
                self.is_loaded = False
        except Exception as e:
            print(f"❌ Error loading ML model: {e}")
            self.is_loaded = False

    def predict(self, features_dict):
        """
        Predict phishing probability for extracted URL features.

        Args:
            features_dict (dict): Dictionary of 15 URL features

        Returns:
            dict: {
                score (int): Risk score 0-100,
                status (str): 'safe', 'suspicious', or 'phishing',
                confidence (float): Model confidence 0.0-1.0,
                prediction (int): 0=legitimate, 1=phishing
            }
        """
        if not self.is_loaded:
            # Fallback: use rule-based scoring if model isn't loaded
            return self._rule_based_prediction(features_dict)

        try:
            # Convert features dict to array in correct column order
            feature_array = np.array(
                [features_dict.get(col, 0) for col in FEATURE_COLUMNS]
            ).reshape(1, -1)

            # Scale features
            feature_scaled = self.scaler.transform(feature_array)

            # Get prediction and probability
            prediction = int(self.model.predict(feature_scaled)[0])
            probabilities = self.model.predict_proba(feature_scaled)[0]

            # phishing_prob is probability of class 1 (phishing)
            phishing_prob = float(probabilities[1])

            # Convert probability to 0-100 score
            score = int(round(phishing_prob * 100))

            # Determine status based on score thresholds
            if score <= 30:
                status = "safe"
            elif score <= 60:
                status = "suspicious"
            else:
                status = "phishing"

            # Confidence is the max probability (how certain the model is)
            confidence = float(max(probabilities))

            return {
                "score": score,
                "status": status,
                "confidence": round(confidence, 4),
                "prediction": prediction
            }

        except Exception as e:
            print(f"❌ Prediction error: {e}")
            return self._rule_based_prediction(features_dict)

    def _rule_based_prediction(self, features):
        """
        Fallback rule-based scoring when ML model is unavailable.
        Uses weighted feature analysis to estimate phishing risk.

        Args:
            features (dict): Extracted URL features

        Returns:
            dict: Prediction result matching ML output format
        """
        score = 0
        max_score = 100

        # Weighted feature scoring
        weights = {
            "has_ip": 15,
            "has_https": -10,  # HTTPS reduces score
            "is_free_domain": 12,
            "is_shortened": 10,
            "has_at_symbol": 12,
            "double_slash_redirect": 8,
            "has_number_replacement": 15,
        }

        # Binary features
        for feature, weight in weights.items():
            if feature == "has_https":
                # No HTTPS adds to score
                if features.get(feature, 0) == 0:
                    score += abs(weight)
            else:
                score += features.get(feature, 0) * weight

        # Continuous features (normalized contributions)
        url_length = features.get("url_length", 0)
        if url_length > 100:
            score += min((url_length - 100) / 10, 10)
        elif url_length > 75:
            score += 5

        num_dots = features.get("num_dots", 0)
        if num_dots > 4:
            score += min((num_dots - 4) * 3, 12)

        num_subdomains = features.get("num_subdomains", 0)
        if num_subdomains >= 3:
            score += 12
        elif num_subdomains >= 2:
            score += 6

        suspicious_keywords = features.get("suspicious_keywords", 0)
        score += min(suspicious_keywords * 5, 15)

        domain_age = features.get("domain_age_days", 365)
        if domain_age < 30:
            score += 15
        elif domain_age < 90:
            score += 8
        elif domain_age < 180:
            score += 3

        special_chars = features.get("special_char_count", 0)
        if special_chars > 3:
            score += min(special_chars * 2, 8)

        url_depth = features.get("url_depth", 0)
        if url_depth > 4:
            score += 5

        has_hyphen = features.get("has_hyphen", 0)
        if has_hyphen and num_subdomains >= 1:
            score += 5

        # Clamp score to 0-100
        score = max(0, min(int(round(score)), max_score))

        # Determine status
        if score <= 30:
            status = "safe"
        elif score <= 60:
            status = "suspicious"
        else:
            status = "phishing"

        # Confidence is lower for rule-based (indicating less certainty)
        confidence = 0.75 if score < 20 or score > 80 else 0.55

        return {
            "score": score,
            "status": status,
            "confidence": confidence,
            "prediction": 1 if score > 50 else 0
        }

    def get_model_info(self):
        """
        Get information about the loaded model.

        Returns:
            dict: Model metadata
        """
        if not self.is_loaded:
            return {
                "loaded": False,
                "type": "rule_based_fallback",
                "message": "ML model not trained. Using rule-based scoring."
            }

        return {
            "loaded": True,
            "type": "RandomForest",
            "n_estimators": self.model.n_estimators,
            "max_depth": self.model.max_depth,
            "n_features": self.model.n_features_in_,
            "feature_names": FEATURE_COLUMNS,
            "model_path": self.model_path
        }
