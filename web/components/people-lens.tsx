"use client";

import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { number } from "@/lib/scenario";

const SLOTS = 50;
const COLS = 10;
const UNITS = [1, 2, 5, 10, 20, 50, 100];

// Silueta de persona sin contorno: cabeza y torso con hombros redondeados.
function Figure({
  x,
  y,
  fill,
  delay,
  clip,
}: {
  x: number;
  y: number;
  fill: string;
  delay: number;
  clip?: string;
}) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      clipPath={clip ? `url(#${clip})` : undefined}
      style={{ fill, transitionDelay: delay + "ms" } as CSSProperties}
      className="pp-figure"
    >
      <circle cx="10" cy="7" r="6" />
      <path d="M1 44 V24 Q1 15 10 15 Q19 15 19 24 V44 Q19 46 17 46 H3 Q1 46 1 44Z" />
    </g>
  );
}

type Band = { upTo: number; color: string };

function Grid({
  unit,
  bands,
  empty,
  label,
}: {
  unit: number;
  bands: Band[];
  empty: string;
  label: string;
}) {
  const id = useId().replace(/:/g, "");
  const figures: ReactNode[] = [];
  for (let i = 0; i < SLOTS; i++) {
    const x = (i % COLS) * 28 + 4;
    const y = Math.floor(i / COLS) * 54 + 4;
    figures.push(<Figure key={"e" + i} x={x} y={y} fill={empty} delay={0} />);
    // Cada banda pinta sus figuras; la última figura puede quedar a medias.
    for (let b = bands.length - 1; b >= 0; b--) {
      const band = bands[b]!;
      const filled = band.upTo / unit - i;
      if (filled <= 0) continue;
      const part = Math.min(1, filled);
      const clip = part < 1 ? `${id}-${b}-${i}` : undefined;
      figures.push(
        <g key={`b${b}-${i}`}>
          {clip && (
            <clipPath id={clip}>
              <rect x="0" y="0" width={20 * part + 0.5} height="48" />
            </clipPath>
          )}
          <Figure x={x} y={y} fill={band.color} delay={i * 12} clip={clip} />
        </g>,
      );
    }
  }
  return (
    <svg
      className="pp-grid"
      viewBox="0 0 284 274"
      role="img"
      aria-label={label}
    >
      {figures}
    </svg>
  );
}

// Unidad «cada figura = N personas» para que el valor quepa en 50 figuras.
export function unitFor(value: number) {
  return UNITS.find((unit) => value / unit <= SLOTS) ?? UNITS.at(-1)!;
}

// Pictograma de personas para la incidencia por 100 000 hab., dentro de una
// lente: la capa visible muestra la estimación; la lente (al pasar el cursor,
// con las flechas o con «Abrir lente») revela el rango plausible.
export function PeopleLens({
  estimate,
  low,
  high,
  level,
}: {
  estimate: number;
  low?: number;
  high?: number;
  level?: string;
}) {
  const hasRange = low != null && high != null;
  const unit = unitFor(Math.max(estimate, hasRange ? high : 0));
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [lens, setLens] = useState({ x: 72, y: 46 });
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || !box.current) return;
    const rect = box.current.getBoundingClientRect();
    setLens({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };
  const keys = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = {
      ArrowLeft: [-6, 0],
      ArrowRight: [6, 0],
      ArrowUp: [0, -8],
      ArrowDown: [0, 8],
    }[event.key];
    if (!step || event.target !== event.currentTarget) return;
    event.preventDefault();
    setLens((current) => ({
      x: Math.max(0, Math.min(100, current.x + step[0]!)),
      y: Math.max(0, Math.min(100, current.y + step[1]!)),
    }));
  };
  const count = number(estimate, 0);
  const legend = (
    <p className="pp-legend">
      <span className="pp-key" aria-hidden>
        <svg viewBox="0 0 20 48">
          <circle cx="10" cy="7" r="6" />
          <path d="M1 44 V24 Q1 15 10 15 Q19 15 19 24 V44 Q19 46 17 46 H3 Q1 46 1 44Z" />
        </svg>
      </span>
      Cada figura = <strong>{unit}</strong>{" "}
      {unit === 1 ? "persona" : "personas"} de cada 100 000
    </p>
  );
  const base = (
    <div className="pp-layer">
      <p className="pp-title">
        <strong>{count}</strong> de cada 100 000 personas enfermarían de TB en
        un año
      </p>
      <Grid
        unit={unit}
        bands={[{ upTo: estimate, color: "var(--terra)" }]}
        empty="#e4ddcf"
        label={`Pictograma: ${count} casos estimados por 100 000 habitantes; cada figura equivale a ${unit} personas.`}
      />
      {legend}
    </div>
  );
  if (!hasRange)
    return (
      <figure className="pp">
        <div className="pp-plate">{base}</div>
      </figure>
    );
  const range = `${number(low, 0)} a ${number(high, 0)}`;
  return (
    <figure className="pp">
      <div
        ref={box}
        className="pp-plate lente"
        data-open={open}
        tabIndex={0}
        role="group"
        aria-label="Pictograma con lente. Las flechas mueven la lente; el botón Abrir lente muestra el rango plausible completo."
        style={{ "--lx": lens.x + "%", "--ly": lens.y + "%" } as CSSProperties}
        onPointerMove={move}
        onKeyDown={keys}
      >
        <div aria-hidden={open}>{base}</div>
        <div className="pp-layer lente-capa" aria-hidden={!open}>
          <p className="pp-title">
            Rango plausible{level ? ` (${level})` : ""}:{" "}
            <strong>{range}</strong> por 100 000
          </p>
          <Grid
            unit={unit}
            bands={[
              { upTo: low, color: "#e9866a" },
              { upTo: high, color: "var(--ochre)" },
            ]}
            empty="#5b5047"
            label={`Rango plausible: entre ${range} casos por 100 000 habitantes.`}
          />
          <p className="pp-legend">
            <span className="pp-swatch" style={{ background: "#e9866a" }} />
            hasta el mínimo plausible
            <span
              className="pp-swatch"
              style={{ background: "var(--ochre)" }}
            />
            del mínimo al máximo plausible
          </p>
        </div>
        <span className="lente-aro" aria-hidden>
          <em>lente · rango plausible</em>
        </span>
        <button
          type="button"
          className="lente-abrir"
          aria-pressed={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Cerrar lente" : "Abrir lente"}
        </button>
      </div>
      <figcaption className="muted">
        Pasa el cursor (o usa las flechas) para mirar bajo la lente: aparece el
        rango plausible de la estimación. Las figuras se actualizan con cada
        escenario.
      </figcaption>
    </figure>
  );
}
