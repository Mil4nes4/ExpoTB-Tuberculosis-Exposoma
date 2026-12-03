"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { parseAsInteger, parseAsString, useQueryStates } from "nuqs";
import type { EChartsOption, GaugeSeriesOption } from "echarts";
import {
  api,
  datasetQuery,
  modelLabels,
  modelsQueryFor,
  modelType,
} from "@/lib/api";
import { useModelSet } from "@/lib/model-set";
import { bars } from "@/lib/charts";
import { countries, years } from "@/lib/history";
import { useSharedCountry } from "@/lib/shared-country";
import { useMedia } from "@/lib/use-media";
import {
  decodeValues,
  dimensions,
  exposomeDimensions,
  featureKeys,
  features,
  number,
  percentage,
  preload,
  useScenario,
  type Values,
} from "@/lib/scenario";
import { Chart } from "./chart";
import { Guide, Kpis, Note } from "./common";
import { DimensionBadge, dimensionTone } from "./dimension-icon";
import { LoadState } from "./state";
import { IntervalBar } from "./viz";
import { PeopleLens } from "./people-lens";
import { MaterialIcon } from "./material-icon";
import { DataTable } from "./data-table";
import { Range, Select } from "./ui/controls";
import { Term } from "./term";
import { ModelSetPicker } from "./model-set-picker";

const columns = ["Modelo", "Tipo", "Incidencia estimada"];
const colors: Record<string, string> = {
  "Caja blanca": "#7a8a99",
  "Caja negra": "#b24a2a",
  Ensamble: "#2f5f8f",
};
const queryParsers = {
  pais: parseAsString.withDefault(""),
  anio: parseAsInteger,
  escenario: parseAsString,
};
// Metas rápidas: cambios concretos y fáciles de explicar sobre el escenario.
const presets: {
  label: string;
  detail: string;
  dimension: string;
  values: Partial<Values>;
}[] = [
  {
    label: "Aire según la guía OMS",
    detail: "PM2.5 en 5 µg/m³, el valor guía anual de la OMS (2021)",
    dimension: "Externa",
    values: { pm25: 5 },
  },
  {
    label: "Cocina limpia para todos",
    detail: "100 % de la población cocina con combustibles limpios",
    dimension: "Hogar",
    values: { clean_fuel: 100 },
  },
  {
    label: "Saneamiento universal",
    detail: "100 % de la población con saneamiento básico",
    dimension: "Hogar",
    values: { sanitation: 100 },
  },
  {
    label: "BCG casi universal",
    detail: "Cobertura de la vacuna BCG en 99 %",
    dimension: "Biológica",
    values: { bcg: 99 },
  },
];

function useDebounced(values: Values) {
  const [stable, setStable] = useState(values);
  useEffect(() => {
    const id = window.setTimeout(() => setStable(values), 240);
    return () => window.clearTimeout(id);
  }, [values]);
  return stable;
}

