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

// Casa: paredes con zócalo, techo a dos aguas con alero de canto visible y
// cumbrera, puerta con marco y escalón, ventana con cruz, alféizar y
// postigos. Todo en planos de un tono, sin contorno.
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
  const mid = x + w / 2;
  // Techo a dos aguas con alero a cada lado y cumbrera apenas redondeada.
  const roofPath = `M${x - 7} ${top + 1.4} L${mid - 2.6} ${peak + 0.9} Q${mid} ${peak - 0.4} ${mid + 2.6} ${peak + 0.9} L${x + w + 7} ${top + 1.4} Q${x + w + 7.6} ${top + 3.4} ${x + w + 5.6} ${top + 3.4} H${x - 5.6} Q${x - 7.6} ${top + 3.4} ${x - 7} ${top + 1.4}Z`;
  const ridge = `M${mid - 3.6} ${peak + 1.6} Q${mid} ${peak - 2.2} ${mid + 3.6} ${peak + 1.6} Q${mid} ${peak + 0.2} ${mid - 3.6} ${peak + 1.6}Z`;
  const dx = x + w * 0.16;
  const wx = x + w * 0.48;
  const wy = top + 7.5;
  return (
    <g>
      <ellipse
        cx={mid + 6}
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
      {/* zócalo de la pared */}
      <rect
        x={x}
        y={y - 3.2}
        width={w}
        height="3.2"
        fill={SHADE}
        opacity=".1"
      />
      <path d={roofPath} fill={roof} />
      <path
        d={`M${mid} ${peak + 0.6} Q${mid + 1.4} ${peak} ${mid + 2.6} ${peak + 0.9} L${x + w + 7} ${top + 1.4} Q${x + w + 7.6} ${top + 3.4} ${x + w + 5.6} ${top + 3.4} H${mid}Z`}
        fill={SHADE}
        opacity=".16"
      />
      {tin && <path d={roofPath} fill="#fff" opacity=".08" />}
      {/* canto del alero y remate de la cumbrera */}
      <path
        d={`M${x - 7.4} ${top + 2} Q${x - 7.4} ${top + 3.4} ${x - 5.6} ${top + 3.4} H${x + w + 5.6} Q${x + w + 7.4} ${top + 3.4} ${x + w + 7.4} ${top + 2}Z`}
        fill={SHADE}
        opacity=".2"
      />
      <path d={ridge} fill={roof} />
      <path d={ridge} fill={SHADE} opacity=".18" />
      {/* sombra del alero sobre la pared */}
      <rect
        x={x}
        y={top + 3.4}
        width={w}
        height="2.4"
        fill={SHADE}
        opacity=".1"
      />
      {/* puerta con marco, tablero partido, tirador y escalón */}
      <path
        d={`M${dx - 1.2} ${y - 1} V${y - 11.5} Q${dx - 1.2} ${y - 17.2} ${dx + 4.5} ${y - 17.2} Q${dx + 10.2} ${y - 17.2} ${dx + 10.2} ${y - 11.5} V${y - 1}Z`}
        fill={SHADE}
        opacity=".12"
      />
      <path
        d={`M${dx} ${y - 1} V${y - 11.5} Q${dx} ${y - 16} ${dx + 4.5} ${y - 16} Q${dx + 9} ${y - 16} ${dx + 9} ${y - 11.5} V${y - 1}Z`}
        fill={door}
      />
      <rect
        x={dx + 4.1}
        y={y - 15.4}
        width=".8"
        height="14.4"
        fill={SHADE}
        opacity=".18"
      />
      <circle cx={dx + 6.6} cy={y - 7.6} r=".75" fill="#efd7a8" />
      <rect
        x={dx - 1.8}
        y={y - 1.2}
        width="12.6"
        height="1.8"
        rx=".6"
        fill={SHADE}
        opacity=".2"
      />
      {/* ventana: postigos, dintel, vidrio en cuatro hojas y alféizar */}
      <rect x={wx - 3.6} y={wy} width="3" height="11" rx=".6" fill={door} />
      <rect x={wx + 13} y={wy} width="3" height="11" rx=".6" fill={door} />
      <rect
        x={wx - 0.8}
        y={wy - 1.6}
        width="14"
        height="1.6"
        rx=".5"
        fill={SHADE}
        opacity=".16"
      />
      <rect x={wx} y={wy} width="12.4" height="11" rx=".8" fill="#a9c6d2" />
      <rect
        x={wx}
        y={wy}
        width="12.4"
        height="3.4"
        rx=".8"
        fill="#fff"
        opacity=".3"
      />
      <rect x={wx + 5.7} y={wy} width="1" height="11" fill={wall} />
      <rect x={wx} y={wy + 5} width="12.4" height="1" fill={wall} />
      <rect
        x={wx - 1.2}
        y={wy + 11}
        width="14.8"
        height="1.8"
        rx=".6"
        fill={SHADE}
        opacity=".2"
      />
    </g>
  );
}

