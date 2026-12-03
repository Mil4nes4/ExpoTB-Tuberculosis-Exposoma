import { deepseek } from "@ai-sdk/deepseek";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";
import { clienteAsistente, type Fila } from "@/lib/asistente";
import { featureKeys, valuesSchema } from "@/lib/scenario";
import { conjuntoValido, origenApi } from "@/lib/servidor";
import { extraNames } from "@/lib/country-names";
import world from "@/public/world-countries.json";

// La API entrega los nombres en inglés; el asistente responde en español.
const spanish: Record<string, string> = {
  ...extraNames,
  ...Object.fromEntries(
    Object.entries(world as Record<string, { name: string }>).map(
      ([iso3, item]) => [iso3, item.name],
    ),
  ),
};

// La API de Render puede tardar casi un minuto en despertar.
export const maxDuration = 60;

// Mismo origen que el puente /api/expotb que usa la página Predicción (antes solo se leía
// EXPOTB_API_URL y, sin ella, el asistente consultaba 127.0.0.1 y nunca obtenía la estimación).
const api = clienteAsistente(origenApi);
const lookup = z.object({
  pais: z.string().trim().min(1).max(120),
  anio: z.number().int().optional(),
});
const changesSchema = valuesSchema
  .partial()
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Indica qué indicador quieres cambiar y a qué valor.",
  );
const sessionSchema = z.object({
  pais: z.string().regex(/^[A-Z]{3}$/),
  anio: z.number().int(),
  cambios: valuesSchema.partial().strict(),
  conjunto: z.enum(["exposoma", "completo"]).optional(),
});

const normalize = (value: string) =>
  value.trim().normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const system = `Eres el asistente de ExpoTB. Responde brevemente en español.
Inicio resume los datos. Explorador muestra mapas y evolución por país.
Predicción y escenarios estima incidencia poblacional al cambiar indicadores.
Comparación contrasta métricas de los modelos. Explicabilidad muestra SHAP de XGBoost.
Para una cifra, un cambio de escenario o los valores usados, llama a la herramienta correspondiente.
Conserva el año histórico solicitado. Al dar una estimación, menciona su rango probable.
Si preguntan qué tan confiable es la estimación, llama a confiabilidad (no necesita país ni año). Usa códigos ISO3 cuando conozcas el país.
Si falta información imprescindible, pregunta. No inventes valores ni hagas pronósticos.
Haz una llamada a herramienta por paso. No ofrezcas diagnósticos ni inferencias causales.
Expresa la incidencia en casos por cada 100 000 habitantes.
Cuando una herramienta devuelve un error, comunícalo sin inventar cifras.`;

// Los cambios se validan y las estimaciones se vuelven a calcular en FastAPI.
function lastScenario(messages: UIMessage[]) {
  for (const message of messages.slice().reverse()) {
    if (message.role !== "assistant") continue;
    for (const part of message.parts.slice().reverse()) {
      if (
        (part.type !== "tool-estimar" && part.type !== "tool-modificar") ||
        !("output" in part)
      )
        continue;
      const state = z
        .object({ escenario: sessionSchema })
        .safeParse(part.output);
      if (state.success) return state.data.escenario;
    }
  }
}

