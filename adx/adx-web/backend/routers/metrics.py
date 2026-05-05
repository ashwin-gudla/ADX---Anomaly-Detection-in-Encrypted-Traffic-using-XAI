from fastapi import APIRouter
import json
from pathlib import Path

router = APIRouter()

@router.get("/metrics")
async def metrics():
    p = Path("models/metrics_summary.json")
    if p.exists():
        return json.loads(p.read_text())
    return {"error": "metrics_summary.json not found"}
