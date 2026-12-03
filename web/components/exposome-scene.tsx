"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

const R = 520 / 640;
const view = (x: number, y: number, w: number) =>
  [x, y, w, +(w * R).toFixed(2)] as const;

// Planos de cámara (x, y, ancho, alto) para cada dimensión y el general.
// Cada dimensión vive en su propia zona del mundo, así los planos no
// recogen elementos de las otras.
export const sceneViews: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  view(0, 176, 340),
  view(322, 350, 280),
  view(372, 132, 268),
  view(34, 408, 268),
  [0, 70, 640, 520],
];

type Props = {
  id: string;
  /** Dimensión resaltada (0 a 3) o -1 para el plano general. */
  active: number;
  label?: string;
};

/* ---------- piezas planas, sin contorno ----------
   Cada volumen se define con un relleno base y una sombra de un solo tono
   (negro translúcido) sobre el lado derecho, como en la ilustración plana
   editorial. No hay trazos alrededor de las formas. */

const SHADE = "#000";

type PersonKind = "man" | "woman" | "child" | "nurse";

// Persona sin rostro. (x, y) es el punto de los pies. Cada prenda es una
// sola silueta (hombros, brazos y manos unidos al torso) para que la figura
// se lea completa sin contornos.
function Person({
  x,
  y,
  s = 1,
  kind = "man",
  shirt,
  flip = false,
}: {
  x: number;
  y: number;
  s?: number;
  kind?: PersonKind;
  shirt: string;
  flip?: boolean;
}) {
  const skin = "#d9a383";
  const hair = "#3a2a22";
  const k = kind === "child" ? 0.7 : 1;
  const coat = kind === "nurse" ? "#f7f4ee" : shirt;
  // Torso con brazos: hombros redondeados y brazos que se separan un poco.
  const torso =
    kind === "woman"
      ? "M-2.2 -22 Q-4.9 -21.8 -5.7 -19.5 L-6.9 -13.2 Q-7.1 -11.7 -5.8 -11.5 Q-4.7 -11.4 -4.5 -12.7 L-4.1 -15.6 L-4.5 -13.9 H4.5 L4.1 -15.6 L4.5 -12.7 Q4.7 -11.4 5.8 -11.5 Q7.1 -11.7 6.9 -13.2 L5.7 -19.5 Q4.9 -21.8 2.2 -22Z"
      : kind === "nurse"
        ? "M-2.4 -21.6 Q-5.2 -21.4 -6.2 -19.2 L-7.4 -12.4 Q-7.6 -10.6 -6.2 -10.4 Q-5 -10.3 -4.8 -11.8 L-4.5 -14.6 L-5.4 -6.8 Q-5.5 -6 -4.7 -6 H4.7 Q5.5 -6 5.4 -6.8 L4.5 -14.6 L4.8 -11.8 Q5 -10.3 6.2 -10.4 Q7.6 -10.6 7.4 -12.4 L6.2 -19.2 Q5.2 -21.4 2.4 -21.6Z"
        : "M-2.4 -21.6 Q-5.2 -21.4 -6.2 -19.2 L-7.4 -12.4 Q-7.6 -10.6 -6.2 -10.4 Q-5 -10.3 -4.8 -11.8 L-4.4 -15.4 L-4.6 -9.7 Q-4.6 -9 -3.9 -9 H3.9 Q4.6 -9 4.6 -9.7 L4.4 -15.4 L4.8 -11.8 Q5 -10.3 6.2 -10.4 Q7.6 -10.6 7.4 -12.4 L6.2 -19.2 Q5.2 -21.4 2.4 -21.6Z";
  // Mitad derecha del torso, en sombra.
  const torsoShade =
    kind === "woman"
      ? "M.4 -22 H2.2 Q4.9 -21.8 5.7 -19.5 L6.9 -13.2 Q7.1 -11.7 5.8 -11.5 Q4.7 -11.4 4.5 -12.7 L4.1 -15.6 L4.5 -13.9 H.4Z"
      : kind === "nurse"
        ? "M.4 -21.6 H2.4 Q5.2 -21.4 6.2 -19.2 L7.4 -12.4 Q7.6 -10.6 6.2 -10.4 Q5 -10.3 4.8 -11.8 L4.5 -14.6 L5.4 -6.8 Q5.5 -6 4.7 -6 H.4Z"
        : "M.4 -21.6 H2.4 Q5.2 -21.4 6.2 -19.2 L7.4 -12.4 Q7.6 -10.6 6.2 -10.4 Q5 -10.3 4.8 -11.8 L4.4 -15.4 L4.6 -9.7 Q4.6 -9 3.9 -9 H.4Z";
  const handY = kind === "woman" ? -11.4 : -10.3;
  const handX = kind === "woman" ? 6.3 : 6.8;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${(flip ? -s : s) * k} ${s * k})`}
    >
      <ellipse cy="0.6" rx="7.5" ry="1.7" fill={SHADE} opacity=".12" />
      {kind === "woman" ? (
        <>
          {/* piernas que asoman bajo la pollera */}
          <path
            d="M-2.6 -4 H-.6 L-.8 -.5 Q-.9 0 -1.5 0 H-2.6 Q-3.3 0 -3.1 -.7Z M.6 -4 H2.6 L3.1 -.7 Q3.3 0 2.6 0 H1.5 Q.9 0 .8 -.5Z"
            fill={skin}
          />
          {/* pollera acampanada con ruedo curvo */}
          <path
            d="M-4.3 -14.4 Q-5.6 -9.2 -7.9 -4.9 Q-8.4 -3.8 -7.2 -3.5 Q0 -2.5 7.2 -3.5 Q8.4 -3.8 7.9 -4.9 Q5.6 -9.2 4.3 -14.4Z"
            fill={shirt}
          />
          <path
            d="M.6 -14.4 H4.3 Q5.6 -9.2 7.9 -4.9 Q8.4 -3.8 7.2 -3.5 Q4.6 -3.1 1.8 -3Z"
            fill={SHADE}
            opacity=".12"
          />
        </>
      ) : (
        <>
          {/* pantalón: dos piernas unidas en la cadera, algo cónicas */}
          <path
            d={
              kind === "nurse"
                ? "M-3.6 -7 L-3.4 -1.1 Q-3.4 0 -2.3 0 H-1 Q-.4 0 -.4 -.6 L-.1 -6 H.1 L.4 -.6 Q.4 0 1 0 H2.3 Q3.4 0 3.4 -1.1 L3.6 -7Z"
                : "M-3.7 -10.2 L-3.4 -1.1 Q-3.4 0 -2.3 0 H-1 Q-.4 0 -.4 -.6 L-.1 -7.4 H.1 L.4 -.6 Q.4 0 1 0 H2.3 Q3.4 0 3.4 -1.1 L3.7 -10.2Z"
            }
            fill={kind === "nurse" ? "#6f8aa0" : "#4b423c"}
          />
          <path
            d={
              kind === "nurse"
                ? "M.1 -6 L.4 -.6 Q.4 0 1 0 H2.3 Q3.4 0 3.4 -1.1 L3.6 -7 H.1Z"
                : "M.1 -7.4 L.4 -.6 Q.4 0 1 0 H2.3 Q3.4 0 3.4 -1.1 L3.7 -10.2 H.1Z"
            }
            fill={SHADE}
            opacity=".18"
          />
        </>
      )}
      <path d={torso} fill={coat} />
      <path d={torsoShade} fill={SHADE} opacity=".13" />
      {/* manos y cuello */}
      <circle cx={-handX} cy={handY} r="1.25" fill={skin} />
      <circle cx={handX} cy={handY} r="1.25" fill={skin} />
      <path d="M-1.2 -23.4 H1.2 V-21.4 Q0 -20.8 -1.2 -21.4Z" fill={skin} />
      {/* cabeza ligeramente ovalada */}
      <ellipse cy="-26.4" rx="3.9" ry="4.3" fill={skin} />
      <path d="M0 -30.7 A3.9 4.3 0 0 1 0 -22.1Z" fill={SHADE} opacity=".1" />
      {kind === "nurse" ? (
        <>
          <path
            d="M-4 -27.2 Q-4.3 -31.2 0 -31.3 Q4.3 -31.2 4 -27.2 Q3.2 -28.8 0 -29 Q-3.2 -28.8 -4 -27.2Z"
            fill={hair}
          />
          <path
            d="M-3.4 -29.6 Q-3.2 -32.6 0 -32.7 Q3.2 -32.6 3.4 -29.6 Q0 -30.4 -3.4 -29.6Z"
            fill="#f7f4ee"
          />
        </>
      ) : kind === "woman" ? (
        <>
          {/* cabello recogido y sombrero de copa baja */}
          <path
            d="M-4.1 -26.2 Q-4.4 -30.6 0 -30.8 Q4.4 -30.6 4.1 -26.2 Q4.6 -23.4 3.4 -21.6 Q3.6 -25.4 2.6 -27.6 Q0 -28.8 -2.6 -27.6 Q-3.6 -25.4 -3.4 -21.6 Q-4.6 -23.4 -4.1 -26.2Z"
            fill={hair}
          />
          <path
            d="M-5.8 -29.4 Q-5.8 -30.5 -3 -30.6 Q-3.2 -33.6 0 -33.8 Q3.2 -33.6 3 -30.6 Q5.8 -30.5 5.8 -29.4 Q0 -28.4 -5.8 -29.4Z"
            fill="#5d4034"
          />
        </>
      ) : (
        <path
          d="M-4 -26.4 Q-4.4 -30.9 0 -31 Q4.4 -30.9 4 -26.4 Q3.6 -28.4 0 -28.7 Q-3.6 -28.4 -4 -26.4Z"
          fill={hair}
        />
      )}
      {kind === "nurse" && (
        <path
          d="M-.5 -18 H.5 V-16.8 H1.7 V-15.8 H.5 V-14.6 H-.5 V-15.8 H-1.7 V-16.8 H-.5Z"
          fill="#c4563f"
        />
      )}
    </g>
  );
}

// Árbol: copa de borde ondulado en una sola forma, tronco que se abre en
// dos ramas y sombra a la derecha.
function Tree({
  x,
  y,
  s = 1,
  tone = "#5f8a62",
}: {
  x: number;
  y: number;
  s?: number;
  tone?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="1" rx="12" ry="2.4" fill={SHADE} opacity=".12" />
      <path
        d="M-1.7 1 L-1.1 -9.6 Q-3.4 -12.6 -5.4 -14.6 L-4.4 -15.6 Q-2.2 -13.8 -.7 -12 L-.5 -16 H1 L1.2 -11.2 Q2.9 -13.4 4.8 -15 L5.7 -14.1 Q3.4 -11.8 1.7 -9.2 L2.1 1Z"
        fill="#7a5038"
      />
      <path
        d="M-12.6 -20.6 Q-13.6 -26.8 -8.4 -29.2 Q-6.8 -35.2 .2 -34.8 Q5.4 -38.4 10.4 -33.6 Q15.6 -31.4 14.8 -25.6 Q16.8 -19.8 11.6 -16.2 Q7.8 -12 2.2 -14.4 Q-3 -11.6 -7.6 -14.6 Q-12.8 -15.2 -12.6 -20.6Z"
        fill={tone}
      />
      <path
        d="M3.2 -35.8 Q5.6 -38.4 10.4 -33.6 Q15.6 -31.4 14.8 -25.6 Q16.8 -19.8 11.6 -16.2 Q7.8 -12 2.2 -14.4 Q9.4 -18.2 9.2 -25.4 Q9 -31.6 3.2 -35.8Z"
        fill={SHADE}
        opacity=".14"
      />
      <ellipse cx="-6" cy="-24" rx="3.6" ry="2.8" fill="#fff" opacity=".12" />
    </g>
  );
}

// Casa: paredes, sombra lateral, techo a dos aguas con la mitad en sombra.
function House({
  x,
  y,
  w = 56,
  h = 30,
  wall = "#f1e1c4",
  roof = "#c4673f",
  door = "#8a5a40",
  tin = false,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  wall?: string;
  roof?: string;
  door?: string;
  tin?: boolean;
}) {
  const top = y - h;
  const peak = top - w * 0.42;
  // Techo a dos aguas con alero a cada lado y cumbrera apenas redondeada.
  const roofPath = `M${x - 7} ${top + 1.4} L${x + w / 2 - 2.6} ${peak + 0.9} Q${x + w / 2} ${peak - 0.4} ${x + w / 2 + 2.6} ${peak + 0.9} L${x + w + 7} ${top + 1.4} Q${x + w + 7.6} ${top + 3.4} ${x + w + 5.6} ${top + 3.4} H${x - 5.6} Q${x - 7.6} ${top + 3.4} ${x - 7} ${top + 1.4}Z`;
  return (
    <g>
      <ellipse
        cx={x + w / 2 + 6}
        cy={y + 1}
        rx={w / 2 + 14}
        ry="3"
        fill={SHADE}
        opacity=".12"
      />
      <rect x={x} y={top} width={w} height={h} fill={wall} />
      <rect
        x={x + w * 0.72}
        y={top}
        width={w * 0.28}
        height={h}
        fill={SHADE}
        opacity=".08"
      />
      <path d={roofPath} fill={roof} />
      <path
        d={`M${x + w / 2} ${peak + 0.6} Q${x + w / 2 + 1.4} ${peak} ${x + w / 2 + 2.6} ${peak + 0.9} L${x + w + 7} ${top + 1.4} Q${x + w + 7.6} ${top + 3.4} ${x + w + 5.6} ${top + 3.4} H${x + w / 2}Z`}
        fill={SHADE}
        opacity=".16"
      />
      {tin && <path d={roofPath} fill="#fff" opacity=".08" />}
      <rect
        x={x}
        y={top + 3.4}
        width={w}
        height="2.4"
        fill={SHADE}
        opacity=".1"
      />
      <path
        d={`M${x + w * 0.16} ${y} V${y - 11.5} Q${x + w * 0.16} ${y - 16} ${x + w * 0.16 + 4.5} ${y - 16} Q${x + w * 0.16 + 9} ${y - 16} ${x + w * 0.16 + 9} ${y - 11.5} V${y}Z`}
        fill={door}
      />
      <rect
        x={x + w * 0.5}
        y={top + 8}
        width="11"
        height="9"
        rx="1"
        fill="#a9c6d2"
      />
      <rect
        x={x + w * 0.5}
        y={top + 8}
        width="11"
        height="3"
        rx="1"
        fill="#fff"
        opacity=".3"
      />
    </g>
  );
}

// Edificio del barrio: bloque con sombra lateral y ventanas sin marco.
function Block({
  x,
  base,
  w,
  h,
  fill,
  win,
  seed = 0,
}: {
  x: number;
  base: number;
  w: number;
  h: number;
  fill: string;
  win: string;
  seed?: number;
}) {
  const top = base - h;
  const cols = Math.max(1, Math.floor((w - 6) / 7));
  const rows = Math.max(1, Math.floor((h - 8) / 10));
  const cells: [number, number][] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) cells.push([r, c]);
  // Remate de la azotea: pretil de puntas redondeadas y, según el edificio,
  // caseta de escalera o tanque de agua, para variar la silueta del barrio.
  const parapet = `M${x - 1} ${top} V${top - 1.6} Q${x - 1} ${top - 2.4} ${x - 0.2} ${top - 2.4} H${x + w + 0.2} Q${x + w + 1} ${top - 2.4} ${x + w + 1} ${top - 1.6} V${top}Z`;
  const hut = w * 0.34;
  const feature =
    seed % 3 === 0
      ? ` M${x + 3} ${top - 2} V${top - 7.4} Q${x + 3} ${top - 8.4} ${x + 4} ${top - 8.4} H${x + 3 + hut} Q${x + 4 + hut} ${top - 8.4} ${x + 4 + hut} ${top - 7.4} V${top - 2}Z`
      : seed % 3 === 1
        ? ` M${x + w - 10} ${top - 2} V${top - 4.6} H${x + w - 9} V${top - 2}Z M${x + w - 5} ${top - 2} V${top - 4.6} H${x + w - 4} V${top - 2}Z M${x + w - 11} ${top - 4.2} V${top - 8.6} Q${x + w - 11} ${top - 9.8} ${x + w - 9.8} ${top - 9.8} H${x + w - 4.2} Q${x + w - 3} ${top - 9.8} ${x + w - 3} ${top - 8.6} V${top - 4.2}Z`
        : "";
  return (
    <g>
      <path d={parapet + feature} fill={fill} />
      <rect x={x} y={top} width={w} height={h} fill={fill} />
      <rect
        x={x + w - Math.max(4, w * 0.22)}
        y={top}
        width={Math.max(4, w * 0.22)}
        height={h}
        fill={SHADE}
        opacity=".12"
      />
      <path d={parapet + feature} fill={SHADE} opacity=".14" />
      {cells.map(([r, c]) => (
        <rect
          key={r + "-" + c}
          x={x + 4 + c * 7}
          y={top + 6 + r * 10}
          width="3.4"
          height="4.6"
          fill={win}
          opacity={(r * 3 + c * 5 + seed) % 5 === 0 ? 0.95 : 0.55}
        />
      ))}
    </g>
  );
}

// Humo: tres círculos que suben (animados por CSS).
function Smoke({
  x,
  y,
  r = 5,
  tone = "#9a928b",
}: {
  x: number;
  y: number;
  r?: number;
  tone?: string;
}) {
  return (
    <g fill={tone}>
      <circle className="smoke" cx={x} cy={y} r={r} />
      <circle className="smoke s2" cx={x + 4} cy={y - 10} r={r * 1.2} />
      <circle className="smoke s3" cx={x + 2} cy={y - 20} r={r * 1.4} />
    </g>
  );
}

function Cloud({
  x,
  y,
  s = 1,
  cls,
}: {
  x: number;
  y: number;
  s?: number;
  cls: string;
}) {
  return (
    <g className={"cloud " + cls}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* nube de una sola forma: lomos redondeados y base plana */}
        <path
          d="M-20 8 Q-27.4 8 -26.4 1.4 Q-25.2 -3.6 -18.8 -3 Q-17.4 -11.8 -7.8 -10.8 Q-2.8 -19.8 7.6 -18.6 Q17.6 -17.2 18.8 -7.8 Q28.8 -8 30.2 .4 Q30.8 8 23 8Z"
          fill="#fffaf1"
        />
        <path
          d="M-25.6 4 Q-24.6 7.8 -20 8 H23 Q28.8 8 30.2 3.6 Q28 5.4 23 5.6 H-20 Q-23.8 5.6 -25.6 4Z"
          fill={SHADE}
          opacity=".05"
        />
      </g>
    </g>
  );
}

type Row = readonly (readonly [number, number, number, string])[];

// Partículas finas en el aire de la zona industrial (animadas por CSS).
const pm: Row = [
  [28, 262, 2.2, ""],
  [62, 236, 1.8, "p2"],
  [104, 270, 2.4, "p3"],
  [150, 244, 1.8, ""],
  [190, 268, 2.4, "p2"],
  [226, 232, 2, "p3"],
  [262, 262, 1.8, ""],
  [300, 240, 2.2, "p2"],
  [130, 218, 1.6, "p3"],
  [214, 290, 1.8, ""],
  [46, 300, 1.6, "p2"],
  [318, 286, 1.8, "p3"],
];

// Barrio en la ladera: fila trasera más alta y fila delantera más baja.
const back = [
  [384, 26, 70, "#97adc0"],
  [412, 22, 92, "#a9bccb"],
  [436, 28, 78, "#8ea6ba"],
  [466, 24, 104, "#a2b7c8"],
  [492, 30, 86, "#93aabd"],
  [524, 24, 112, "#a9bccb"],
  [550, 28, 96, "#8ea6ba"],
  [580, 26, 120, "#a2b7c8"],
  [608, 30, 104, "#97adc0"],
] as const;
const front = [
  [378, 30, 40, "#dcb98a"],
  [410, 26, 52, "#c98d68"],
  [438, 32, 44, "#e3c89e"],
  [472, 26, 58, "#d3a477"],
  [500, 30, 48, "#c98d68"],
  [532, 28, 62, "#dcb98a"],
  [562, 30, 54, "#e3c89e"],
  [594, 28, 66, "#d3a477"],
] as const;
// Altura del suelo de la ladera en x (sube hacia la derecha).
const slope = (x: number) => 352 - (x - 370) * 0.42;

export function ExposomeScene({ id, active, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const cam = useRef<number[]>([0, 70, 640, 520]);
  const frame = useRef(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = svg.current;
    if (!node) return;
    const target = sceneViews[active < 0 ? 4 : active];
    if (!target) return;
    cancelAnimationFrame(frame.current);
    const apply = (values: number[]) => {
      cam.current = values;
      node.setAttribute("viewBox", values.join(" "));
    };
    if (reduced) return apply([...target]);
    const from = [...cam.current];
    const t0 = performance.now();
    const duration = 1000;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / duration);
      // Suavizado de entrada y salida
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      apply(from.map((v, n) => v + ((target[n] ?? v) - v) * e));
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [active, reduced]);

  const u = (n: string) => `url(#${id}-${n})`;

  return (
    <svg
      ref={svg}
      className="scene"
      data-active={active}
      viewBox="0 70 640 520"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        label ??
        "Valle andino con una fábrica, viviendas con humo de cocina, una ciudad en la ladera y un centro de salud"
      }
    >
      <defs>
        <linearGradient id={id + "-sky"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2c995" />
          <stop offset=".55" stopColor="#f8e2c2" />
          <stop offset="1" stopColor="#fbf0df" />
        </linearGradient>
        <linearGradient id={id + "-haze"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf0df" stopOpacity="0" />
          <stop offset="1" stopColor="#fbf0df" stopOpacity=".7" />
        </linearGradient>
      </defs>

      {/* cielo, sol y nubes */}
      <rect y="-40" width="640" height="700" fill={u("sky")} />
      <circle
        className="sun-glow"
        cx="520"
        cy="122"
        r="54"
        fill="#f7c77c"
        opacity=".35"
      />
      <circle cx="520" cy="122" r="34" fill="#f6bd6a" />
      <path
        d="M520 88 A34 34 0 0 1 520 156 A40 34 0 0 0 520 88Z"
        fill="#000"
        opacity=".06"
      />
      <Cloud x={110} y={128} s={1} cls="c1" />
      <Cloud x={330} y={104} s={0.8} cls="c2" />
      <Cloud x={600} y={176} s={0.7} cls="c3" />

      {/* cordillera lejana: dos tonos por ladera y nieve */}
      <path
        d="M0 318 L64 236 L118 282 L196 196 L276 270 L350 214 L430 276 L506 206 L586 262 L640 236 V360 H0Z"
        fill="#b4c1cd"
      />
      <path
        d="M64 236 L118 282 L92 290Z M196 196 L276 270 L222 280Z M350 214 L430 276 L380 282Z M506 206 L586 262 L530 270Z"
        fill="#000"
        opacity=".08"
      />
      <path
        d="M196 196 L214 212 L204 216 L196 210 L186 218 L180 212Z M506 206 L522 220 L512 224 L504 218 L494 226 L490 220Z M350 214 L362 224 L352 228 L344 224Z"
        fill="#f6f2ea"
      />
      <rect y="250" width="640" height="110" fill={u("haze")} />

      {/* Condiciones sociales: barrio denso en la ladera */}
      <g className="dim dim2">
        <path d="M330 372 Q470 286 640 214 V430 H330Z" fill="#b9c9a2" />
        {back.map(([x, w, h, fill], i) => (
          <Block
            key={"b" + x}
            x={x}
            base={slope(x) + 4}
            w={w}
            h={h}
            fill={fill}
            win="#eef2f2"
            seed={i}
          />
        ))}
        {front.map(([x, w, h, fill], i) => (
          <Block
            key={"f" + x}
            x={x}
            base={slope(x) + 24}
            w={w}
            h={h}
            fill={fill}
            win="#fff6e6"
            seed={i + 2}
          />
        ))}
        {/* antena en la cima */}
        <rect x="618" y="128" width="3" height="40" fill="#7d8b96" />
        <circle cx="619.5" cy="126" r="3" fill="#d9573f" />
        <Person x={624} y={281} s={0.8} kind="woman" shirt="#c56a54" />
        <Person x={552} y={302} s={0.75} shirt="#4f7f9a" flip />
      </g>

      {/* colina media que separa la ciudad del valle */}
      <path d="M0 340 Q170 314 360 346 T640 330 V680 H0Z" fill="#bccaa5" />

      {/* Aire exterior: fábrica, carretera, tráfico e incendio lejano */}
      <g className="dim dim0">
        {/* incendio en la ladera, con humo oscuro */}
        <ellipse
          className="fire-glow"
          cx="282"
          cy="318"
          rx="24"
          ry="8"
          fill="#f0a060"
          opacity=".45"
        />
        <path
          className="flame"
          d="M270 320 Q272 304 280 298 Q279 309 286 312 Q290 302 296 298 Q298 312 294 320Z"
          fill="#e2703f"
        />
        <path
          className="flame"
          style={{ animationDelay: "-.6s" }}
          d="M278 320 Q281 310 286 306 Q287 314 291 320Z"
          fill="#f5b452"
        />
        <Smoke x={286} y={290} r={7} tone="#7f7771" />
        <Smoke x={276} y={280} r={6} tone="#8f8781" />

        {/* fábrica de ladrillo con techo de dientes de sierra */}
        <rect x="56" y="296" width="104" height="40" fill="#b5694c" />
        <path
          d="M55 297 L72.6 283 Q74 282 74 283.8 V296 L90.6 283 Q92 282 92 283.8 V296 L108.6 283 Q110 282 110 283.8 V296 L126.6 283 Q128 282 128 283.8 V296 L144.6 283 Q146 282 146 283.8 V296 H161 V297.6 H55Z"
          fill="#8f4f3a"
        />
        <path
          d="M136 336 V289.7 L144.6 283 Q146 282 146 283.8 V296 H160 V336Z"
          fill="#000"
          opacity=".12"
        />
        {[64, 82, 100, 118].map((x) => (
          <rect
            key={x}
            x={x}
            y="308"
            width="10"
            height="8"
            rx="1"
            fill="#f2dcb8"
            opacity=".9"
          />
        ))}
        {/* chimeneas cónicas con remate */}
        <path d="M76.6 296 L78.4 245 H87.6 L89.4 296Z" fill="#9f5a41" />
        <path
          d="M77.2 245.6 V243.4 Q77.2 242 78.6 242 H87.4 Q88.8 242 88.8 243.4 V245.6Z"
          fill="#8f4f3a"
        />
        <path d="M78.1 252 H87.9 L88 256 H78Z" fill="#efdcbc" />
        <path d="M83.4 245 H87.6 L89.4 296 H83.4Z" fill="#000" opacity=".14" />
        <path d="M112.8 296 L114.4 257 H122.6 L124.2 296Z" fill="#9f5a41" />
        <path
          d="M113.2 257.6 V255.4 Q113.2 254 114.6 254 H122.4 Q123.8 254 123.8 255.4 V257.6Z"
          fill="#8f4f3a"
        />
        <path d="M114.2 263 H122.8 L122.9 267 H114.1Z" fill="#efdcbc" />
        <path d="M118.8 257 H122.6 L124.2 296 H118.8Z" fill="#000" opacity=".14" />
        <Smoke x={84} y={236} r={7} />
        <Smoke x={119} y={248} r={6} />
        {/* tanques */}
        <path
          d="M165.6 336 V316 Q165.6 308.6 174 308.6 Q182.4 308.6 182.4 316 V336Z"
          fill="#c7ced3"
        />
        <path
          d="M176.4 309.2 Q182.4 310.4 182.4 316 V336 H176.4Z"
          fill="#000"
          opacity=".1"
        />
        <path
          d="M185.6 336 V321 Q185.6 314.6 193 314.6 Q200.4 314.6 200.4 321 V336Z"
          fill="#d4dade"
        />

        {/* carretera como banda plana con marcas centrales */}
        <path
          d="M0 398 C100 372 210 410 312 384 L318 398 C210 426 100 390 0 414Z"
          fill="#6f6a65"
        />
        <path
          d="M0 406 C100 381 210 418 314 391"
          stroke="#efe2c6"
          strokeWidth="1.4"
          strokeDasharray="7 7"
          fill="none"
        />
        {/* camión */}
        <g transform="translate(42 393)">
          <ellipse cy="5" rx="20" ry="2" fill="#000" opacity=".14" />
          <path
            d="M-18 0 V-11.4 Q-18 -13 -16.4 -13 H4.4 Q6 -13 6 -11.4 V0Z"
            fill="#d9a960"
          />
          <path
            d="M-18 -9 V-11.4 Q-18 -13 -16.4 -13 H4.4 Q6 -13 6 -11.4 V-9Z"
            fill="#fff"
            opacity=".18"
          />
          <path
            d="M6.6 0 V-8.6 Q6.6 -10.2 8.2 -10.2 H13 Q14.4 -10.2 15.1 -9 L17.7 -4.6 Q18.4 -3.5 18.4 -2.2 V0Z"
            fill="#c7613d"
          />
          <path
            d="M11 -8.6 H13.1 Q13.8 -8.6 14.2 -7.9 L15.8 -5 H11Z"
            fill="#cfe0ea"
          />
          <circle cx="-11" cy="1" r="3" fill="#3a3532" />
          <circle cx="12" cy="1" r="3" fill="#3a3532" />
        </g>
        {/* bus */}
        <g transform="translate(196 400)">
          <ellipse cy="5" rx="22" ry="2" fill="#000" opacity=".14" />
          <path
            d="M-20 1 V-11.4 Q-20 -14 -17.4 -14 H14.6 Q18.6 -14 19.6 -10.4 L21 -4.4 Q21.4 -2.6 21.4 -1 V1Z"
            fill="#3f6f96"
          />
          <path
            d="M-17 -6 V-10 Q-17 -11 -16 -11 H15.6 Q17.2 -11 17.6 -9.4 L18.4 -6Z"
            fill="#cfe0ea"
          />
          <path d="M-6 -11 H-4.8 V-6 H-6Z M5 -11 H6.2 V-6 H5Z" fill="#3f6f96" />
          <path
            d="M8 1 V-14 H14.6 Q18.6 -14 19.6 -10.4 L21 -4.4 Q21.4 -2.6 21.4 -1 V1Z"
            fill="#000"
            opacity=".12"
          />
          <circle cx="-11" cy="1" r="3" fill="#3a3532" />
          <circle cx="11" cy="1" r="3" fill="#3a3532" />
        </g>
        {/* postes y cables */}
        {[24, 150, 290].map((x) => (
          <g key={x}>
            <rect x={x} y="338" width="2" height="40" fill="#7a5a44" />
            <rect x={x - 5} y="342" width="12" height="1.6" fill="#7a5a44" />
          </g>
        ))}
        <path
          d="M25 343 Q88 356 151 343 Q220 356 291 343"
          stroke="#6b5a4a"
          strokeWidth=".7"
          fill="none"
          opacity=".6"
        />

        {pm.map(([x, y, r, c]) => (
          <circle
            key={x + "-" + y}
            className={"pm " + c}
            cx={x}
            cy={y}
            r={r}
            fill="#7e7672"
            opacity=".35"
          />
        ))}
      </g>

      {/* terraza del valle donde viven las familias */}
      <path d="M0 430 Q200 404 420 424 T640 412 V680 H0Z" fill="#a3bb8f" />

      {/* Hogar: cocina de leña, cocina limpia y saneamiento */}
      <g className="dim dim1">
        <path
          d="M322 496 Q470 478 640 488 V502 Q470 494 322 510Z"
          fill="#e9d7b4"
        />
        {/* vivienda 1: fogón de leña con humo */}
        <House x={344} y={490} w={58} />
        <path d="M387.6 453 L388.4 433 H395.6 L396.4 453Z" fill="#8f4f3a" />
        <path
          d="M387.2 433.6 V431.6 Q387.2 430.4 388.4 430.4 H395.6 Q396.8 430.4 396.8 431.6 V433.6Z"
          fill="#7a4232"
        />
        <path d="M392 433 H395.6 L396.4 453 H392Z" fill="#000" opacity=".14" />
        <Smoke x={392} y={422} r={6} tone="#7f7771" />
        <Smoke x={430} y={474} r={5} tone="#8f8781" />
        <g transform="translate(428 494)">
          <ellipse cy="1" rx="12" ry="2" fill="#000" opacity=".14" />
          <circle cx="-6" cy="-2" r="3" fill="#8b8580" />
          <circle cx="6" cy="-2" r="3" fill="#7b7570" />
          <path
            className="flame"
            d="M-4 -2 Q-2 -10 1 -12 Q1 -6 4 -2Z"
            fill="#e7853f"
          />
          <path
            d="M-7 -9.4 H7 Q7.6 -9.4 7.6 -8.8 V-8.4 H8.6 Q9.4 -8.4 9.4 -7.6 Q9.4 -6.8 8.6 -6.8 H7.4 Q7 -2 3.6 -2 H-3.6 Q-7 -2 -7.4 -6.8 H-8.6 Q-9.4 -6.8 -9.4 -7.6 Q-9.4 -8.4 -8.6 -8.4 H-7.6 V-8.8 Q-7.6 -9.4 -7 -9.4Z"
            fill="#3e3632"
          />
        </g>
        <Person x={446} y={496} s={0.95} kind="woman" shirt="#b85a48" flip />

        {/* vivienda 2: cocina limpia (gas) y luz */}
        <House x={472} y={490} w={56} roof="#8a9aa8" tin />
        <rect x="532" y="474" width="9" height="16" rx="3.5" fill="#5f8f6a" />
        <rect
          x="537"
          y="474"
          width="4"
          height="16"
          rx="2"
          fill="#000"
          opacity=".12"
        />
        <rect x="534.5" y="470" width="4" height="4" rx="1" fill="#4d7557" />

        {/* vivienda 3: tanque elevado y caseta de saneamiento */}
        <rect x="560" y="470" width="20" height="20" fill="#e3cfab" />
        <rect x="574" y="470" width="6" height="20" fill="#000" opacity=".1" />
        <path
          d="M556.4 471.4 Q556 472.4 557.2 472.4 H583 Q584.2 472.4 583.6 471.2 L580.6 465.4 Q580.2 464.6 579.2 464.6 H560.6 Q559.6 464.6 559.2 465.4Z"
          fill="#8a9aa8"
        />
        <path
          d="M566 490 V479.4 Q566 476 569.5 476 Q573 476 573 479.4 V490Z"
          fill="#8a5a40"
        />
        <path
          d="M601.4 441 H603.6 L599.4 490 H597.2Z M616.4 441 H618.6 L622.8 490 H620.6Z"
          fill="#6f8796"
        />
        <path d="M600 466 H620 V467.8 H600Z" fill="#6f8796" />
        <path
          d="M596 441 V428.4 Q596 424 600.4 424 H619.6 Q624 424 624 428.4 V441 Q624 442.6 622.4 442.6 H597.6 Q596 442.6 596 441Z"
          fill="#7fa6bf"
        />
        <rect
          x="612"
          y="424"
          width="12"
          height="18"
          rx="4"
          fill="#000"
          opacity=".12"
        />
        <Tree x={330} y={500} s={0.9} />
        {/* chacras en franjas, en primer plano */}
        <path
          d="M322 524 Q480 514 640 520 V536 Q480 528 322 540Z"
          fill="#b5c98f"
        />
        <path
          d="M322 542 Q480 532 640 538 V554 Q480 546 322 558Z"
          fill="#9fbb7d"
        />
        <path
          d="M322 560 Q480 550 640 556 V572 Q480 564 322 576Z"
          fill="#b9cc95"
        />
        <ellipse
          cx="336"
          cy="529.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="356"
          cy="529.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="376"
          cy="528.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="396"
          cy="528.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="416"
          cy="527.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="436"
          cy="527.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="456"
          cy="526.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="476"
          cy="526.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="496"
          cy="525.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="516"
          cy="525.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="536"
          cy="524.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="556"
          cy="524.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="576"
          cy="523.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="596"
          cy="523.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="616"
          cy="522.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="346"
          cy="547.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="366"
          cy="546.9"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="386"
          cy="546.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="406"
          cy="545.9"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="426"
          cy="545.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="446"
          cy="544.9"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="466"
          cy="544.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="486"
          cy="543.9"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="506"
          cy="543.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="526"
          cy="542.9"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="546"
          cy="542.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="566"
          cy="541.9"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="586"
          cy="541.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="606"
          cy="540.9"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="626"
          cy="540.4"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="336"
          cy="565.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="356"
          cy="565.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="376"
          cy="564.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="396"
          cy="564.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="416"
          cy="563.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="436"
          cy="563.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="456"
          cy="562.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="476"
          cy="562.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="496"
          cy="561.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="516"
          cy="561.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="536"
          cy="560.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="556"
          cy="560.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="576"
          cy="559.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="596"
          cy="559.1"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
        <ellipse
          cx="616"
          cy="558.6"
          rx="4"
          ry="2.2"
          fill="#6f9462"
          opacity=".55"
        />
      </g>

      {/* primer plano: colina del centro de salud */}
      <path d="M0 500 Q160 470 324 496 Q356 530 344 680 H0Z" fill="#8fab7c" />

      {/* Salud de la población: centro de salud, personas y pulmones */}
      <g className="dim dim3">
        <ellipse cx="170" cy="566" rx="150" ry="24" fill="#ecdcbc" />
        {/* centro de salud */}
        <ellipse cx="128" cy="558" rx="74" ry="4" fill="#000" opacity=".12" />
        <rect x="62" y="506" width="132" height="50" fill="#f7f3ea" />
        <rect
          x="162"
          y="506"
          width="32"
          height="50"
          fill="#000"
          opacity=".06"
        />
        <path
          d="M54.6 500 Q54.6 497.6 57 497.6 H199 Q201.4 497.6 201.4 500 V505 Q201.4 507 199.4 507 H56.6 Q54.6 507 54.6 505Z"
          fill="#5f8f7a"
        />
        <path
          d="M54.6 504 H201.4 V505 Q201.4 507 199.4 507 H56.6 Q54.6 507 54.6 505Z"
          fill="#000"
          opacity=".12"
        />
        <path
          d="M114 556 V527 Q114 524 117 524 H133 Q136 524 136 527 V556Z"
          fill="#bcd6d6"
        />
        <rect x="114" y="524" width="22" height="8" fill="#fff" opacity=".35" />
        {[74, 146].map((x) => (
          <g key={x}>
            <rect
              x={x}
              y="518"
              width="26"
              height="16"
              rx="1.5"
              fill="#a9c6d2"
            />
            <rect
              x={x}
              y="518"
              width="26"
              height="5"
              fill="#fff"
              opacity=".3"
            />
          </g>
        ))}
        {/* cartel con cruz */}
        <rect x="121" y="470" width="6" height="28" fill="#8a9aa8" />
        <rect x="108" y="456" width="32" height="24" rx="5" fill="#fbf7ef" />
        <path
          d="M122 460 H126 Q127 460 127 461 V465 H131 Q132 465 132 466 V470 Q132 471 131 471 H127 V475 Q127 476 126 476 H122 Q121 476 121 475 V471 H117 Q116 471 116 470 V466 Q116 465 117 465 H121 V461 Q121 460 122 460Z"
          fill="#c9503a"
        />

        <Person x={210} y={560} kind="nurse" shirt="#f7f4ee" />
        <Person x={230} y={562} kind="woman" shirt="#c56a54" />
        <Person x={244} y={563} kind="child" shirt="#d9a441" />
        <Person x={264} y={562} shirt="#4f7f9a" flip />

        {/* burbuja con pulmones: el órgano que afecta la tuberculosis */}
        <path
          d="M254.2 512.7 A24 24 0 1 1 268.4 513.1 L263.4 522.8 Q262.3 524.8 261.1 522.8Z"
          fill="#fbf4e8"
        />
        <path
          d="M259 487 Q251 480 248 488 Q244 500 250 505 Q256 507 259 501Z"
          fill="#e3907c"
        />
        <path
          d="M265 487 Q273 480 276 488 Q280 500 274 505 Q268 507 265 501Z"
          fill="#e3907c"
        />
        <path
          d="M265 487 Q273 480 276 488 Q280 500 274 505 Q271 506 269 504 Q275 494 265 487Z"
          fill="#000"
          opacity=".1"
        />
        <path
          d="M261 478 Q261 477 262 477 Q263 477 263 478 V489.2 Q263 490 263.8 490.6 Q266.8 492.6 268.6 495.4 Q269 496.4 268.2 496.8 Q267.4 497.2 266.9 496.4 Q265 493.6 262 491.8 Q259 493.6 257.1 496.4 Q256.6 497.2 255.8 496.8 Q255 496.4 255.4 495.4 Q257.2 492.6 260.2 490.6 Q261 490 261 489.2Z"
          fill="#b5513f"
        />

        <Tree x={30} y={548} s={1.1} tone="#5a8460" />
        <Tree x={300} y={548} s={0.9} />
      </g>

      {/* aves lejanas */}
      <g className="bird" fill="#7a6a5a" opacity=".7">
        <path d="M239.4 150.4 Q244.6 143.2 250 148.8 Q255.4 143.2 260.6 150.4 Q255.6 147.4 250.6 151.6 Q250 152.2 249.4 151.6 Q244.4 147.4 239.4 150.4Z" />
        <path d="M275.5 168.3 Q279.6 162.4 284 167 Q288.4 162.4 292.5 168.3 Q288.5 165.8 284.5 169.3 Q284 169.8 283.5 169.3 Q279.5 165.8 275.5 168.3Z" />
      </g>
    </svg>
  );
}
