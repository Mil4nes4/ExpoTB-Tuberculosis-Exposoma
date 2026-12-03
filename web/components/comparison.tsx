"use client";

import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import {
  metricsQueryFor,
  modelLabels,
  modelType,
  robustnessQueryFor,
  type Metrics,
} from "@/lib/api";
import { modelSets, useModelSet } from "@/lib/model-set";
import { ModelSetPicker } from "./model-set-picker";
import { bars, grouped } from "@/lib/charts";
import { number } from "@/lib/scenario";
import { Chart } from "./chart";
import { Guide, Note } from "./common";
import { DataTable } from "./data-table";
import { BiasOrigin, RepeatedValidation } from "./robustness";
import { MaterialIcon } from "./material-icon";
import { LoadState } from "./state";
import { Dumbbell } from "./viz";
import { R2Lamina } from "./r2-lamina";
import { Select, TabGroup } from "./ui/controls";

const protocols = ["aleatorio", "por_pais", "temporal"] as const;
type Protocol = (typeof protocols)[number];
const tabs = {
  general: "Visión general",
  aleatorio: "Aleatorio",
  por_pais: "Por país",
  temporal: "Temporal",
  errores: "Líneas base y errores",
};
const tabIds = ["general", ...protocols, "errores"] as const;
const details = {
  aleatorio: [
    "Referencia y comparación con otros estudios",
    "Los registros se sortean al azar entre entrenamiento (80 %) y prueba (20 %). Se aplica validación cruzada de cinco particiones al conjunto de entrenamiento. Un mismo país puede aparecer en ambos lados, por eso tiende a ser optimista.",
  ],
  por_pais: [
    "¿Qué tan bien generaliza a países que no vio?",
    "La partición separa países completos: ningún país está a la vez en entrenamiento y prueba, y la validación cruzada usa GroupKFold por código ISO3.",
  ],
  temporal: [
    "¿Qué tan bien anticipa años futuros?",
    "Se entrena con 2000–2015 y se evalúa con 2016–2019. Es una sola partición de cuatro años.",
  ],
};
const metricNames = ["R²", "MAE", "RMSE", "R² (log)", "RMSLE"] as const;
type Metric = (typeof metricNames)[number];
const cvColumns = [
  "R² validación cruzada",
  "Desviación estándar de R² (VC)",
  "MAE validación cruzada",
  "RMSE validación cruzada",
];
const modelColors: Record<string, string> = {
  "Caja blanca": "#7a8a99",
  "Caja negra": "#b24a2a",
  Ensamble: "#2f5f8f",
};
const modelName = (id: string) => modelLabels[id] ?? id;

function protocolRows(metrics: Metrics, protocol: Protocol) {
  return Object.entries(metrics.modelos)
    .map(([id, value]) => {
      const test =
        protocol === "aleatorio"
          ? value.prueba
          : protocol === "temporal"
            ? value.temporal
            : value.por_pais.prueba;
      const cv =
        protocol === "aleatorio"
          ? value.cv
          : protocol === "por_pais"
            ? value.por_pais.cv
            : undefined;
      return {
        Modelo: modelName(id),
        Tipo: modelType(id),
        "R²": test.r2,
        MAE: test.mae,
        RMSE: test.rmse,
        "R² (log)": test.r2_log,
        RMSLE: test.rmsle,
        "R² validación cruzada": cv?.r2?.media,
        "Desviación estándar de R² (VC)": cv?.r2?.std,
        "MAE validación cruzada": cv?.mae?.media,
        "RMSE validación cruzada": cv?.rmse?.media,
      };
    })
    .sort((a, b) => b["R²"] - a["R²"]);
}

