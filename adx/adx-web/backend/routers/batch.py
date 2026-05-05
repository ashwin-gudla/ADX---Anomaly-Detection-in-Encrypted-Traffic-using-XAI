# backend/routers/batch.py
"""
Batch Flow Analysis Mode: CSV upload, loop inference, aggregate SHAP.
Returns top N anomalous flows and common dominant features.
"""
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse
import numpy as np
import pandas as pd
import io
import shap
from collections import Counter
from backend.load_artifacts import STORE
from backend.routers.explain import resolve_keys, normalize, ALIAS_GROUPS

router = APIRouter()

# Label column names to drop if present
LABEL_COLS = ["Label", "Label.1", "label", "target", "class", "y"]


def _get_explainer_and_model(model_key: str):
    """Resolve model and explainer for a given model key."""
    candidate_keys = resolve_keys(model_key)
    model = None
    expl = None
    bg = None
    used_key = None
    for key in candidate_keys:
        if key in STORE.models:
            model = STORE.models[key]
            used_key = key
            break
    if model is None:
        return None, None, None, None
    for key in candidate_keys:
        if expl is None and key in STORE.explainers:
            expl = STORE.explainers[key]
        if bg is None and key in STORE.backgrounds:
            bg = STORE.backgrounds[key]
    if expl is None and bg is not None:
        def _model_proba(X_in):
            return model.predict_proba(X_in)
        try:
            masker = shap.maskers.Independent(bg)
        except Exception:
            masker = bg
        expl = shap.Explainer(_model_proba, masker=masker)
    return model, expl, used_key, (expl is not None or bg is not None)


def _get_feature_names():
    """Extract feature names from preprocessor."""
    pre = STORE.preprocessor
    if pre is None:
        return []
    try:
        return pre.get_feature_names_out().tolist()
    except Exception:
        return []


def _compute_anomaly_score(probs: list, pred_idx: int) -> float:
    """
    Higher score = more anomalous.
    Use 1 - P(benign) where benign is class 0, or max non-benign prob.
    """
    if not probs:
        return 0.0
    probs = np.array(probs)
    # Class 0 typically = Non-Tor (most benign). Sum prob of other classes.
    if len(probs) > 1:
        return float(1.0 - probs[0])  # 1 - P(benign)
    return float(probs[pred_idx])


def _shap_values_to_contributions(shap_vals, n_classes: int, n_features: int):
    """
    Normalize SHAP output to per-feature contributions.
    For multiclass: use values for predicted class, or mean abs.
    Returns list of (feature_idx, contribution) sorted by |contribution|.
    """
    arr = np.array(shap_vals)
    if arr.ndim == 3:
        # (n_samples, n_features, n_classes) - use predicted class
        # For aggregate, use mean |SHAP| across classes
        contrib = np.mean(np.abs(arr), axis=2)  # (n_samples, n_features)
    elif arr.ndim == 2:
        contrib = np.abs(arr)
    else:
        contrib = np.abs(arr.flatten())[:n_features]
    return contrib