// Edificio del barrio. Cada uno combina cuerpo, cornisa saliente y un remate
// distinto (retranqueo con caseta, tanque sobre patas, coronación escalonada
// con antena o techo de mansarda), ventanas con alféizar y planta baja con
// puerta en arco y vitrina.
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
  const kind = seed % 4;
  // Retranqueo: el último tramo es más angosto que el cuerpo.
  const step = kind === 0 && h > 60 ? Math.round(h * 0.26) : 0;
  const inset = step ? Math.max(3, w * 0.16) : 0;
  const bodyTop = top + step;
  const ledge = (lx: number, ly: number, lw: number) =>
    `M${lx - 1.4} ${ly + 0.4} V${ly - 1.4} Q${lx - 1.4} ${ly - 2.4} ${lx - 0.4} ${ly - 2.4} H${lx + lw + 0.4} Q${lx + lw + 1.4} ${ly - 2.4} ${lx + lw + 1.4} ${ly - 1.4} V${ly + 0.4}Z`;
  const cx = x + inset;
  const cw = w - inset * 2;
  let crown = ledge(cx, top, cw);
  if (step) crown += " " + ledge(x, bodyTop, w);
  if (kind === 0) {
    // caseta de escalera en la azotea
    const hw = Math.min(9, cw * 0.4);
    crown += ` M${cx + 2.4} ${top - 2} V${top - 7.4} Q${cx + 2.4} ${top - 8.4} ${cx + 3.4} ${top - 8.4} H${cx + 1.4 + hw} Q${cx + 2.4 + hw} ${top - 8.4} ${cx + 2.4 + hw} ${top - 7.4} V${top - 2}Z`;
  } else if (kind === 1) {
    // tanque de agua sobre patas
    crown += ` M${x + w - 10} ${top - 2} V${top - 4.6} H${x + w - 9} V${top - 2}Z M${x + w - 5} ${top - 2} V${top - 4.6} H${x + w - 4} V${top - 2}Z M${x + w - 11} ${top - 4.2} V${top - 8.6} Q${x + w - 11} ${top - 9.8} ${x + w - 9.8} ${top - 9.8} H${x + w - 4.2} Q${x + w - 3} ${top - 9.8} ${x + w - 3} ${top - 8.6} V${top - 4.2}Z`;
  } else if (kind === 2) {
    // coronación escalonada con antena
    const a = w * 0.62;
    const b = w * 0.3;
    crown += ` M${x + (w - a) / 2} ${top - 2} V${top - 5.6} H${x + (w + a) / 2} V${top - 2}Z M${x + (w - b) / 2} ${top - 5} V${top - 9} H${x + (w + b) / 2} V${top - 5}Z M${x + w / 2 - 0.5} ${top - 8.6} V${top - 17} H${x + w / 2 + 0.5} V${top - 8.6}Z`;
  } else {
    // techo inclinado de mansarda
    crown += ` M${x + 0.4} ${top - 2} L${x + 4} ${top - 7.2} H${x + w - 4} L${x + w - 0.4} ${top - 2}Z`;
  }
  const ground = 11;
  const cols = Math.max(1, Math.floor((w - 6) / 7));
  const pad = (w - (cols - 1) * 7 - 3.4) / 2;
  const rows = Math.max(0, Math.floor((h - step - ground - 6) / 10));
  const cells: [number, number][] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) cells.push([r, c]);
  const upCols = step ? Math.max(1, Math.floor((cw - 6) / 7)) : 0;
  const upPad = step ? (cw - (upCols - 1) * 7 - 3.4) / 2 : 0;
  const upRows = step ? Math.max(1, Math.floor((step - 6) / 10)) : 0;
  const shadeW = Math.max(4, w * 0.22);
  const upShade = Math.max(3, cw * 0.22);
  const doorX = x + pad;
  return (
    <g>
      <path d={crown} fill={fill} />
      {step > 0 && <rect x={cx} y={top} width={cw} height={step} fill={fill} />}
      <rect x={x} y={bodyTop} width={w} height={h - step} fill={fill} />
      <rect
        x={x + w - shadeW}
        y={bodyTop}
        width={shadeW}
        height={h - step}
        fill={SHADE}
        opacity=".12"
      />
      {step > 0 && (
        <rect
          x={cx + cw - upShade}
          y={top}
          width={upShade}
          height={step}
          fill={SHADE}
          opacity=".12"
        />
      )}
      <path d={crown} fill={SHADE} opacity=".14" />
      {/* sombra bajo el voladizo de la cornisa */}
      <rect
        x={x}
        y={bodyTop + 0.4}
        width={w}
        height="1.4"
        fill={SHADE}
        opacity=".1"
      />
      {cells.map(([r, c]) => {
        const wx = x + pad + c * 7;
        const wy = bodyTop + 6 + r * 10;
        return (
          <g key={r + "-" + c}>
            <rect
              x={wx}
              y={wy}
              width="3.4"
              height="5"
              rx=".4"
              fill={win}
              opacity={(r * 3 + c * 5 + seed) % 5 === 0 ? 0.95 : 0.6}
            />
            <rect
              x={wx - 0.5}
              y={wy + 5}
              width="4.4"
              height=".9"
              fill={SHADE}
              opacity=".16"
            />
          </g>
        );
      })}
      {Array.from({ length: upRows * upCols }, (_, n) => {
        const r = Math.floor(n / upCols);
        const c = n % upCols;
        return (
          <rect
            key={"u" + n}
            x={cx + upPad + c * 7}
            y={top + 5 + r * 10}
            width="3.4"
            height="5"
            rx=".4"
            fill={win}
            opacity={(r + c + seed) % 3 === 0 ? 0.95 : 0.6}
          />
        );
      })}
      {/* planta baja: imposta, puerta en arco y vitrina */}
      <rect
        x={x}
        y={base - ground - 1.4}
        width={w}
        height="1.4"
        fill={SHADE}
        opacity=".14"
      />
      <path
        d={`M${doorX} ${base} V${base - 7.2} Q${doorX} ${base - 9.8} ${doorX + 2.6} ${base - 9.8} Q${doorX + 5.2} ${base - 9.8} ${doorX + 5.2} ${base - 7.2} V${base}Z`}
        fill={SHADE}
        opacity=".3"
      />
      {w > 22 && (
        <rect
          x={doorX + 8}
          y={base - 8}
          width={Math.min(14, w - pad * 2 - 9)}
          height="5"
          rx=".6"
          fill={win}
          opacity=".75"
        />
      )}
    </g>
  );
}

// Llama de incendio: tres lenguas curvas en capas (rojo, naranja, ámbar) con
// un núcleo claro. Cada capa se mece con un desfase propio. (x, y) es la base.
function Flame({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className="flame-sway"
        d="M-12 0 C-16.4 -7 -14.6 -14.6 -10.4 -20.6 C-9.6 -15.6 -7.6 -12.6 -5.2 -11.4 C-6.4 -19.6 -3.2 -26.8 1.2 -32.6 C2.6 -26.4 5.6 -22 5.4 -16.2 C6.8 -18.4 9.2 -20.6 11.4 -23.6 C14.6 -16.4 15.4 -7.8 12 0 Q0 3 -12 0Z"
        fill="#c9503a"
      />
      <path
        className="flame-sway f2"
        d="M-9.2 0 C-12.4 -5.2 -10.8 -10.4 -7.4 -14.6 C-6.6 -10.6 -5.2 -8.6 -3.4 -7.8 C-4 -14 -1.8 -19.4 1.2 -24.4 C2.6 -19.4 4.6 -15.4 4.2 -11 C5.6 -12.8 7.2 -14.4 8.4 -16.4 C10.6 -11 11.4 -5.2 9.2 0 Q0 2.4 -9.2 0Z"
        fill="#e2703f"
      />
      <path
        className="flame-sway f3"
        d="M-5.8 0 C-8 -4 -5.6 -9.2 -2.4 -12.4 C-1.8 -9.6 -.8 -8.4 .4 -8 C.2 -11.4 1.4 -14.6 3 -16.8 C5.4 -11.6 7.4 -5.4 5.8 0 Q0 1.8 -5.8 0Z"
        fill="#f5b452"
      />
      <path
        className="flame-sway f4"
        d="M-2.8 0 C-3.9 -3 -1.8 -6 .8 -9 C2.8 -6.2 4 -3 2.9 0 Q0 1 -2.8 0Z"
        fill="#fbe3a6"
      />
    </g>
  );
}

