import type { BarSeriesOption, EChartsOption } from "echarts";

const gridLine = { lineStyle: { color: "#dfe8ee" } };
const label = { color: "#62728b", fontSize: 12 };
const mutedAxis = { axisLine: { show: false }, axisTick: { show: false } };

export function bars(
  rows: { name: string; value: number; color?: string }[],
  markers?: {
    range?: [number, number];
    real?: number | null;
    unit?: string;
    groups?: Record<string, string>;
  },
): EChartsOption {
  const groups = Object.entries(markers?.groups ?? {});
  const series: BarSeriesOption[] = groups.length
    ? groups.map(([name, color]) => ({
        type: "bar",
        stack: "barras",
        name,
        itemStyle: { color },
        data: rows.map((row) => (row.color === color ? row.value : null)),
      }))
    : [
        {
          type: "bar",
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
      itemStyle: { color: "#99d5cf55" },
      data: [[{ xAxis: markers.range[0] }, { xAxis: markers.range[1] }]],
    };
  if (first && markers?.real != null)
    first.markLine = {
      silent: true,
      symbol: "none",
      lineStyle: { color: "#2563eb", type: "dashed" },
      label: { formatter: "real", position: "insideEndTop" },
      data: [{ xAxis: markers.real }],
    };
  const maximum = Math.max(
    0,
    ...rows.map((row) => row.value),
    markers?.real ?? 0,
    markers?.range?.[1] ?? 0,
  );
  return {
    grid: {
      left: 8,
      right: 14,
      top: groups.length ? 36 : 14,
      bottom: markers?.unit ? 44 : 23,
      containLabel: true,
    },
    tooltip: { trigger: "axis", renderMode: "richText" },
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
        ? { max: Math.ceil(maximum / 10) * 10 + 10 }
        : {}),
    },
    yAxis: {
      type: "category",
      ...mutedAxis,
      data: rows.map((row) => row.name),
      axisLabel: { ...label, width: 192, overflow: "truncate" },
    },
    series,
  };
}

const comparisonColors: Record<string, string> = {
  MAE: "#0f766e",
  RMSLE: "#2563eb",
  Aleatorio: "#0f766e",
  "Por país": "#2563eb",
  Temporal: "#0ea5e9",
  "Validación cruzada": "#64748b",
  "Mediana global": "#94a3b8",
  "Mediana por grupo de ingreso": "#64748b",
  "Mejor modelo ExpoTB": "#0f766e",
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
      bottom: axis ? 46 : 24,
      containLabel: true,
    },
    tooltip: { trigger: "axis", renderMode: "richText" },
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
        width: 108,
        overflow: "truncate",
        fontSize: 10,
      },
      name: axis?.categories,
      nameLocation: "middle",
      nameGap: 23,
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
      itemStyle: { color: comparisonColors[name] },
    })),
  };
}
