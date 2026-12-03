import { features, number, type Feature } from "@/lib/scenario";
import { DimensionIcon } from "./dimension-icon";

// Recursos visuales sencillos en SVG y CSS; las cifras vienen siempre de la API.

export function Sparkline({
  values,
  width = 132,
  height = 38,
}: {
  values: (number | null)[];
  width?: number;
  height?: number;
}) {
  const points = values.flatMap((value, index) =>
    value == null ? [] : [[index, value] as const],
  );
  if (points.length < 2) return null;
  const lo = Math.min(...points.map(([, v]) => v));
  const hi = Math.max(...points.map(([, v]) => v));
  const span = hi - lo || 1;
  const last = values.length - 1 || 1;
  const x = (i: number) => 3 + (i / last) * (width - 6);
  const y = (v: number) => height - 5 - ((v - lo) / span) * (height - 10);
  const line = points.map(([i, v]) => `${x(i)},${y(v)}`).join(" ");
  const end = points.at(-1);
  return (
    <svg
      className="spark-svg"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden
      focusable="false"
    >
      <polygon
        points={`${x(points[0]?.[0] ?? 0)},${height} ${line} ${x(end?.[0] ?? 0)},${height}`}
        className="spark-area"
      />
      <polyline points={line} className="spark-line" />
      {end && <circle cx={x(end[0])} cy={y(end[1])} r="3" />}
    </svg>
  );
}

export function IntervalBar({
  low,
  high,
  estimate,
  real,
}: {
  low: number;
  high: number;
  estimate: number;
  real?: number | null;
}) {
  const max = Math.max(high, estimate, real ?? 0) * 1.12 || 1;
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  return (
    <div className="interval-bar" aria-hidden>
      <div className="ib-track">
        <span
          className="ib-range"
          style={{ left: pct(low), width: `calc(${pct(high)} - ${pct(low)})` }}
        />
        <span className="ib-est" style={{ left: pct(estimate) }} />
        {real != null && <span className="ib-real" style={{ left: pct(real) }} />}
      </div>
      <div className="ib-scale">
        <span>0</span>
        <span>{number(max, 0)}</span>
      </div>
      <ul className="ib-legend">
        <li>
          <i className="k-range" />
          Rango plausible
        </li>
        <li>
          <i className="k-est" />
          Estimación
        </li>
        {real != null && (
          <li>
            <i className="k-real" />
            Valor real
          </li>
        )}
      </ul>
    </div>
  );
}

const position = (key: Feature, value: number) => {
  const { min, max } = features[key];
  const [a, b, v] =
    key === "gdp_pc"
      ? [Math.log(min), Math.log(max), Math.log(Math.max(value, min))]
      : [min, max, value];
  return Math.min(100, Math.max(0, ((v - a) / (b - a)) * 100));
};

export type BulletItem = {
  key: Feature;
  label: string;
  dimension: string;
  value: number | null;
  median: number | null;
};