// Rueda con neumático, aro claro y buje.
function Wheel({ cx, r = 3.2 }: { cx: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy="0" r={r} fill="#3a3532" />
      <circle cx={cx} cy="0" r={r * 0.5} fill="#c7ced3" />
      <circle cx={cx} cy="0" r={r * 0.18} fill="#3a3532" />
    </g>
  );
}

// Camión: furgón de carga con borde superior, chasis, cabina con capó corto,
// parabrisas inclinado, faro, parachoques y guardabarros sobre las ruedas.
// (x, y) es el centro del eje; mira a la derecha.
function Truck({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="4" rx="21" ry="2" fill={SHADE} opacity=".14" />
      {/* chasis */}
      <rect x="-19" y="-3.6" width="38" height="3" rx="1" fill="#5b524c" />
      {/* furgón */}
      <path
        d="M-19.6 -3 V-14.6 Q-19.6 -16 -18.2 -16 H4.6 Q6 -16 6 -14.6 V-3Z"
        fill="#d9a960"
      />
      <path
        d="M-19.6 -13.4 V-14.6 Q-19.6 -16 -18.2 -16 H4.6 Q6 -16 6 -14.6 V-13.4Z"
        fill="#fff"
        opacity=".22"
      />
      <path d="M-.4 -16 H6 V-3 H-.4Z" fill={SHADE} opacity=".1" />
      <rect
        x="-19.6"
        y="-5"
        width="25.6"
        height="1.4"
        fill={SHADE}
        opacity=".12"
      />
      {/* tubo de escape */}
      <rect x="6.6" y="-17.4" width="1.2" height="6" rx=".5" fill="#7d8b96" />
      {/* cabina con capó y parabrisas inclinado */}
      <path
        d="M7 -2 V-12.6 Q7 -14 8.4 -14 H12.6 Q13.6 -14 14.1 -13.1 L16.6 -8.2 H19.4 Q21 -8.2 21 -6.6 V-2Z"
        fill="#c7613d"
      />
      <path
        d="M9.4 -12.4 H12.3 Q12.8 -12.4 13.1 -11.8 L15.1 -8.2 H9.4Z"
        fill="#cfe0ea"
      />
      <path
        d="M9.4 -12.4 H12.3 Q12.8 -12.4 13.1 -11.8 L13.8 -10.6 H9.4Z"
        fill="#fff"
        opacity=".35"
      />
      <rect
        x="9.6"
        y="-6.6"
        width="2.2"
        height=".8"
        rx=".4"
        fill={SHADE}
        opacity=".25"
      />
      <path
        d="M16.6 -8.2 H19.4 Q21 -8.2 21 -6.6 V-2 H16.6Z"
        fill={SHADE}
        opacity=".1"
      />
      <rect x="20" y="-7" width="1.4" height="1.8" rx=".5" fill="#f5b452" />
      <rect x="18.4" y="-3.2" width="3.6" height="1.8" rx=".7" fill="#7d8b96" />
      {/* guardabarros */}
      <path d="M-15.6 -1.6 A4.4 4.4 0 0 1 -6.4 -1.6Z" fill="#5b524c" />
      <path d="M8.4 -1.6 A4.4 4.4 0 0 1 17.6 -1.6Z" fill="#8f4630" />
      <Wheel cx={-11} />
      <Wheel cx={13} />
    </g>
  );
}

// Bus: carrocería con frente redondeado, techo con borde, ventanas con
// parantes, parabrisas, puerta delantera, franja, faro y ruedas con aro.
function Bus({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="4.6" rx="23" ry="2" fill={SHADE} opacity=".14" />
      <path
        d="M-12 -14 V-15 Q-12 -15.8 -11.2 -15.8 H4.2 Q5 -15.8 5 -15 V-14Z"
        fill="#36618a"
      />
      <path
        d="M-20 1 V-11.4 Q-20 -14 -17.4 -14 H14.6 Q18.6 -14 19.6 -10.4 L21 -4.4 Q21.4 -2.6 21.4 -1 V1Z"
        fill="#3f6f96"
      />
      {/* franja de la carrocería */}
      <path d="M-20 -4.4 H21 Q21.2 -3.6 21.3 -2.8 H-20Z" fill="#efe2c6" />
      {/* ventanas laterales con parantes */}
      <path
        d="M-17.6 -6.6 V-10.2 Q-17.6 -11.2 -16.6 -11.2 H8.4 V-6.6Z"
        fill="#cfe0ea"
      />
      <path
        d="M-11.2 -11.2 H-10 V-6.6 H-11.2Z M-3.6 -11.2 H-2.4 V-6.6 H-3.6Z M3.6 -11.2 H4.8 V-6.6 H3.6Z"
        fill="#3f6f96"
      />
      <path d="M-17.6 -11.2 H8.4 V-10 H-17.6Z" fill="#fff" opacity=".3" />
      {/* puerta delantera de dos hojas */}
      <path d="M10 .2 V-11.2 H14.6 V.2Z" fill="#a9c6d2" />
      <path d="M12.1 -11.2 H12.5 V.2 H12.1Z" fill="#3f6f96" />
      {/* parabrisas inclinado */}
      <path
        d="M16 -11.2 H16.6 Q17.8 -11.2 18.2 -10 L19.6 -5 H16Z"
        fill="#cfe0ea"
      />
      <path
        d="M8 1 V-14 H14.6 Q18.6 -14 19.6 -10.4 L21 -4.4 Q21.4 -2.6 21.4 -1 V1Z"
        fill={SHADE}
        opacity=".12"
      />
      <rect x="20.2" y="-2.4" width="1.6" height="1.6" rx=".6" fill="#f5b452" />
      <rect
        x="-20.6"
        y="-2.2"
        width="1.4"
        height="1.6"
        rx=".5"
        fill="#c9503a"
      />
      <rect
        x="-20.6"
        y="-.4"
        width="42.4"
        height="1.6"
        rx=".7"
        fill="#36618a"
      />
      {/* pasos de rueda */}
      <path d="M-15.4 1 A4.4 4.4 0 0 1 -6.6 1Z" fill="#2f5475" />
      <path d="M6.6 1 A4.4 4.4 0 0 1 15.4 1Z" fill="#2f5475" />
      <g transform="translate(0 1)">
        <Wheel cx={-11} />
        <Wheel cx={11} />
      </g>
    </g>
  );
}

