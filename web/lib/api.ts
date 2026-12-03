import createClient from "openapi-fetch";
import { z } from "zod";
import type { components, paths } from "./api.generated";

import { spanishNames } from "./country-names";
import { DEFAULT_MODEL_SET, type ModelSet } from "./model-set";
export type Indicators = components["schemas"]["Indicators"];
export const apiUrl =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
const num = z.number();
const numeric = z.record(z.string(), num);
const income = z.enum(["LIC", "LMC", "UMC", "HIC"]);
export const datasetSchema = z.array(
  z.looseObject({
    iso3: z.string(),
    country: z.string(),
    year: z.number().int(),
    incidence: num.nullable(),
    income: income.nullable(),
    pm25: num.nullable(),
    clean_fuel: num.nullable(),
    urban_pop: num.nullable(),
    gdp_pc: num.nullable(),
    hiv: num.nullable(),
    undernourishment: num.nullable(),
    alcohol: num.nullable().optional(),
    sanitation: num.nullable().optional(),
    health_exp: num.nullable().optional(),
    bcg: num.nullable().optional(),
    pop_density: num.nullable().optional(),
    water: num.nullable().optional(),
    unemployment: num.nullable().optional(),
    pop_65: num.nullable().optional(),
    smoking: num.nullable().optional(),
    diabetes: num.nullable().optional(),
    u5_mortality: num.nullable().optional(),
    life_exp: num.nullable().optional(),
    physicians: num.nullable().optional(),
    oop_exp: num.nullable().optional(),
    tb_success: num.nullable().optional(),
  }),
);
export type DatasetRow = z.infer<typeof datasetSchema>[number];
const scores = z.object({
  r2: num,
  mae: num,
  rmse: num,
  r2_log: num.optional(),
  rmsle: num.optional(),
});
const cv = z.record(z.string(), z.object({ media: num, std: num }));
// Holdout temporal repetido: métricas por origen, media y desviación entre orígenes.
const repeated = z.object({
  origenes: z.record(z.string(), scores),
  media: scores,
  std: z.record(z.string(), num),
});
const stratified = z.object({
  por_incidencia: z.record(z.string(), numeric),
  por_ingreso: z.record(z.string(), numeric),
});
export const metricsSchema = z.object({
  n_registros: num,
  n_paises: num,
  modelos: z.record(
    z.string(),
    z.object({
      prueba: scores,
      temporal: scores,
      cv: cv.optional(),
      por_pais: z.object({
        prueba: scores,
        cv: cv.optional(),
        estratificado: stratified.optional(),
      }),
    }),
  ),
  intervalo: z
    .object({ nivel: num, cobertura_por_pais: num.nullish() })
    .optional(),
  linea_base: z
    .record(
      z.string(),
      z.object({
        aleatorio: scores,
        por_pais: scores,
        temporal: scores,
        temporal_repetido: repeated.optional(),
      }),
    )
    .optional(),
  optimizacion: z
    .object({
      activa: z.boolean(),
      n_iteraciones: num.optional(),
      hiperparametros: z
        .record(
          z.string(),
          z.record(z.string(), z.record(z.string(), z.unknown())),
        )
        .optional(),
    })
    .optional(),
});
export type Metrics = z.infer<typeof metricsSchema>;
const interval = z
  .object({
    ensamble: num,
    inferior: num,
    superior: num,
    nivel: num.min(0).max(1),
    cobertura_por_pais: num.nullish(),
  })
  .refine((value) => value.inferior <= value.superior);
