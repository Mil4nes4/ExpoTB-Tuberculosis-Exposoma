"use client";

import { useEffect, useRef, useState } from "react";
import {
  init,
  registerMap,
  use as registerModules,
  type EChartsType,
} from "echarts/core";
import {
  BarChart,
  EffectScatterChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  MapChart,
  ScatterChart,
} from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
  VisualMapComponent,
  GeoComponent,
  MarkLineComponent,
  MarkAreaComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { useReducedMotion } from "motion/react";
import type { ChartProps } from "./chart";
import { adaptNarrow, localize } from "@/lib/charts";

// Por debajo de este ancho (px) el gráfico usa los ajustes para móvil.
const NARROW = 560;

registerModules([
  BarChart,
  EffectScatterChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  MapChart,
  ScatterChart,
  GridComponent,
  LegendComponent,
  TooltipComponent,
  VisualMapComponent,
  GeoComponent,
  MarkLineComponent,
  MarkAreaComponent,
  CanvasRenderer,
]);

let worldPromise: Promise<void> | undefined;
function loadWorld() {
  worldPromise ??= fetch("/world.geojson")
    .then(async (response) => {
      if (!response.ok) throw new Error("No se pudo cargar el mapa mundial.");
      registerMap("expo-world", await response.json());
    })
    .catch((error: unknown) => {
      worldPromise = undefined;
      throw error;
    });
  return worldPromise;
}
export function ChartCanvas({
  option,
  label,
  height = 340,
  world,
  onSelect,
}: ChartProps) {
  const node = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType | null>(null);
  const [map, setMap] = useState<"pending" | "ready" | "error">("pending");
  const [narrow, setNarrow] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!world) return;
    let active = true;
    loadWorld().then(
      () => {
        if (active) setMap("ready");
      },
      () => {
        if (active) setMap("error");
      },
    );
    return () => {
      active = false;
    };
  }, [world]);
  useEffect(() => {
    if (!node.current || (world && map !== "ready")) return;
    const instance = init(node.current, undefined, { renderer: "canvas" });
    chart.current = instance;
    const resize = new ResizeObserver(([entry]) => {
      instance.resize();
      if (entry) setNarrow(entry.contentRect.width < NARROW);
    });
    resize.observe(node.current);
    return () => {
      resize.disconnect();
      instance.dispose();
      chart.current = null;
    };
  }, [world, map]);
  useEffect(() => {
    const sans = node.current
      ? getComputedStyle(node.current).fontFamily
      : "sans-serif";
    chart.current?.setOption(
      {
        color: [
          "#a8412a",
          "#2f5f8f",
          "#d9a441",
          "#4f8a63",
          "#d9732f",
          "#7a8a99",
          "#e3a93a",
        ],
        textStyle: { fontFamily: sans, color: "#2b2520" },
        ...(narrow ? adaptNarrow(localize(option)) : localize(option)),
        animation: !reduced,
      },
      { notMerge: true },
    );
  }, [option, reduced, map, narrow]);
  useEffect(() => {
    const instance = chart.current;
    if (!instance || !onSelect) return;
    const listener = (event: { name?: string }) => {
      if (event.name) onSelect(event.name);
    };
    instance.on("click", listener);
    return () => {
      instance.off("click", listener);
    };
  }, [onSelect, map]);
  if (world && map === "error")
    return (
      <p role="alert" className="note">
        No se pudo cargar el mapa mundial. Consulta el ranking o la tabla de
        datos.
      </p>
    );
  return (
    <div
      className="chart"
      style={{ height }}
      ref={node}
      role="img"
      aria-label={label}
      aria-busy={world && map === "pending"}
    />
  );
}