// Auto sedán: capó, cabina con parabrisas y luneta inclinados, dos ventanas,
// maletera, faro, luz trasera y ruedas con aro. Mira a la derecha.
function Car({
  x,
  y,
  color,
  flip = false,
}: {
  x: number;
  y: number;
  color: string;
  flip?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <ellipse cy="3.4" rx="13" ry="1.6" fill={SHADE} opacity=".14" />
      <path
        d="M-12 -.6 V-4.4 Q-12 -6.2 -10.2 -6.4 L-6.8 -6.8 L-3.8 -10.4 Q-3.1 -11.2 -2 -11.2 H3.8 Q4.9 -11.2 5.6 -10.3 L8.4 -6.8 L11 -6.4 Q12.6 -6.1 12.6 -4.4 V-.6Z"
        fill={color}
      />
      <path
        d="M-2.8 -9.8 Q-2.4 -10.2 -1.8 -10.2 H.2 V-6.8 H-5.6Z"
        fill="#cfe0ea"
      />
      <path
        d="M1.4 -10.2 H3.6 Q4.3 -10.2 4.7 -9.7 L7 -6.8 H1.4Z"
        fill="#cfe0ea"
      />
      <path d="M-12 -3.4 H12.6 V-2.6 H-12Z" fill={SHADE} opacity=".14" />
      <rect
        x=".4"
        y="-5.6"
        width="1.8"
        height=".7"
        rx=".35"
        fill={SHADE}
        opacity=".25"
      />
      <rect x="11.4" y="-5.6" width="1.4" height="1.4" rx=".5" fill="#f5b452" />
      <rect
        x="-12.4"
        y="-5.6"
        width="1.2"
        height="1.4"
        rx=".4"
        fill="#c9503a"
      />
      <path d="M-11.4 -.6 A3.6 3.6 0 0 1 -4.2 -.6Z" fill={SHADE} opacity=".3" />
      <path d="M4.4 -.6 A3.6 3.6 0 0 1 11.6 -.6Z" fill={SHADE} opacity=".3" />
      <g transform="translate(0 -.4)">
        <Wheel cx={-7.8} r={2.7} />
        <Wheel cx={8} r={2.7} />
      </g>
    </g>
  );
}

