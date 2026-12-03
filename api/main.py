"""API REST de ExpoTB (FastAPI). Documentación interactiva en http://localhost:8000/docs

Ejecutar:  uvicorn api.main:app --reload
"""
import json
import os
from contextlib import asynccontextmanager
from typing import Literal

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from expotb import config
from expotb.explain import Explainer

STATE: dict = {}
Conjunto = Literal["exposoma", "completo"]
CONJUNTO_QUERY = Query("exposoma", description="Modelo a usar: «exposoma» (16 indicadores, por defecto) o "
                                               "«completo» (21: exposoma más contexto sanitario).")


def _read_json(path) -> dict | None:
    """Lee un JSON de models/; devuelve None si no existe o está incompleto (p. ej., durante un entrenamiento)."""
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return None


def _load_set(name: str) -> dict:
    spec = config.model_set(name)
    models = {p.stem: joblib.load(p) for p in spec["models_dir"].glob("*.joblib")}
    explainer = None
    if config.EXPLAINER_MODEL in models:
        explainer = Explainer(models[config.EXPLAINER_MODEL], spec["features"], spec["dimensions"])
    return {**spec, "models": models, "explainer": explainer,
            "interval": (_read_json(spec["metrics_path"]) or {}).get("intervalo")}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # carga los modelos de los dos conjuntos una sola vez al iniciar
    STATE["sets"] = {name: _load_set(name) for name in config.MODEL_SETS}
    yield
    STATE.clear()


def _set(name: str) -> dict:
    return STATE.get("sets", {}).get(name) or {"models": {}, "explainer": None, "interval": None,
                                               **config.model_set(name)}


app = FastAPI(title="ExpoTB API", version="0.5.0", lifespan=lifespan,
              description="Estimación de la incidencia de tuberculosis a partir de factores del exposoma. "
                          "Sirve dos modelos: «exposoma» (16 indicadores, por defecto) y «completo» (21).")
def parse_origins(raw: str | None) -> list[str]:
    """Orígenes autorizados por CORS: uno o varios separados por comas. «*» nunca se acepta."""
    origins = [o.strip().rstrip("/") for o in (raw or "").split(",")]
    origins = [o for o in origins if o and o != "*"]
    return origins if raw and raw.strip() else ["http://localhost:3000"]