const shap = z.object({ features: numeric, dimensions: numeric });
const meanSd = z.object({ media: num, de: num });
const repeatedScores = z.object({
  r2: meanSd,
  r2_log: meanSd,
  mae: meanSd,
  rmsle: meanSd,
  sesgo_alto: meanSd,
  sesgo_bajo: meanSd,
});
// Resultado de `python -m expotb.robustness` (no cambia los modelos servidos).
export const robustnessSchema = z.object({
  protocolo: z.looseObject({
    semillas: num,
    pliegues: num,
    n_paises: num,
    advertencia: z.string(),
  }),
  modelos: z.record(z.string(), repeatedScores),
  pliegues_ensamble: z.object({
    n: num,
    r2_min: num,
    r2_mediana: num,
    r2_max: num,
  }),
  ponderacion: z.object({
    pesos: z.record(z.string(), num),
    modelos: z.record(z.string(), repeatedScores),
  }),
  intervalo: z.object({
    nivel: num,
    global: num,
    por_ingreso: z.record(z.string(), num),
    por_incidencia: z.record(z.string(), num),
  }),
  sesgo_carga_alta: z.object({
    r2_particion: num,
    n_registros_alto: num,
    sesgo_medio_alto: num,
    paises: z.array(
      z.object({
        iso3: z.string(),
        pais: z.string(),
        n: num,
        observada_media: num,
        estimada_media: num,
        parte_del_sesgo: num,
      }),
    ),
  }),
  interacciones: z.object({
    modelo: z.string(),
    n_muestra: num,
    parte_interacciones: num,
    efectos_principales: numeric,
    pares: z.array(z.object({ a: z.string(), b: z.string(), valor: num })),
  }),
});
export type Robustness = z.infer<typeof robustnessSchema>;
const local = shap.extend({ base_value_log: num });

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
function validated<S extends z.ZodType>(
  result: { data?: unknown; error?: unknown; response: Response },
  schema: S,
): z.output<S> {
  if (!result.response.ok) {
    const detail = z.object({ detail: z.string() }).safeParse(result.error);
    throw new ApiError(
      result.response.status,
      detail.success
        ? detail.data.detail
        : "La API de ExpoTB no pudo completar la consulta.",
    );
  }
  const parsed = schema.safeParse(result.data);
  if (!parsed.success)
    throw new Error("La respuesta de la API no tiene el formato esperado.");
  return parsed.data;
}
export function expoClient(baseUrl = apiUrl) {
  const client = createClient<paths>({
    baseUrl: baseUrl.replace(/\/$/, ""),
    // Se resuelve fetch al llamar (no al crear el cliente) para poder simularlo en pruebas.
    fetch: (request) => globalThis.fetch(request),
  });
  return {
    health: async () =>
      validated(
        await client.GET("/health"),
        z.object({
          status: z.literal("ok"),
          modelos_cargados: z.array(z.string()),
        }),
      ),
    models: async (conjunto: ModelSet = DEFAULT_MODEL_SET) =>
      validated(
        await client.GET("/models", { params: { query: { conjunto } } }),
        z.array(
          z.object({ id: z.string(), nombre: z.string(), tipo: z.string() }),
        ),
      ),
    metrics: async (conjunto: ModelSet = DEFAULT_MODEL_SET) =>
      validated(
        await client.GET("/metrics", { params: { query: { conjunto } } }),
        metricsSchema,
      ),
    dataset: async () => validated(await client.GET("/dataset"), datasetSchema),
    predict: async (body: Indicators, conjunto: ModelSet = DEFAULT_MODEL_SET) =>
      validated(
        await client.POST("/predict", {
          body,
          params: { query: { conjunto } },
        }),
        numeric,
      ),
    interval: async (
      body: Indicators,
      conjunto: ModelSet = DEFAULT_MODEL_SET,
    ) => {
      const result = await client.POST("/predict/intervalo", {
        body,
        params: { query: { conjunto } },
      });
      return result.response.status === 404
        ? null
        : validated(result, interval);
    },
    explain: async (body: Indicators, conjunto: ModelSet = DEFAULT_MODEL_SET) =>
      validated(
        await client.POST("/explain", {
          body,
          params: { query: { conjunto } },
        }),
        local,
      ),
    global: async (conjunto: ModelSet = DEFAULT_MODEL_SET) =>
      validated(
        await client.GET("/explain/global", {
          params: { query: { conjunto } },
        }),
        shap,
      ),
    robustness: async (conjunto: ModelSet = DEFAULT_MODEL_SET) => {
      const result = await client.GET("/robustez", {
        params: { query: { conjunto } },
      });
      return result.response.status === 404
        ? null
        : validated(result, robustnessSchema);
    },
  };
}
export const api = expoClient();
// Consultas por conjunto de modelos; las versiones sin sufijo usan el modelo por defecto.
export const metricsQueryFor = (conjunto: ModelSet) => ({
  queryKey: ["metrics", conjunto],
  queryFn: () => api.metrics(conjunto),
});
export const metricsQuery = metricsQueryFor(DEFAULT_MODEL_SET);
export const datasetQuery = {
  queryKey: ["dataset"],
  // La API entrega los nombres de país en inglés; la interfaz los muestra en español.
  queryFn: async (): Promise<DatasetRow[]> => {
    const [rows, names] = await Promise.all([api.dataset(), spanishNames()]);
    return rows.map(
      (row) =>
        ({ ...row, country: names[row.iso3] ?? row.country }) as DatasetRow,
    );
  },
  staleTime: 300_000,
};
export const robustnessQueryFor = (conjunto: ModelSet) => ({
  queryKey: ["robustness", conjunto],
  // Los nombres de país llegan en inglés; se muestran en español.
  queryFn: async () => {
    const [data, names] = await Promise.all([
      api.robustness(conjunto),
      spanishNames(),
    ]);
    if (!data) return null;
    return {
      ...data,
      sesgo_carga_alta: {
        ...data.sesgo_carga_alta,
        paises: data.sesgo_carga_alta.paises.map((row) => ({
          ...row,
          pais: names[row.iso3] ?? row.pais,
        })),
      },
    };
  },
  staleTime: Infinity,
});
export const robustnessQuery = robustnessQueryFor(DEFAULT_MODEL_SET);
export const modelsQueryFor = (conjunto: ModelSet) => ({
  queryKey: ["models", conjunto],
  queryFn: () => api.models(conjunto),
});
export const modelsQuery = modelsQueryFor(DEFAULT_MODEL_SET);
export const modelLabels: Record<string, string> = {
  ridge: "Ridge",
  arbol_decision: "Árbol de Decisión",
  random_forest: "Random Forest",
  xgboost: "XGBoost",
  gradient_boosting: "Gradient Boosting",
  svr: "SVR",
  ensamble: "Ensamble (RF + XGB + SVR)",
};
export const modelType = (id: string) =>
  id === "ensamble"
    ? "Ensamble"
    : ["ridge", "arbol_decision"].includes(id)
      ? "Caja blanca"
      : "Caja negra";
