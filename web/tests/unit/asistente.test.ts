import { afterEach, describe, expect, it, vi } from "vitest";
import { clienteAsistente, type Fila } from "@/lib/asistente";

const PERU: Fila = {
  iso3: "PER", country: "Peru", year: 2019, incidence: 119, income: "UMC",
  pm25: 30.67, clean_fuel: 85, urban_pop: 83.1, gdp_pc: 7037, hiv: 0.4, undernourishment: 6.1, alcohol: 7.45,
  sanitation: 76.16, health_exp: 5.13, bcg: 94, pop_density: 25.35, water: 92.77, unemployment: 3.38, pop_65: 8.61,
  smoking: 17.6, diabetes: 6, u5_mortality: 14.9, life_exp: 76.3, physicians: 1.35, oop_exp: 28.3, tb_success: 83,
};
const EXPOSOMA = ["pm25", "clean_fuel", "urban_pop", "gdp_pc", "hiv", "undernourishment", "alcohol", "sanitation", "health_exp", "bcg", "pop_density", "water", "unemployment", "pop_65", "smoking", "diabetes"];

afterEach(() => vi.unstubAllGlobals());

describe("herramienta de estimación del asistente (API simulada)", () => {
  it("envía lo mismo que Predicción y devuelve la cifra del intervalo", async () => {
    const llamadas: { url: string; cuerpo: Record<string, unknown> | null }[] = [];
    let fallos = 1;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      llamadas.push({ url, cuerpo: init?.body ? JSON.parse(String(init.body)) : null });
      if (url.endsWith("/conjuntos")) return Response.json([{ id: "exposoma", indicadores: EXPOSOMA }]);
      // la primera consulta de cálculo falla como cuando Render está despertando
      if (url.includes("/predict/intervalo")) return fallos-- > 0 ? new Response("", { status: 503 }) : Response.json({ ensamble: 95.43, inferior: 35.4, superior: 241.2, nivel: 0.8, cobertura_por_pais: 0.75 });
      if (url.includes("/predict?")) return Response.json({ ensamble: 95.43, xgboost: 91.76 });
      return new Response("", { status: 404 });
    }));
    const api = clienteAsistente("https://api.ejemplo/", { pausa: 1 });
    const entrada = await api.entrada(PERU, "exposoma");
    expect(Object.keys(entrada).sort()).toEqual(["income", ...EXPOSOMA].sort());
    expect(entrada.income).toBe("UMC");
    const r = await api.estimar(entrada, "exposoma");
    expect(Math.round(r.ensamble)).toBe(95);
    expect([Math.round(r.inferior), Math.round(r.superior)]).toEqual([35, 241]);
    const calculo = llamadas.filter((l) => l.url.includes("/predict"));
    expect(calculo.every((l) => l.url.startsWith("https://api.ejemplo/predict") && l.url.endsWith("?conjunto=exposoma"))).toBe(true);
    expect(calculo.every((l) => !("u5_mortality" in (l.cuerpo ?? {})))).toBe(true);
  });

  it("un error de la solicitud no se reintenta y se explica", async () => {
    const f = vi.fn(async () => Response.json({ detail: [{ msg: "campo inválido" }] }, { status: 422 }));
    vi.stubGlobal("fetch", f);
    const api = clienteAsistente("https://api.ejemplo", { pausa: 1 });
    await expect(api.estimar({ income: "UMC" }, "exposoma")).rejects.toThrow(/código 422/);
    expect(f).toHaveBeenCalledTimes(2); // intervalo y predict, una vez cada uno
  });
});

const origen = process.env.EXPOTB_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
const viva = await fetch(origen + "/health").then((r) => r.ok).catch(() => false);

// Con la API real: Perú 2019 con el modelo Exposoma debe dar la misma cifra que la página Predicción.
describe.skipIf(!viva)("herramienta de estimación con la API real", () => {
  it("Perú 2019 estima 95 con rango de 35 a 241", async () => {
    const api = clienteAsistente(origen);
    const fila = (await api.dataset()).find((f) => f.iso3 === "PER" && f.year === 2019)!;
    const r = await api.estimar(await api.entrada(fila, "exposoma"), "exposoma");
    expect(Math.round(r.ensamble)).toBe(95);
    expect([Math.round(r.inferior), Math.round(r.superior)]).toEqual([35, 241]);
    const c = await api.confiabilidad("exposoma");
    expect(c.particion_aleatoria.r2).toBeGreaterThan(0.9);
  }, 120_000);
});
