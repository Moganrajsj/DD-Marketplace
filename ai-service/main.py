from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from model import train_or_load, predict_scores, FEATURE_ORDER
from anomaly import train_anomaly_model, anomaly_score, FEATURE_ORDER as ANOM_FEATURE_ORDER


class SellerFeatures(BaseModel):
    profile_completeness: float = Field(0, ge=0, le=100)
    active_products_count: float = Field(0, ge=0)
    order_completion_rate: float = Field(0, ge=0, le=1)
    return_rate: float = Field(0, ge=0, le=1)
    avg_rating: float = Field(0, ge=0, le=5)
    avg_response_time: float = Field(0, ge=0)  # hours
    account_age_days: float = Field(0, ge=0)


class AnomalyFeatures(BaseModel):
    completion_rate: float = Field(0, ge=0, le=1)
    cancellation_rate: float = Field(0, ge=0, le=1)
    return_rate: float = Field(0, ge=0, le=1)
    avg_rating: float = Field(0, ge=0, le=5)
    avg_response_time: float = Field(0, ge=0)
    order_velocity_7d: float = Field(0, ge=0)


app = FastAPI(title='DealsDouble.AI Trust Service', version='0.2.0')
model = None
anomaly_model = None


@app.on_event('startup')
async def load_model():
  global model
  model = train_or_load()
  global anomaly_model
  anomaly_model = train_anomaly_model()


@app.get('/health')
async def health():
  return {
      'status': 'ok',
      'model_loaded': model is not None,
      'features': FEATURE_ORDER,
      'anomaly_model_loaded': anomaly_model is not None,
      'anomaly_features': ANOM_FEATURE_ORDER,
  }


@app.post('/ai/seller-score')
async def seller_score(features: SellerFeatures):
  if model is None:
    raise HTTPException(status_code=503, detail='Model not available')
  result = predict_scores(model, features.model_dump())
  return result


@app.post('/ai/seller-anomaly')
async def seller_anomaly(features: AnomalyFeatures):
  if anomaly_model is None:
    raise HTTPException(status_code=503, detail='Anomaly model not available')
  score = anomaly_score(anomaly_model, features.model_dump())
  return {'anomaly_score': score}


if __name__ == '__main__':
  import uvicorn

  uvicorn.run('main:app', host='0.0.0.0', port=8000, reload=False)

