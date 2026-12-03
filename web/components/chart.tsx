"use client";

import dynamic from "next/dynamic";
import type { EChartsOption } from "echarts";
import { LoadState } from "./state";

export type ChartProps = {
  option: EChartsOption;
  label: string;
  height?: number;
  world?: boolean;
  onSelect?: (name: string) => void;
  /** Región del mapa donde se cruzan las líneas guía (código de la serie). */
  marker?: { name: string; label?: string };
};
export const Chart = dynamic<ChartProps>(
  () => import("./chart-canvas").then((module) => module.ChartCanvas),
  {
    ssr: false,
    loading: () => <LoadState pending shape="chart" label="Cargando gráfico" />,
  },
);
