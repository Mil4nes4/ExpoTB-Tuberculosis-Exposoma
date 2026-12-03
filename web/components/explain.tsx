"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import { api, datasetQuery } from "@/lib/api";
import { useModelSet } from "@/lib/model-set";
import { countries, years } from "@/lib/history";
import { useSharedCountry } from "@/lib/shared-country";
import { bars } from "@/lib/charts";
import {
  decodeValues,
  dimensions,
  features,
  number,
  percentage,
  preload,
  useScenario,
  type Feature,
  type Values,
} from "@/lib/scenario";
import { Chart } from "./chart";
import { Note } from "./common";
import { DataTable } from "./data-table";
import { DimensionBadge, dimensionTone } from "./dimension-icon";
import { EmptyState, LoadState } from "./state";
import { ShapLegend } from "./viz";
import { Interactions } from "./robustness";
import { Select, TabGroup } from "./ui/controls";
import { MaterialIcon } from "./material-icon";
import { ModelSetPicker } from "./model-set-picker";

const tabs = {
  global: "Importancia global",
  pais: "Un país",
  escenario: "Escenario actual",
};
const tabIds = ["global", "pais", "escenario"] as const;
const parsers = {
  pestana: parseAsStringLiteral(tabIds).withDefault("global"),
  escenario: parseAsString,
  pais: parseAsString,
  anio: parseAsInteger,
};
const featureDimension = (key: string) =>
  dimensions.find((item) => (item.keys as readonly string[]).includes(key));
const featureLabel = (key: string) =>
  Object.hasOwn(features, key) ? features[key as Feature].label : key;
const short = (label: string) => {
  const text = label.split(" (")[0] ?? label;
  return /^[A-Z]{2}/.test(text)
    ? text
    : text.charAt(0).toLocaleLowerCase("es") + text.slice(1);
};
const rowsFrom = (values: Record<string, number>) =>
  Object.entries(values)
    .map(([key, value]) => ({
      Factor: featureLabel(key),
      Dimensión: featureDimension(key)?.name ?? "",
      SHAP: value,
      color: featureDimension(key)?.color,
    }))
    .sort((a, b) => b.SHAP - a.SHAP);

export function Explain() {
  const [{ pestana, escenario, pais, anio }, setUrl] = useQueryStates(parsers);
  const scenario = useScenario();
  const decoded = decodeValues(escenario);
  const values = decoded ?? (scenario.defined ? scenario.values : undefined);
  const country = decoded ? pais : scenario.country;
  const year = decoded ? anio : scenario.year;
  const dataset = useQuery({
    ...datasetQuery,
    enabled: !!country && pestana === "escenario",
  });
  const name =
    dataset.data?.find((row) => row.iso3 === country)?.country ?? country;
  const label = name && year ? `${name} (${year})` : "escenario personalizado";
  return (
    <>
      <ModelSetPicker />
      <TabGroup
        tabs={tabs}
        value={pestana}
        change={(value) => {
          const next = tabIds.find((key) => key === value);
          if (next) void setUrl({ pestana: next });
        }}
      >
        {pestana === "global" ? (
          <Global />
        ) : pestana === "pais" ? (
          <CountryView
            pais={pais}
            anio={anio}
            select={(next) => void setUrl(next)}
          />
        ) : values ? (
          <Local values={values} label={label} />
        ) : (
          <EmptyState title="Aún no hay un escenario para explicar">
            Primero define un escenario en la página{" "}
            <Link href="/prediccion">Predicción y escenarios</Link>, o mira la
            explicación de un país real en la pestaña{" "}
            <button
              type="button"
              className="link-button"
              onClick={() => void setUrl({ pestana: "pais" })}
            >
              Un país
            </button>
            .
          </EmptyState>
        )}
      </TabGroup>
    </>
  );
}

