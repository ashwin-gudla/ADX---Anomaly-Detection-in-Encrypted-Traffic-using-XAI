# backend/routers/explain.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import numpy as np
import pandas as pd
import shap

from backend.load_artifacts import STORE

router = APIRouter()


class ExplainRequest(BaseModel):
    features: dict
    model: str = "xgboost"


# alias groups so we can accept different names
ALIAS_GROUPS = [
    ["xgboost", "xgb"],
    ["random_forest", "randomforest", "rf"],
    ["gradient_boosting", "gradientboosting", "gb"],
    ["logreg", "logistic_regression", "logistic"],
    ["svm"],
    ["perceptron"],
]


def normalize(name: str) -> str:
    return name.replace(" ", "").replace("-", "").lower()


def resolve_keys(requested: str) -> list[str]:
    """Given a requested model name, return candidate keys to try."""
    req_norm = normalize(requested)
    for group in ALIAS_GROUPS:
        group_norm = [normalize(g) for g in group]
        if req_norm in group_norm:
            return group
    return [requested, requested.lower()]


@router.post("/explain")
async def explain(req: ExplainRequest):
    # --- preprocess ---
    pre = STORE.preprocessor
    if pre is None:
        raise HTTPException(status_code=500, detail="Preprocessor not loaded")

    row = pd.DataFrame([req.features])
    try:
        X = pre.transform(row)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Preprocess failed: {e}")

    # --- get model ---
    candidate_keys = resolve_keys(req.model)
    model = None
    used_key = None
    for key in candidate_keys:
        if key in STORE.models:
            model = STORE.models[key]
            used_key = key
            break

    if model is None:
        raise HTTPException(
            status_code=404,
            detail=f"Model {req.model} not found (tried keys: {candidate_keys})",
        )

    # --- get explainer / background / cached SHAP ---
    expl = None
    bg = None
    shap_cached = None

    for key in candidate_keys:
        if expl is None and key in STORE.explainers:
            expl = STORE.explainers[key]
        if bg is None and key in STORE.backgrounds:
            bg = STORE.backgrounds[key]
        if shap_cached is None and key in STORE.shap_arrays:
            shap_cached = STORE.shap_arrays[key]

    if expl is None and bg is None and shap_cached is None:
        raise HTTPException(
            status_code=404,
            detail=f"No explainer or background found for this model (tried keys: {candidate_keys})",
        )

    # only cached SHAP
    if expl is None and bg is None and shap_cached is not None:
        arr = np.array(shap_cached)
        return {
            "note": "Using cached SHAP only; no per-sample explanation available.",
            "shap_cached_shape": arr.shape,
        }

    # build explainer on the fly if we have background but no explainer
    if expl is None and bg is not None:
        try:
            def model_proba(X_in):
                return model.predict_proba(X_in)

            try:
                masker = shap.maskers.Independent(bg)
            except Exception:
                masker = bg

            expl = shap.Explainer(model_proba, masker=masker)
        except Exception as e:
            raise HTTPException(
                status_code=500,
                detail=f"Could not build explainer on-the-fly: {e}",
            )

    # --- compute SHAP for this sample ---
    try:
        shap_exp = expl(X)
        vals = getattr(shap_exp, "values", None)
        base = getattr(shap_exp, "base_values", None)
        # Get feature names for visualizations
        feature_names = []
        try:
            feature_names = STORE.preprocessor.get_feature_names_out().tolist()
        except Exception:
            n_f = X.shape[1] if hasattr(X, "shape") else 0
            feature_names = [f"f{i}" for i in range(n_f)]
        # Flatten vals for multiclass: use values for predicted class or mean
        vals_arr = np.array(vals) if vals is not None else None
        if vals_arr is not None and vals_arr.ndim == 3:
            # (1, n_features, n_classes) -> take predicted class
            pred_idx = int(np.argmax(model.predict_proba(X)[0])) if hasattr(model, "predict_proba") else 0
            vals_flat = vals_arr[0, :, pred_idx]
        elif vals_arr is not None and vals_arr.ndim == 2:
            vals_flat = vals_arr[0] if vals_arr.shape[0] == 1 else vals_arr.flatten()
        else:
            vals_flat = vals_arr.flatten() if vals_arr is not None else []
        # Build contributions for waterfall/force chart
        contributions = []
        if vals_flat is not None and len(vals_flat) > 0 and feature_names:
            for i, name in enumerate(feature_names):
                if i < len(vals_flat):
                    contributions.append({"feature": name, "value": float(vals_flat[i])})
        return {
            "model_key_used": used_key,
            "shap_values": np.array(vals).tolist() if vals is not None else None,
            "base_values": np.array(base).tolist() if base is not None else None,
            "feature_names": feature_names,
            "contributions": contributions,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"SHAP compute failed: {e}")


@router.get("/shap/global-summary")
async def shap_global_summary(model: str = "xgboost"):
    """
    Global SHAP summary: mean |SHAP| per feature (model-level).
    Uses cached SHAP reference arrays when available.
    """
    candidate_keys = resolve_keys(model)
    shap_arr = None
    used_key = None
    for key in candidate_keys:
        if key in STORE.shap_arrays:
            shap_arr = STORE.shap_arrays[key]
            used_key = key
            break
    if shap_arr is None:
        raise HTTPException(
            status_code=404,
            detail=f"No cached SHAP array for model {model}",
        )
    arr = np.array(shap_arr)
    # arr shape: (n_samples, n_features) or (n_samples, n_features, n_classes)
    if arr.ndim == 3:
        mean_abs = np.mean(np.abs(arr), axis=(0, 2))  # per feature
    elif arr.ndim == 2:
        mean_abs = np.mean(np.abs(arr), axis=0)
    else:
        mean_abs = np.mean(np.abs(arr), axis=0).flatten()
    pre = STORE.preprocessor
    try:
        feature_names = pre.get_feature_names_out().tolist()
    except Exception:
        feature_names = [f"f{i}" for i in range(len(mean_abs))]
    # Top features per class (if multiclass)
    top_per_class = None
    if arr.ndim == 3:
        n_classes = arr.shape[2]
        top_per_class = {}
        for c in range(n_classes):
            mean_c = np.mean(np.abs(arr[:, :, c]), axis=0)
            idx = np.argsort(mean_c)[::-1][:5]
            top_per_class[str(c)] = [
                {"feature": feature_names[i], "mean_abs_shap": float(mean_c[i])}
                for i in idx if i < len(feature_names)
            ]
    summary = [
        {"feature": feature_names[i], "mean_abs_shap": float(mean_abs[i])}
        for i in range(len(feature_names))
    ]
    summary.sort(key=lambda x: x["mean_abs_shap"], reverse=True)
    return {
        "model_key_used": used_key,
        "summary_bar": summary,
        "top_features_per_class": top_per_class,
    }
