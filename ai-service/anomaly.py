import numpy as np
from sklearn.ensemble import IsolationForest

FEATURE_ORDER = [
    'completion_rate',
    'cancellation_rate',
    'return_rate',
    'avg_rating',
    'avg_response_time',
    'order_velocity_7d',
]


def synthetic_anomaly_dataset():
    # Normal behavior rows (label 1), anomalies (label -1)
    normals = [
        [0.9, 0.05, 0.02, 4.7, 8, 2.5],
        [0.85, 0.08, 0.03, 4.5, 10, 2.0],
        [0.8, 0.1, 0.05, 4.3, 12, 1.5],
        [0.75, 0.12, 0.06, 4.0, 16, 1.2],
        [0.7, 0.15, 0.08, 3.8, 20, 1.0],
    ]
    anomalies = [
        [0.3, 0.4, 0.2, 5.0, 2, 5.0],
        [0.35, 0.45, 0.25, 1.5, 60, 0.1],
        [0.2, 0.5, 0.3, 4.9, 1, 6.0],
        [0.4, 0.35, 0.2, 2.0, 70, 0.2],
    ]
    data = np.array(normals + anomalies)
    labels = np.array([1] * len(normals) + [-1] * len(anomalies))
    return data, labels


def train_anomaly_model():
    X, _ = synthetic_anomaly_dataset()
    model = IsolationForest(
        n_estimators=120,
        contamination=0.15,
        random_state=42,
    )
    model.fit(X)
    return model


def anomaly_score(model, payload: dict):
    features = [float(payload.get(k, 0) or 0) for k in FEATURE_ORDER]
    # decision_function -> higher is more normal; we want 0..1 where 1 = most anomalous
    decision = model.decision_function([features])[0]  # typically around [-0.5, 0.5]
    # Map to anomaly score: lower decision => higher anomaly
    score = 1 - (decision + 0.5)  # shift so 0.5 normal becomes 1 - 1.0 = 0
    return max(0.0, min(1.0, round(score, 3)))


