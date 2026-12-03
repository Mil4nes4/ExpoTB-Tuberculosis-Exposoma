"""Configuración de CORS: EXPOTB_WEB_ORIGIN admite uno o varios orígenes separados por comas."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

from api.main import parse_origins

PROD = "https://expo-tb-tuberculosis-exposoma.vercel.app"
V1 = "https://expotb-web-v1.vercel.app"


def test_sin_valor_usa_localhost():
    assert parse_origins(None) == ["http://localhost:3000"]
    assert parse_origins("") == ["http://localhost:3000"]
    assert parse_origins("   ") == ["http://localhost:3000"]


def test_un_solo_origen_como_antes():
    assert parse_origins(PROD) == [PROD]


def test_varios_origenes_separados_por_comas():
    assert parse_origins(f"{PROD}, {V1}/ ,") == [PROD, V1]


def test_el_comodin_nunca_se_acepta():
    assert parse_origins("*") == []
    assert parse_origins(f"*,{PROD}") == [PROD]


def _client(raw: str) -> TestClient:
    app = FastAPI()
    app.add_middleware(CORSMiddleware, allow_origins=parse_origins(raw),
                       allow_methods=["GET", "POST"], allow_headers=["Content-Type"])
    app.get("/ping")(lambda: {"ok": True})
    return TestClient(app)


def test_preflight_autoriza_cada_origen_listado():
    client = _client(f"{PROD},{V1}")
    for origin in (PROD, V1):
        resp = client.options("/ping", headers={"Origin": origin, "Access-Control-Request-Method": "GET"})
        assert resp.status_code == 200
        assert resp.headers["access-control-allow-origin"] == origin
    otro = client.options("/ping", headers={"Origin": "https://otro.example",
                                            "Access-Control-Request-Method": "GET"})
    assert otro.status_code == 400
