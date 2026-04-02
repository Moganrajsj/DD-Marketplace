# DealsDouble.AI Trust Service (FastAPI)

Minimal FastAPI service that scores sellers using a lightweight, explainable ML model (RandomForest).  
It keeps a rule-to-ML migration path: if the model or service is unavailable, the Node backend falls back to rule-based scores.

## Run locally
```bash
cd ai-service
python -m venv .venv && source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Train / refresh the model
Training runs automatically on startup if no `model.joblib` exists.  
To force retrain:
```bash
rm -f model.joblib
python main.py
```

## API
- `GET /health` → status + feature order
- `POST /ai/seller-score` → body matches `SellerFeatures` in `main.py`

Response example:
```json
{
  "trust_score": 82,
  "seller_quality_score": 0.87,
  "risk": "low"
}
```


