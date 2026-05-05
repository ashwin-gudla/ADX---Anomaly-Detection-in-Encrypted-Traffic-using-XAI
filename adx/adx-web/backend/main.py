# backend/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import predict, explain, metrics, batch
from backend.load_artifacts import init_all, STORE

app = FastAPI(title="ADX Web API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# load preprocessor, models, explainers, shap arrays
init_all()

# register routers
app.include_router(predict.router, prefix="/api")
app.include_router(explain.router, prefix="/api")
app.include_router(metrics.router, prefix="/api")
app.include_router(batch.router, prefix="/api")


@app.get("/")
async def root():
    return {"status": "ok", "models_loaded": list(STORE.models.keys())}