export function BulletRows({ items }: { items: BulletItem[] }) {
  return (
    <ul
      className="bullet-rows"
      aria-label="Indicadores del país frente a la mediana mundial. La barra muestra el valor del país y la marca azul, la mediana."
    >
      {items.map((item) => (
        <li key={item.key}>
          <span className="br-name">
            <DimensionIcon name={item.dimension} size={15} />
            {item.label}
          </span>
          <span className="br-track" aria-hidden>
            {item.value != null && (
              <span
                className="br-fill"
                style={{ width: `${position(item.key, item.value)}%` }}
              />
            )}
            {item.median != null && (
              <span
                className="br-median"
                style={{ left: `${position(item.key, item.median)}%` }}
              />
            )}
          </span>
          <span className="br-values">
            <strong>{number(item.value)}</strong>
            <small>mediana {number(item.median)}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

export type DumbbellRow = {
  name: string;
  a: number | null;
  b: number | null;
  color: string;
};

// Compara dos valores por fila (p. ej. R² aleatorio frente a R² por país).
export function Dumbbell({
  rows,
  aLabel,
  bLabel,
  label,
}: {
  rows: DumbbellRow[];
  aLabel: string;
  bLabel: string;
  label: string;
}) {
  const valid = rows.filter((r) => r.a != null && r.b != null);
  if (!valid.length) return null;
  const all = valid.flatMap((r) => [r.a ?? 0, r.b ?? 0]);
  const lo = Math.min(0, ...all);
  const hi = Math.max(1, ...all);
  const left = 210;
  const right = 680;
  const rowH = 34;
  const x = (v: number) => left + ((v - lo) / (hi - lo)) * (right - left);
  const height = 34 + valid.length * rowH;
  return (
    <figure className="dumbbell">
      <svg
        viewBox={`0 0 720 ${height}`}
        role="img"
        aria-label={label}
        focusable="false"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const v = lo + t * (hi - lo);
          return (
            <g key={t}>
              <line x1={x(v)} x2={x(v)} y1="24" y2={height - 4} className="db-grid" />
              <text x={x(v)} y="14" textAnchor="middle" className="db-tick">
                {number(v, 2)}
              </text>
            </g>
          );
        })}
        {valid.map((row, i) => {
          const cy = 34 + i * rowH + rowH / 2 - 2;
          const a = row.a ?? 0;
          const b = row.b ?? 0;
          return (
            <g key={row.name}>
              <text x="0" y={cy + 4} className="db-name">
                {row.name}
              </text>
              <line
                x1={x(Math.min(a, b))}
                x2={x(Math.max(a, b))}
                y1={cy}
                y2={cy}
                className="db-link"
                style={{ stroke: row.color }}
              />
              <circle cx={x(a)} cy={cy} r="6" className="db-a" />
              <circle
                cx={x(b)}
                cy={cy}
                r="6"
                className="db-b"
                style={{ fill: row.color }}
              />
            </g>
          );
        })}
      </svg>
      <figcaption>
        <span>
          <i className="db-key-a" />
          {aLabel}
        </span>
        <span>
          <i className="db-key-b" />
          {bLabel}
        </span>
      </figcaption>
    </figure>
  );
}

// Explica cómo leer los gráficos de SHAP.
export function ShapLegend({ local = false }: { local?: boolean }) {
  return (
    <figure className="shap-legend">
      <svg
        viewBox={local ? "100 0 300 104" : "80 0 320 96"}
        role="img"
        aria-label={
          local
            ? "Esquema: las barras hacia la izquierda reducen la estimación y las barras hacia la derecha la aumentan. Cuanto más larga, mayor el efecto."
            : "Esquema: cuanto más larga la barra, más influye el indicador en las estimaciones, sin indicar si sube o baja la incidencia."
        }
      >
        {local ? (
          <>
            <text x="240" y="11" textAnchor="middle" className="sl-zero-text">
              sin efecto
            </text>
            <line x1="240" y1="17" x2="240" y2="80" className="sl-zero" />
            <rect x="140" y="22" width="100" height="14" rx="3" className="sl-neg" />
            <rect x="240" y="42" width="150" height="14" rx="3" className="sl-pos" />
            <rect x="200" y="62" width="40" height="14" rx="3" className="sl-neg" />
            <text x="232" y="98" textAnchor="end" className="sl-text">
              Reduce la estimación
            </text>
            <text x="248" y="98" className="sl-text">
              Aumenta la estimación
            </text>
          </>
        ) : (
          <>
            <line x1="90" y1="8" x2="90" y2="72" className="sl-zero" />
            <rect x="90" y="14" width="300" height="14" rx="3" className="sl-pos" />
            <rect x="90" y="34" width="190" height="14" rx="3" className="sl-pos" />
            <rect x="90" y="54" width="70" height="14" rx="3" className="sl-pos" />
            <text x="90" y="90" className="sl-text">
              Pesa menos
            </text>
            <text x="390" y="90" textAnchor="end" className="sl-text">
              Pesa más
            </text>
          </>
        )}
      </svg>
    </figure>
  );
}
