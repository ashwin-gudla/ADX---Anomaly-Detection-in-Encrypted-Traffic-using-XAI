from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import numpy as np
from backend.load_artifacts import STORE

router = APIRouter()

class PredictRequest(BaseModel):
    features: dict

@router.post("/predict")
async def predict(req: PredictRequest):
    pre = STORE.preprocessor
    if pre is None:
        raise HTTPException(status_code=500, detail="Preprocessor not loaded")

    import pandas as pd
    row = pd.DataFrame([req.features])
    try:
        X = pre.transform(row)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Preprocess failed: {e}")

    results = {}
    for name, model in STORE.models.items():
        try:
            prob = None
            if hasattr(model, "predict_proba"):
                prob = model.predict_proba(X).tolist()[0]
                pred_idx = int(np.argmax(prob))
            else:
                pred = model.predict(X)
                pred_idx = int(pred[0])
            results[name] = {
                "pred_idx": pred_idx,
                "probabilities": prob,
            }
        except Exception as e:
            results[name] = {"error": str(e)}

    votes = [v.get("pred_idx") for v in results.values() if isinstance(v.get("pred_idx"), int)]
    if votes:
        from collections import Counter
        majority = Counter(votes).most_common(1)[0][0]
    else:
        majority = None

    return {"models": results, "ensemble": majority}