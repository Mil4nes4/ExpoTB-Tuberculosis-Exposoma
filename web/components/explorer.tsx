"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSharedCountry } from "@/lib/shared-country";
import { useReducedMotion } from "motion/react";
import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from "nuqs";
import type { EChartsOption } from "echarts";
import { datasetQuery, type DatasetRow } from "@/lib/api";
import { features, dimensions, number, type Feature } from "@/lib/scenario";
import { countries, years } from "@/lib/history";
import { Odometro } from "./lamina";
import { bars } from "@/lib/charts";
import { Chart } from "./chart";
import { Guide, Kpis } from "./common";
import { DataTable } from "./data-table";
import { DimensionBadge } from "./dimension-icon";
import { MaterialIcon } from "./material-icon";
import { EmptyState, LoadState } from "./state";
import { Select, TabGroup } from "./ui/controls";
import { BulletRows, Sparkline } from "./viz";

// Un color por país (hasta cinco); el gris queda reservado para la mediana.
const lineColors = ["#e3a93a", "#b24a2a", "#2f5f8f", "#4f7d4a", "#8a5a7a"];
const medianColor = "#7a8a99";
const maxTrendCountries = lineColors.length;

const tabs = { mapa: "Mapa y ranking", evolucion: "Evolución", datos: "Datos" };
const tabIds = ["mapa", "evolucion", "datos"] as const;
const parsers = {
  pais: parseAsString.withDefault(""),
  anio: parseAsInteger,
  pestana: parseAsStringLiteral(tabIds).withDefault("mapa"),
};
const variables = [
  { name: "Tuberculosis", keys: ["incidence"] as const },
  ...dimensions,
];
const datasetColumns = [
  "iso3",
  "country",
  "year",
  "incidence",
  "clean_fuel",
  "pm25",
  "gdp_pc",
  "alcohol",
  "hiv",
  "sanitation",
  "health_exp",
  "undernourishment",
  "urban_pop",
  "bcg",
  "pop_density",
  "water",
  "unemployment",
  "pop_65",
  "smoking",
  "diabetes",
  "u5_mortality",
  "life_exp",
  "physicians",
  "oop_exp",
  "tb_success",
  "income",
];
const incomeLabels = {
  LIC: "Bajo",
  LMC: "Mediano bajo",
  UMC: "Mediano alto",
  HIC: "Alto",
};
const levelColors = [
  "#f4d9a8",
  "#efc27d",
  "#e08a4a",
  "#b9532b",
  "#8a3a1c",
  "#5c2410",
];
const changeColors = [
  "#2f5f8f",
  "#7aa3c9",
  "#d4e2ee",
  "#f5f1e8",
  "#f0c9a6",
  "#d9814a",
  "#a8412a",
];
const units = {
  incidence: "casos por 100 000 hab.",
  pm25: "µg/m³",
  clean_fuel: "%",
  urban_pop: "%",
  gdp_pc: "US$ corrientes",
  hiv: "%",
  undernourishment: "%",
  alcohol: "L por persona",
  sanitation: "%",
  health_exp: "% del PIB",
  bcg: "%",
  pop_density: "hab./km²",
  water: "%",
  unemployment: "% de la fuerza laboral",
  pop_65: "%",
  smoking: "% de adultos",
  diabetes: "% de 20 a 79 años",
  u5_mortality: "por 1000 nacidos vivos",
  life_exp: "años",
  physicians: "por 1000 hab.",
  oop_exp: "% del gasto en salud",
  tb_success: "% de casos nuevos",
};
const variableHelp = {
  incidence:
    "Casos nuevos estimados de tuberculosis durante el año, por cada 100 000 habitantes.",
  pm25: "Concentración media anual de partículas finas en el aire.",
  clean_fuel:
    "Porcentaje de habitantes con acceso a combustibles y tecnologías limpias para cocinar.",
  urban_pop:
    "Porcentaje de habitantes que vive en zonas urbanas según la definición de cada país.",
  gdp_pc:
    "Producto interno bruto por habitante, expresado en dólares corrientes.",
  hiv: "Porcentaje de personas de 15 a 49 años que viven con VIH.",
  undernourishment:
    "Porcentaje de habitantes cuya ingesta habitual de alimentos es insuficiente.",
  alcohol:
    "Litros de alcohol puro consumidos al año por persona de 15 años o más.",
  sanitation:
    "Porcentaje de habitantes que usa servicios de saneamiento básicos.",
  health_exp:
    "Gasto corriente en salud como porcentaje del producto interno bruto.",
  bcg: "Porcentaje de niños de un año vacunados con BCG, la vacuna contra la tuberculosis.",
  pop_density: "Habitantes por kilómetro cuadrado de superficie terrestre.",
  water: "Porcentaje de habitantes con acceso al menos a agua potable básica.",
  unemployment:
    "Porcentaje de la fuerza laboral sin empleo (estimación de la OIT).",
  pop_65: "Porcentaje de habitantes de 65 años o más.",
  smoking:
    "Porcentaje de adultos que consume tabaco. Se mide cada varios años; se usa el último valor conocido.",
  diabetes:
    "Porcentaje de personas de 20 a 79 años con diabetes. Se mide cada varios años; se usa el último valor conocido.",
  u5_mortality:
    "Muertes de menores de 5 años por cada 1000 nacidos vivos. Contexto sanitario, no exposoma.",
  life_exp:
    "Años que viviría un recién nacido con la mortalidad actual. Contexto sanitario, no exposoma.",
  physicians: "Médicos por cada 1000 habitantes. Contexto sanitario.",
  oop_exp:
    "Parte del gasto en salud que pagan directamente los hogares. Contexto sanitario.",
  tb_success:
    "Porcentaje de casos nuevos de TB tratados con éxito. Contexto sanitario, no exposoma.",
};
const centers: Record<string, [number, number, number]> = {
  América: [-91, 7, 1.85],
  Europa: [19, 49, 3.5],
  África: [19, 4, 2.7],
  Asia: [91, 35, 2.25],
  Oceanía: [140, -17, 2.6],
};
type Variable = Feature | "incidence";
type MapInfo = { name: string; region: string };