// Ambulancia: furgón claro con franja y cruz rojas, cabina con parabrisas
// inclinado, baliza y ruedas con aro. (x, y) es el centro del eje.
function Ambulance({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="4" rx="22" ry="2" fill={SHADE} opacity=".14" />
      <rect x="1" y="-17.8" width="3.4" height="2" rx=".8" fill="#4f7f9a" />
      <path
        d="M-19 -1 V-14.6 Q-19 -16 -17.6 -16 H7.6 Q8.8 -16 9.5 -15 L13.4 -9 H17 Q19 -9 19 -7 V-1Z"
        fill="#f7f4ee"
      />
      <path
        d="M7 -16 H7.6 Q8.8 -16 9.5 -15 L13.4 -9 H17 Q19 -9 19 -7 V-1 H7Z"
        fill={SHADE}
        opacity=".07"
      />
      <path d="M7.4 -13.8 H8.6 L11.8 -8.8 H7.4Z" fill="#a9c6d2" />
      <rect x="-19" y="-6.6" width="38" height="1.8" fill="#c9503a" />
      <path
        d="M-7.9 -14 h1.8 v1.8 h1.8 v1.8 h-1.8 v1.8 h-1.8 v-1.8 h-1.8 v-1.8 h1.8Z"
        fill="#c9503a"
      />
      <rect x="-19" y="-2.2" width="38.6" height="1.4" rx=".6" fill="#8a9aa8" />
      <rect x="18" y="-8.8" width="1.2" height="1.6" rx=".5" fill="#f5b452" />
      <path d="M-15.4 -1 A4.4 4.4 0 0 1 -6.6 -1Z" fill="#8a9aa8" />
      <path d="M6.6 -1 A4.4 4.4 0 0 1 15.4 -1Z" fill="#8a9aa8" />
      <Wheel cx={-11} />
      <Wheel cx={11} />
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

// Altura de una curva cuadrática (p0, control, p1) en x, por bisección.
const quadY = (
  x: number,
  [x0, y0]: readonly [number, number],
  [cx, cy]: readonly [number, number],
  [x1, y1]: readonly [number, number],
) => {
  let lo = 0;
  let hi = 1;
  for (let n = 0; n < 24; n++) {
    const t = (lo + hi) / 2;
    const xt = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1;
    if (xt < x) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  return (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1;
};
// Línea de suelo visible detrás del barrio: la más alta entre la colina media
// y la ladera de la ciudad.
const groundY = (x: number) => {
  const mid =
    x <= 360
      ? quadY(x, [0, 340], [170, 314], [360, 346])
      : quadY(x, [360, 346], [550, 378], [640, 330]);
  const hill = x < 330 ? 999 : quadY(x, [330, 372], [470, 286], [640, 214]);
  return Math.min(mid, hill);
};
const r1 = (n: number) => Math.round(n * 10) / 10;
// Siluetas lejanas de la ciudad: crecen de izquierda a derecha, de modo que
// el barrio se disuelve en la ladera en lugar de cortarse. Una sola forma por
// fila, con azoteas, antenas y escalones variados.
function skyline(x0: number, x1: number, seed: number, lo: number, hi: number) {
  let d = "";
  let x = x0;
  for (let i = 0; x < x1; i++) {
    const w = 8 + ((i * 7 + seed) % 5) * 1.7;
    const k = Math.min(1, Math.max(0, (x - x0) / 120));
    const ease = k * k * (3 - 2 * k);
    const v = ((i * 13 + seed * 5) % 7) / 6;
    const g = groundY(x + w / 2);
    const top = r1(g - (2 + ease * (lo + v * (hi - lo))));
    const a = r1(x);
    const b = r1(x + w);
    d += `M${a} ${r1(g + 10)}V${top}H${b}V${r1(g + 10)}Z`;
    if (ease > 0.3) {
      const m = x + w / 2;
      if (i % 4 === 1)
        d += `M${r1(m - 0.4)} ${top}V${r1(top - 6)}H${r1(m + 0.4)}V${top}Z`;
      else if (i % 4 === 3)
        d += `M${r1(x + 2)} ${top}V${r1(top - 3)}H${r1(x + w - 2)}V${top}Z`;
      else if (i % 4 === 2)
        d += `M${a} ${top}L${r1(m)} ${r1(top - w * 0.4)}L${b} ${top}Z`;
    }
    x += w + (i % 3 === 0 ? 1.6 : 0.4);
  }
  return d;
}
const farCity = skyline(292, 640, 1, 22, 58);
const nearCity = skyline(318, 640, 3, 12, 34);
// Casitas al pie del barrio, en tonos apagados, que hacen de transición.
const footHouses = [
  [326, 9, 4.6],
  [337, 11, 6],
  [349.5, 10, 5.4],
  [361, 12, 6.6],
] as const;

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
        {/* ciudad lejana, aclarada hacia el color del aire */}
        <path d={farCity} fill="#cdd4d6" />
        <path d={nearCity} fill="#bcc7ce" />
        <path d="M330 372 Q470 286 640 214 V430 H330Z" fill="#b9c9a2" />
        {footHouses.map(([x, w, h]) => {
          const g = r1(groundY(x + w / 2) + 2);
          return (
            <g key={"h" + x}>
              <rect x={x} y={g - h} width={w} height={h + 6} fill="#e6d4b8" />
              <rect
                x={x + w * 0.66}
                y={g - h}
                width={w * 0.34}
                height={h + 6}
                fill={SHADE}
                opacity=".08"
              />
              <path
                d={`M${x - 1.6} ${g - h + 0.6} L${x + w / 2} ${r1(g - h - w * 0.42)} L${x + w + 1.6} ${g - h + 0.6}Z`}
                fill="#c99a7c"
              />
              <rect
                x={x + w * 0.22}
                y={g - h * 0.62}
                width="2"
                height={h * 0.62}
                fill={SHADE}
                opacity=".22"
              />
            </g>
          );
        })}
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
        {/* calle en pendiente al pie de la primera fila: las personas pisan
            esta banda, no las fachadas */}
        <path d="M372 373.4 L640 260.8 V277.4 L372 390Z" fill="#e9d7b4" />
        <path
          d="M372 388 L640 275.4 V277.4 L372 390Z"
          fill={SHADE}
          opacity=".12"
        />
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
        <rect x="626" y="114" width="2.4" height="36" fill="#7d8b96" />
        <rect x="622.6" y="124" width="9.2" height="1.4" fill="#7d8b96" />
        <circle cx="627.2" cy="112.4" r="2.6" fill="#d9573f" />
        {/* vecinos en la calle, a la escala de las puertas */}
        <Person x={541} y={313.4} s={0.44} shirt="#4f7f9a" flip />
        <Person x={567} y={302} s={0.44} kind="woman" shirt="#c56a54" />
        <Person x={572.4} y={302.6} s={0.44} kind="child" shirt="#d9a441" />
        <Person x={600} y={288.4} s={0.44} shirt="#5f8f7a" />
        <Person x={629} y={276.4} s={0.44} kind="woman" shirt="#b85a48" flip />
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
        {/* troncos y matorral que arden */}
        <path
          d="M264 321.6 Q263 319.4 265.4 319 L281 316.8 Q283 316.6 283 318.4 Q283 320 281.2 320.2 L266 322.4 Q264.6 322.6 264 321.6Z M300 321.6 Q301 319.4 298.6 319 L283 316.8 Q281 316.6 281 318.4 Q281 320 282.8 320.2 L298 322.4 Q299.4 322.6 300 321.6Z"
          fill="#5d4034"
        />
        <Flame x={268} y={320.4} s={0.5} />
        <Flame x={297} y={320.6} s={0.62} />
        <Flame x={282} y={320} s={0.9} />
        <Smoke x={286} y={282} r={7} tone="#7f7771" />
        <Smoke x={274} y={274} r={6} tone="#8f8781" />

        {/* fábrica de ladrillo: nave con dientes de sierra, anexo de
            oficinas, portón, chimeneas con anillos y tanques con tuberías */}
        <ellipse
          cx="122"
          cy="337"
          rx="100"
          ry="3.6"
          fill={SHADE}
          opacity=".12"
        />
        {/* anexo de oficinas */}
        <rect x="26" y="314" width="30" height="22" fill="#b5694c" />
        <rect x="26" y="314" width="30" height="22" fill="#fff" opacity=".1" />
        <rect
          x="26"
          y="331.6"
          width="30"
          height="4.4"
          fill={SHADE}
          opacity=".14"
        />
        <rect
          x="24.4"
          y="311.2"
          width="33"
          height="3.2"
          rx="1"
          fill="#8f4f3a"
        />
        <rect
          x="26"
          y="314.4"
          width="30"
          height="1.4"
          fill={SHADE}
          opacity=".12"
        />
        <path
          d="M30 336 V325.4 Q30 324 31.4 324 H35.6 Q37 324 37 325.4 V336Z"
          fill="#7a4232"
        />
        <circle cx="35.4" cy="330.6" r=".6" fill="#efdcbc" />
        <rect
          x="40.4"
          y="319.4"
          width="12"
          height="1.2"
          rx=".4"
          fill={SHADE}
          opacity=".18"
        />
        <rect x="41" y="320.6" width="10.8" height="7" rx=".7" fill="#f2dcb8" />
        <rect
          x="41"
          y="320.6"
          width="10.8"
          height="2.4"
          rx=".7"
          fill="#fff"
          opacity=".28"
        />
        <rect x="46" y="320.6" width=".8" height="7" fill="#b5694c" />
        <rect
          x="40.4"
          y="327.6"
          width="12"
          height="1.3"
          rx=".4"
          fill="#8f4f3a"
        />
        {/* equipo de aire sobre el anexo */}
        <rect x="43" y="307" width="8" height="4.4" rx=".8" fill="#c7ced3" />
        <rect
          x="47.4"
          y="307"
          width="3.6"
          height="4.4"
          rx=".8"
          fill={SHADE}
          opacity=".12"
        />
        {/* nave principal */}
        <rect x="56" y="296" width="104" height="40" fill="#b5694c" />
        <path
          d="M55 297 L72.6 283 Q74 282 74 283.8 V296 L90.6 283 Q92 282 92 283.8 V296 L108.6 283 Q110 282 110 283.8 V296 L126.6 283 Q128 282 128 283.8 V296 L144.6 283 Q146 282 146 283.8 V296 H161 V297.6 H55Z"
          fill="#8f4f3a"
        />
        {/* paños claros de los lucernarios */}
        <path
          d="M61.4 293.6 L72 285.2 V288.4 L65.4 293.6Z M79.4 293.6 L90 285.2 V288.4 L83.4 293.6Z M97.4 293.6 L108 285.2 V288.4 L101.4 293.6Z M115.4 293.6 L126 285.2 V288.4 L119.4 293.6Z M133.4 293.6 L144 285.2 V288.4 L137.4 293.6Z"
          fill="#efdcbc"
          opacity=".45"
        />
        {/* cornisa, pilastras y zócalo */}
        <rect
          x="56"
          y="299.4"
          width="104"
          height="1.4"
          fill="#efdcbc"
          opacity=".5"
        />
        <rect
          x="56"
          y="297.6"
          width="104"
          height="1.4"
          fill={SHADE}
          opacity=".12"
        />
        <path
          d="M76.2 301 h1.6 v30.6 h-1.6Z M94.2 301 h1.6 v30.6 h-1.6Z M112.2 301 h1.6 v30.6 h-1.6Z M130.2 301 h1.6 v30.6 h-1.6Z"
          fill={SHADE}
          opacity=".08"
        />
        <rect
          x="56"
          y="331.6"
          width="104"
          height="4.4"
          fill={SHADE}
          opacity=".14"
        />
        {/* ventanales industriales de varios paños */}
        {[62, 80, 98, 116].map((x, i) => (
          <g key={x}>
            <rect
              x={x - 1}
              y="303.4"
              width="14"
              height="1.6"
              rx=".5"
              fill={SHADE}
              opacity=".18"
            />
            <rect x={x} y="305" width="12" height="13" rx=".8" fill="#f2dcb8" />
            <rect
              x={x}
              y="305"
              width="12"
              height="3.8"
              rx=".8"
              fill="#fff"
              opacity=".28"
            />
            <rect
              x={x + (i % 2 ? 4.3 : 8.4)}
              y={i % 2 ? 309.7 : 314.1}
              width="3.5"
              height="3.8"
              fill={SHADE}
              opacity=".12"
            />
            <path
              d={`M${x + 3.6} 305 h.7 v13 h-.7Z M${x + 7.7} 305 h.7 v13 h-.7Z M${x} 309 h12 v.7 h-12Z M${x} 313.4 h12 v.7 h-12Z`}
              fill="#b5694c"
            />
            <rect
              x={x - 1}
              y="318"
              width="14"
              height="1.6"
              rx=".5"
              fill="#8f4f3a"
            />
          </g>
        ))}
        {/* portón enrollable en el costado */}
        <rect
          x="139.4"
          y="312.2"
          width="17.2"
          height="1.8"
          rx=".5"
          fill="#8f4f3a"
        />
        <rect x="140.6" y="314" width="14.8" height="22" fill="#7d8b96" />
        <path
          d="M140.6 317 h14.8 v.7 h-14.8Z M140.6 320.4 h14.8 v.7 h-14.8Z M140.6 323.8 h14.8 v.7 h-14.8Z M140.6 327.2 h14.8 v.7 h-14.8Z M140.6 330.6 h14.8 v.7 h-14.8Z"
          fill={SHADE}
          opacity=".18"
        />
        <path
          d="M136 336 V289.7 L144.6 283 Q146 282 146 283.8 V296 H160 V336Z"
          fill="#000"
          opacity=".12"
        />
        {/* chimeneas cónicas con base, anillos y remate */}
        <path d="M75.2 296 L75.6 291.4 H90.4 L90.8 296Z" fill="#8f4f3a" />
        <path d="M76.6 296 L78.4 245 H87.6 L89.4 296Z" fill="#9f5a41" />
        <path
          d="M77.2 245.6 V243.4 Q77.2 242 78.6 242 H87.4 Q88.8 242 88.8 243.4 V245.6Z"
          fill="#8f4f3a"
        />
        <path d="M78.1 252 H87.9 L88 256 H78Z" fill="#efdcbc" />
        <path d="M77.7 266 H88.3 L88.4 268.6 H77.6Z" fill="#efdcbc" />
        <path
          d="M77.3 278 H88.7 L88.75 279.4 H77.25Z"
          fill={SHADE}
          opacity=".16"
        />
        <path d="M83.4 245 H87.6 L89.4 296 H83.4Z" fill="#000" opacity=".14" />
        <path d="M111.4 296 L111.8 291.4 H125.2 L125.6 296Z" fill="#8f4f3a" />
        <path d="M112.8 296 L114.4 257 H122.6 L124.2 296Z" fill="#9f5a41" />
        <path
          d="M113.2 257.6 V255.4 Q113.2 254 114.6 254 H122.4 Q123.8 254 123.8 255.4 V257.6Z"
          fill="#8f4f3a"
        />
        <path d="M114.2 263 H122.8 L122.9 267 H114.1Z" fill="#efdcbc" />
        <path d="M113.7 276 H123.3 L123.4 278.6 H113.6Z" fill="#efdcbc" />
        <path
          d="M118.8 257 H122.6 L124.2 296 H118.8Z"
          fill="#000"
          opacity=".14"
        />
        {/* chimenea metálica delgada */}
        <rect x="150.4" y="268" width="3.4" height="28" fill="#7d8b96" />
        <rect
          x="152.2"
          y="268"
          width="1.6"
          height="28"
          fill={SHADE}
          opacity=".16"
        />
        <rect x="149.6" y="266.4" width="5" height="2" rx=".6" fill="#5b524c" />
        <rect
          x="150.4"
          y="281"
          width="3.4"
          height="1"
          fill={SHADE}
          opacity=".2"
        />
        <Smoke x={84} y={236} r={7} />
        <Smoke x={119} y={248} r={6} />
        <Smoke x={152} y={260} r={3.4} tone="#a8a19a" />
        {/* tanques sobre zócalo, con zunchos, escalera y tuberías */}
        <rect x="163.6" y="334.2" width="38.8" height="1.8" fill="#7d8b96" />
        <path d="M160 304 H174.8 V309.4 H173.2 V305.6 H160Z" fill="#7d8b96" />
        <path
          d="M160 321 H166 V322.8 H160Z M182 324 H186 V325.8 H182Z"
          fill="#7d8b96"
        />
        <path
          d="M165.6 334.4 V316 Q165.6 308.6 174 308.6 Q182.4 308.6 182.4 316 V334.4Z"
          fill="#c7ced3"
        />
        <path
          d="M165.6 318 h16.8 v1 h-16.8Z M165.6 326.4 h16.8 v1 h-16.8Z"
          fill={SHADE}
          opacity=".12"
        />
        <path
          d="M176.4 309.2 Q182.4 310.4 182.4 316 V334.4 H176.4Z"
          fill="#000"
          opacity=".1"
        />
        <path
          d="M167.6 312.4 h.7 v22 h-.7Z M170.5 310.6 h.7 v23.8 h-.7Z M167.6 315 h3.6 v.6 h-3.6Z M167.6 318.6 h3.6 v.6 h-3.6Z M167.6 322.2 h3.6 v.6 h-3.6Z M167.6 325.8 h3.6 v.6 h-3.6Z M167.6 329.4 h3.6 v.6 h-3.6Z"
          fill="#7d8b96"
        />
        <path
          d="M185.6 334.4 V321 Q185.6 314.6 193 314.6 Q200.4 314.6 200.4 321 V334.4Z"
          fill="#d4dade"
        />
        <path
          d="M185.6 323 h14.8 v1 h-14.8Z M185.6 329.6 h14.8 v1 h-14.8Z"
          fill={SHADE}
          opacity=".1"
        />
        <path
          d="M195.2 315.2 Q200.4 316.6 200.4 321 V334.4 H195.2Z"
          fill="#000"
          opacity=".08"
        />
        {/* cajas junto a los tanques */}
        <ellipse
          cx="214"
          cy="336.6"
          rx="10"
          ry="1.4"
          fill={SHADE}
          opacity=".12"
        />
        <rect
          x="206"
          y="328.6"
          width="8.4"
          height="7.4"
          rx=".5"
          fill="#d9a960"
        />
        <rect
          x="211"
          y="328.6"
          width="3.4"
          height="7.4"
          rx=".5"
          fill={SHADE}
          opacity=".12"
        />
        <rect
          x="206"
          y="328.6"
          width="8.4"
          height="1.2"
          rx=".5"
          fill="#fff"
          opacity=".22"
        />
        <rect x="215.2" y="331" width="6" height="5" rx=".5" fill="#c98d68" />
        <rect
          x="218.6"
          y="331"
          width="2.6"
          height="5"
          rx=".5"
          fill={SHADE}
          opacity=".12"
        />

        {/* carretera como banda plana con marcas centrales; sube angostándose
            hacia la ladera y se pierde detrás de un bosquecillo */}
        <path
          d="M0 398 C100 372 210 410 312 384 C334 378 352 368 368 361.4 L373.4 364.4 C356 373.4 338 388 318 398 C210 426 100 390 0 414Z"
          fill="#6f6a65"
        />
        <path
          d="M0 406 C100 381 210 418 314 391 C336 383 354 371 370 363"
          stroke="#efe2c6"
          strokeWidth="1.4"
          strokeDasharray="7 7"
          fill="none"
        />
        <path
          d="M356 369 Q355 363.6 360.4 363 Q362 358.4 367.4 359.4 Q371 355.6 376 358.6 Q381.6 358.4 382 363.4 Q385.6 365.6 383 369Z"
          fill="#7f9c6c"
        />
        <Tree x={366} y={368} s={0.42} tone="#6f9462" />
        <Tree x={378} y={367} s={0.34} />
        {/* camión, auto y bus */}
        <Truck x={42} y={394} />
        <Car x={118} y={403} color="#5f8f7a" flip />
        <Bus x={196} y={400} />
        {/* postes: fuste con sombra, dos crucetas, aisladores y cables con
            catenaria */}
        <path
          d="M19.4 339.6 Q82 353 145.4 339.6 Q215 354 285.4 339.6 M30.6 339.6 Q93 351.6 156.6 339.6 Q226 352.6 296.6 339.6"
          stroke="#6b5a4a"
          strokeWidth=".6"
          fill="none"
          opacity=".65"
        />
        <path
          d="M25 347.2 Q88 358.6 151 347.2 Q220 359.6 291 347.2"
          stroke="#6b5a4a"
          strokeWidth=".5"
          fill="none"
          opacity=".45"
        />
        {[24, 150, 290].map((x) => (
          <g key={x}>
            <ellipse
              cx={x + 2.6}
              cy="378.2"
              rx="5.4"
              ry="1.1"
              fill={SHADE}
              opacity=".14"
            />
            <path
              d={`M${x - 0.3} 378 L${x + 0.1} 336.4 H${x + 1.9} L${x + 2.3} 378Z`}
              fill="#7a5a44"
            />
            <path
              d={`M${x + 1} 336.4 H${x + 1.9} L${x + 2.3} 378 H${x + 1}Z`}
              fill={SHADE}
              opacity=".16"
            />
            <rect
              x={x - 6}
              y="341"
              width="14"
              height="1.5"
              rx=".5"
              fill="#6b4c3a"
            />
            <rect
              x={x - 3.4}
              y="347"
              width="8.8"
              height="1.3"
              rx=".5"
              fill="#6b4c3a"
            />
            <path
              d={`M${x - 5.2} 341 v-1.6 h1.2 v1.6Z M${x + 6} 341 v-1.6 h1.2 v1.6Z`}
              fill="#c7ced3"
            />
          </g>
        ))}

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
          {/* lenguas del fogón que asoman a los lados de la olla */}
          <Flame x={-6.4} y={-1.4} s={0.36} />
          <Flame x={6.6} y={-1.4} s={0.42} />
          <path
            d="M-7 -9.4 H7 Q7.6 -9.4 7.6 -8.8 V-8.4 H8.6 Q9.4 -8.4 9.4 -7.6 Q9.4 -6.8 8.6 -6.8 H7.4 Q7 -2 3.6 -2 H-3.6 Q-7 -2 -7.4 -6.8 H-8.6 Q-9.4 -6.8 -9.4 -7.6 Q-9.4 -8.4 -8.6 -8.4 H-7.6 V-8.8 Q-7.6 -9.4 -7 -9.4Z"
            fill="#3e3632"
          />
        </g>
        <Person x={445} y={495} s={0.8} kind="woman" shirt="#b85a48" flip />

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
        {/* centro de salud: bloque central más alto con cruz y marquesina,
            dos alas de dos plantas, equipos en la azotea y ambulancia */}
        <ellipse cx="130" cy="558" rx="82" ry="4.2" fill="#000" opacity=".12" />
        {[58, 146].map((x) => (
          <g key={x}>
            <rect x={x} y="514" width="54" height="42" fill="#f7f3ea" />
            <rect
              x={x - 2.6}
              y="508.6"
              width="59.2"
              height="6"
              rx="1.6"
              fill="#5f8f7a"
            />
            <rect
              x={x - 2.6}
              y="512.4"
              width="59.2"
              height="2.2"
              rx="1"
              fill={SHADE}
              opacity=".12"
            />
            <rect
              x={x}
              y="514.6"
              width="54"
              height="1.6"
              fill={SHADE}
              opacity=".08"
            />
            <rect
              x={x}
              y="534.2"
              width="54"
              height="1.2"
              fill="#5f8f7a"
              opacity=".55"
            />
            <rect
              x={x}
              y="551.6"
              width="54"
              height="4.4"
              fill={SHADE}
              opacity=".08"
            />
            {[6, 21.5, 37].flatMap((dx) =>
              [519.4, 539.4].map((wy) => (
                <g key={dx + "-" + wy}>
                  <rect
                    x={x + dx}
                    y={wy}
                    width="11"
                    height="9.4"
                    rx=".9"
                    fill="#a9c6d2"
                  />
                  <rect
                    x={x + dx}
                    y={wy}
                    width="11"
                    height="3"
                    rx=".9"
                    fill="#fff"
                    opacity=".3"
                  />
                  <rect
                    x={x + dx + 5.1}
                    y={wy}
                    width=".8"
                    height="9.4"
                    fill="#f7f3ea"
                  />
                  <rect
                    x={x + dx - 0.8}
                    y={wy + 9.4}
                    width="12.6"
                    height="1.3"
                    rx=".4"
                    fill={SHADE}
                    opacity=".16"
                  />
                </g>
              )),
            )}
          </g>
        ))}
        {/* sombras propias del ala derecha */}
        <rect
          x="150"
          y="514.6"
          width="6"
          height="41.4"
          fill={SHADE}
          opacity=".06"
        />
        <rect
          x="188"
          y="514"
          width="12"
          height="42"
          fill={SHADE}
          opacity=".06"
        />
        {/* equipos en las azoteas */}
        <rect x="66" y="503.6" width="10" height="5" rx=".8" fill="#c7ced3" />
        <rect
          x="71.6"
          y="503.6"
          width="4.4"
          height="5"
          rx=".8"
          fill={SHADE}
          opacity=".12"
        />
        <rect x="80" y="505" width="6" height="3.6" rx=".7" fill="#d4dade" />
        <path
          d="M176 508.6 V503.2 Q176 500.6 178.6 500.6 H185.4 Q188 500.6 188 503.2 V508.6Z"
          fill="#7fa6bf"
        />
        <path
          d="M183 500.6 H185.4 Q188 500.6 188 503.2 V508.6 H183Z"
          fill={SHADE}
          opacity=".12"
        />
        {/* bloque central */}
        <rect x="108" y="494" width="42" height="62" fill="#fbf7ef" />
        <rect
          x="140"
          y="494"
          width="10"
          height="62"
          fill={SHADE}
          opacity=".06"
        />
        <rect
          x="105.4"
          y="488.6"
          width="47.2"
          height="6"
          rx="1.6"
          fill="#5f8f7a"
        />
        <rect
          x="105.4"
          y="492.4"
          width="47.2"
          height="2.2"
          rx="1"
          fill={SHADE}
          opacity=".12"
        />
        <rect
          x="108"
          y="494.6"
          width="42"
          height="1.6"
          fill={SHADE}
          opacity=".08"
        />
        {/* asta con banderín */}
        <rect x="128.4" y="474" width="1.2" height="14.6" fill="#8a9aa8" />
        <path d="M129.6 475 H139 L136.8 478 L139 481 H129.6Z" fill="#5f8f7a" />
        {/* cruz sobre un disco claro */}
        <circle cx="129" cy="507.6" r="9.6" fill="#f1e7d6" />
        <path
          transform="translate(47.78 201.06) scale(.655)"
          d="M122 460 H126 Q127 460 127 461 V465 H131 Q132 465 132 466 V470 Q132 471 131 471 H127 V475 Q127 476 126 476 H122 Q121 476 121 475 V471 H117 Q116 471 116 470 V466 Q116 465 117 465 H121 V461 Q121 460 122 460Z"
          fill="#c9503a"
        />
        {/* ventana corrida sobre la entrada */}
        <rect x="114" y="521" width="30" height="6.4" rx=".9" fill="#a9c6d2" />
        <rect
          x="114"
          y="521"
          width="30"
          height="2.2"
          rx=".9"
          fill="#fff"
          opacity=".3"
        />
        <path
          d="M121.2 521 h.8 v6.4 h-.8Z M128.6 521 h.8 v6.4 h-.8Z M136 521 h.8 v6.4 h-.8Z"
          fill="#fbf7ef"
        />
        {/* puerta de vidrio de dos hojas */}
        <path
          d="M117 556 V538.4 Q117 537 118.4 537 H139.6 Q141 537 141 538.4 V556Z"
          fill="#bcd6d6"
        />
        <rect
          x="117"
          y="537"
          width="24"
          height="5"
          rx="1"
          fill="#fff"
          opacity=".35"
        />
        <rect x="128.6" y="537" width=".8" height="19" fill="#fbf7ef" />
        <path
          d="M126.6 546 h.8 v3.4 h-.8Z M130.6 546 h.8 v3.4 h-.8Z"
          fill="#6f8796"
        />
        {/* marquesina sobre dos apoyos */}
        <rect
          x="108"
          y="534.4"
          width="42"
          height="2"
          fill={SHADE}
          opacity=".1"
        />
        <rect x="109.4" y="534" width="1.6" height="22" fill="#8a9aa8" />
        <rect x="147" y="534" width="1.6" height="22" fill="#8a9aa8" />
        <rect x="105" y="530.4" width="48" height="4" rx="1.2" fill="#5f8f7a" />
        <rect
          x="105"
          y="532.8"
          width="48"
          height="1.6"
          rx=".8"
          fill={SHADE}
          opacity=".14"
        />
        {/* gradas de la entrada */}
        <rect x="112" y="555.2" width="34" height="2" rx=".5" fill="#e6dccb" />
        <rect x="109" y="557" width="40" height="2.2" rx=".5" fill="#d9ccb4" />
        {/* arbustos al pie de las alas */}
        <path
          d="M60 556.4 Q59.4 551.6 64 551.4 Q66 548.6 70 550.6 Q74.6 549.8 75 554 Q79.4 553.4 79.6 556.4Z M182 556.4 Q181.6 552.4 185.6 552 Q187.6 549.4 191.4 551.2 Q195.6 550.6 196 554.4 Q199.4 554 199.6 556.4Z"
          fill="#6f9462"
        />
        <path
          d="M70 550.6 Q74.6 549.8 75 554 Q79.4 553.4 79.6 556.4 H71.6 Q73.4 553.4 70 550.6Z M191.4 551.2 Q195.6 550.6 196 554.4 Q199.4 554 199.6 556.4 H192.8 Q194.2 553.6 191.4 551.2Z"
          fill={SHADE}
          opacity=".12"
        />
        <Ambulance x={84} y={574} />

        <Person x={212} y={561} s={0.88} kind="nurse" shirt="#f7f4ee" />
        <Person x={231} y={563} s={0.88} kind="woman" shirt="#c56a54" />
        <Person x={244} y={564} s={0.88} kind="child" shirt="#d9a441" />
        <Person x={263} y={563} s={0.88} shirt="#4f7f9a" flip />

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