// Aviso que acompaña al modelo completo: su quinta dimensión no es exposoma.
function ContextNote() {
  const { modelSet } = useModelSet();
  if (modelSet !== "completo") return null;
  return (
    <Note warn>
      <strong>Modelo completo.</strong> «Contexto sanitario» (mortalidad
      infantil, esperanza de vida, médicos, gasto de bolsillo y éxito del
      tratamiento) no es una dimensión del exposoma: son resultados de salud y
      del sistema sanitario, en parte afectados por la propia tuberculosis y el
      VIH. Su peso no indica que el entorno importe menos.
    </Note>
  );
}

function Global() {
  const { modelSet } = useModelSet();
  const query = useQuery({
    queryKey: ["shap", "global", modelSet],
    queryFn: () => api.global(modelSet),
  });
  if (!query.data)
    return (
      <LoadState
        shape="chart"
        label="Cargando la importancia global"
        pending={query.isPending}
        error={query.error}
        retry={() => void query.refetch()}
      />
    );
  const rows = rowsFrom(query.data.features);
  const factors = Object.entries(query.data.dimensions)
    .map(([name, value]) => ({
      name,
      value,
      color: dimensions.find((item) => item.name === name)?.color,
    }))
    .sort((a, b) => b.value - a.value);
  const [first, second] = rows;
  // Alto suficiente para que cada indicador lleve su nombre; los dos gráficos
  // comparten altura para que queden alineados lado a lado.
  const plotHeight = Math.max(355, 96 + rows.length * 24);
  return (
    <>
      {first && (
        <Note>
          <strong>En pocas palabras:</strong> el indicador que más pesa en las
          estimaciones es <strong>{short(first.Factor)}</strong> (
          {first.Dimensión})
          {second &&
            `, seguido de ${short(second.Factor)} (${second.Dimensión})`}
          . Por dimensión, la más influyente es{" "}
          <strong>{factors[0]?.name}</strong> y la menos influyente,{" "}
          {factors.at(-1)?.name}. Cuanto más larga la barra, más influye el
          factor en promedio; la barra no indica si sube o baja la incidencia.
        </Note>
      )}
      <div className="shap-intro">
        <ShapLegend />
        <div>
          <strong>Cómo leer estos gráficos</strong>
          <p>
            Cada barra resume cuánto influye un indicador, en promedio, sobre
            las estimaciones del modelo. El color indica la dimensión del
            exposoma.
          </p>
          <ul className="dim-legend">
            {dimensions
              .filter(({ name }) => name in query.data.dimensions)
              .map(({ name }) => (
                <li key={name} style={{ color: dimensionTone[name] }}>
                  <DimensionBadge name={name} size={15} />
                  {name}
                </li>
              ))}
          </ul>
        </div>
      </div>
      <h2 className="shap-title">Influencia media en las estimaciones</h2>
      <div className="split shap-split">
        <section className="plot-card">
          <h3 className="chart-heading">Por indicador</h3>
          <Chart
            height={plotHeight}
            label="Influencia media por indicador en escala logarítmica"
            option={bars(
              [...rows].reverse().map((row) => ({
                name: row.Factor,
                value: row.SHAP,
                color: row.color,
              })),
              {
                unit: "Influencia media (|SHAP|, escala log)",
                groups: Object.fromEntries(
                  dimensions.map(({ name, color }) => [name, color]),
                ),
              },
            )}
          />
        </section>
        <section className="plot-card">
          <h3 className="chart-heading">Por dimensión del exposoma</h3>
          <Chart
            height={plotHeight}
            label="Influencia media por dimensión en escala logarítmica"
            option={bars([...factors].reverse(), {
              unit: "Influencia media (|SHAP|, escala log)",
            })}
          />
        </section>
      </div>
      <ContextNote />
      <Interactions />
      <Note warn>
        <strong>Asociación, no causalidad.</strong> El desarrollo económico, el
        acceso a combustibles limpios y la urbanización se mueven juntos, así
        que el peso de un indicador también recoge el de los que lo acompañan.
        SHAP explica lo que el modelo aprendió, no el efecto de una
        intervención.
      </Note>
      <DataTable
        downloadOnly
        columns={["Factor", "Dimensión", "SHAP"]}
        rows={rows.map(({ Factor, Dimensión, SHAP }) => ({
          Factor,
          Dimensión,
          SHAP,
        }))}
        filename="expotb_shap_global.csv"
        label="Descargar importancia global (CSV)"
      />
    </>
  );
}