app.add_middleware(
    CORSMiddleware,
    allow_origins=parse_origins(os.getenv("EXPOTB_WEB_ORIGIN")),
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class Indicators(BaseModel):
    """Veintiún indicadores de un país: seis base, cuatro adicionales y once del conjunto completo
    (seis del exposoma y cinco de contexto sanitario).

    Un valor nulo se imputa con la mediana del grupo de ingreso (o la global). Todos salvo los seis base
    son opcionales para mantener la compatibilidad con clientes anteriores."""
    pm25: float | None = Field(None, description="PM2.5 (µg/m³)", examples=[25.0])
    clean_fuel: float | None = Field(None, description="Acceso a combustibles limpios (%)", examples=[70.0])
    urban_pop: float | None = Field(None, description="Población urbana (%)", examples=[55.0])
    gdp_pc: float | None = Field(None, description="PIB per cápita (US$)", examples=[6000.0])
    hiv: float | None = Field(None, description="Prevalencia de VIH (%)", examples=[0.5])
    undernourishment: float | None = Field(None, description="Desnutrición (%)", examples=[8.0])
    alcohol: float | None = Field(None, description="Consumo de alcohol (L de alcohol puro por persona)", examples=[5.0])
    sanitation: float | None = Field(None, description="Población con saneamiento básico (%)", examples=[85.0])
    health_exp: float | None = Field(None, description="Gasto corriente en salud (% del PIB)", examples=[5.5])
    bcg: float | None = Field(None, description="Cobertura de vacuna BCG en menores de un año (%)", examples=[95.0])
    pop_density: float | None = Field(None, description="Densidad de población (hab./km²)", examples=[75.0])
    water: float | None = Field(None, description="Acceso a agua potable básica (%)", examples=[93.0])
    unemployment: float | None = Field(None, description="Desempleo (% de la fuerza laboral)", examples=[6.5])
    pop_65: float | None = Field(None, description="Población de 65 años o más (%)", examples=[6.0])
    smoking: float | None = Field(None, description="Prevalencia de consumo de tabaco (% de adultos)", examples=[25.0])
    diabetes: float | None = Field(None, description="Prevalencia de diabetes (% de 20 a 79 años)", examples=[7.5])
    u5_mortality: float | None = Field(None, description="Mortalidad de menores de 5 años (por 1000 nacidos vivos)",
                                       examples=[25.0])
    life_exp: float | None = Field(None, description="Esperanza de vida al nacer (años)", examples=[72.0])
    physicians: float | None = Field(None, description="Médicos por 1000 habitantes", examples=[1.9])
    oop_exp: float | None = Field(None, description="Gasto de bolsillo (% del gasto corriente en salud)", examples=[33.0])
    tb_success: float | None = Field(None, description="Éxito del tratamiento de TB (% de casos nuevos)", examples=[82.0])
    income: Literal["LIC", "LMC", "UMC", "HIC"] | None = Field(
        None, description="Grupo de ingreso del Banco Mundial (opcional). Se usa para imputar indicadores "
                          "faltantes; si no se indica, se imputa con la mediana global.", examples=["UMC"])

    def to_frame(self, features: list) -> pd.DataFrame:
        """Fila con los indicadores del conjunto pedido (los demás se ignoran) y el grupo de ingreso."""
        values = {k: (np.nan if v is None else v) for k, v in self.model_dump().items()}
        return pd.DataFrame([values])[list(features) + [config.INCOME_COL]]


def _require_models(name: str) -> dict:
    s = _set(name)
    if not s["models"]:
        raise HTTPException(503, f"No hay modelos entrenados del conjunto «{name}». "
                                 f"Ejecuta: EXPOTB_CONJUNTO={name} python -m expotb.train")
    return s


@app.get("/health")
def health():
    sets = STATE.get("sets", {})
    return {"status": "ok",
            "modelos_cargados": sorted(_set(config.DEFAULT_MODEL_SET)["models"]),
            "conjuntos": {name: sorted(s["models"]) for name, s in sets.items()}}


@app.get("/conjuntos")
def conjuntos():
    """Conjuntos de modelos disponibles, con sus indicadores y dimensiones."""
    return [{"id": name, "por_defecto": name == config.DEFAULT_MODEL_SET,
             "indicadores": s["features"], "dimensiones": s["dimensions"],
             "disponible": bool(s["models"])}
            for name, s in ((n, _set(n)) for n in config.MODEL_SETS)]


@app.get("/models")
def models(conjunto: Conjunto = CONJUNTO_QUERY):
    loaded = _set(conjunto)["models"]
    return [{"id": k, "nombre": config.MODEL_LABELS[k], "tipo": config.MODEL_TYPE[k]}
            for k in config.MODEL_LABELS if k in loaded]


@app.get("/metrics")
def metrics(conjunto: Conjunto = CONJUNTO_QUERY):
    data = _read_json(_set(conjunto)["metrics_path"])
    if data is None:
        raise HTTPException(404, "metrics.json no existe o está incompleto. Ejecuta: python -m expotb.train")
    return data


@app.get("/dataset")
def dataset():
    if not config.DATASET_PATH.exists():
        raise HTTPException(404, "Dataset no encontrado. Ejecuta: python -m expotb.data")
    df = pd.read_csv(config.DATASET_PATH)
    return json.loads(df.to_json(orient="records"))


@app.post("/predict")
def predict(ind: Indicators, conjunto: Conjunto = CONJUNTO_QUERY):
    """Incidencia estimada (casos por 100 000 hab.) por cada modelo del conjunto."""
    s = _require_models(conjunto)
    X = ind.to_frame(s["features"])
    return {name: float(m.predict(X)[0]) for name, m in s["models"].items()}


@app.post("/predict/intervalo")
def predict_interval(ind: Indicators, conjunto: Conjunto = CONJUNTO_QUERY):
    """Estimación del ensamble con un intervalo de incertidumbre.

    El intervalo se calibra con los residuales fuera de muestra por país (ver `expotb.train`), por lo que
    refleja el error esperado al estimar un país que el modelo no vio.
    """
    s = _require_models(conjunto)
    interval = s["interval"]
    if not interval or "ensamble" not in s["models"]:
        raise HTTPException(404, "Intervalo no disponible. Ejecuta: python -m expotb.train")
    estimate = float(s["models"]["ensamble"].predict(ind.to_frame(s["features"]))[0])
    log_est = float(np.log1p(max(estimate, 0.0)))
    return {"ensamble": estimate,
            "inferior": float(max(np.expm1(log_est + interval["q_inf"]), 0.0)),
            "superior": float(np.expm1(log_est + interval["q_sup"])),
            "nivel": interval["nivel"],
            "cobertura_por_pais": interval.get("cobertura_por_pais")}


@app.post("/explain")
def explain(ind: Indicators, conjunto: Conjunto = CONJUNTO_QUERY):
    """Contribución SHAP de cada indicador y de cada dimensión del conjunto."""
    s = _set(conjunto)
    if s["explainer"] is None:
        raise HTTPException(503, "Explicador no disponible. Ejecuta: python -m expotb.train")
    return s["explainer"].explain_one(ind.to_frame(s["features"]))


@app.get("/explain/global")
def explain_global(conjunto: Conjunto = CONJUNTO_QUERY):
    data = _read_json(_set(conjunto)["shap_global_path"])
    if data is None:
        raise HTTPException(404, "shap_global.json no existe o está incompleto. Ejecuta: python -m expotb.train")
    return data


@app.get("/robustez")
def robustness(conjunto: Conjunto = CONJUNTO_QUERY):
    """Validación por país repetida, cobertura del intervalo por grupo, origen del sesgo en carga alta
    e interacciones SHAP. Se genera con `python -m expotb.robustness`; no cambia los modelos servidos."""
    data = _read_json(_set(conjunto)["robustness_path"])
    if data is None:
        raise HTTPException(404, "robustez.json no existe. Ejecuta: python -m expotb.robustness")
    return data
