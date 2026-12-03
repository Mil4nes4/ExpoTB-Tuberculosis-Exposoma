import type { BarSeriesOption, EChartsOption } from "echarts";
import { number } from "./scenario";

const gridLine = { lineStyle: { color: "#e6dcc9" } };
const label = { color: "#5f564c", fontSize: 12 };
const mutedAxis = { axisLine: { show: false }, axisTick: { show: false } };

// Paso "redondo" (1, 2, 2,5 o 5 por potencia de 10) para que el último valor
// del eje coincida con una marca y no se encimen dos etiquetas al final.
function niceStep(raw: number) {
  if (!(raw > 0)) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const factor = [1, 2, 2.5, 5, 10].find((item) => item * power >= raw) ?? 10;
  return factor * power;
}

export function bars(
  rows: { name: string; value: number; color?: string }[],
  markers?: {
    range?: [number, number];
    real?: number | null;
    /** Texto de la línea de referencia (por omisión, «Valor real»). */
    realLabel?: string;
    unit?: string;
    groups?: Record<string, string>;
    /** Muestra el valor al final de cada barra, con estos decimales. */
    labels?: number;
    /** Grosor máximo de las barras (22 px por omisión). */
    barMax?: number;
  },
): EChartsOption {
  const groups = Object.entries(markers?.groups ?? {});
  const look = {
    barMaxWidth: markers?.barMax ?? 22,
    itemStyle: { borderRadius: [0, 3, 3, 0] },
    label:
      markers?.labels !== undefined
        ? {
            show: true,
            position: "right" as const,
            color: "#5f564c",
            fontSize: 12,
            formatter: (item: { value: unknown }) =>
              typeof item.value === "number"
                ? number(item.value, markers.labels)
                : "",
          }
        : undefined,
  };
  const series: BarSeriesOption[] = groups.length
    ? groups.map(([name, color]) => ({
        type: "bar",
        stack: "barras",
        name,
        ...look,
        itemStyle: { ...look.itemStyle, color },
        data: rows.map((row) => (row.color === color ? row.value : null)),
      }))
    : [
        {
          type: "bar",
          ...look,
          data: rows.map(({ value, color }) => ({
            value,
            itemStyle: { color },
          })),
        },
      ];
  const first = series[0];
  if (first && markers?.range)
    first.markArea = {
      silent: true,
      itemStyle: { color: "#e3a93a40" },
      data: [[{ xAxis: markers.range[0] }, { xAxis: markers.range[1] }]],
    };
  if (first && markers?.real != null)
    first.markLine = {
      silent: true,
      symbol: "none",
      lineStyle: { color: "#2b2520", type: "dashed", width: 1.5 },
      label: {
        formatter: markers.realLabel ?? "Valor real",
        position: "end",
        color: "#2b2520",
        fontSize: 12,
      },
      data: [{ xAxis: markers.real }],
    };
  const maximum = Math.max(
    0,
    ...rows.map((row) => row.value),
    markers?.real ?? 0,
    markers?.range?.[1] ?? 0,
  );
  const step = niceStep(maximum / 5);
  // Ancho de las etiquetas según el nombre más largo (máx. 264 px), para que
  // los nombres largos quepan en una sola línea y no se encimen.
  const labelWidth = Math.min(
    264,
    8 + 6.6 * Math.max(0, ...rows.map((row) => row.name.length)),
  );
  return {
    grid: {
      left: 8,
      right: markers?.labels !== undefined ? 44 : 14,
      top: (groups.length ? 36 : 14) + (markers?.real != null ? 16 : 0),
      bottom: markers?.unit ? 44 : 23,
      containLabel: true,
    },
    tooltip: {
      trigger: "axis",
      renderMode: "richText",
      valueFormatter: (value) =>
        typeof value === "number" ? number(value, 3) : "—",
    },
    legend: groups.length
      ? {
          type: "scroll",
          left: "18%",
          top: 0,
          icon: "rect",
          itemWidth: 12,
          itemHeight: 12,
        }
      : undefined,
    xAxis: {
      type: "value",
      ...mutedAxis,
      splitLine: gridLine,
      axisLabel: label,
      name: markers?.unit,
      nameLocation: "middle",
      nameGap: 28,
      ...(markers?.real != null || markers?.range
        ? { max: Math.ceil((maximum * 1.04) / step) * step, interval: step }
        : {}),
    },
    yAxis: {
      type: "category",
      ...mutedAxis,
      data: rows.map((row) => row.name),
      axisLabel: {
        ...label,
        width: labelWidth,
        overflow: "break",
        lineHeight: 14,
        // Todas las categorías llevan nombre: sin esto ECharts omite
        // etiquetas alternas cuando hay muchas barras.
        interval: 0,
      },
    },
    series,
  };
}

