"""Pruebas básicas de la API. Requieren haber ejecutado antes `python -m expotb.train`."""
import pytest
from fastapi.testclient import TestClient

from api.main import app
from expotb import config

pytestmark = pytest.mark.skipif(not config.METRICS_PATH.exists(), reason="modelos no entrenados")

SAMPLE = {"pm25": 30, "clean_fuel": 60, "urban_pop": 50, "gdp_pc": 4000, "hiv": 1.0, "undernourishment": 10}
EXTRA = {"alcohol": 5.0, "sanitation": 80.0, "health_exp": 5.0, "bcg": 90.0}


def test_health():
    with TestClient(app) as client:
        assert client.get("/health").json()["status"] == "ok"


def test_predict_devuelve_todos_los_modelos():
    with TestClient(app) as client:
        preds = client.post("/predict", json=SAMPLE).json()
        assert set(preds) == set(config.MODEL_LABELS)
        assert all(v >= 0 for v in preds.values())


def test_predict_acepta_faltantes():
    with TestClient(app) as client:
        assert client.post("/predict", json={**SAMPLE, "hiv": None}).status_code == 200


def test_predict_con_diez_indicadores():
    """Los cuatro indicadores adicionales son opcionales: con ellos o sin ellos la API responde."""
    with TestClient(app) as client:
        sin = client.post("/predict", json=SAMPLE)
        con = client.post("/predict", json={**SAMPLE, **EXTRA})
        assert sin.status_code == con.status_code == 200
        assert set(sin.json()) == set(con.json())


def test_explain_devuelve_los_diez_indicadores():
    with TestClient(app) as client:
        out = client.post("/explain", json={**SAMPLE, **EXTRA}).json()
        assert set(out["features"]) == set(config.FEATURES)
        assert len(config.FEATURES) == 10


def test_explain_por_dimension():
    with TestClient(app) as client:
        out = client.post("/explain", json=SAMPLE).json()
        assert set(out["dimensions"]) == set(config.DIMENSIONS)


def test_predict_intervalo_contiene_la_estimacion():
    with TestClient(app) as client:
        resp = client.post("/predict/intervalo", json=SAMPLE)
        if resp.status_code == 404:
            pytest.skip("metrics.json sin intervalo: vuelve a entrenar")
        out = resp.json()
        assert 0 <= out["inferior"] <= out["ensamble"] <= out["superior"]
        assert 0 < out["nivel"] < 1


def test_robustez_resume_la_validacion_repetida():
    with TestClient(app) as client:
        resp = client.get("/robustez")
        if resp.status_code == 404:
            pytest.skip("robustez.json no generado: python -m expotb.robustness")
        out = resp.json()
        assert set(out["modelos"]) == {"random_forest", "xgboost", "svr", "ensamble"}
        assert out["pliegues_ensamble"]["n"] == 25
        assert 0 < out["interacciones"]["parte_interacciones"] < 1
        assert out["sesgo_carga_alta"]["paises"]
