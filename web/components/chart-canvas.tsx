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
  GaugeChart,
  HeatmapChart,
  LineChart,
  MapChart,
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

registerModules([
  BarChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  MapChart,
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
    const resize = new ResizeObserver(() => instance.resize());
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
          "#0f766e",
          "#2563eb",
          "#0ea5e9",
          "#8b5cf6",
          "#ef4444",
          "#14b8a6",
          "#f59e0b",
        ],
        textStyle: { fontFamily: sans, color: "#0f2a2a" },
        ...option,
        animation: !reduced,
      },
      { notMerge: true },
    );
  }, [option, reduced, map]);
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
