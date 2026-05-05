# backend/load_artifacts.py
from pathlib import Path
import joblib
import numpy as np

# project root = parent of backend/
BASE_DIR = Path(__file__).resolve().parents[1]
ARTIFACT_DIR = BASE_DIR / "models"


class ModelStore:
    """
    Holds:
      - preprocessor
      - models (model_<name>.joblib)
      - explainers (*_explainer.joblib)
      - shap_arrays (shap_<name>_ref.npy)
      - backgrounds (shap_<name>_background.npy)
    """

    def __init__(self, model_dir: Path = ARTIFACT_DIR):
        self.model_dir = Path(model_dir)
        self.preprocessor = None
        self.models: dict[str, object] = {}
        self.explainers: dict[str, object] = {}
        self.shap_arrays: dict[str, np.ndarray] = {}
        self.backgrounds: dict[str, np.ndarray] = {}

    # --- internal helpers ------------------------------------------------

    def _safe_load_joblib(self, path: Path):
        try:
            return joblib.load(path)
        except Exception:
            return None

    def _safe_load_npy(self, path: Path):
        try:
            return np.load(path, allow_pickle=True)
        except Exception:
            return None

    # --- public load methods ---------------------------------------------

    def load_preprocessor(self):
        p = self.model_dir / "preprocess.joblib"
        if p.exists():
            self.preprocessor = self._safe_load_joblib(p)
        return self.preprocessor

    def discover_models(self):
        """Load all model_*.joblib into self.models."""
        if not self.model_dir.exists():
            return self.models

        for p in self.model_dir.glob("model_*.joblib"):
            name = p.stem[len("model_"):]  # strip 'model_'
            obj = self._safe_load_joblib(p)
            if obj is not None:
                self.models[name] = obj
        return self.models

    def discover_explainers_and_shap(self):
        """Load *_explainer.joblib and shap_* .npy files."""

        if not self.model_dir.exists():
            return

        # Explainable objects
        for p in self.model_dir.glob("*_explainer.joblib"):
            base = p.stem.removesuffix("_explainer")
            obj = self._safe_load_joblib(p)
            if obj is not None:
                self.explainers[base] = obj

        # Cached SHAP reference arrays
        for p in self.model_dir.glob("shap_*_ref.npy"):
            base = p.stem.replace("shap_", "").removesuffix("_ref")
            arr = self._safe_load_npy(p)
            if arr is not None:
                self.shap_arrays[base] = arr

        # Background arrays
        for p in self.model_dir.glob("shap_*_background.npy"):
            base = p.stem.replace("shap_", "").removesuffix("_background")
            arr = self._safe_load_npy(p)
            if arr is not None:
                self.backgrounds[base] = arr


STORE = ModelStore()


def init_all():
    """
    Called at startup by backend.main.
    Loads preprocessor, models, explainers, and cached SHAP arrays.
    """
    STORE.load_preprocessor()
    STORE.discover_models()
    STORE.discover_explainers_and_shap()
    return STORE
