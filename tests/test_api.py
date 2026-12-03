"""Pruebas básicas de la API. Requieren haber ejecutado antes `python -m expotb.train`."""
import pytest
from fastapi.testclient import TestClient

from api.main import app
from expotb import config

pytestmark = pytest.mark.skipif(not config.METRICS_PATH.exists(), reason="modelos no entrenados")

SAMPLE = {"pm25": 30, "clean_fuel": 60, "urban_pop": 50, "gdp_pc": 4000, "hiv": 1.0, "undernourishment": 10}
EXTRA = {"alcohol": 5.0, "sanitation": 80.0, "health_exp": 5.0, "bcg": 90.0}
NUEVOS = {"pop_density": 80.0, "water": 90.0, "unemployment": 6.0, "pop_65": 6.0, "smoking": 22.0,
          "diabetes": 7.0, "u5_mortality": 30.0, "life_exp": 70.0, "physicians": 1.5, "oop_exp": 35.0,
          "tb_success": 85.0}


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


def test_predict_con_veintiun_indicadores():
    """Los indicadores fuera de los seis base son opcionales: con ellos o sin ellos la API responde."""
    with TestClient(app) as client:
        for conjunto in config.MODEL_SETS:
            sin = client.post(f"/predict?conjunto={conjunto}", json=SAMPLE)
            diez = client.post(f"/predict?conjunto={conjunto}", json={**SAMPLE, **EXTRA})
            todos = client.post(f"/predict?conjunto={conjunto}", json={**SAMPLE, **EXTRA, **NUEVOS})
            assert sin.status_code == diez.status_code == todos.status_code == 200
            assert set(sin.json()) == set(todos.json()) == set(config.MODEL_LABELS)


def test_por_defecto_es_el_modelo_del_exposoma():
    with TestClient(app) as client:
        body = {**SAMPLE, **EXTRA, **NUEVOS}
        defecto = client.post("/predict", json=body).json()
        exposoma = client.post("/predict?conjunto=exposoma", json=body).json()
        completo = client.post("/predict?conjunto=completo", json=body).json()
        assert defecto == pytest.approx(exposoma, rel=1e-9)
        assert defecto["ensamble"] != completo["ensamble"]
        assert client.post("/predict?conjunto=otro", json=body).status_code == 422


def test_el_exposoma_ignora_el_contexto_sanitario():
    with TestClient(app) as client:
        base = client.post("/predict", json={**SAMPLE, **EXTRA, **NUEVOS}).json()
        cambio = client.post("/predict", json={**SAMPLE, **EXTRA, **NUEVOS, "life_exp": 45.0}).json()
        assert base == pytest.approx(cambio, rel=1e-9)


def test_explain_devuelve_los_indicadores_de_cada_conjunto():
    with TestClient(app) as client:
        for conjunto, n, dims in (("exposoma", 16, 4), ("completo", 21, 5)):
            out = client.post(f"/explain?conjunto={conjunto}", json={**SAMPLE, **EXTRA, **NUEVOS}).json()
            assert set(out["features"]) == set(config.FEATURE_SETS[conjunto])
            assert len(out["features"]) == n and len(out["dimensions"]) == dims
        exp = client.post("/explain", json=SAMPLE).json()
        assert "Contexto sanitario" not in exp["dimensions"]


def test_metricas_y_shap_global_por_conjunto():
    with TestClient(app) as client:
        for conjunto in config.MODEL_SETS:
            assert client.get(f"/metrics?conjunto={conjunto}").status_code == 200
            glob = client.get(f"/explain/global?conjunto={conjunto}").json()
            assert set(glob["features"]) == set(config.FEATURE_SETS[conjunto])
        listado = {c["id"]: c for c in client.get("/conjuntos").json()}
        assert listado["exposoma"]["por_defecto"] and listado["completo"]["disponible"]
        assert len(listado["completo"]["indicadores"]) == 21


def test_dimensiones_cubren_cada_indicador_una_vez():
    for conjunto in config.MODEL_SETS:
        spec = config.model_set(conjunto)
        asignados = [f for feats in spec["dimensions"].values() for f in feats]
        assert sorted(asignados) == sorted(spec["features"])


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
        for conjunto in config.MODEL_SETS:
            resp = client.get(f"/robustez?conjunto={conjunto}")
            if resp.status_code == 404:
                pytest.skip("robustez.json no generado: python -m expotb.robustness")
            out = resp.json()
            assert set(out["modelos"]) == {"random_forest", "xgboost", "svr", "ensamble"}
            assert out["pliegues_ensamble"]["n"] == 25
            assert 0 < out["interacciones"]["parte_interacciones"] < 1
            assert out["sesgo_carga_alta"]["paises"]