function quantile(data: number[], q: number) {
  const position = Math.max(0, data.length - 1) * q;
  const lo = Math.floor(position);
  return (
    (data[lo] ?? 0) +
    ((data[Math.ceil(position)] ?? 0) - (data[lo] ?? 0)) * (position - lo)
  );
}
function variableLabel(key: Variable) {
  return key === "incidence"
    ? "Incidencia de TB (por 100 000 hab.)"
    : features[key].label;
}

// Encabezados legibles de la tabla de datos (el CSV mantiene las claves).
const datasetHeaders: Record<string, string> = Object.fromEntries(
  datasetColumns.map((key) => [
    key,
    key === "iso3"
      ? "ISO3"
      : key === "country"
        ? "País"
        : key === "year"
          ? "Año"
          : key === "income"
            ? "Grupo de ingreso"
            : key === "incidence" || key in features
              ? variableLabel(key as Variable)
              : key,
  ]),
);

export function Explorer() {
  const dataset = useQuery(datasetQuery);
  const [{ pais, anio, pestana }, setUrl] = useQueryStates(parsers);
  const [variable, setVariable] = useState<Variable>("incidence");
  const [change, setChange] = useState(false);
  const [low, setLow] = useState(false);
  const [region, setRegion] = useState("Mundo");
  const [compare, setCompare] = useState(["IND", "ZAF"]);
  const [showMedian, setShowMedian] = useState(true);
  const [playing, setPlaying] = useState(false);
  const reduced = useReducedMotion();
  const metadata = useQuery<Record<string, MapInfo>>({
    queryKey: ["world-metadata"],
    queryFn: async () => {
      const response = await fetch("/world-countries.json");
      if (!response.ok)
        throw new Error("No se pudieron cargar las zonas del mapa.");
      return response.json();
    },
    staleTime: Infinity,
    enabled: pestana === "mapa",
  });
  const countryNames = useMemo(
    () => countries(dataset.data ?? []),
    [dataset.data],
  );
  const allYears = useMemo(() => years(dataset.data ?? []), [dataset.data]);
  const dimension =
    variables.find((item) =>
      (item.keys as readonly Variable[]).includes(variable),
    ) ?? variables[0];
  const year = anio != null && allYears.includes(anio) ? anio : allYears.at(-1);
  const label = variableLabel(variable);
  const unit =
    change && units[variable] === "%" ? "puntos porcentuales" : units[variable];
  const csvLabel = `Valor mostrado (${unit})`;
  const prepared = useMemo(() => {
    const sorted = [...(dataset.data ?? [])].sort((a, b) => a.year - b.year);
    const first = new Map<string, { value: number; year: number }>();
    return sorted.map((row) => {
      const raw = row[variable];
      if (raw != null && !first.has(row.iso3))
        first.set(row.iso3, { value: raw, year: row.year });
      const base = first.get(row.iso3);
      return {
        row,
        baseYear: base?.year,
        value: raw == null ? null : change ? raw - (base?.value ?? raw) : raw,
      };
    });
  }, [dataset.data, variable, change]);
  const ranked = prepared
    .filter((item) => item.row.year === year && item.value != null)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    .map((item, index, rows) => ({
      ...item,
      rank: rows.findIndex((row) => row.value === item.value) + 1 || index + 1,
    }));
  const zone = ranked.filter(
    (item) =>
      region === "Mundo" || metadata.data?.[item.row.iso3]?.region === region,
  );
  const ordered = [...zone].sort(
    (a, b) =>
      (low ? 1 : -1) * ((a.value ?? 0) - (b.value ?? 0)) ||
      a.row.country.localeCompare(b.row.country),
  );
  const top = ordered.filter(
    (item, index) => index < 15 || item.row.iso3 === pais,
  );
  const profile = ranked.find((item) => item.row.iso3 === pais);
  const profilePrevious = dataset.data?.find(
    (row) => row.iso3 === pais && row.year === (year ?? 0) - 5,
  )?.[variable];
  const lowest = [...ranked].sort(
    (a, b) =>
      (a.value ?? 0) - (b.value ?? 0) ||
      a.row.country.localeCompare(b.row.country),
  )[0];
  const distribution = prepared
    .flatMap((item) => (item.value == null ? [] : [item.value]))
    .sort((a, b) => a - b);
  const colors = change ? changeColors : levelColors;
  const rawStep =
    quantile(
      distribution.map(Math.abs).sort((a, b) => a - b),
      0.85,
    ) / (change ? 2.5 : 5) || 1;
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(
      (factor) => factor * power >= rawStep,
    ) ?? 10) * power;
  // Niveles: tramos por cuantiles (cada color agrupa una parte parecida de los
  // registros), redondeados a dos cifras. Con tramos lineales casi todo el
  // mundo caía en el primero, porque la incidencia y el PIB son muy asimétricos.
  const round2 = (value: number) => {
    if (value <= 0) return 0;
    const power = 10 ** (Math.floor(Math.log10(value)) - 1);
    return Math.round(value / power) * power;
  };
  const quantileCuts = [1, 2, 3, 4, 5].map((index) =>
    round2(quantile(distribution, index / 6)),
  );
  const cuts = change
    ? [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((factor) => factor * step)
    : quantileCuts.every(
          (cut, index) => !index || cut > quantileCuts[index - 1]!,
        )
      ? quantileCuts
      : [1, 2, 3, 4, 5].map((factor) => factor * step);
  const pieces = colors.map((color, index) => ({
    color,
    ...(index ? { gte: cuts[index - 1] } : {}),
    ...(index < cuts.length ? { lt: cuts[index] } : {}),
  }));
  const position = centers[region];
  const map: EChartsOption = {
    tooltip: {
      trigger: "item",
      renderMode: "richText",
      formatter: (item) => {
        const entry = Array.isArray(item) ? item[0] : item;
        const key = entry?.name ?? "";
        const name =
          countryNames.find(([code]) => code === key)?.[1] ??
          metadata.data?.[key]?.name ??
          key;
        const value = ranked.find((point) => point.row.iso3 === key)?.value;
        return `${name}\n${value == null ? "Sin datos" : number(value) + " " + unit}`;
      },
    },
    visualMap: {
      type: "piecewise",
      show: false,
      pieces,
      outOfRange: { color: "#e3e1d6" },
    },
    backgroundColor: "#fdfbf7",
    series: [
      {
        type: "map",
        map: "expo-world",
        roam: true,
        nameProperty: "iso3",
        zoom: position?.[2] ?? 1,
        center: position ? [position[0], position[1]] : undefined,
        itemStyle: {
          borderColor: "#fffdf8",
          borderWidth: 0.6,
          areaColor: "#e3e1d6",
        },
        // Al pasar el cursor el país conserva su color (el resaltado por
        // omisión lo aclaraba y parecía un valor bajo) y gana un brillo.
        emphasis: {
          label: { show: false },
          itemStyle: {
            borderWidth: 2.5,
            borderColor: "#fff3df",
            shadowBlur: 22,
            shadowColor: "rgba(255, 176, 96, 0.95)",
          },
        },
        data: ranked.map((item) => ({
          name: item.row.iso3,
          value: item.value ?? undefined,
          emphasis: {
            itemStyle: {
              areaColor:
                item.value == null
                  ? "#e3e1d6"
                  : colors[cuts.filter((cut) => item.value! >= cut).length],
            },
          },
          itemStyle:
            item.row.iso3 === pais
              ? // Borde claro con sombra: se ve sobre tonos claros y oscuros.
                {
                  borderWidth: 2,
                  borderColor: "#fffdf8",
                  shadowColor: "rgba(43, 37, 32, 0.75)",
                  shadowBlur: 6,
                }
              : undefined,
        })),
      },
    ],
  };
  const primary =
    pais ||
    countryNames.find(([code]) => code === "PER")?.[0] ||
    countryNames[0]?.[0];
  const trendCountries = [
    ...new Set(
      [primary, ...(pestana === "evolucion" ? compare : [])].filter(
        (code): code is string => !!code,
      ),
    ),
  ];
  const worldMedians = allYears.map((y) => {
    const points =
      dataset.data
        ?.flatMap((row) =>
          row.year === y && row[variable] != null ? [row[variable]] : [],
        )
        .sort((a, b) => a - b) ?? [];
    return points.length ? quantile(points, 0.5) : null;
  });
  const trend: EChartsOption = {
    grid: { left: 12, right: 18, top: 55, bottom: 30, containLabel: true },
    legend: { top: 24, left: 76 },
    tooltip: { trigger: "axis", renderMode: "richText" },
    xAxis: {
      type: "category",
      data: allYears,
      axisLabel: { hideOverlap: true },
    },
    yAxis: { type: "value", splitNumber: 3 },
    series: [
      ...trendCountries.map((code, index) => {
        const history = new Map(
          dataset.data
            ?.filter((row) => row.iso3 === code)
            .map((row) => [row.year, row[variable]]),
        );
        return {
          type: "line" as const,
          name: countryNames.find(([id]) => id === code)?.[1] ?? code,
          color: lineColors[index % lineColors.length],
          data: allYears.map((y) => history.get(y) ?? null),
          markLine:
            year === undefined || pestana === "evolucion"
              ? undefined
              : {
                  silent: true,
                  symbol: "none" as const,
                  label: { show: false },
                  lineStyle: {
                    color: "#8a7f72",
                    type: "dashed" as const,
                    width: 1,
                  },
                  data: [{ xAxis: String(year) }],
                },
        };
      }),
      ...(showMedian
        ? [
            {
              type: "line" as const,
              name: "Mediana mundial",
              data: worldMedians,
              showSymbol: false,
              color: medianColor,
              lineStyle: { type: "dashed" as const, color: medianColor },
            },
          ]
        : []),
    ],
  };
  useEffect(() => {
    if (!playing || reduced || pestana !== "mapa" || allYears.length < 2)
      return;
    const timer = window.setInterval(() => {
      void setUrl((previous) => {
        const next =
          (allYears.indexOf(previous.anio ?? allYears.at(-1) ?? 0) + 1) %
          allYears.length;
        return { anio: allYears[next] ?? null };
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [playing, reduced, pestana, allYears, setUrl]);
  const selectCountry = (code: string) => {
    if (code && !countryNames.some(([id]) => id === code)) return;
    setPlaying(false);
    void setUrl({ pais: code });
  };
  useSharedCountry({
    current: pais,
    apply: (code) => void setUrl({ pais: code }),
    ready: countryNames.length > 0,
    known: (code) => countryNames.some(([id]) => id === code),
  });
  if (!dataset.data)
    return (
      <LoadState
        shape="cards"
        label="Cargando el panel del exposoma"
        pending={dataset.isPending}
        error={dataset.error}
        retry={() => void dataset.refetch()}
      />
    );
  return (
    <>
      <div className="panel field-grid explorer-dimension">
        <fieldset className="dim-chips">
          <legend>Dimensión</legend>
          <div>
            {variables.map((item) => (
              <button
                key={item.name}
                type="button"
                aria-pressed={dimension?.name === item.name}
                onClick={() => setVariable(item.keys[0])}
              >
                {item.name === "Tuberculosis" ? (
                  <span className="dim-badge tb-badge" aria-hidden>
                    <MaterialIcon name="coronavirus" size={18} />
                  </span>
                ) : (
                  <DimensionBadge name={item.name} size={18} />
                )}
                {item.name}
              </button>
            ))}
          </div>
        </fieldset>
        <Select
          label="Variable"
          value={variable}
          options={(dimension?.keys ?? ["incidence"]).map((key) => [
            key,
            variableLabel(key),
          ])}
          change={(key) => {
            if (key === "incidence" || key in features)
              setVariable(key as Variable);
          }}
        />
      </div>
      <TabGroup
        tabs={tabs}
        value={pestana}
        change={(value) => {
          const tab = tabIds.find((item) => item === value);
          if (tab) void setUrl({ pestana: tab });
        }}
      >
        {pestana === "mapa" && (
          <>
            <div className="field-grid map-controls">
              <Select
                label="Vista"
                value={change ? "cambio" : "valor"}
                options={[
                  ["valor", "Valor"],
                  ["cambio", "Cambio desde el primer año"],
                ]}
                change={(value) => setChange(value === "cambio")}
              />
              <label className="field">
                Año
                <output className="map-year">
                  <Odometro value={year} />
                </output>
                <input
                  className="map-year-slider"
                  aria-label="Año"
                  type="range"
                  min={allYears[0]}
                  max={allYears.at(-1)}
                  value={year ?? 0}
                  onChange={(event) => {
                    setPlaying(false);
                    void setUrl({ anio: Number(event.target.value) });
                  }}
                />
              </label>
              <Select
                label="Resaltar país"
                value={pais}
                options={[["", "Buscar país"], ...countryNames]}
                change={selectCountry}
              />
            </div>
            <fieldset className="region-switch">
              <legend>Zona</legend>
              <div className="segments">
                {["Mundo", ...Object.keys(centers)].map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={region === key}
                    onClick={() => setRegion(key)}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="check play-toggle">
              <input
                type="checkbox"
                role="switch"
                checked={playing}
                disabled={allYears.length < 2 || !!reduced}
                onChange={(event) => setPlaying(event.target.checked)}
              />
              Habilitar reproducción
            </label>
            {playing && (
              <p className="muted">
                La reproducción es una vista previa. Al seleccionar un país en
                un fotograma, se actualizan el año, la ficha y el ranking.
              </p>
            )}
            <LoadState
              error={metadata.error}
              retry={() => void metadata.refetch()}
            />
            <section className="panel panel-section map-panel">
              <h3>
                {variable === "incidence" ? "Incidencia de TB" : label} · {year}
              </h3>
              <p className="muted">
                {region} · {change ? "Cambio desde el primer año" : "Valor"} ·{" "}
                {unit.replace(/\.$/, "")}. {variableHelp[variable]}
              </p>
              <div className="map-frame">
                <Chart
                  option={map}
                  label={`Mapa mundial de ${label}, ${year}. El ranking y el selector de país ofrecen acceso por teclado.`}
                  height={478}
                  world
                  onSelect={selectCountry}
                  marker={
                    pais
                      ? {
                          name: pais,
                          label: `${countryNames.find(([code]) => code === pais)?.[1] ?? pais} · ${profile?.value == null ? "sin datos" : number(profile.value)}`,
                        }
                      : undefined
                  }
                />
              </div>
              <ul className="map-legend" aria-label="Leyenda del mapa">
                <li>
                  <strong>{unit}</strong>
                </li>
                {pieces.map(({ color, gte, lt }, index) => (
                  <li key={index}>
                    <span aria-hidden style={{ background: color }} />
                    {gte === undefined
                      ? change
                        ? `Menos de ${number(lt, 4)}`
                        : `0 a < ${number(lt, 4)}`
                      : lt === undefined
                        ? `${number(gte, 4)} o más`
                        : `${number(gte, 4)} a < ${number(lt, 4)}`}
                  </li>
                ))}
                <li>
                  <span aria-hidden style={{ background: "#e3e1d6" }} />
                  Sin datos
                </li>
              </ul>
              <p className="muted">
                Fuentes: OMS vía Our World in Data (incidencia de TB) y Banco
                Mundial (exposoma e ingreso).
              </p>
            </section>
            <Guide title="Cómo leer este mapa" icon="info">
              <p>
                Cada color representa un intervalo de la variable. En{" "}
                <strong>Valor</strong>, los tonos más oscuros indican valores
                más altos. En <strong>Cambio desde el primer año</strong>, el
                cian indica una reducción, el índigo un aumento y el tono claro
                del centro un cambio cercano a cero. El año de referencia es el
                primero con un dato disponible en cada país.
              </p>
              <p>
                Los intervalos interiores tienen el mismo ancho. Los extremos
                agrupan los valores de las colas. El ancho se obtiene del
                percentil 85 de las magnitudes de todos los años y se redondea
                para facilitar la lectura. Los cortes se conservan al cambiar de
                zona. Son intervalos de visualización. El <strong>gris</strong>{" "}
                indica que falta el dato necesario para la vista.
              </p>
              <p>
                La incidencia de tuberculosis expresa los casos nuevos estimados
                en un año por cada 100 000 habitantes. Las estimaciones proceden
                de la OMS y se distribuyen a través de Our World in Data. Los
                indicadores del exposoma y los grupos de ingreso proceden del
                Banco Mundial.
              </p>
              <p>
                La posición del mapa y de la ficha se calcula entre todos los
                países con datos para el año y la vista elegidos. El ranking
                inferior se limita a la zona seleccionada.
              </p>
            </Guide>
            {ranked.length > 0 && worldMedians.some((v) => v != null) && (
              <div className="insight">
                <Sparkline values={worldMedians} />
                <p>
                  <strong>Mediana mundial de {label.split(" (")[0]}</strong>
                  <span>
                    {allYears[0]}: {number(worldMedians.find((v) => v != null))}{" "}
                    → {allYears.at(-1)}: {number(worldMedians.at(-1))}{" "}
                    {units[variable]}
                  </span>
                </p>
              </div>
            )}
            {ranked.length > 0 && (
              <Kpis
                items={[
                  [
                    "Promedio mundial",
                    number(
                      ranked.reduce((sum, item) => sum + (item.value ?? 0), 0) /
                        ranked.length,
                      1,
                      1,
                    ),
                    `${ranked.length} países con datos`,
                  ],
                  [
                    "Mediana mundial",
                    number(
                      quantile(
                        ranked.map((item) => item.value ?? 0),
                        0.5,
                      ),
                      1,
                      1,
                    ),
                    "Valor central",
                  ],
                  [
                    "Más alto",
                    number(ranked[0]?.value, 1, 1),
                    ranked[0]?.row.country,
                  ],
                  [
                    "Más bajo",
                    number(lowest?.value, 1, 1),
                    lowest?.row.country,
                  ],
                ]}
              />
            )}
            <div className="split explorer-bottom">
              <section className="panel">
                <h2>Ranking · {region}</h2>
                <p className="muted">
                  {year} · {change ? "Cambio desde el primer año" : "Valor"} ·{" "}
                  {unit}
                </p>
                <fieldset className="metric-options">
                  <legend>Orden</legend>
                  <div className="radio-row">
                    <label>
                      <input
                        type="radio"
                        name="ranking"
                        checked={!low}
                        onChange={() => setLow(false)}
                      />
                      Valores más altos
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="ranking"
                        checked={low}
                        onChange={() => setLow(true)}
                      />
                      Valores más bajos
                    </label>
                  </div>
                </fieldset>
                <Chart
                  label={`Ranking de ${label}`}
                  height={60 + top.length * 30}
                  option={bars(
                    [...top].reverse().map((item) => ({
                      name: item.row.country,
                      value: item.value ?? 0,
                      // El ranking ya ordena por valor: el color solo
                      // distingue al país elegido.
                      color: item.row.iso3 === pais ? "#a8412a" : "#d8c3a0",
                    })),
                    { labels: 1, barMax: 32 },
                  )}
                />
                <DataTable
                  downloadOnly
                  columns={["País", csvLabel, "Posición mundial"]}
                  rows={top.map((item) => ({
                    País: item.row.country,
                    [csvLabel]: item.value,
                    "Posición mundial": item.rank,
                  }))}
                  filename="expotb_ranking.csv"
                  label="Descargar ranking (CSV)"
                />
              </section>
              <section className="panel">
                <h2>Ficha del país</h2>
                {profile ? (
                  <>
                    <h3>{profile.row.country}</h3>
                    <p>
                      {year} · Posición mundial: N.º {profile.rank} de{" "}
                      {ranked.length} · Ingreso:{" "}
                      {profile.row.income
                        ? incomeLabels[profile.row.income]
                        : "Sin datos"}
                    </p>
                    <p>
                      <strong>{label}</strong> · {number(profile.row[variable])}{" "}
                      {units[variable]}
                    </p>
                    {change && (
                      <p>
                        Desde {profile.baseYear}: {number(profile.value)} {unit}
                      </p>
                    )}
                    {profilePrevious != null &&
                      profile.row[variable] != null && (
                        <p className="muted">
                          Frente a {(year ?? 0) - 5}:{" "}
                          {number(profile.row[variable] - profilePrevious)}{" "}
                          {unit}
                          {profilePrevious !== 0 &&
                            ` (${number(((profile.row[variable] - profilePrevious) * 100) / profilePrevious)} %)`}
                        </p>
                      )}
                    <Chart
                      option={trend}
                      label={`Evolución histórica de ${profile.row.country}`}
                      height={230}
                    />
                    <p>
                      <strong>Indicadores del exposoma</strong>
                    </p>
                    <BulletRows
                      items={Object.entries(features).map(([key, spec]) => {
                        const feature = key as Feature;
                        const values = (dataset.data ?? [])
                          .flatMap((row) =>
                            row.year === year && row[feature] != null
                              ? [row[feature]]
                              : [],
                          )
                          .sort((a, b) => a - b);
                        return {
                          key: feature,
                          label: spec.label,
                          dimension:
                            dimensions.find((d) =>
                              (d.keys as readonly string[]).includes(key),
                            )?.name ?? "",
                          value: profile.row[feature] ?? null,
                          median: values.length ? quantile(values, 0.5) : null,
                        };
                      })}
                    />
                    <Guide title="Ver tabla de indicadores" icon="table">
                      <DataTable
                        compact
                        columns={["Indicador", "País", "Mediana mundial"]}
                        rows={Object.entries(features).map(([key, spec]) => {
                          const feature = key as Feature;
                          const values = (dataset.data ?? [])
                            .flatMap((row) =>
                              row.year === year && row[feature] != null
                                ? [row[feature]]
                                : [],
                            )
                            .sort((a, b) => a - b);
                          return {
                            Indicador: spec.label,
                            País: profile.row[feature],
                            "Mediana mundial": values.length
                              ? quantile(values, 0.5)
                              : null,
                          };
                        })}
                      />
                    </Guide>
                    <Link
                      href={{
                        pathname: "/prediccion",
                        query: { pais, anio: year },
                      }}
                    >
                      Usar país del Explorador
                    </Link>
                  </>
                ) : (
                  <EmptyState title="Ningún país seleccionado">
                    Seleccione un país en el mapa o en el buscador para
                    consultar su ficha.
                  </EmptyState>
                )}
              </section>
            </div>
          </>
        )}
        {pestana === "evolucion" && (
          <section>
            <div className="trend-pickers">
              <Select
                label="País principal"
                value={primary ?? ""}
                options={countryNames}
                change={selectCountry}
              />
              <Select
                label="Comparar con"
                value=""
                options={[
                  [
                    "",
                    trendCountries.length >= maxTrendCountries
                      ? `Máximo ${maxTrendCountries} países`
                      : "Añadir país",
                  ],
                  ...(trendCountries.length >= maxTrendCountries
                    ? []
                    : countryNames.filter(
                        ([code]) => !trendCountries.includes(code),
                      )),
                ]}
                change={(code) => {
                  if (code) setCompare((previous) => [...previous, code]);
                }}
              />
            </div>
            <ul className="country-selection" aria-label="Países en el gráfico">
              {trendCountries.map((code, index) => {
                const name =
                  countryNames.find(([id]) => id === code)?.[1] ?? code;
                return (
                  <li key={code} className="country-chip">
                    <i
                      aria-hidden
                      style={{
                        background: lineColors[index % lineColors.length],
                      }}
                    />
                    {name}
                    {code !== primary && (
                      <button
                        type="button"
                        aria-label={`Quitar ${name}`}
                        onClick={() =>
                          setCompare((previous) =>
                            previous.filter((item) => item !== code),
                          )
                        }
                      >
                        ×
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <label className="check">
              <input
                type="checkbox"
                checked={showMedian}
                onChange={(event) => setShowMedian(event.target.checked)}
              />
              Mostrar la mediana mundial
            </label>
            <section className="panel panel-section map-panel trend-panel">
              <h3>
                {variable === "incidence" ? "Incidencia de TB" : label} ·{" "}
                {allYears[0]}–{allYears.at(-1)}
              </h3>
              <p className="muted">
                Evolución anual en {units[variable].replace(/\.$/, "")}.{" "}
                {variableHelp[variable]}
              </p>
              <Chart
                option={trend}
                label={`Evolución de ${label}`}
                height={430}
              />
            </section>
          </section>
        )}
        {pestana === "datos" && (
          <section>
            <h2 className="sr-only">Datos del exposoma</h2>
            <ul className="data-facts">
              <li>
                <strong>{number(dataset.data.length, 0)}</strong> registros
              </li>
              <li>
                <strong>{countryNames.length}</strong> países
              </li>
              <li>
                <strong>
                  {allYears[0]}–{allYears.at(-1)}
                </strong>{" "}
                años
              </li>
            </ul>
            <DataTable
              compact
              columns={datasetColumns}
              headers={datasetHeaders}
              rows={dataset.data.map((row) =>
                Object.fromEntries(
                  datasetColumns.map((key) => {
                    const value: unknown = row[key as keyof DatasetRow];
                    return [
                      key,
                      typeof value === "string" || typeof value === "number"
                        ? value
                        : null,
                    ];
                  }),
                ),
              )}
              filename="expotb_dataset.csv"
              label="Descargar datos (CSV)"
            />
          </section>
        )}
      </TabGroup>
    </>
  );
}