// Los dos modelos servidos lado a lado (ensamble), para elegir con datos.
function ModelSetSummary() {
  const metrics = useQueries({
    queries: modelSets.map((item) => metricsQueryFor(item.id)),
  });
  const robust = useQueries({
    queries: modelSets.map((item) => robustnessQueryFor(item.id)),
  });
  if (metrics.some((item) => !item.data)) return null;
  const pick = (index: number) => {
    const data = metrics[index]!.data!;
    const ens = data.modelos.ensamble;
    const rep = robust[index]?.data?.modelos.ensamble;
    return {
      "R², partición aleatoria": ens?.prueba.r2,
      "R², países no vistos": ens?.por_pais.prueba.r2,
      "R² log, países no vistos": ens?.por_pais.prueba.r2_log,
      "R², por país repetida (25 pliegues)": rep?.r2.media,
      "R², prueba temporal 2016–2019": ens?.temporal.r2,
      "Cobertura del intervalo del 80 %": data.intervalo?.cobertura_por_pais,
    } as Record<string, number | null | undefined>;
  };
  const [a, b] = [pick(0), pick(1)];
  const rows = Object.keys(a).map((name) => ({
    Métrica: name,
    [modelSets[0]!.label]: a[name],
    [modelSets[1]!.label]: b[name],
  }));
  return (
    <section className="panel-section">
      <h2>Los dos modelos servidos</h2>
      <p className="muted">
        Ensamble de cada modelo. El completo estima con más precisión; el del
        exposoma es el que responde a la pregunta del trabajo (cuánto explica el
        entorno) y es el que se usa por defecto. La cobertura del intervalo
        debería acercarse al 80 %.
      </p>
      <DataTable
        columns={["Métrica", modelSets[0]!.label, modelSets[1]!.label]}
        rows={rows}
      />
    </section>
  );
}

