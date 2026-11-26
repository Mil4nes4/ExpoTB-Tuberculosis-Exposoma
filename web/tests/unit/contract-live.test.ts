import { describe, expect, it } from "vitest";
import { datasetSchema, metricsSchema } from "@/lib/api";

const origin = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
const alive = await fetch(origin + "/health")
  .then((r) => r.ok)
  .catch(() => false);

// Valida las respuestas REALES de la API contra los esquemas; se omite si la API no está encendida.
describe.skipIf(!alive)("contrato con la API real", () => {
  it.each([
    ["metrics", metricsSchema],
    ["dataset", datasetSchema],
  ] as const)("/%s cumple el esquema", async (path, schema) => {
    const data: unknown = await (await fetch(`${origin}/${path}`)).json();
    const result = schema.safeParse(data);
    expect(result.success, JSON.stringify(result.error?.issues.slice(0, 5))).toBe(true);
  });
});