export function Prediction() {
  const [{ pais, anio, escenario }, setUrl] = useQueryStates(queryParsers);
  const dataset = useQuery(datasetQuery);
  const { modelSet } = useModelSet();
  const models = useQuery(modelsQueryFor(modelSet));
  // Con el modelo del exposoma no se muestran los controles de contexto
  // sanitario: ese modelo no los usa.
  const shownDimensions =
    modelSet === "completo" ? dimensions : exposomeDimensions;
  const { country, year, values, reference, update } = useScenario();
  const [shared, setShared] = useState("");
  const registry = useMemo(() => countries(dataset.data ?? []), [dataset.data]);
  const countryRows = useMemo(
    () => dataset.data?.filter((row) => row.iso3 === pais) ?? [],
    [dataset.data, pais],
  );
  const availableYears = useMemo(() => years(countryRows), [countryRows]);
  useSharedCountry({
    current: pais,
    apply: (code) => void setUrl({ pais: code, anio: null }),
    ready: registry.length > 0,
    known: (code) => registry.some(([id]) => id === code),
    enabled: !escenario,
  });
  const selectedYear =
    anio != null && availableYears.includes(anio)
      ? anio
      : (availableYears.at(-1) ?? null);
  const base = countryRows.find((row) => row.year === selectedYear);
  const baseValues = useMemo(() => preload(base), [base]);
  const linked = useMemo(() => decodeValues(escenario), [escenario]);
  const selected = pais ? (base?.iso3 ?? "") : "";
  const waiting = Boolean(pais && dataset.isPending && !linked);
  const selectedYearForState = base?.year ?? (linked ? anio : null);
  const selectedForState = linked && !base ? pais : selected;
  useEffect(() => {
    if (waiting) return;
    const current = useScenario.getState();
    const sameCountryYear =
      current.country === selectedForState &&
      current.year === selectedYearForState;
    update({
      country: selectedForState,
      year: selectedYearForState,
      values: linked ?? baseValues,
      defined: true,
      reference: sameCountryYear ? current.reference : undefined,
    });
  }, [
    selectedForState,
    selectedYearForState,
    waiting,
    linked,
    baseValues,
    update,
  ]);
  const activeValues =
    linked ??
    (country === selectedForState && year === selectedYearForState
      ? values
      : baseValues);
  const stable = useDebounced(activeValues);
  const matching = featureKeys.every(
    (key) => stable[key] === activeValues[key],
  );
  const prediction = useQuery({
    queryKey: ["predict", modelSet, stable],
    queryFn: () => api.predict(stable, modelSet),
    enabled: !waiting,
  });
  const interval = useQuery({
    queryKey: ["interval", modelSet, stable],
    queryFn: () => api.interval(stable, modelSet),
    enabled: !waiting,
  });
  const iv = interval.data;
  const estimate = prediction.data?.ensamble;
  const real = base?.incidence;
  const label = base
    ? `${base.country} (${base.year})`
    : "escenario personalizado";
  const top = Math.max(
    300,
    (estimate ?? 0) * 1.4,
    (real ?? 0) * 1.2,
    (iv?.superior ?? 0) * 1.1,
  );
  const range = iv
    ? `${number(iv.inferior, 0)} a ${number(iv.superior, 0)}`
    : "No disponible";
  const gauge: EChartsOption = {
    series: [
      {
        type: "gauge",
        min: 0,
        max: top,
        startAngle: 180,
        endAngle: 0,
        splitNumber: 6,
        center: ["50%", "88%"],
        radius: "150%",
        axisLine: {
          lineStyle: {
            width: 44,
            color: iv
              ? [
                  [iv.inferior / top, "#f3ede1"],
                  [iv.superior / top, "#f0c9a6"],
                  [1, "#f3ede1"],
                ]
              : [[1, "#f3ede1"]],
          },
        },
        axisLabel: {
          distance: 10,
          fontSize: 11,
          formatter: (value) => number(value, 0),
        },
        axisTick: { show: false },
        splitLine: {
          length: 5,
          distance: -8,
          lineStyle: { color: "#a79b88", width: 1 },
        },
        progress: { show: true, width: 7, itemStyle: { color: "#b24a2a" } },
        pointer: { show: false },
        detail: { show: false },
        data: [{ value: estimate ?? 0 }],
      },
      ...(real == null
        ? []
        : [
            {
              type: "gauge" as const,
              min: 0,
              max: top,
              startAngle: 180,
              endAngle: 0,
              center: ["50%", "88%"],
              radius: "150%",
              axisLine: {
                lineStyle: {
                  width: 40,
                  color: [
                    [Math.max(0, (real - 1.25) / top), "transparent"],
                    [Math.min(1, (real + 1.25) / top), "#2f5f8f"],
                    [1, "transparent"],
                  ],
                },
              },
              axisLabel: { show: false },
              axisTick: { show: false },
              splitLine: { show: false },
              pointer: { show: false },
              detail: { show: false },
              data: [{ value: real }],
            } satisfies GaugeSeriesOption,
          ]),
    ],
  };
  const rows = Object.entries(prediction.data ?? {})
    .map(([id, value]) => {
      const model = models.data?.find((item) => item.id === id);
      return {
        Modelo: model?.nombre ?? modelLabels[id] ?? id,
        Tipo: model?.tipo ?? modelType(id),
        "Incidencia estimada": value,
      };
    })
    .sort((a, b) => a["Incidencia estimada"] - b["Incidencia estimada"]);
  const comparison =
    reference && country === selectedForState && year === selectedYearForState
      ? reference
      : undefined;
  function edit(next: Values) {
    update({
      country: selectedForState,
      year: selectedYearForState,
      values: next,
      defined: true,
    });
    void setUrl({ escenario: JSON.stringify(next) });
    setShared("");
  }
  function applyPreset(change: Partial<Values>) {
    // Sin referencia, se fija primero el escenario actual para ver la
    // diferencia que produce la meta.
    if (!comparison && estimate !== undefined && matching)
      update({
        reference: {
          values: activeValues,
          estimate,
          interval: iv ?? undefined,
          label,
        },
      });
    edit({ ...activeValues, ...change });
  }
  return (
    <>
      {/* Al cambiar de modelo se descarta la referencia: venía del otro. */}
      <ModelSetPicker onChange={() => update({ reference: undefined })} />
      <section className="panel preload-panel">
        <h2>Precargar un país</h2>
        <div className="preload-fields">
          <Select
            label="País"
            value={pais}
            options={[["", "(ninguno)"], ...registry]}
            change={(value) =>
              void setUrl({ pais: value, anio: null, escenario: null })
            }
          />
          {base && (
            <Select
              label="Año"
              value={String(base.year)}
              options={availableYears.map((item) => [
                String(item),
                String(item),
              ])}
              change={(value) =>
                void setUrl({ anio: Number(value), escenario: null })
              }
            />
          )}
        </div>
        {base ? (
          <p className="muted">
            Los controles parten de los valores reales de ese país y año.
          </p>
        ) : (
          <p className="muted">
            Sin país elegido, los controles parten de valores de ejemplo. Elige
            un país para partir de sus datos reales.
          </p>
        )}
        <LoadState
          label="Cargando países"
          pending={dataset.isPending}
          error={dataset.error}
          retry={() => void dataset.refetch()}
        />
      </section>
      <div className="split prediction-grid panel-section">
        <section>
          <h2>Indicadores del escenario</h2>
          <div className="presets" role="group" aria-label="Metas rápidas">
            <p className="presets-title">
              Metas rápidas
              <span>
                Aplican un cambio y lo comparan con el escenario actual.
              </span>
            </p>
            <div className="presets-list">
              {presets.map((preset) => {
                const active = Object.entries(preset.values).every(
                  ([key, value]) => activeValues[key as keyof Values] === value,
                );
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className="preset"
                    aria-pressed={active}
                    title={preset.detail}
                    onClick={() => applyPreset(preset.values)}
                  >
                    <DimensionBadge name={preset.dimension} size={16} />
                    <span>
                      <strong>{preset.label}</strong>
                      <small>{preset.detail}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          {shownDimensions.map(({ name, keys, color }) => (
            <DimensionControls
              key={name}
              name={name}
              color={color}
              total={keys.length}
              changed={
                keys.filter((key) => activeValues[key] !== baseValues[key])
                  .length
              }
            >
              {keys.map((key) => (
                <Range
                  key={key}
                  id={key}
                  {...features[key]}
                  value={activeValues[key]}
                  change={(value) => edit({ ...activeValues, [key]: value })}
                />
              ))}
            </DimensionControls>
          ))}
        </section>
        <section>
          <h2>Incidencia estimada</h2>
          <LoadState
            shape="chart"
            label="Calculando la estimación"
            pending={
              waiting || !matching || prediction.isPending || interval.isPending
            }
            error={prediction.error ?? interval.error}
            retry={() => {
              void prediction.refetch();
              void interval.refetch();
            }}
          />
          {estimate !== undefined && matching && (
            <>
              <div className="gauge-wrap">
                <Chart
                  option={gauge}
                  label={`Medidor del ensamble. Incidencia estimada ${number(estimate)}. Rango plausible ${range}.`}
                  height={240}
                />
                <div className="gauge-number" aria-hidden>
                  <small>casos por 100 000 hab. (ensamble)</small>
                  <strong>{number(estimate, 1, 1)}</strong>
                </div>
              </div>
              <p className="reading">
                <strong>En palabras simples:</strong> con estos valores del
                entorno, el modelo estima unos {number(estimate, 0)} casos
                nuevos de tuberculosis por 100 000 habitantes al año
                {iv
                  ? `; lo más probable es que la cifra real esté entre ${range}`
                  : ""}
                . Úsalo para comparar escenarios, no como un dato observado.
              </p>
              <PeopleLens
                estimate={estimate}
                low={iv?.inferior}
                high={iv?.superior}
                level={iv ? percentage(iv.nivel) : undefined}
              />
              {iv && (
                <>
                  <p>
                    <strong>
                      Rango plausible ({percentage(iv.nivel)})
                      <Term id="intervalo" icon />:
                    </strong>{" "}
                    {range} casos por 100 000 hab.
                  </p>
                  <IntervalBar
                    low={iv.inferior}
                    high={iv.superior}
                    estimate={estimate}
                    real={real}
                  />
                  <p className="muted">
                    La franja clara del medidor marca ese rango. Se calibró con
                    los errores del modelo en países que no vio durante el
                    entrenamiento
                    {iv.cobertura_por_pais != null &&
                      ` (en la prueba, el ${percentage(iv.cobertura_por_pais)} de los países reales cayó dentro)`}
                    . Es una guía de la incertidumbre, no una garantía.
                  </p>
                </>
              )}
              {real != null && (
                <>
                  <div className="metric-card">
                    <div>
                      Incidencia real ({base?.country}, {base?.year})
                    </div>
                    <div className="xvalue">{number(real, 1, 1)}</div>
                    <span className="metric-delta">
                      <MaterialIcon
                        name={
                          estimate < real ? "arrow_downward" : "arrow_upward"
                        }
                      />
                      {estimate >= real ? "+" : ""}
                      {number(estimate - real, 1, 1)} (estimación menos real)
                    </span>
                  </div>
                  <p className="muted">
                    La línea azul del medidor marca la incidencia real. Este
                    país-año pudo formar parte del entrenamiento del modelo, así
                    que la cercanía al valor real es optimista: para un país
                    nuevo guíate por el rango plausible.
                  </p>
                </>
              )}
              <div className="actions prediction-reference-actions">
                <button
                  className="button"
                  onClick={() =>
                    update({
                      country: selectedForState,
                      year: selectedYearForState,
                      values: activeValues,
                      reference: {
                        values: activeValues,
                        estimate,
                        interval: iv ?? undefined,
                        label,
                      },
                    })
                  }
                >
                  <MaterialIcon name="push_pin" />
                  Fijar como referencia
                </button>
                {comparison && (
                  <button
                    className="button"
                    onClick={() => update({ reference: undefined })}
                  >
                    <MaterialIcon name="close" />
                    Quitar referencia
                  </button>
                )}
                {!comparison &&
                  featureKeys.some(
                    (key) => activeValues[key] !== baseValues[key],
                  ) && (
                    <button className="button" onClick={() => edit(baseValues)}>
                      <MaterialIcon name="restart_alt" />
                      Restablecer
                    </button>
                  )}
              </div>
              <Link
                className="page-link"
                href={{
                  pathname: "/explicabilidad",
                  query: {
                    pestana: "escenario",
                    escenario: JSON.stringify(activeValues),
                    ...(pais && { pais }),
                    ...(selectedYearForState != null && {
                      anio: selectedYearForState,
                    }),
                  },
                }}
              >
                <MaterialIcon name="psychology" />
                Ver por qué el modelo estima esto (SHAP)
              </Link>
            </>
          )}
        </section>
      </div>
      {comparison && estimate !== undefined && matching && (
        <section>
          <h2>Referencia frente a escenario actual</h2>
          <Kpis
            items={[
              [
                comparison.label,
                number(comparison.estimate),
                comparison.interval
                  ? `Rango plausible: ${number(comparison.interval.inferior, 0)} a ${number(comparison.interval.superior, 0)}`
                  : undefined,
              ],
              [
                "Escenario actual",
                number(estimate),
                `${number(estimate - comparison.estimate)} frente a la referencia`,
              ],
            ]}
          />
          <DataTable
            columns={["Indicador", "Referencia", "Escenario actual", "Cambio"]}
            rows={shownDimensions
              .flatMap(({ keys }) => keys)
              .map((key) => ({
                Indicador: features[key].label,
                Referencia: comparison.values[key],
                "Escenario actual": activeValues[key],
                Cambio: activeValues[key] - comparison.values[key],
              }))}
          />
          <p className="note">
            El cambio en la estimación es una asociación aprendida de los datos,
            no el efecto causal de una intervención.
          </p>
        </section>
      )}
      {rows.length > 0 && matching && (
        <section>
          <h2>Estimación por modelo</h2>
          <div>
            <Chart
              label="Estimación de incidencia por modelo"
              option={bars(
                rows.map((row) => ({
                  name: row.Modelo,
                  value: row["Incidencia estimada"],
                  color: colors[row.Tipo],
                })),
                {
                  range: iv ? [iv.inferior, iv.superior] : undefined,
                  real,
                  unit: "Casos por 100 000 hab.",
                  groups: colors,
                  labels: 1,
                },
              )}
            />
          </div>
          {iv && (
            <p className="muted">
              La franja clara marca el rango plausible del ensamble (
              {percentage(iv.nivel)}).
            </p>
          )}
          <Note>
            Los modelos pueden discrepar bastante entre sí: un árbol de decisión
            es muy sensible a pequeños cambios en los indicadores, mientras que
            el ensamble promedia a varios modelos y es más estable.
          </Note>
          <Guide title="Ver tabla" icon="table">
            <DataTable
              columns={columns}
              rows={rows}
              filename="expotb_estimaciones.csv"
            />
          </Guide>
          <div className="actions">
            <button
              className="button"
              onClick={async () => {
                const url = new URL(window.location.href);
                url.searchParams.set("escenario", JSON.stringify(activeValues));
                if (selectedYearForState != null)
                  url.searchParams.set("anio", String(selectedYearForState));
                try {
                  await navigator.clipboard.writeText(url.href);
                  setShared("Enlace copiado.");
                } catch {
                  setShared(url.href);
                }
              }}
            >
              <MaterialIcon name="share" />
              Compartir escenario
            </button>
          </div>
          {shared && (
            <p className="break-all" role="status">
              {shared}
            </p>
          )}
        </section>
      )}
    </>
  );
}

// Grupo de deslizadores de una dimensión. En pantallas angostas se pliega para
// que la estimación quede cerca; el encabezado resume cuántos se ajustaron.
function DimensionControls({
  name,
  color,
  total,
  changed,
  children,
}: {
  name: string;
  color: string;
  total: number;
  changed: number;
  children: ReactNode;
}) {
  const narrow = useMedia("(max-width: 700px)");
  const [open, setOpen] = useState(false);
  const folded = narrow && !open;
  const id = "dim-controls-" + name;
  const summary =
    `${total} ${total === 1 ? "indicador" : "indicadores"}` +
    (changed
      ? ` · ${changed} ${changed === 1 ? "ajustado" : "ajustados"}`
      : "");
  return (
    <fieldset className="scenario-dimension" data-folded={folded}>
      <legend
        style={{ color: dimensionTone[name] }}
        data-reference-color={color}
      >
        {narrow ? (
          <button
            type="button"
            className="dimension-toggle"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((value) => !value)}
          >
            <DimensionBadge name={name} size={16} />
            {name}
            <small>{summary}</small>
            <MaterialIcon name={open ? "expand_less" : "expand_more"} />
          </button>
        ) : (
          <>
            <DimensionBadge name={name} size={16} />
            {name}
          </>
        )}
      </legend>
      <div className="scenario-dimension-controls" id={id} hidden={folded}>
        {children}
      </div>
    </fieldset>
  );
}
