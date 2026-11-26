import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { expoClient } from "@/lib/api";

const origin = "http://127.0.0.1:8000";
const server = setupServer(
  http.get(origin + "/health", () =>
    HttpResponse.json({ status: "ok", modelos_cargados: ["ensamble"] }),
  ),
  http.post(origin + "/predict", async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json(
      body === null ? { error: "sin indicadores" } : { ensamble: 81.6 },
    );
  }),
  http.post(origin + "/predict/intervalo", () =>
    HttpResponse.json({ detail: "Intervalo no disponible" }, { status: 404 }),
  ),
);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("contrato ExpoTB", () => {
  const api = expoClient(origin);
  it("conserva los valores recibidos", async () => {
    expect(await api.health()).toEqual({
      status: "ok",
      modelos_cargados: ["ensamble"],
    });
    expect(await api.predict({ pm25: 25 })).toEqual({ ensamble: 81.6 });
  });
  it("rechaza intervalos invertidos", async () => {
    server.use(
      http.post(origin + "/predict/intervalo", () =>
        HttpResponse.json({
          ensamble: 60,
          inferior: 70,
          superior: 63,
          nivel: 0.8,
        }),
      ),
    );
    await expect(api.interval({})).rejects.toThrow("formato esperado");
  });
  it("permite la estimación cuando falta el intervalo calibrado", async () => {
    await expect(api.interval({})).resolves.toBeNull();
  });
});