function Local({
  values,
  label,
  real,
}: {
  values: Values;
  label: string;
  real?: number | null;
}) {
  const { modelSet } = useModelSet();
  const shap = useQuery({
    queryKey: ["shap", modelSet, values],
    queryFn: () => api.explain(values, modelSet),
  });
  const prediction = useQuery({
    queryKey: ["predict", modelSet, values],
    queryFn: () => api.predict(values, modelSet),
  });
  const range = useQuery({
    queryKey: ["interval", modelSet, values],
    queryFn: () => api.interval(values, modelSet),
  });
  if (!shap.data)
    return (
      <LoadState
        shape="chart"
        label="Calculando las contribuciones SHAP"
        pending={shap.isPending}
        error={shap.error}
        retry={() => void shap.refetch()}
      />
    );
  const rows = rowsFrom(shap.data.features).map(
    ({ Factor, Dimensión, SHAP }) => ({
      Factor,
      Dimensión,
      SHAP,
      "Cambio aproximado": percentage(Math.expm1(SHAP), true),
      Efecto:
        SHAP > 0
          ? "Aumenta la incidencia"
          : SHAP < 0
            ? "Reduce la incidencia"
            : "Sin cambio",
    }),
  );
  const up = rows.find((row) => row.SHAP > 0);
  const down = rows.at(-1);
  const iv = range.data;
  return (
    <>
      <Note>
        <strong>Escenario:</strong> {label}.{" "}
        {prediction.data?.xgboost != null && (
          <>
            XGBoost parte de un valor promedio de{" "}
            <strong>{number(Math.expm1(shap.data.base_value_log), 0)}</strong>{" "}
            casos por 100 000 hab. y, con estos indicadores, llega a{" "}
            <strong>{number(prediction.data.xgboost, 0)}</strong>
            {real != null && (
              <>
                {" "}
                (la incidencia registrada fue de{" "}
                <strong>{number(real, 0)}</strong>)
              </>
            )}
            .{" "}
          </>
        )}
        {up && (
          <>
            El factor que más <strong>aumenta</strong> la estimación es{" "}
            <strong>{short(up.Factor)}</strong> (la sube cerca de un{" "}
            {percentage(Math.expm1(up.SHAP))}).{" "}
          </>
        )}
        {down && down.SHAP < 0 && (
          <>
            El que más la <strong>reduce</strong> es{" "}
            <strong>{short(down.Factor)}</strong> (la baja cerca de un{" "}
            {percentage(-Math.expm1(down.SHAP))}).
          </>
        )}
      </Note>
      <ContextNote />
      {iv && (
        <p className="muted">
          Estimación del ensamble para este escenario: {number(iv.ensamble)}{" "}
          casos por 100 000 hab. (rango plausible al {percentage(iv.nivel)}:{" "}
          {number(iv.inferior, 0)} a {number(iv.superior, 0)}). Las
          contribuciones se calculan sobre XGBoost, por eso su cifra puede
          diferir de la del ensamble.
        </p>
      )}
      <LoadState
        pending={prediction.isPending || range.isPending}
        error={prediction.error ?? range.error}
        retry={() => {
          void prediction.refetch();
          void range.refetch();
        }}
      />
      <div className="shap-intro">
        <ShapLegend local />
        <div>
          <strong>Cómo leer este gráfico</strong>
          <p>
            Las barras terracota empujan la estimación hacia arriba y las azules
            hacia abajo, respecto del valor promedio del modelo.
          </p>
        </div>
      </div>
      {prediction.data?.xgboost != null && (
        <div className="shap-flow">
          <div>
            <small>Valor promedio</small>
            <strong>{number(Math.expm1(shap.data.base_value_log), 0)}</strong>
          </div>
          <span aria-hidden className="xi">
            arrow_forward
          </span>
          <div>
            <small>Con este escenario (XGBoost)</small>
            <strong>{number(prediction.data.xgboost, 0)}</strong>
          </div>
          <p>casos por 100 000 hab.</p>
        </div>
      )}
      <section className="plot-card">
        <h2 className="shap-title">Contribución de cada indicador</h2>
        <Chart
          height={84 + rows.length * 24}
          label="Contribución SHAP. A la izquierda reduce la estimación, a la derecha la aumenta."
          option={bars(
            [...rows].reverse().map((row) => ({
              name: row.Factor,
              value: row.SHAP,
              color: row.SHAP > 0 ? "#b24a2a" : "#2f5f8f",
            })),
            { unit: "Contribución SHAP (escala log)" },
          )}
        />
      </section>
      <DataTable
        downloadOnly
        columns={["Factor", "Dimensión", "SHAP", "Cambio aproximado", "Efecto"]}
        rows={rows}
        filename="expotb_shap_escenario.csv"
        label="Descargar contribuciones (CSV)"
      />
      <section className="panel-section">
        <h2>Contribución por dimensión</h2>
        <dl className="dim-cards">
          {Object.entries(shap.data.dimensions).map(([name, value]) => (
            <div
              key={name}
              className="dim-card"
              style={{
                borderTopColor: dimensions.find((d) => d.name === name)?.color,
              }}
            >
              <dt>
                <DimensionBadge name={name} size={18} />
                {name}
              </dt>
              <dd
                className="xvalue"
                style={{ color: value > 0 ? "#a8412a" : "#2f5f8f" }}
              >
                {(value >= 0 ? "+" : "") + number(value, 3, 3)}
              </dd>
              <dd className="xsub">
                {value > 0 ? "aumenta" : value < 0 ? "reduce" : "sin cambio en"}{" "}
                la incidencia (≈ {percentage(Math.expm1(value), true)})
              </dd>
            </div>
          ))}
        </dl>
        <p className="muted">
          El porcentaje es aproximado: los valores SHAP están en escala log(1 +
          incidencia), así que cada contribución multiplica la estimación en
          lugar de sumarle casos. Es una asociación, no un efecto causal.
        </p>
      </section>
    </>
  );
}