export function Comparison() {
  const { modelSet } = useModelSet();
  const metrics = useQuery(metricsQueryFor(modelSet));
  const [tab, setTab] = useQueryState(
    "pestana",
    parseAsStringLiteral(tabIds).withDefault("general"),
  );
  const [metric, setMetric] = useState<Metric>("R²");
  if (!metrics.data)
    return (
      <LoadState
        shape="cards"
        label="Cargando las métricas de los modelos"
        pending={metrics.isPending}
        error={metrics.error}
        retry={() => void metrics.refetch()}
      />
    );
  const data = metrics.data;
  const tables = {
    aleatorio: protocolRows(data, "aleatorio"),
    por_pais: protocolRows(data, "por_pais"),
    temporal: protocolRows(data, "temporal"),
  };
  const available = metricNames.filter((name) =>
    tables.aleatorio.some((row) => row[name] != null),
  );
  const active = available.includes(metric) ? metric : "R²";
  const metricSelect = (
    <fieldset className="metric-options">
      <legend>Métrica</legend>
      <div className="radio-row">
        {available.map((item) => (
          <label key={item}>
            <input
              type="radio"
              name="metrica"
              checked={active === item}
              onChange={() => setMetric(item)}
            />
            {item}
          </label>
        ))}
      </div>
    </fieldset>
  );
  const general = tables.aleatorio.map((row) => ({
    Modelo: row.Modelo,
    Aleatorio: row[active],
    "Por país": tables.por_pais.find((item) => item.Modelo === row.Modelo)?.[
      active
    ],
    Temporal: tables.temporal.find((item) => item.Modelo === row.Modelo)?.[
      active
    ],
    "Validación cruzada":
      active === "R²"
        ? row["R² validación cruzada"]
        : active === "MAE"
          ? row["MAE validación cruzada"]
          : active === "RMSE"
            ? row["RMSE validación cruzada"]
            : undefined,
  }));
  const evaluationKeys = (
    ["Aleatorio", "Por país", "Temporal", "Validación cruzada"] as const
  ).filter((key) => general.some((row) => row[key] != null));
  const opt = data.optimizacion;
  return (
    <>
      <ModelSetPicker />
      <ModelSetSummary />
      <p className="muted">
        {number(data.n_registros, 0)} registros país-año de{" "}
        {number(data.n_paises, 0)} países.{" "}
        {opt?.activa
          ? `Hiperparámetros optimizados con búsqueda aleatoria (${opt.n_iteraciones ?? "—"} combinaciones por modelo) dentro de la validación cruzada de cada protocolo, solo con datos de entrenamiento.`
          : "Hiperparámetros por defecto."}{" "}
        random_state = 42.
      </p>
      <dl className="best-grid">
        {protocols.map((key) => {
          const best = tables[key][0];
          return (
            <div
              key={key}
              className="best-card"
              style={{ borderTopColor: modelColors[best?.Tipo ?? ""] }}
            >
              <dt>Mejor R² · {tabs[key]}</dt>
              <dd className="best-value">{number(best?.["R²"], 3, 3)}</dd>
              <dd className="best-model">
                <span className="best-badge">
                  <MaterialIcon name="emoji_events" size={15} />
                  Mejor modelo
                </span>
                {best?.Modelo}
                <small>{best?.Tipo}</small>
              </dd>
            </div>
          );
        })}
      </dl>
      <TabGroup
        tabs={tabs}
        value={tab}
        change={(value) => {
          const next = tabIds.find((key) => key === value);
          if (next) void setTab(next);
        }}
      >
        {tab === "general" && (
          <>
            <R2Lamina metrics={data} />
            <section>
              <h2>Visión general</h2>
              {metricSelect}
              <Chart
                label={`Comparación de ${active} por modelo y protocolo`}
                option={grouped(
                  general.map((row) => row.Modelo),
                  evaluationKeys.map((name) => ({
                    name,
                    data: general.map((row) => row[name] ?? null),
                  })),
                  { unit: active, categories: "Modelo" },
                )}
                height={430}
              />
            </section>
            <section className="panel-section">
              <h3>¿Cuánto se pierde al evaluar con países nuevos?</h3>
              <p className="muted">
                Cada fila une el R² con registros al azar y el R² con países que
                el modelo no vio. Cuanto más larga la línea, menos generaliza.
              </p>
              <Dumbbell
                label="R² aleatorio frente a R² por país, por modelo"
                aLabel="Aleatorio"
                bLabel="Por país"
                rows={[...tables.aleatorio]
                  .sort((a, b) => b["R²"] - a["R²"])
                  .map((row) => ({
                    name: row.Modelo,
                    a: row["R²"],
                    b:
                      tables.por_pais.find(
                        (item) => item.Modelo === row.Modelo,
                      )?.["R²"] ?? null,
                    color: modelColors[row.Tipo] ?? "#b24a2a",
                  }))}
              />
            </section>
            <DataTable
              compact
              columns={["Modelo", ...evaluationKeys]}
              rows={[...general].sort((a, b) =>
                a.Modelo.localeCompare(b.Modelo, "es"),
              )}
              filename="expotb_comparacion.csv"
              label="Descargar comparación (CSV)"
            />
            <Note warn>
              <strong>El R² aleatorio es optimista.</strong> El modelo reconoce
              países que ya vio durante el entrenamiento. Al separar países
              completos, el desempeño baja de forma marcada. Esa cifra es la más
              realista para estimar la incidencia en un país nuevo.
            </Note>
          </>
        )}
        {tab !== "general" && tab !== "errores" && (
          <>
            <section>
              <h2>{details[tab][0]}</h2>
              <Note>{details[tab][1]}</Note>
              <p className="best-banner">
                <MaterialIcon name="emoji_events" size={18} />
                Mejor R² en este protocolo:{" "}
                <strong>{tables[tab][0]?.Modelo}</strong> (
                {number(tables[tab][0]?.["R²"], 3, 3)})
              </p>
              {metricSelect}
              <div className="wide-plot">
                <Chart
                  height={380}
                  label={`${active} · ${tabs[tab]}`}
                  option={bars(
                    tables[tab]
                      .flatMap((row) =>
                        row[active] == null
                          ? []
                          : [
                              {
                                name: row.Modelo,
                                value: row[active],
                                color: modelColors[row.Tipo],
                              },
                            ],
                      )
                      .sort((a, b) =>
                        active.startsWith("R²")
                          ? a.value - b.value
                          : b.value - a.value,
                      ),
                    {
                      groups: modelColors,
                      unit: active,
                      labels: active.startsWith("R²") ? 3 : 1,
                    },
                  )}
                />
              </div>
            </section>
            <DataTable
              compact
              columns={[
                "Modelo",
                "Tipo",
                ...available,
                ...(tab === "temporal" ? [] : cvColumns),
              ]}
              rows={tables[tab]}
              filename={`expotb_validacion_${tab}.csv`}
            />
          </>
        )}
        {tab === "por_pais" && (
          <RepeatedValidation
            single={data.modelos.ensamble?.por_pais.prueba.r2}
          />
        )}
        {tab === "errores" && (
          <>
            <Diagnostics metrics={data} tables={tables} />
            <BiasOrigin />
          </>
        )}
      </TabGroup>
    </>
  );
}