@router.post("/batch")
async def batch_analyze(
    file: UploadFile = File(...),
    top_n: int = Form(5),
    model: str = Form("xgboost"),
    max_rows: int = Form(1000),
):
    """
    Upload CSV of flows. Runs loop inference + aggregate SHAP.
    Returns: total count, flagged count, top N anomalous flows, dominant features.
    """
    pre = STORE.preprocessor
    if pre is None:
        raise HTTPException(status_code=500, detail="Preprocessor not loaded")

    model_obj, explainer, used_key, has_explainer = _get_explainer_and_model(model)
    if model_obj is None:
        raise HTTPException(status_code=404, detail=f"Model {model} not found")
    if not has_explainer:
        raise HTTPException(
            status_code=404,
            detail=f"No explainer available for {model}; cannot compute SHAP for batch.",
        )

    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content), nrows=max_rows)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid CSV: {e}")

    # Drop label columns if present
    drop_cols = [c for c in LABEL_COLS if c in df.columns]
    df = df.drop(columns=drop_cols, errors="ignore")

    # Ensure we have rows
    if df.empty or len(df) == 0:
        raise HTTPException(status_code=400, detail="CSV has no data rows")

    try:
        X = pre.transform(df)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Preprocess failed: {e}")

    feature_names = _get_feature_names()
    n_features = X.shape[1]
    if not feature_names:
        feature_names = [f"f{i}" for i in range(n_features)]

    # Predict and get probabilities for each row
    has_proba = hasattr(model_obj, "predict_proba")
    all_scores = []
    all_probs = []
    all_preds = []

    for i in range(X.shape[0]):
        xi = X[i : i + 1]
        if has_proba:
            prob = model_obj.predict_proba(xi)[0].tolist()
            pred_idx = int(np.argmax(prob))
        else:
            pred_idx = int(model_obj.predict(xi)[0])
            prob = [1.0 if j == pred_idx else 0.0 for j in range(4)]
        score = _compute_anomaly_score(prob, pred_idx)
        all_scores.append(score)
        all_probs.append(prob)
        all_preds.append(pred_idx)

    # Flag anomalous: score > 0.5 (predicted non-benign with high confidence)
    anomaly_threshold = 0.5
    flagged_indices = [i for i, s in enumerate(all_scores) if s >= anomaly_threshold]
    flagged_count = len(flagged_indices)

    # Top N anomalous by score (all flows, not just flagged)
    order = np.argsort(all_scores)[::-1]
    top_indices = order[:top_n].tolist()

    # Build top flows response
    top_flows = []
    for idx in top_indices:
        row_dict = df.iloc[idx].to_dict()
        # Convert numpy types for JSON
        clean = {}
        for k, v in row_dict.items():
            if hasattr(v, "item"):
                clean[k] = v.item()
            elif isinstance(v, (np.integer, np.floating)):
                clean[str(k)] = float(v) if np.issubdtype(type(v), np.floating) else int(v)
            else:
                clean[str(k)] = v
        top_flows.append({
            "rank": len(top_flows) + 1,
            "row_index": int(idx),
            "anomaly_score": round(all_scores[idx], 4),
            "predicted_class": int(all_preds[idx]),
            "probabilities": [round(p, 4) for p in all_probs[idx]],
            "features": clean,
        })

    # Aggregate SHAP for top anomalous (or all flagged if < top_n)
    shap_aggregate = np.zeros(n_features)
    compute_shap_for = top_indices[: min(top_n, max(10, len(flagged_indices)))]

    try:
        X_subset = X[compute_shap_for]
        shap_exp = explainer(X_subset)
        vals = getattr(shap_exp, "values", None)
        if vals is not None:
            # TreeExplainer multiclass returns list of (n_samples, n_features) per class
            if isinstance(vals, (list, tuple)):
                v = np.stack([np.array(a) for a in vals], axis=-1)  # (n_samples, n_features, n_classes)
            else:
                v = np.array(vals)
            if v.ndim == 3:
                shap_aggregate = np.mean(np.abs(v), axis=(0, 2))
            elif v.ndim == 2:
                shap_aggregate = np.mean(np.abs(v), axis=0)
            else:
                shap_aggregate = np.mean(np.abs(v), axis=0).flatten()[:n_features]
    except Exception as e:
        # Fallback: use zeros, still return other results
        pass

    # Dominant features: top by mean |SHAP|
    contrib_list = [
        {"feature": feature_names[i], "mean_abs_shap": float(shap_aggregate[i])}
        for i in range(n_features)
    ]
    contrib_list.sort(key=lambda x: x["mean_abs_shap"], reverse=True)
    dominant_features = contrib_list[:10]

    return {
        "total_flows": len(df),
        "flagged_count": flagged_count,
        "model_used": used_key,
        "top_anomalous_flows": top_flows,
        "dominant_features": dominant_features,
        "feature_importance_summary": {
            "top_3_explain_pct": _top_k_percentage(dominant_features, 3),
            "top_5_explain_pct": _top_k_percentage(dominant_features, 5),
        },
    }


def _top_k_percentage(dominant: list, k: int) -> float:
    """Approximate % of anomaly explained by top k features (normalized)."""
    if not dominant:
        return 0.0
    total = sum(d["mean_abs_shap"] for d in dominant)
    if total == 0:
        return 0.0
    top_sum = sum(d["mean_abs_shap"] for d in dominant[:k])
    return round(100.0 * top_sum / total, 1)