// Explicación centrada en un país real: sus indicadores de un año, qué los
// empuja hacia arriba o hacia abajo y qué cambió desde su primer año con datos.
function CountryView({
  pais,
  anio,
  select,
}: {
  pais: string | null;
  anio: number | null;
  select: (next: { pais?: string | null; anio?: number | null }) => void;
}) {
  const dataset = useQuery(datasetQuery);
  const registry = useMemo(() => countries(dataset.data ?? []), [dataset.data]);
  useSharedCountry({
    current: pais,
    apply: (code) => select({ pais: code, anio: null }),
    ready: registry.length > 0,
    known: (code) => registry.some(([id]) => id === code),
  });
  const code =
    pais && registry.some(([id]) => id === pais)
      ? pais
      : registry.some(([id]) => id === "PER")
        ? "PER"
        : (registry[0]?.[0] ?? "");
  const rows = useMemo(
    () =>
      (dataset.data ?? [])
        .filter((row) => row.iso3 === code)
        .sort((a, b) => a.year - b.year),
    [dataset.data, code],
  );
  const available = years(rows);
  const year =
    anio != null && available.includes(anio) ? anio : available.at(-1);
  const row = rows.find((item) => item.year === year);
  const first = rows[0];
  const values = useMemo(() => (row ? preload(row) : undefined), [row]);
  const firstValues = useMemo(
    () => (first ? preload(first) : undefined),
    [first],
  );
  const compare = !!firstValues && !!row && first?.year !== row.year;
  const { modelSet } = useModelSet();
  const before = useQuery({
    queryKey: ["shap", modelSet, firstValues],
    queryFn: () => api.explain(firstValues!, modelSet),
    enabled: compare,
  });
  const now = useQuery({
    queryKey: ["shap", modelSet, values],
    queryFn: () => api.explain(values!, modelSet),
    enabled: !!values,
  });
  if (!dataset.data)
    return (
      <LoadState
        label="Cargando países"
        pending={dataset.isPending}
        error={dataset.error}
        retry={() => void dataset.refetch()}
      />
    );
  const changes =
    compare && before.data && now.data
      ? dimensions
          .filter(({ name }) => name in now.data.dimensions)
          .map(({ name, color }) => ({
            name,
            color,
            from: before.data.dimensions[name] ?? 0,
            to: now.data.dimensions[name] ?? 0,
          }))
      : [];
  const span = Math.max(
    0.05,
    ...changes.flatMap((item) => [Math.abs(item.from), Math.abs(item.to)]),
  );
  const at = (value: number) => 50 + (value / span) * 46;
  const biggest = [...changes].sort(
    (a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from),
  )[0];
  const signed = (value: number) =>
    (value >= 0 ? "+" : "") + number(value, 2, 2);
  return (
    <>
      <section className="panel preload-panel">
        <h2>Elegir un país</h2>
        <div className="preload-fields">
          <Select
            label="País"
            value={code}
            options={registry}
            change={(value) => select({ pais: value, anio: null })}
          />
          {row && (
            <Select
              label="Año"
              value={String(row.year)}
              options={available.map((item) => [String(item), String(item)])}
              change={(value) => select({ pais: code, anio: Number(value) })}
            />
          )}
        </div>
        <p className="muted">
          Se usan los indicadores registrados para ese país y año (si falta
          alguno, toma un valor de ejemplo). El país elegido se recuerda al
          pasar al Explorador o a Predicción.
        </p>
      </section>
      {values && row ? (
        <>
          <Local
            values={values}
            label={`${row.country} (${row.year})`}
            real={row.incidence}
          />
          {changes.length > 0 && first && (
            <section className="panel-section">
              <h2>
                Qué cambió entre {first.year} y {row.year}
              </h2>
              <p>
                Contribución de cada dimensión a la estimación de {row.country}{" "}
                en su primer año con datos y en {row.year}.
                {biggest && (
                  <>
                    {" "}
                    La que más se movió es <strong>{biggest.name}</strong>:
                    {biggest.to < biggest.from
                      ? " ahora empuja la estimación menos hacia arriba (o más hacia abajo)."
                      : " ahora empuja la estimación más hacia arriba (o menos hacia abajo)."}
                  </>
                )}
              </p>
              <ul className="shift-list">
                {changes.map((item) => (
                  <li key={item.name}>
                    <span className="shift-name">
                      <DimensionBadge name={item.name} size={16} />
                      {item.name}
                    </span>
                    <span
                      className="shift-track"
                      role="img"
                      aria-label={`${item.name}: de ${signed(item.from)} en ${first.year} a ${signed(item.to)} en ${row.year}`}
                    >
                      <i className="shift-zero" />
                      <i
                        className="shift-line"
                        style={{
                          left: `${Math.min(at(item.from), at(item.to))}%`,
                          width: `${Math.abs(at(item.to) - at(item.from))}%`,
                          background: item.color,
                        }}
                      />
                      <b
                        className="shift-dot from"
                        style={{ left: `${at(item.from)}%` }}
                      />
                      <b
                        className="shift-dot to"
                        style={{
                          left: `${at(item.to)}%`,
                          background: item.color,
                        }}
                      />
                    </span>
                    <span className="shift-values">
                      {signed(item.from)} → {signed(item.to)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="muted">
                Punto claro: {first.year}; punto de color: {row.year}. A la
                derecha de la línea central la dimensión sube la estimación y a
                la izquierda la baja (SHAP en escala log).
              </p>
            </section>
          )}
          <LoadState
            pending={compare && before.isPending}
            error={before.error}
            retry={() => void before.refetch()}
          />
          <Link
            className="page-link"
            href={{
              pathname: "/prediccion",
              query: { pais: code, anio: row.year },
            }}
          >
            <MaterialIcon name="tune" />
            Ajustar los indicadores de {row.country} en Predicción y escenarios
          </Link>
        </>
      ) : (
        <EmptyState title="Sin datos para ese país">
          Elige otro país o año.
        </EmptyState>
      )}
    </>
  );
}