function Diagnostics({
  metrics,
  tables,
}: {
  metrics: Metrics;
  tables: Record<Protocol, ReturnType<typeof protocolRows>>;
}) {
  const ids = Object.keys(metrics.modelos);
  const { modelSet } = useModelSet();
  const [model, setModel] = useState(
    ids.includes("ensamble") ? "ensamble" : (ids[0] ?? ""),
  );
  const strat = metrics.modelos[model]?.por_pais.estratificado;
  const references = [
    ["mediana_global", "Mediana global"],
    ["mediana_por_ingreso", "Mediana por grupo de ingreso"],
  ] as const;
  const baselines = protocols.flatMap((key) => {
    const best = [...tables[key]]
      .filter((row) => row["R² (log)"] != null)
      .sort((a, b) => (b["R² (log)"] ?? 0) - (a["R² (log)"] ?? 0))[0];
    const entries = references.flatMap(([id, name]) => {
      const value = metrics.linea_base?.[id]?.[key];
      return value
        ? [
            {
              Protocolo: tabs[key],
              Referencia: name as string,
              Modelo: "—",
              "R²": value.r2,
              "R² (log)": value.r2_log,
              MAE: value.mae,
              RMSLE: value.rmsle,
            },
          ]
        : [];
    });
    if (best && entries.length)
      entries.push({
        Protocolo: tabs[key],
        Referencia: "Mejor modelo ExpoTB",
        Modelo: best.Modelo,
        "R²": best["R²"],
        "R² (log)": best["R² (log)"],
        MAE: best.MAE,
        RMSLE: best.RMSLE,
      });
    return entries;
  });
  const baselineNames = [...new Set(baselines.map((row) => row.Referencia))];
  const incidence = Object.entries(strat?.por_incidencia ?? {}).map(
    ([key, value]) => ({
      "Incidencia real": key,
      Registros: value.n,
      MAE: value.mae,
      Sesgo: value.sesgo,
    }),
  );
  const byIncome = ["LIC", "LMC", "UMC", "HIC"].flatMap((key) => {
    const value = strat?.por_ingreso[key];
    return value
      ? [
          {
            "Grupo de ingreso": key,
            Registros: value.n,
            MAE: value.mae,
            RMSLE: value.rmsle,
          },
        ]
      : [];
  });
  const heatRows = [
    ...incidence.map((row) => ({
      label: row["Incidencia real"],
      value: row.MAE,
    })),
    ...byIncome.map((row) => ({
      label: row["Grupo de ingreso"],
      value: row.MAE,
    })),
  ];
  const params = Object.entries(
    metrics.optimizacion?.hiperparametros ?? {},
  ).flatMap(([protocol, models]) =>
    Object.entries(models).map(([id, values]) => ({
      Protocolo: protocols.find((key) => key === protocol)
        ? tabs[protocol as Protocol]
        : protocol,
      Modelo: modelName(id),
      Hiperparámetros: Object.entries(values)
        .map(([key, value]) => `${key}=${String(value)}`)
        .join(", "),
    })),
  );
  return (
    <>
      <section>
        <h3>¿Cuánto aporta el exposoma frente a no usarlo?</h3>
        <Note>
          Las líneas base predicen sin mirar los{" "}
          {modelSet === "completo" ? 21 : 16} indicadores del modelo: la{" "}
          <strong>mediana global</strong> responde siempre lo mismo y la{" "}
          <strong>mediana por grupo de ingreso</strong> solo conoce si el país
          es de ingreso bajo, medio o alto. Un modelo útil debe superarlas con
          claridad, sobre todo en el protocolo por país.
        </Note>
        {baselines.length ? (
          <>
            <div className="wide-plot">
              <Chart
                height={360}
                label="Comparación de las líneas base y los modelos en R² logarítmico"
                option={grouped(
                  protocols.map((key) => tabs[key]),
                  baselineNames.map((name) => ({
                    name,
                    data: protocols.map(
                      (key) =>
                        baselines.find(
                          (row) =>
                            row.Referencia === name &&
                            row.Protocolo === tabs[key],
                        )?.["R² (log)"] ?? null,
                    ),
                  })),
                  { unit: "R² (log)", categories: "Protocolo" },
                )}
              />
            </div>
            <DataTable
              compact
              columns={[
                "Protocolo",
                "Referencia",
                "Modelo",
                "R²",
                "R² (log)",
                "MAE",
                "RMSLE",
              ]}
              rows={baselines}
              filename="expotb_lineas_base.csv"
              label="Descargar líneas base (CSV)"
            />
          </>
        ) : (
          <p>Vuelve a entrenar para calcular las líneas base.</p>
        )}
      </section>
      <section className="panel-section">
        <h3>¿Dónde se equivoca más el modelo?</h3>
        <Note>
          Se evalúa en países que el modelo no vio. El <strong>sesgo</strong> es
          la estimación menos el valor real: un valor negativo indica que el
          modelo subestima.
        </Note>
        <Select
          label="Modelo"
          value={model}
          options={ids.map((id) => [id, modelName(id)])}
          change={setModel}
        />
        {strat ? (
          <>
            <div className="split">
              <div>
                <h3 className="chart-heading">
                  Error absoluto medio por nivel de incidencia (por 100 000
                  hab.)
                </h3>
                <Chart
                  label="MAE por incidencia real"
                  option={grouped(
                    incidence.map((row) => row["Incidencia real"]),
                    [
                      {
                        name: "MAE",
                        data: incidence.map((row) => row.MAE ?? null),
                      },
                    ],
                  )}
                />
              </div>
              <div>
                <h3 className="chart-heading">
                  Error relativo (RMSLE) por grupo de ingreso
                </h3>
                <Chart
                  label="RMSLE por grupo de ingreso"
                  option={grouped(
                    byIncome.map((row) => row["Grupo de ingreso"]),
                    [
                      {
                        name: "RMSLE",
                        data: byIncome.map((row) => row.RMSLE ?? null),
                      },
                    ],
                  )}
                />
              </div>
            </div>
            <DataTable
              compact
              columns={["Incidencia real", "Registros", "MAE", "Sesgo"]}
              rows={incidence}
            />
            <DataTable
              compact
              columns={["Grupo de ingreso", "Registros", "MAE", "RMSLE"]}
              rows={byIncome}
            />
            <Note>
              LIC: ingreso bajo · LMC: ingreso medio bajo · UMC: ingreso medio
              alto · HIC: ingreso alto.
            </Note>
            <Guide title="Mapa de calor de errores" icon="grid_on">
              <h3>Error absoluto medio por estrato</h3>
              <Chart
                height={180}
                label="Mapa de calor de MAE por nivel de incidencia e ingreso. Valores disponibles en las tablas."
                option={{
                  grid: { top: 5, bottom: 75, left: 8, right: 8 },
                  xAxis: {
                    type: "category",
                    data: heatRows.map((row) => row.label),
                    axisLabel: { interval: 0, rotate: 24 },
                  },
                  yAxis: { type: "category", data: ["MAE"], show: false },
                  visualMap: {
                    min: 0,
                    max: Math.max(1, ...heatRows.map((row) => row.value ?? 0)),
                    orient: "horizontal",
                    left: "center",
                    bottom: 0,
                    inRange: { color: ["#f5e8cf", "#a8412a"] },
                  },
                  tooltip: { renderMode: "richText" },
                  series: [
                    {
                      type: "heatmap",
                      data: heatRows.flatMap((row, index) =>
                        row.value == null ? [] : [[index, 0, row.value]],
                      ),
                    },
                  ],
                }}
              />
            </Guide>
          </>
        ) : (
          <p>Vuelve a entrenar para obtener los errores por grupo.</p>
        )}
      </section>
      {params.length > 0 && (
        <details className="guide">
          <summary>Hiperparámetros elegidos por protocolo</summary>
          <DataTable
            compact
            columns={["Protocolo", "Modelo", "Hiperparámetros"]}
            rows={params}
          />
          <p className="muted">
            El ensamble reutiliza los hiperparámetros de Random Forest, XGBoost
            y SVR. Los modelos que sirve la API se entrenan con el 80 %
            aleatorio y los hiperparámetros del protocolo por país.
          </p>
        </details>
      )}
    </>
  );
}
