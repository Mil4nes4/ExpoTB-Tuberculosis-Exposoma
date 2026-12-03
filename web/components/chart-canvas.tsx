"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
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

type Ring = number[][];
type WorldFeature = {
  properties: { iso3?: string };
  geometry: { type: string; coordinates: Ring[] | Ring[][] };
};
let worldPromise: Promise<void> | undefined;
let worldFeatures: WorldFeature[] = [];
function loadWorld() {
  worldPromise ??= fetch("/world.geojson")
    .then(async (response) => {
      if (!response.ok) throw new Error("No se pudo cargar el mapa mundial.");
      const geo = await response.json();
      worldFeatures = geo.features ?? [];
      registerMap("expo-world", geo);
    })
    .catch((error: unknown) => {
      worldPromise = undefined;
      throw error;
    });
  return worldPromise;
}
// Centro del polígono más grande de un país (por su caja), en lon/lat. Se usa
// el más grande para que las islas lejanas no desplacen la mira.
function centerOf(iso: string): [number, number] | null {
  const feature = worldFeatures.find((item) => item.properties.iso3 === iso);
  if (!feature) return null;
  const polygons = (
    feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates
  ) as Ring[][];
  let best: [number, number] | null = null;
  let area = -1;
  for (const polygon of polygons) {
    const ring = polygon[0] ?? [];
    const xs = ring.map((point) => point[0] ?? 0);
    const ys = ring.map((point) => point[1] ?? 0);
    const [x0, x1, y0, y1] = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...ys),
      Math.max(...ys),
    ];
    const size = (x1 - x0) * (y1 - y0);
    if (size > area) {
      area = size;
      best = [(x0 + x1) / 2, (y0 + y1) / 2];
    }
  }
  return best;
}

export function ChartCanvas({
  option,
  label,
  height = 340,
  world,
  onSelect,
  marker,
}: ChartProps) {
  const node = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType | null>(null);
  const [map, setMap] = useState<"pending" | "ready" | "error">("pending");
  const [narrow, setNarrow] = useState(false);
  const reduced = useReducedMotion();
  const [cross, setCross] = useState<{
    x: number;
    y: number;
    left: boolean;
  } | null>(null);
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
  // Líneas guía: siguen al país marcado al hacer zoom, arrastrar o redimensionar.
  const markerName = marker?.name;
  useEffect(() => {
    const instance = chart.current;
    if (!instance || !markerName || map !== "ready") {
      setCross(null);
      return;
    }
    const center = centerOf(markerName);
    const place = () => {
      if (!center) return setCross(null);
      try {
        const point = instance.convertToPixel({ seriesIndex: 0 }, center) as
          number[] | undefined;
        setCross(
          point && Number.isFinite(point[0]) && Number.isFinite(point[1])
            ? {
                x: point[0]!,
                y: point[1]!,
                left: point[0]! > instance.getWidth() * 0.66,
              }
            : null,
        );
      } catch {
        setCross(null);
      }
    };
    place();
    instance.on("finished", place);
    instance.on("georoam", place);
    return () => {
      instance.off("finished", place);
      instance.off("georoam", place);
    };
  }, [markerName, map, option, narrow]);
  if (world && map === "error")
    return (
      <p role="alert" className="note">
        No se pudo cargar el mapa mundial. Consulta el ranking o la tabla de
        datos.
      </p>
    );
  return (
    <>
      <div
        className={"chart" + (world ? " chart-world" : "")}
        style={{ height }}
        ref={node}
        role="img"
        aria-label={label}
        aria-busy={world && map === "pending"}
      />
      {world && cross && (
        <div
          className="map-cross"
          aria-hidden
          style={
            {
              "--x": cross.x.toFixed(1) + "px",
              "--y": cross.y.toFixed(1) + "px",
            } as CSSProperties
          }
        >
          <i className="map-cross-h" />
          <i className="map-cross-v" />
          <b className="map-cross-ring" />
          {marker?.label && (
            <span
              className="map-cross-label"
              data-side={cross.left ? "left" : "right"}
            >
              {marker.label}
            </span>
          )}
        </div>
      )}
    </>
  );
}