const comparisonColors: Record<string, string> = {
  MAE: "#a8412a",
  RMSLE: "#2f5f8f",
  Aleatorio: "#a8412a",
  "Por país": "#2f5f8f",
  Temporal: "#d9a441",
  "Validación cruzada": "#7a8a99",
  "Mediana global": "#a79b88",
  "Mediana por grupo de ingreso": "#7a8a99",
  "Mejor modelo ExpoTB": "#a8412a",
};
export function grouped(
  categories: string[],
  series: { name: string; data: (number | null)[] }[],
  axis?: { unit: string; categories: string },
): EChartsOption {
  return {
    grid: {
      left: 24,
      right: 10,
      top: 46,
      bottom: axis ? 52 : 30,
      containLabel: true,
    },
    tooltip: {
      trigger: "axis",
      renderMode: "richText",
      valueFormatter: (value) =>
        typeof value === "number" ? number(value, 3) : "—",
    },
    legend: {
      type: "scroll",
      top: 5,
      left: "7%",
      icon: "rect",
      itemWidth: 12,
      itemHeight: 12,
    },
    xAxis: {
      type: "category",
      ...mutedAxis,
      data: categories,
      axisLabel: {
        ...label,
        interval: 0,
        width: 112,
        overflow: "break",
        lineHeight: 13,
        fontSize: 11,
      },
      name: axis?.categories,
      nameLocation: "middle",
      nameGap: 36,
    },
    yAxis: {
      type: "value",
      ...mutedAxis,
      splitLine: gridLine,
      axisLabel: label,
      name: axis?.unit,
      nameLocation: "middle",
      nameGap: 41,
    },
    series: series.map(({ name, data }) => ({
      type: "bar",
      name,
      data,
      barMaxWidth: 28,
      itemStyle: {
        color: comparisonColors[name],
        borderRadius: [3, 3, 0, 0],
      },
    })),
  };
}

type AxisLike = {
  type?: string;
  data?: unknown[];
  axisLabel?: Record<string, unknown>;
  nameGap?: number;
};
/**
 * Ajustes para contenedores angostos (móvil): rota las categorías del eje X
 * cuando son muchas, acota el ancho de las del eje Y y oculta las marcas de
 * los ejes de valores que se enciman.
 */
export function adaptNarrow(option: EChartsOption): EChartsOption {
  const fix = (axis: unknown, horizontal: boolean): unknown => {
    if (Array.isArray(axis)) return axis.map((item) => fix(item, horizontal));
    if (!axis || typeof axis !== "object") return axis;
    const item = axis as AxisLike;
    if (item.type !== "category")
      return { ...item, axisLabel: { ...item.axisLabel, hideOverlap: true } };
    if (horizontal && (item.data?.length ?? 0) >= 5)
      return {
        ...item,
        nameGap: (item.nameGap ?? 23) + 34,
        axisLabel: {
          ...item.axisLabel,
          rotate: 40,
          width: 90,
          overflow: "truncate",
          fontSize: 10,
        },
      };
    if (!horizontal)
      return {
        ...item,
        axisLabel: { ...item.axisLabel, width: 104, overflow: "break" },
      };
    return item;
  };
  const grid = option.grid as Record<string, unknown> | undefined;
  const rotates =
    !Array.isArray(option.xAxis) &&
    (option.xAxis as AxisLike | undefined)?.type === "category" &&
    ((option.xAxis as AxisLike).data?.length ?? 0) >= 5;
  return {
    ...option,
    xAxis: fix(option.xAxis, true) as EChartsOption["xAxis"],
    yAxis: fix(option.yAxis, false) as EChartsOption["yAxis"],
    ...(grid && rotates && !Array.isArray(grid)
      ? { grid: { ...grid, bottom: Number(grid.bottom ?? 24) + 34 } }
      : {}),
  };
}

/**
 * Formato de números del sitio en los ejes de valores (y en los tooltips que
 * no definen el suyo), para que ECharts no use el formato inglés (1,000; 0.5).
 */
export function localize(option: EChartsOption): EChartsOption {
  const fix = (axis: unknown): unknown => {
    if (Array.isArray(axis)) return axis.map(fix);
    if (!axis || typeof axis !== "object") return axis;
    const item = axis as AxisLike;
    if (item.type === "category" || item.axisLabel?.formatter) return item;
    return {
      ...item,
      axisLabel: {
        ...item.axisLabel,
        formatter: (value: number) => number(value, 3),
      },
    };
  };
  const tooltip = option.tooltip as Record<string, unknown> | undefined;
  return {
    ...option,
    ...(option.xAxis
      ? { xAxis: fix(option.xAxis) as EChartsOption["xAxis"] }
      : {}),
    ...(option.yAxis
      ? { yAxis: fix(option.yAxis) as EChartsOption["yAxis"] }
      : {}),
    ...(tooltip &&
    !Array.isArray(tooltip) &&
    !tooltip.formatter &&
    !tooltip.valueFormatter
      ? {
          tooltip: {
            ...tooltip,
            valueFormatter: (value: unknown) =>
              typeof value === "number"
                ? number(value, 3)
                : String(value ?? "—"),
          },
        }
      : {}),
  };
}