export async function POST(request: Request) {
  if (!process.env.DEEPSEEK_API_KEY)
    return new Response(
      "El asistente estará disponible cuando se configure su acceso a DeepSeek.",
      { status: 503 },
    );
  const body: unknown = await request.json().catch(() => null);
  const envelope = z
    .object({
      messages: z
        .array(
          z.object({
            id: z.string().max(200),
            role: z.enum(["user", "assistant"]),
            parts: z.array(z.looseObject({ type: z.string() })).max(40),
          }),
        )
        .min(1)
        .max(80),
      conjunto: z.string().optional(),
    })
    .safeParse(body);
  if (!envelope.success || JSON.stringify(body).length > 160_000)
    return new Response("La conversación no tiene un formato válido.", {
      status: 400,
    });
  const messages = envelope.data.messages as UIMessage[];
  // mismo conjunto de modelos que eligió la persona en la cabecera
  const conjunto = conjuntoValido(envelope.data.conjunto ?? null);
  let scenario = lastScenario(messages);
  async function record(country: string, year?: number) {
    const rows = await api.dataset();
    const key = normalize(country);
    const matches = rows.filter(
      (row) =>
        normalize(row.iso3) === key ||
        normalize(row.country) === key ||
        normalize(spanish[row.iso3] ?? "") === key,
    );
    if (!matches.length)
      throw new Error(
        "No encontré ese país en ExpoTB. Indica su nombre completo o código ISO3.",
      );
    const codes = new Set(matches.map((row) => row.iso3));
    if (codes.size > 1)
      throw new Error(
        "Hay más de un país con ese nombre. Indica su código ISO3.",
      );
    const latest = matches.reduce((best, row) =>
      best.year >= row.year ? best : row,
    );
    const found =
      year === undefined ? latest : matches.find((row) => row.year === year);
    if (!found)
      throw new Error(
        `No hay datos históricos para ${spanish[latest.iso3] ?? country} en ${year}. Puedes consultar ${latest.year}, el último año disponible para ese país, o simular cambios sobre ese registro.`,
      );
    return found;
  }
  function indicators(row: Fila, changes: Record<string, number> = {}) {
    return {
      ...Object.fromEntries(featureKeys.map((key) => [key, row[key] ?? null])),
      income: row.income,
      ...changes,
    };
  }
  function describe(row: Fila) {
    return {
      pais: spanish[row.iso3] ?? row.country,
      iso3: row.iso3,
      anio: row.year,
    };
  }
  async function guarded<T>(callback: () => Promise<T>) {
    try {
      return await callback();
    } catch (error) {
      return {
        error:
          error instanceof Error && !(error instanceof TypeError)
            ? error.message
            : "La API de ExpoTB no está disponible. Inténtalo de nuevo.",
      };
    }
  }
  const tools = {
    consultar: tool({
      description:
        "Consulta los indicadores y la incidencia observada del país y año. Usa ISO3 si lo conoces.",
      inputSchema: lookup,
      execute: ({ pais, anio }) =>
        guarded(async () => {
          const row = await record(pais, anio);
          return {
            ...describe(row),
            incidencia_real: row.incidence,
            indicadores: indicators(row),
          };
        }),
    }),
    estimar: tool({
      description:
        "Estima la incidencia histórica de un país y año y guarda el escenario.",
      inputSchema: lookup,
      execute: ({ pais, anio }) =>
        guarded(async () => {
          const row = await record(pais, anio);
          const values = await api.entrada(row, conjunto);
          const r = await api.estimar(values, conjunto);
          scenario = { pais: row.iso3, anio: row.year, cambios: {}, conjunto };
          return {
            ...describe(row),
            escenario: scenario,
            conjunto,
            ensamble: r.ensamble,
            rango_probable: { nivel: r.nivel, inferior: r.inferior, superior: r.superior },
            incidencia_real: row.incidence,
            modelos: r.modelos,
            indicadores: values,
          };
        }),
    }),
    modificar: tool({
      description:
        "Modifica los indicadores del último escenario estimado. Envía valores absolutos.",
      inputSchema: z.object({ cambios: changesSchema }),
      execute: ({ cambios }) =>
        guarded(async () => {
          if (!scenario)
            return { error: "Primero pide una estimación para un país y año." };
          const previous = scenario;
          const conj = previous.conjunto ?? conjunto;
          const row = await record(previous.pais, previous.anio);
          const combined = { ...previous.cambios, ...cambios } as Record<string, number>;
          const values = await api.entrada(row, conj, combined);
          const [antes, despues] = await Promise.all([
            api.entrada(row, conj, previous.cambios as Record<string, number>).then((e) => api.estimar(e, conj)),
            api.estimar(values, conj),
          ]);
          scenario = { ...previous, cambios: combined, conjunto: conj };
          return {
            ...describe(row),
            escenario: scenario,
            conjunto: conj,
            ensamble: despues.ensamble,
            rango_probable: { nivel: despues.nivel, inferior: despues.inferior, superior: despues.superior },
            referencia: antes.ensamble,
            diferencia: despues.ensamble - antes.ensamble,
            indicadores: values,
          };
        }),
    }),
    mostrar_datos: tool({
      description:
        "Muestra los indicadores del último escenario, incluidos los cambios.",
      inputSchema: z.object({}),
      execute: () =>
        guarded(async () => {
          if (!scenario)
            return { error: "Primero pide una estimación para un país y año." };
          const row = await record(scenario.pais, scenario.anio);
          return {
            ...describe(row),
            indicadores: await api.entrada(row, scenario.conjunto ?? conjunto, scenario.cambios as Record<string, number>),
          };
        }),
    }),
    confiabilidad: tool({
      description:
        "Métricas de precisión del ensamble (R² y error medio) con datos de prueba y la cobertura del rango probable. No necesita país ni año.",
      inputSchema: z.object({}),
      execute: () => guarded(() => api.confiabilidad(scenario?.conjunto ?? conjunto)),
    }),
  };
  try {
    const result = streamText({
      model: deepseek(process.env.EXPOTB_CHAT_MODEL || "deepseek-flash"),
      system:
        system +
        (scenario
          ? `\nHay un escenario anterior para ${scenario.pais} (${scenario.anio}).`
          : "\nNo hay escenario anterior."),
      messages: await convertToModelMessages(messages),
      tools,
      stopWhen: stepCountIs(4),
      providerOptions: { deepseek: { thinking: { type: "disabled" } } },
      maxOutputTokens: 600,
      abortSignal: request.signal,
    });
    return result.toUIMessageStreamResponse({
      onError: () =>
        "El asistente no pudo conectarse con DeepSeek. Inténtalo de nuevo en un momento.",
    });
  } catch {
    return new Response(
      "No pude interpretar la conversación. Inicia una conversación nueva.",
      { status: 400 },
    );
  }
}
