import os
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score

MODEL_PATH = os.getenv('MODEL_PATH', 'model.joblib')

FEATURE_ORDER = [
    'profile_completeness',
    'active_products_count',
    'order_completion_rate',
    'return_rate',
    'avg_rating',
    'avg_response_time',
    'account_age_days',
]


def _synthetic_dataset():
    """
    Build a small, explainable dataset to bootstrap the model until real historical data is plugged in.
    """
    rows = [
        # High quality / low risk
        [90, 10, 0.95, 0.02, 4.8, 6, 730, 1],
        [85, 6, 0.9, 0.03, 4.6, 8, 400, 1],
        [80, 5, 0.92, 0.01, 4.7, 5, 365, 1],
        [75, 4, 0.88, 0.04, 4.5, 10, 500, 1],
        # Medium quality
        [70, 3, 0.8, 0.05, 4.2, 14, 300, 0],
        [65, 2, 0.75, 0.06, 4.0, 20, 180, 0],
        [60, 2, 0.7, 0.08, 3.8, 24, 150, 0],
        # Low quality / high risk
        [55, 1, 0.6, 0.15, 3.5, 36, 120, 0],
        [40, 0, 0.4, 0.2, 3.0, 48, 60, 0],
        [30, 0, 0.3, 0.3, 2.5, 60, 45, 0],
    ]
    data = np.array(rows)
    X = data[:, :-1]
    y = data[:, -1]
    return X, y


def train_or_load(model_path: str = MODEL_PATH):
    if os.path.exists(model_path):
        return joblib.load(model_path)

    X, y = _synthetic_dataset()
    X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)
    model = RandomForestClassifier(
        n_estimators=120,
        max_depth=6,
        random_state=42,
        class_weight='balanced',
    )
    model.fit(X_train, y_train)
    # Keep simple validation for transparency
    try:
        auc = roc_auc_score(y_val, model.predict_proba(X_val)[:, 1])
        print(f'[train] validation AUC: {auc:.3f}')
    except Exception:
        pass
    joblib.dump(model, model_path)
    return model


def predict_scores(model, payload: dict):
    features = [float(payload.get(key, 0) or 0) for key in FEATURE_ORDER]
    prob_good = model.predict_proba([features])[0][1]
    trust_score = max(0, min(100, round(prob_good * 100)))
    risk = 'low' if trust_score >= 71 else 'medium' if trust_score >= 41 else 'high'
    return {
        'trust_score': trust_score,
        'seller_quality_score': round(prob_good, 3),
        'risk': risk,
    }


