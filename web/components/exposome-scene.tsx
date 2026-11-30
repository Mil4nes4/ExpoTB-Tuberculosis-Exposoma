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
  view(322, 335, 280),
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

type Row = readonly (readonly [number, number, number, string])[];

/* ---------- piezas reutilizables ---------- */

type Kind = "man" | "woman" | "child" | "nurse" | "cook";

// Persona estilizada, sin rostro. (x, y) es el punto de los pies.
function Person({
  x,
  y,
  body,
  s = 1,
  kind = "man",
  flip = false,
}: {
  x: number;
  y: number;
  body: string;
  s?: number;
  kind?: Kind;
  flip?: boolean;
}) {
  const skin = "#d9a07a";
  const woman = kind === "woman" || kind === "cook";
  const k = kind === "child" ? 0.72 : 1;
  const coat = kind === "nurse" ? "#fffaf0" : body;
  return (
    <g transform={`translate(${x} ${y}) scale(${(flip ? -s : s) * k} ${s * k})`}>
      <ellipse cy="0.5" rx="7" ry="1.6" fill="#000" opacity=".16" />
      {!woman && (
        <>
          <rect x="-3.2" y="-9" width="2.7" height="9" rx="1.2" fill="#4a3226" />
          <rect x=".5" y="-9" width="2.7" height="9" rx="1.2" fill="#3b281e" />
        </>
      )}
      {woman && (
        <>
          <rect x="-2" y="-5" width="1.8" height="5" rx=".9" fill={skin} />
          <rect x=".4" y="-5" width="1.8" height="5" rx=".9" fill={skin} />
          <path d="M-5 -13 L5 -13 L8 -4 H-8z" fill={body} />
          <path d="M-8 -4 H8 V-5.6 H-8z" fill="#d9a441" />
          <path d="M-5 -13 L-6 -4 H-3z" fill="#000" opacity=".15" />
        </>
      )}
      <path
        d={
          woman
            ? "M-4.6 -13 Q-5 -20 -2.5 -21 H2.5 Q5 -20 4.6 -13z"
            : "M-4.6 -8 Q-5.4 -19 -2.6 -20 H2.6 Q5.4 -19 4.6 -8z"
        }
        fill={woman ? "#e6788a" : coat}
      />
      <path
        d="M3.8 -18 q4 3 5 8"
        stroke={kind === "nurse" ? "#fffaf0" : skin}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M-3.8 -18 q-4 3 -4.800 8"
        stroke={kind === "nurse" ? "#fffaf0" : skin}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {kind === "nurse" && (
        <path d="M-.4 -17 h1 M0 -17.500 v2" stroke="#d9573f" strokeWidth="1.2" />
      )}
      <circle cy="-24" r="3.700" fill={skin} />
      {kind === "nurse" ? (
        <path d="M-3.800 -25 a3.800 3.800 0 0 1 7.600 0 l-1 1.600 h-5.600z" fill="#fffaf0" />
      ) : woman ? (
        <>
          <path d="M-3.700 -24.500 a3.700 3.700 0 0 1 7.400 0z" fill="#2b1d14" />
          <ellipse cy="-27.600" rx="5" ry="1.200" fill="#6e4636" />
          <path d="M-2.600 -27.600 a2.600 2.600 0 0 1 5.200 0z" fill="#8b5a43" />
        </>
      ) : (
        <path d="M-3.800 -24.500 a3.800 3.800 0 0 1 7.600 0z" fill="#2b1d14" />
      )}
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
        <path
          d="M-34 6 C-44 6 -44 -5 -33 -6 C-32 -17 -15 -18 -11 -10 C-7 -22 15 -22 17 -9 C27 -14 40 -6 35 3 C36 6 32 6 30 6z"
          fill="#fff8ea"
        />
        <path
          d="M-34 6 C-34 2 -26 1 -20 2 C-6 -1 10 2 24 1 C32 0 37 1 35 3 C36 6 32 6 30 6z"
          fill="#f0d8b2"
        />
        <path d="M-12 -10 C-8 -18 4 -19 9 -15" stroke="#fff" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}

// Queñua: tronco retorcido rojizo y follaje bajo en racimos.
function Quenua({
  x,
  y,
  s = 1,
  tone = "#2f6a4a",
}: {
  x: number;
  y: number;
  s?: number;
  tone?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="1" rx="13" ry="2.6" fill="#000" opacity=".14" />
      <path
        d="M-3 0 C-4 -8 3 -12 -1 -20 C-3 -24 1 -27 3 -31 L6 -30 C4 -26 1 -23 3 -19 C7 -12 2 -8 4 0z"
        fill="#8a4310"
        stroke="#4a2616"
        strokeWidth=".8"
        strokeLinejoin="round"
      />
      <path d="M2 -2 C1 -9 5 -12 3 -19" stroke="#c98a62" strokeWidth=".9" fill="none" />
      <path
        d="M-18 -20 C-22 -27 -13 -32 -9 -28 C-10 -37 3 -41 8 -34 C14 -41 25 -33 19 -26 C24 -21 19 -14 12 -17 C8 -11 -7 -12 -11 -17 C-15 -14 -20 -16 -18 -20Z"
        fill={tone}
        stroke="#1f4a33"
        strokeWidth=".9"
        strokeLinejoin="round"
      />
      <path d="M-10 -17 C-6 -11 8 -12 12 -17 C19 -14 24 -21 19 -26 C14 -21 -2 -23 -10 -17Z" fill="#000" opacity=".18" />
      <path d="M-14 -27 C-12 -31 -8 -31 -6 -29 M2 -36 C5 -38 8 -36 9 -34" stroke="#fff" strokeWidth="1.2" opacity=".35" fill="none" strokeLinecap="round" />
    </g>
  );
}

// Mata de ichu: hojas finas curvas, dorado y verde apagado.
function Ichu({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round">
      <path
        d="M0 0 C-3 -6 -8 -9 -11 -10 M0 0 C-1 -7 -4 -12 -6 -15 M0 0 C1 -8 1 -13 0 -17 M0 0 C2 -7 5 -11 8 -14 M0 0 C3 -5 8 -8 12 -8"
        stroke="#9aa458"
        strokeWidth="1.300"
      />
      <path
        d="M0 0 C-2 -5 -5 -8 -8 -9 M0 0 C2 -6 4 -9 6 -11 M0 0 C0 -6 -1 -10 -2 -13"
        stroke="#c3b062"
        strokeWidth="1"
      />
    </g>
  );
}

// Humo: círculos que suben y una estela translúcida con volutas.
function Smoke({
  x,
  y,
  fill = "#8a8580",
  r = 7,
}: {
  x: number;
  y: number;
  fill?: string;
  r?: number;
}) {
  return (
    <g fill={fill}>
      <path
        d={`M${x} ${y} c-6 -10 9 -16 3 -28 c-6 -11 10 -17 5 -32 c-2 -7 4 -12 10 -16`}
        stroke={fill}
        strokeWidth={r * 1.5}
        strokeLinecap="round"
        fill="none"
        opacity=".16"
      />
      <path
        d={`M${x} ${y} c-4 -9 6 -14 2 -24 c-4 -9 7 -14 4 -26`}
        stroke={fill}
        strokeWidth={r * 0.8}
        strokeLinecap="round"
        fill="none"
        opacity=".22"
      />
      <g opacity=".5">
        <circle className="smoke" cx={x} cy={y} r={r} />
        <circle className="smoke s2" cx={x + 5} cy={y - 12} r={r * 1.2} />
        <circle className="smoke s3" cx={x + 3} cy={y - 24} r={r * 1.4} />
      </g>
    </g>
  );
}

// Llama: cuello largo, orejas, lana en el lomo.
function Llama({ x, y, s = 1, flip = false }: { x: number; y: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx="12" cy="20" rx="15" ry="2.200" fill="#000" opacity=".15" />
      <g fill="#c9b595">
        <rect x="3" y="12" width="2.600" height="8" rx="1.200" />
        <rect x="17.500" y="12" width="2.600" height="8" rx="1.200" />
      </g>
      <g fill="#ddcdb0">
        <ellipse cx="12" cy="9" rx="12" ry="7" />
        <rect x="8" y="12" width="2.600" height="8" rx="1.200" />
        <rect x="21" y="12" width="2.600" height="8" rx="1.200" />
        <path d="M20 6 Q26 0 25 -9 L29 -10 Q30 0 25 9z" />
        <ellipse cx="29" cy="-11" rx="4.500" ry="3" />
        <path d="M27.500 -14 l-.8 -4.500 M30.500 -14 l1 -4.500" stroke="#ddcdb0" strokeWidth="1.700" strokeLinecap="round" />
      </g>
      <path d="M2 4 q-5 1 -4 7 q3 -1 4 -4z" fill="#ddcdb0" />
      <path d="M4 3 q5 -3 10 -1 q4 2 8 0" stroke="#fff" strokeWidth="1.800" opacity=".4" fill="none" strokeLinecap="round" />
      <path d="M3 13 q9 5 20 0" stroke="#000" strokeWidth="2" opacity=".07" fill="none" />
      <circle cx="30.500" cy="-11.500" r=".8" fill="#3b2a1c" />
      <circle cx="21" cy="3" r="1.500" fill="#d9573f" opacity=".85" />
    </g>
  );
}

// Torre eléctrica de madera con cables (tendido).
function Pole({ x, y, h = 36 }: { x: number; y: number; h?: number }) {
  return (
    <g stroke="#5a3b2a" fill="none" strokeLinecap="round">
      <path d={`M${x} ${y} V${y - h}`} strokeWidth="2" />
      <path d={`M${x - 7} ${y - h + 5} H${x + 7} M${x - 5} ${y - h + 11} H${x + 5}`} strokeWidth="1.500" />
      <path d={`M${x} ${y - h + 5} l-5 5 M${x} ${y - h + 5} l5 5`} strokeWidth=".8" opacity=".6" />
    </g>
  );
}

// Ciudad en ladera: dos filas de edificios sobre una cresta inclinada.
const ridge = (x: number) => 300 - (x - 380) * 0.28;
const backRow: Row = [
  [396, 22, 52, "#8fa6b8"],
  [420, 26, 70, "#9bb0bf"],
  [448, 22, 44, "#86a0b3"],
  [472, 28, 80, "#a4b7c3"],
  [502, 24, 56, "#8fa6b8"],
  [528, 30, 92, "#9bb0bf"],
  [560, 24, 60, "#86a0b3"],
  [586, 28, 76, "#a4b7c3"],
  [616, 26, 64, "#8fa6b8"],
];
const frontRow: Row = [
  [388, 30, 46, "#e2c08f"],
  [420, 24, 58, "#d9a77c"],
  [446, 32, 40, "#ecd2a6"],
  [480, 26, 62, "#c98a62"],
  [508, 30, 48, "#dcb98c"],
  [540, 26, 66, "#e2c08f"],
  [568, 32, 52, "#d9a77c"],
  [602, 36, 70, "#ecd2a6"],
];

function Block({
  x,
  w,
  h,
  base,
  fill,
  lit,
  dark,
  extra,
}: {
  x: number;
  w: number;
  h: number;
  base: number;
  fill: string;
  lit: string;
  dark: string;
  extra?: boolean;
}) {
  const top = base - h;
  const cols = Math.max(1, Math.floor((w - 6) / 8));
  const rows = Math.max(1, Math.floor((h - 10) / 12));
  const cells: [number, number][] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) cells.push([r, c]);
  const v = Math.floor(x) % 4;
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={fill} stroke="#3b4a58" strokeWidth=".7" strokeOpacity=".5" />
      <rect x={x} y={top} width="2" height={h} fill="#fff" opacity=".22" />
      <rect x={x + w - 5} y={top} width="5" height={h} fill="#000" opacity=".14" />
      <rect x={x - 1} y={top - 3} width={w + 2} height="3.500" fill="#000" opacity=".22" />
      <rect x={x - 1} y={top - 3} width={w + 2} height="1" fill="#fff" opacity=".28" />
      {cells.map(([r, c]) => {
        const on = (r * 3 + c * 5 + Math.floor(x)) % 4 === 0;
        return (
          <rect
            key={r + "-" + c}
            x={x + 4 + c * 8}
            y={top + 7 + r * 12}
            width="4"
            height="5.500"
            fill={on ? lit : dark}
            opacity={on ? 0.95 : 0.5}
          />
        );
      })}
      {/* remates de azotea: tanque, antena, varillas o tendedero */}
      {v === 0 && (
        <g>
          <rect x={x + 4} y={top - 9} width="8" height="6.500" rx="2" fill="#7fa8c4" />
          <rect x={x + 5} y={top - 5} width="1" height="2.500" fill="#5a6772" />
        </g>
      )}
      {v === 1 && (
        <g stroke="#5a6772" strokeWidth=".9" fill="none">
          <path d={`M${x + w / 2} ${top - 3} v-13 M${x + w / 2 - 4} ${top - 12} h8 M${x + w / 2 - 3} ${top - 8} h6`} />
        </g>
      )}
      {v === 2 && (
        <g stroke="#7a5a42" strokeWidth="1" fill="none">
          <path d={`M${x + 3} ${top - 3} v-7 M${x + 7} ${top - 3} v-8 M${x + w - 8} ${top - 3} v-7 M${x + w - 4} ${top - 3} v-8`} />
        </g>
      )}
      {v === 3 && extra !== false && (
        <path
          d={`M${x - 2} ${top - 5} q${w / 2} 5 ${w + 4} 0`}
          stroke="#fff"
          strokeWidth="1"
          opacity=".7"
          fill="none"
        />
      )}
    </g>
  );
}

// Casa andina de adobe con techo de teja o calamina.
function Adobe({
  id,
  w = 54,
  wall,
  roof,
  tin = false,
  children,
}: {
  id: string;
  w?: number;
  wall: string;
  roof: string;
  tin?: boolean;
  children?: React.ReactNode;
}) {
  const rp = `M-7 23 L${w / 2} -8 L${w + 7} 23z`;
  return (
    <g>
      <ellipse cx={w / 2 + 4} cy="55" rx={w / 2 + 14} ry="3.500" fill="#000" opacity=".16" />
      <rect x="0" y="20" width={w} height="34" fill={wall} stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
      <rect x="0" y="20" width="2" height="34" fill="#fff" opacity=".3" />
      <rect x={w - 8} y="20" width="8" height="34" fill="#000" opacity=".12" />
      <rect x="0" y="48" width={w} height="6" fill="#6e4636" opacity=".22" />
      <path d={rp} fill={roof} stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
      <path d={rp} fill={`url(#${id}-${tin ? "calam" : "teja"})`} />
      <path d={`M${w / 2} -8 L${w + 7} 23 L${w / 2 + 3} 23z`} fill="#000" opacity=".18" />
      <path d={`M-7 23 L${w / 2} -8`} stroke="#fff" strokeWidth="1.200" opacity=".3" fill="none" />
      <path d={`M-7 23 H${w + 7}`} stroke="#000" strokeWidth="2" opacity=".2" />
      {children}
    </g>
  );
}

// Ventana con marco y postigos.
function Win({ x, y, w = 10, h = 9, glass = "#9ec3d4" }: { x: number; y: number; w?: number; h?: number; glass?: string }) {
  return (
    <g>
      <rect x={x - 1.500} y={y - 1.500} width={w + 3} height={h + 3} fill="#fffaf0" opacity=".9" />
      <rect x={x} y={y} width={w} height={h} fill={glass} />
      <path d={`M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}`} stroke="#fffaf0" strokeWidth=".8" />
      <rect x={x} y={y} width={w} height={h / 2.600} fill="#fff" opacity=".25" />
    </g>
  );
}

/* ---------- escena ---------- */

// Valle andino ilustrado en capas. Cada dimensión del exposoma es un grupo
// que se resalta y hacia el que viaja la cámara.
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

  const pm: Row = [
    [24, 300, 2.4, ""],
    [58, 262, 2, "p2"],
    [96, 318, 2.6, "p3"],
    [142, 276, 2, ""],
    [176, 300, 2.8, "p2"],
    [208, 256, 2.2, "p3"],
    [236, 322, 2, ""],
    [262, 284, 2.6, "p2"],
    [290, 306, 2.2, "p3"],
    [118, 240, 2, "p2"],
    [310, 266, 2, ""],
    [40, 340, 1.8, "p3"],
    [160, 338, 2.2, ""],
    [250, 348, 1.8, "p2"],
    [330, 330, 2, "p3"],
    [80, 290, 1.6, ""],
    [200, 230, 1.8, "p2"],
  ];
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
        <pattern id={id + "-teja"} width="6" height="4.500" patternUnits="userSpaceOnUse">
          <path d="M0 4.200 H6 M3 0 V4.200" stroke="#000" strokeWidth=".7" opacity=".22" />
          <path d="M0 .3 H6" stroke="#fff" strokeWidth=".6" opacity=".18" />
        </pattern>
        <pattern id={id + "-calam"} width="4" height="8" patternUnits="userSpaceOnUse">
          <rect width="2" height="8" fill="#fff" opacity=".28" />
          <rect x="2" width="2" height="8" fill="#000" opacity=".16" />
        </pattern>
      </defs>

      {/* cielo en franjas planas, sol y nubes */}
      <rect y="-40" width="640" height="660" fill="#eba867" />
      <path d="M0 96 Q160 88 320 98 T640 92 V660 H0Z" fill="#f2bb82" />
      <path d="M0 160 Q160 152 320 162 T640 156 V660 H0Z" fill="#f7cf9b" />
      <path d="M0 226 Q160 220 320 230 T640 224 V660 H0Z" fill="#fadeb6" />
      <path d="M0 282 Q160 276 320 284 T640 280 V660 H0Z" fill="#fcebcf" />
      <circle className="sun-glow" cx="310" cy="92" r="62" fill="#f9c777" opacity=".4" />
      <circle cx="310" cy="92" r="46" fill="#fbc05e" />
      <path d="M310 46 A46 46 0 0 1 310 138 A56 46 0 0 0 310 46Z" fill="#f0a94a" />
      <circle cx="310" cy="92" r="34" fill="#fdd283" />
      <Cloud x={120} y={104} s={1.1} cls="c1" />
      <Cloud x={450} y={92} s={0.8} cls="c2" />
      <Cloud x={580} y={100} s={0.9} cls="c3" />
      <Cloud x={380} y={206} s={0.6} cls="c2" />

      {/* montañas lejanas: siluetas quebradas, sombra a bloques y nieve */}
      <path
        d="M0 300 L22 268 L34 274 L60 238 L72 252 L82 246 L110 272 L128 258 L140 236 L152 244 L168 214 L178 220 L190 186 L204 206 L214 200 L230 232 L242 226 L252 250 L270 238 L284 226 L300 232 L314 214 L332 202 L346 222 L360 216 L380 246 L402 270 L420 250 L436 258 L456 228 L474 214 L488 236 L500 230 L520 256 L540 262 L560 282 L580 262 L600 270 L620 244 L640 240 V660 H0Z"
        fill="#a2b5c8"
      />
      <g fill="#7f98b3">
        <path d="M190 186 L204 206 L214 200 L230 232 L242 226 L252 250 L226 258 L212 236 L200 226 L196 206Z" />
        <path d="M332 202 L346 222 L360 216 L380 246 L402 270 L372 276 L358 250 L346 238 L340 220Z" />
        <path d="M474 214 L488 236 L500 230 L520 256 L540 262 L560 282 L520 288 L504 262 L490 252 L482 232Z" />
        <path d="M60 238 L72 252 L82 246 L110 272 L84 278 L74 262 L66 254Z" />
        <path d="M168 214 L178 220 L190 232 L180 240 L172 228Z" />
        <path d="M0 300 L22 268 L34 274 L24 290 L10 296Z" />
      </g>
      <g fill="#fffaf0">
        <path d="M190 186 L176 208 L181 205 L186 214 L192 206 L198 214 L204 206Z" />
        <path d="M332 202 L318 224 L323 221 L328 230 L334 223 L340 231 L346 222Z" />
        <path d="M474 214 L461 234 L466 231 L471 240 L476 233 L482 241 L488 236Z" />
        <path d="M60 238 L52 250 L57 248 L61 255 L66 249 L72 252Z" />
      </g>
      <g fill="#cbd8e8">
        <path d="M190 186 L204 206 L198 214 L192 206Z" />
        <path d="M332 202 L346 222 L340 231 L334 223Z" />
        <path d="M474 214 L488 236 L482 241 L476 233Z" />
      </g>
      <path
        d="M0 332 L30 312 L48 318 L70 292 L92 282 L108 296 L124 304 L150 318 L172 322 L190 300 L210 292 L232 296 L248 282 L262 270 L282 290 L300 296 L322 312 L352 328 L372 318 L392 310 L410 304 L432 298 L452 312 L474 318 L500 330 L522 338 L548 318 L572 310 L596 300 L620 296 L640 290 V660 H0Z"
        fill="#80a3a0"
      />
      <g fill="#5f8785">
        <path d="M92 282 L108 296 L124 304 L150 318 L172 322 L140 326 L118 312 L100 298Z" />
        <path d="M262 270 L282 290 L300 296 L322 312 L352 328 L310 332 L292 308 L274 292Z" />
        <path d="M432 298 L452 312 L474 318 L500 330 L522 338 L484 340 L462 324 L442 310Z" />
        <path d="M596 300 L620 296 L640 290 V330 L606 320Z" />
      </g>
      <g fill="#3f7556">
        <path d="M120 306 l4 -9 l4 9z M138 314 l4 -9 l4 9z M300 304 l4 -9 l4 9z M470 322 l4 -9 l4 9z M490 328 l4 -9 l4 9z M214 300 l3 -8 l3 8z" />
      </g>
      <path d="M0 326 Q80 314 160 324 T320 322 T480 326 T640 320 V366 H0Z" fill="#fdf3df" opacity=".35" />

      {/* Aire exterior: incendio lejano, neblina de partículas */}
      <g className="dim dim0">
        <ellipse className="fire-glow" cx="288" cy="306" rx="26" ry="11" fill="#f08a3c" opacity=".5" />
        <g className="flame">
          <path d="M278 310 q-3 -9 2 -14 q1 5 4 6 q1 -6 5 -9 q0 7 3 9 q4 -2 3 -8 q6 8 -1 16z" fill="#e8622a" />
          <path d="M283 310 q-1 -5 3 -8 q1 4 3 5 q1 3 -1 6z" fill="#f6c453" />
        </g>
        <g className="flame" style={{ animationDelay: "-.6s" }}>
          <path d="M300 311 q-2 -6 2 -9 q1 3 3 4 q1 -4 3 -6 q0 5 2 6 q2 2 0 5z" fill="#e8622a" />
        </g>
        <g fill="#f6c453">
          <circle className="pm" cx="296" cy="284" r="1.100" />
          <circle className="pm p2" cx="284" cy="288" r="1" />
          <circle className="pm p3" cx="306" cy="290" r=".9" />
        </g>
        <path
          d="M286 292 c-6 -10 8 -18 2 -30 c-6 -11 10 -18 5 -34 M290 290 c6 -9 -4 -16 3 -28"
          stroke="#6b625b"
          strokeWidth="11"
          strokeLinecap="round"
          fill="none"
          opacity=".14"
        />
        <g fill="#6b625b" opacity=".5">
          <circle className="smoke" cx="288" cy="288" r="7" />
          <circle className="smoke s2" cx="294" cy="274" r="9" />
          <circle className="smoke s3" cx="302" cy="258" r="11" />
        </g>
        <path d="M-10 296 Q30 284 78 292 T170 288 T270 292 T350 298 V358 Q300 372 250 362 T150 368 T40 362 T-10 366Z" fill="#b79c7c" opacity=".2" />
        <path d="M-10 322 Q40 312 96 320 T200 318 T350 324 V366 H-10Z" fill="#a8896a" opacity=".14" />
        <g fill="#7b6e63">
          {pm.map(([x, y, r, c]) => (
            <circle key={x + "-" + y} className={"pm " + c} cx={x} cy={y} r={r} opacity=".5" />
          ))}
        </g>
      </g>

      {/* Condiciones sociales: barrio denso en la ladera */}
      <g className="dim dim2">
        <path
          d="M372 340 V304 C420 290 470 270 520 252 C570 236 610 228 640 224 V340Z"
          fill="#8d9f8e"
        />
        <path
          d="M372 322 C440 304 520 278 640 244 M372 338 C460 316 540 294 640 262"
          stroke="#6f857a"
          strokeWidth="1.400"
          fill="none"
          opacity=".6"
        />
        {backRow.map(([x, w, h, fill]) => (
          <Block
            key={"b" + x}
            x={x}
            w={w}
            h={h}
            base={ridge(x + w / 2) + 26}
            fill={fill}
            lit="#f5e6c0"
            dark="#5f7a91"
          />
        ))}
        {/* torre con antena y baliza */}
        <g>
          <rect x="530" y="146" width="2" height="26" fill="#5a6772" />
          <path d="M526 172 l5 -26 l5 26" stroke="#5a6772" strokeWidth=".8" fill="none" />
          <circle cx="531" cy="146" r="2" fill="#d9573f" />
          <circle cx="531" cy="146" r="5" fill="#d9573f" opacity=".2" />
        </g>
        {/* viviendas autoconstruidas de la parte alta, con calamina */}
        {([
          [592, 232, "#d98e68"],
          [604, 226, "#e0c08f"],
          [620, 222, "#c98a62"],
          [572, 242, "#e2c08f"],
        ] as const).map(([x, y, c]) => (
          <g key={"h" + x}>
            <rect x={x} y={y} width="13" height="10" fill={c} />
            <path d={`M${x - 2} ${y} L${x + 15} ${y} L${x + 13} ${y - 5} L${x} ${y - 5}z`} fill="#8e9aa4" />
            <path d={`M${x - 2} ${y} L${x + 15} ${y} L${x + 13} ${y - 5} L${x} ${y - 5}z`} fill={u("calam")} />
            <rect x={x + 3} y={y + 3} width="3" height="3.500" fill="#fff1c4" opacity=".85" />
          </g>
        ))}
        {frontRow.map(([x, w, h, fill]) => (
          <Block
            key={"f" + x}
            x={x}
            w={w}
            h={h}
            base={ridge(x + w / 2) + 60}
            fill={fill}
            lit="#fff1c4"
            dark="#7a5a42"
          />
        ))}
        {/* tanques de agua, tendido eléctrico y calle en zigzag */}
        <g fill="#6f89a4">
          <rect x="478" y="250" width="8" height="7" rx="2" />
          <rect x="604" y="224" width="8" height="7" rx="2" />
        </g>
        <path
          d="M392 318 L450 308 L470 300 L540 284 L560 272 L640 252"
          stroke="#e6d2ae"
          strokeWidth="4"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M392 318 L450 308 L470 300 L540 284 L560 272 L640 252"
          stroke="#f6e8c9"
          strokeWidth="3"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M392 318 L450 308 L470 300 L540 284 L560 272 L640 252"
          stroke="#b8a37a"
          strokeWidth=".7"
          strokeDasharray="4 5"
          fill="none"
          opacity=".7"
        />
        <g fill="#b24a2a">
          <rect x="430" y="304" width="9" height="4.500" rx="1.200" />
          <rect x="520" y="284" width="9" height="4.500" rx="1.200" />
          <rect x="590" y="262" width="9" height="4.500" rx="1.200" />
        </g>
        <g fill="#fff1c4" opacity=".9">
          <rect x="432" y="305" width="2" height="1.800" />
          <rect x="522" y="285" width="2" height="1.800" />
          <rect x="592" y="263" width="2" height="1.800" />
        </g>
        <g stroke="#4a3b30" strokeWidth=".9" fill="none" opacity=".7">
          <path d="M398 296 v-14 M452 280 v-14 M510 262 v-14 M570 244 v-14 M630 226 v-14" />
          <path d="M398 284 Q425 292 452 282 Q482 272 510 264 Q540 256 570 246 Q600 238 630 228" />
          <path d="M398 288 Q425 296 452 286 Q482 276 510 268 Q540 260 570 250 Q600 242 630 232" opacity=".6" />
        </g>
        {/* toldos de un mercado */}
        <g transform="translate(402 302)">
          <path d="M0 0 H24 L22 -6 H2z" fill="#d9573f" />
          <path d="M5 0 L6 -6 M10 0 L10.500 -6 M15 0 L15 -6 M20 0 L19.500 -6" stroke="#fffaf0" strokeWidth="1.600" />
          <rect x="3" y="0" width="1" height="6" fill="#5a3b2a" />
          <rect x="20" y="0" width="1" height="6" fill="#5a3b2a" />
        </g>
        <Person x={456} y={312} body="#2f5f8f" s={0.5} />
        <Person x={462} y={311} body="#d9a441" s={0.5} kind="woman" />
        <Person x={546} y={290} body="#4f8a63" s={0.5} />
      </g>

      {/* colinas intermedias */}
      <path
        d="M0 362 C80 312 160 332 240 346 C330 362 400 302 490 322 C560 336 600 332 640 322 V640 H0Z"
        fill="#86ab90"
      />
      <path
        d="M0 362 C80 312 160 332 240 346 C330 362 400 302 490 322"
        stroke="#fff"
        strokeWidth="2"
        opacity=".2"
        fill="none"
      />

      {/* Aire exterior: carretera, tráfico y complejo industrial */}
      <g className="dim dim0">
        <path
          d="M-10 394 C60 372 130 374 200 386 C250 394 300 380 345 358"
          stroke="#4a4540"
          strokeWidth="11"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M-10 394 C60 372 130 374 200 386 C250 394 300 380 345 358"
          stroke="#5f5a54"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M-10 394 C60 372 130 374 200 386 C250 394 300 380 345 358"
          stroke="#f3e3b8"
          strokeWidth="1.200"
          strokeDasharray="7 7"
          fill="none"
        />
        {/* postes y cables */}
        <Pole x={20} y={372} h={34} />
        <Pole x={110} y={370} h={36} />
        <Pole x={240} y={380} h={34} />
        <Pole x={324} y={364} h={34} />
        <g stroke="#4a3b30" strokeWidth=".8" fill="none" opacity=".75">
          <path d="M13 343 Q62 356 103 345 Q170 362 233 351 Q280 362 317 335" />
          <path d="M27 343 Q70 352 117 345 Q180 358 247 351 Q290 358 331 335" />
        </g>
        {/* camión con carga */}
        <g transform="translate(36 380)">
          <ellipse cx="18" cy="4" rx="22" ry="2" fill="#000" opacity=".2" />
          <rect y="-11" width="22" height="11" fill="#c9622f" />
          <rect y="-11" width="22" height="3" fill="#fff" opacity=".18" />
          <rect x="22" y="-7" width="10" height="7" fill="#e7d3a8" />
          <rect x="24" y="-6" width="5" height="3.500" fill="#9ec3d4" />
          <circle cx="6" cy="1.500" r="2.800" fill="#2b2520" />
          <circle cx="27" cy="1.500" r="2.800" fill="#2b2520" />
          <circle cx="6" cy="1.500" r="1" fill="#9a958f" />
          <circle cx="27" cy="1.500" r="1" fill="#9a958f" />
        </g>
        {/* bus */}
        <g transform="translate(166 389)">
          <ellipse cx="14" cy="4" rx="18" ry="2" fill="#000" opacity=".2" />
          <rect y="-12" width="28" height="12" rx="2.500" fill="#2f5f8f" />
          <rect y="-12" width="28" height="3" rx="1.500" fill="#fff" opacity=".2" />
          <g fill="#cfe0d6">
            <rect x="3" y="-9" width="5" height="4" />
            <rect x="10" y="-9" width="5" height="4" />
            <rect x="17" y="-9" width="5" height="4" />
            <rect x="24" y="-9" width="3" height="5" />
          </g>
          <circle cx="7" cy="1.500" r="2.600" fill="#2b2520" />
          <circle cx="22" cy="1.500" r="2.600" fill="#2b2520" />
        </g>
        <g fill="#6b625b" opacity=".5">
          <circle className="smoke s2" cx="30" cy="364" r="4" />
          <circle className="smoke s3" cx="176" cy="372" r="4" />
        </g>
        {/* fábrica */}
        <g transform="translate(46 0)">
          <ellipse cx="70" cy="341" rx="86" ry="4" fill="#000" opacity=".18" />
          <rect x="0" y="312" width="86" height="28" fill="#8b5a43" stroke="#3b2a1c" strokeWidth=".9" />
          <rect x="0" y="312" width="2" height="28" fill="#fff" opacity=".2" />
          <path
            d="M0 312 V296 L18 306 V296 L36 306 V296 L54 306 V296 L72 306 V296 L86 304 V312Z"
            fill="#6e4636"
          />
          <path d="M0 296 L18 306 M18 296 L36 306 M36 296 L54 306 M54 296 L72 306 M72 296 L86 304" stroke="#fff" strokeWidth=".8" opacity=".25" />
          <g fill="#f5e6c0" opacity=".9">
            <rect x="8" y="322" width="9" height="6" />
            <rect x="24" y="322" width="9" height="6" />
            <rect x="40" y="322" width="9" height="6" />
            <rect x="56" y="322" width="9" height="6" />
          </g>
          <rect x="70" y="326" width="12" height="14" fill="#4a3027" />
          <rect x="10" y="262" width="11" height="40" fill="#6e4636" stroke="#3b2a1c" strokeWidth=".8" />
          <rect x="10" y="262" width="3" height="40" fill="#fff" opacity=".16" />
          <rect x="10" y="272" width="11" height="5" fill="#e9dcc0" />
          <rect x="10" y="284" width="11" height="5" fill="#e9dcc0" />
          <rect x="44" y="274" width="10" height="30" fill="#6e4636" stroke="#3b2a1c" strokeWidth=".8" />
          <rect x="44" y="274" width="3" height="30" fill="#fff" opacity=".16" />
          <rect x="44" y="282" width="10" height="4" fill="#e9dcc0" />
          <rect x="8" y="259" width="15" height="4" fill="#4a3027" />
          <rect x="42" y="271" width="14" height="4" fill="#4a3027" />
          <circle cx="15.500" cy="257" r="1.500" fill="#d9573f" />
          <Smoke x={16} y={252} />
          <Smoke x={49} y={264} fill="#a39d96" r={6} />
          {/* tanque, tuberías y escalera */}
          <rect x="96" y="312" width="26" height="28" rx="6" fill="#a9b4bb" />
          <rect x="96" y="312" width="12" height="28" rx="6" fill="#fff" opacity=".2" />
          <rect x="112" y="312" width="10" height="28" rx="5" fill="#000" opacity=".12" />
          <rect x="94" y="318" width="30" height="2" fill="#6f7d87" />
          <rect x="94" y="328" width="30" height="2" fill="#6f7d87" />
          <path d="M122 322 H136 V332 M86 330 H96" stroke="#6f7d87" strokeWidth="3" fill="none" />
          <path d="M130 340 V318 M134 340 V318 M130 324 h4 M130 330 h4 M130 336 h4" stroke="#5a6772" strokeWidth=".8" />
        </g>
      </g>

      {/* ladera cultivada con andenes */}
      <path
        d="M0 420 C100 392 220 402 320 424 C420 444 520 410 640 418 V660 H0Z"
        fill="#5f986f"
      />
      <path
        d="M330 440 C420 456 520 424 640 428 M360 424 C440 438 530 410 640 414 M300 458 C400 474 520 446 640 446 M0 440 C100 416 220 424 300 444"
        stroke="#9fcf9c"
        strokeWidth="2"
        fill="none"
        opacity=".4"
      />
      <path
        d="M330 442 C420 458 520 426 640 430 M300 460 C400 476 520 448 640 448"
        stroke="#2f6a4a"
        strokeWidth="2.500"
        fill="none"
        opacity=".25"
      />

      {/* Hogar: vivienda con fogón de leña, vivienda con cocina limpia, saneamiento */}
      <g className="dim dim1">
        {/* muro de piedra y camino */}
        <path d="M330 487 C400 497 470 490 604 486" stroke="#8a7b66" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".5" />
        <path d="M330 487 C400 497 470 490 604 486" stroke="#c9b387" strokeWidth="1.500" strokeDasharray="5 4" fill="none" opacity=".6" />
        {/* vivienda 1: cocina de leña */}
        <g transform="translate(364 424)">
          <Adobe id={id} wall="#e3c79a" roof="#a8472a">
            <rect x="21" y="34" width="12" height="20" fill="#4a3027" />
            <path d="M21 34 a6 5 0 0 1 12 0z" fill="#4a3027" />
            <rect x="21" y="34" width="12" height="20" fill="#e8622a" opacity=".16" />
            <Win x={6} y={30} w={9} h={8} glass="#b8a58e" />
            <rect x="38" y="4" width="8" height="19" fill="#8b5a43" />
            <rect x="38" y="4" width="2" height="19" fill="#fff" opacity=".2" />
            <rect x="37" y="2" width="10" height="3" fill="#6e4636" />
          </Adobe>
          <Smoke x={42} y={-4} r={5} />
          <ellipse cx="36" cy="-16" rx="52" ry="9" fill="#8a8580" opacity=".12" />
          {/* fogón de tres piedras, olla y cocinera */}
          <g transform="translate(-32 40)">
            <ellipse cx="14" cy="20" rx="17" ry="3" fill="#000" opacity=".18" />
            <path d="M6 14 q3 -9 9 -4 q-1 -8 5 -12 q0 7 5 9 q3 -3 1 -8 q8 8 2 15z" className="flame" fill="#e8622a" />
            <path d="M12 14 q0 -5 4 -7 q1 3 3 4 q1 2 -1 4z" fill="#f6c453" />
            <rect x="2" y="14" width="26" height="4" rx="2" fill="#6e4636" />
            <ellipse cx="8" cy="19" rx="5" ry="3" fill="#8a8580" />
            <ellipse cx="22" cy="19" rx="5" ry="3" fill="#9a958f" />
            <path d="M6 2 h18 v6 q-9 4 -18 0z" fill="#3b3733" />
            <path d="M6 2 h4 v6 q-2 1 -4 0z" fill="#fff" opacity=".18" />
            <Smoke x={16} y={-6} r={4} />
          </g>
          <Person x={-6} y={58} body="#d9573f" s={1.1} kind="cook" />
          <g fill="#8b5a43" transform="translate(58 38)">
            <rect y="12" width="22" height="4" rx="2" />
            <rect x="2" y="8" width="22" height="4" rx="2" fill="#6e4636" />
            <rect y="4" width="22" height="4" rx="2" />
            <circle cx="22" cy="14" r="2" fill="#d8b48c" />
            <circle cx="24" cy="10" r="2" fill="#d8b48c" />
            <circle cx="22" cy="6" r="2" fill="#d8b48c" />
          </g>
        </g>
        {/* vivienda 2: cocina limpia con gas y agua */}
        <g transform="translate(456 428)">
          <Adobe id={id} w={50} wall="#f6e8c8" roof="#8e9aa4" tin>
            <rect x="19" y="34" width="12" height="20" fill="#7a8a99" />
            <rect x="19" y="34" width="12" height="20" fill={u("calam")} opacity=".5" />
            <Win x={5} y={30} w={11} h={10} glass="#cfe0d6" />
            <path d="M10.500 38 c-4 -3 -1 -6 0 -8 c1 2 4 3 0 8z" fill="#2f7fbf" />
            <rect x="36" y="36" width="10" height="18" rx="4" fill="#4f8a63" />
            <rect x="36" y="36" width="4" height="18" rx="2" fill="#fff" opacity=".2" />
            <rect x="38.500" y="33" width="5" height="4" rx="1.500" fill="#3f7556" />
            <path d="M39 44 q2 -3 4 0" stroke="#fff" strokeWidth=".8" fill="none" opacity=".7" />
          </Adobe>
          <g transform="translate(-10 50)">
            <rect x="0" y="0" width="8" height="5" rx="1" fill="#b24a2a" />
            <circle cx="2" cy="-3" r="2.200" fill="#e6788a" />
            <circle cx="6" cy="-4" r="2.200" fill="#f1c34f" />
            <path d="M2 0 v-3 M6 0 v-4" stroke="#2f6a4a" strokeWidth="1" />
          </g>
          <path d="M26 -16 q3 -4 0 -8 q-3 4 0 8z" fill="#2f7fbf" opacity=".85" />
        </g>
        {/* vivienda 3: tanque elevado, grifo y caseta de saneamiento */}
        <g transform="translate(522 427)">
          <Adobe id={id} w={44} wall="#efd8b0" roof="#a8412a">
            <rect x="16" y="34" width="11" height="20" fill="#8b5a43" />
            <Win x={4} y={30} w={9} h={9} />
          </Adobe>
          <g transform="translate(52 6)">
            <rect x="0" y="0" width="14" height="14" rx="3" fill="#7fa8c4" />
            <rect x="-1" y="-2" width="16" height="3" rx="1.500" fill="#5f87a3" />
            <rect x="1" y="2" width="4" height="10" rx="2" fill="#fff" opacity=".25" />
            <path d="M3 14 L1 52 M11 14 L13 52 M2 30 H12 M2 42 H12" stroke="#6e4636" strokeWidth="2" />
            <path d="M7 14 V50" stroke="#2f7fbf" strokeWidth="1.600" opacity=".7" />
          </g>
          <g transform="translate(-14 60) scale(.9)">
            <path d="M0 0 H6 V-6 H0z" fill="#8e9aa4" />
            <path d="M3 -6 V-10 q4 0 4 3" stroke="#6f7d87" strokeWidth="1.400" fill="none" />
            <path d="M7 -3 q1 3 0 5 q-2 -2 0 -5z" fill="#2f7fbf" />
          </g>
        </g>
        <Llama x={424} y={474} s={0.9} />
        <g transform="translate(588 485)">
          <ellipse cx="6" cy="1" rx="6" ry="1.500" fill="#000" opacity=".15" />
          <ellipse cx="6" cy="-4" rx="6" ry="4.500" fill="#b24a2a" />
          <path d="M10 -6 q3 -4 4 -9 q2 3 1 6z" fill="#b24a2a" />
          <circle cx="13" cy="-11" r="2.500" fill="#b24a2a" />
          <path d="M14.500 -11 l3 1 l-3 1z" fill="#f1c34f" />
          <path d="M12 -14 q1 -3 2 0" stroke="#d9573f" strokeWidth="1.200" fill="none" />
          <path d="M5 1 v3 M8 1 v3" stroke="#d9a441" strokeWidth="1" />
        </g>
        <Quenua x={324} y={500} s={0.8} tone="#3b7a55" />
        <Ichu x={440} y={494} s={0.9} />
        <Ichu x={508} y={498} s={0.8} />
        <Ichu x={596} y={496} s={0.9} />
      </g>

      {/* primer plano: colina, plaza y matorrales */}
      <path
        d="M0 498 C70 486 170 490 250 506 C330 522 420 528 640 514 V660 H0Z"
        fill="#45805a"
      />
      <path d="M0 498 C70 486 170 490 250 506 C330 522 420 528 640 514" stroke="#9fcf9c" strokeWidth="2" opacity=".35" fill="none" />
      <ellipse cx="175" cy="566" rx="160" ry="25" fill="#c9b387" opacity=".4" />
      <ellipse cx="175" cy="562" rx="158" ry="24" fill="#ead9b6" />
      <path d="M40 562 C100 552 250 552 310 562" stroke="#c9b387" strokeWidth="1" strokeDasharray="3 5" fill="none" opacity=".7" />
      <path
        d="M330 600 C320 580 300 570 290 560"
        stroke="#efdcb4"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />

      {/* Salud de la población: centro de salud, personas y pulmones */}
      <g className="dim dim3">
        <g transform="translate(78 488)">
          <ellipse cx="55" cy="61" rx="70" ry="7" fill="#000" opacity=".16" />
          <rect x="0" y="12" width="110" height="48" rx="3" fill="#fffaf0" stroke="#6f5a45" strokeWidth=".9" />
          <rect x="94" y="12" width="16" height="48" fill="#000" opacity=".07" />
          <rect x="0" y="12" width="2" height="48" fill="#fff" />
          <rect x="-4" y="6" width="118" height="9" rx="2" fill="#4f8a63" />
          <rect x="-4" y="6" width="118" height="3" fill="#fff" opacity=".2" />
          <path d="M-4 15 H114 V17 H-4z" fill="#000" opacity=".14" />
          {/* puerta con toldo */}
          <rect x="42" y="30" width="22" height="30" fill="#cfe0d6" />
          <rect x="52.500" y="30" width="1" height="30" fill="#7fa28e" />
          <rect x="42" y="30" width="22" height="9" fill="#fff" opacity=".3" />
          <path d="M36 30 H70 L66 24 H40z" fill="#3f7556" />
          <path d="M42 30 L43 24 M48 30 L48.500 24 M54 30 L54 24 M60 30 L59.500 24" stroke="#fffaf0" strokeWidth="1.500" />
          {/* ventanas con cruz y postigos */}
          <g fill="#9ec3d4">
            <rect x="8" y="26" width="18" height="14" />
            <rect x="82" y="26" width="18" height="14" />
          </g>
          <g fill="#fff" opacity=".25">
            <rect x="8" y="26" width="18" height="5" />
            <rect x="82" y="26" width="18" height="5" />
          </g>
          <path d="M8 33 H26 M17 26 V40 M82 33 H100 M91 26 V40" stroke="#fff" strokeWidth="1.200" opacity=".7" />
          <rect x="6" y="24" width="22" height="2" fill="#3f7556" />
          <rect x="80" y="24" width="22" height="2" fill="#3f7556" />
          {/* rampa y macetas */}
          <path d="M40 60 L66 60 L72 64 L34 64z" fill="#e5d6bd" />
          <rect x="102" y="52" width="7" height="8" rx="1" fill="#b24a2a" />
          <circle cx="105.500" cy="49" r="4" fill="#4f8a63" />
          <rect x="2" y="52" width="7" height="8" rx="1" fill="#b24a2a" />
          <circle cx="5.500" cy="49" r="4" fill="#3f7556" />
          {/* cartel con cruz y asta con bandera */}
          <rect x="49" y="-30" width="6" height="40" fill="#8a8580" />
          <rect x="34" y="-34" width="36" height="28" rx="5" fill="#fffaf0" stroke="#d9573f" strokeWidth="2" />
          <rect x="48" y="-30" width="8" height="20" fill="#d9573f" />
          <rect x="42" y="-24" width="20" height="8" fill="#d9573f" />
          <path d="M96 12 V-14" stroke="#6f7d87" strokeWidth="1.400" />
          <path d="M96 -14 H110 L106 -9 L110 -4 H96z" fill="#4f8a63" />
        </g>
        {/* ambulancia */}
        <g transform="translate(196 566)">
          <ellipse cx="20" cy="3" rx="24" ry="2.500" fill="#000" opacity=".2" />
          <rect y="-14" width="30" height="14" rx="3" fill="#fffaf0" />
          <rect y="-14" width="30" height="3" rx="1.500" fill="#fff" opacity=".6" />
          <rect x="30" y="-10" width="10" height="10" rx="2" fill="#e7d3a8" />
          <rect x="32" y="-9" width="6" height="4" fill="#9ec3d4" />
          <rect x="13" y="-11" width="3" height="9" fill="#d9573f" />
          <rect x="10" y="-8" width="9" height="3" fill="#d9573f" />
          <rect x="1" y="-4" width="28" height="1.500" fill="#4f8a63" />
          <circle cx="8" cy="1" r="3.200" fill="#2b2520" />
          <circle cx="32" cy="1" r="3.200" fill="#2b2520" />
          <circle cx="8" cy="1" r="1.100" fill="#9a958f" />
          <circle cx="32" cy="1" r="1.100" fill="#9a958f" />
          <rect x="5" y="-17" width="6" height="3" rx="1" fill="#d9573f" />
        </g>
        {/* enfermera, madre con niño y pacientes */}
        <Person x={116} y={556} body="#4f8a63" s={1.2} kind="nurse" />
        <Person x={150} y={560} body="#d9a441" s={1.1} kind="woman" />
        <Person x={160} y={560} body="#b24a2a" s={1.1} kind="child" />
        <Person x={184} y={562} body="#2f5f8f" s={1.2} />
        <Person x={262} y={568} body="#7a8a99" s={1.1} />
        {/* burbuja con pulmones */}
        <g transform="translate(252 480)">
          <circle r="31" fill="#fffaf0" opacity=".94" stroke="#e5d6bd" strokeWidth="1.500" />
          <circle r="26" fill="#f6e3cf" opacity=".5" />
          <path d="M0 -19 v15 M0 -4 c-3 3 -6 4 -10 5 M0 -4 c3 3 6 4 10 5" stroke="#b24a2a" strokeWidth="2.200" strokeLinecap="round" fill="none" />
          <path d="M-5 -11 c-10 1 -16 13 -17 25 c-1 7 3 9 10 7 c4 -1 7 -5 7 -10z" fill="#e9a58a" stroke="#b24a2a" strokeWidth="1.400" strokeLinejoin="round" />
          <path d="M5 -11 c10 1 16 13 17 25 c1 7 -3 9 -10 7 c-4 -1 -7 -5 -7 -10z" fill="#e9a58a" stroke="#b24a2a" strokeWidth="1.400" strokeLinejoin="round" />
          <path d="M-9 -2 c-4 5 -5 10 -4 15 M-13 5 l-4 2 M9 -2 c4 5 5 10 4 15 M13 5 l4 2" stroke="#b24a2a" strokeWidth=".9" strokeLinecap="round" fill="none" opacity=".6" />
          <path d="M-18 -2 c0 -6 4 -9 7 -10" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".45" fill="none" />
          <path d="M-5 32 L4 40 L12 32z" fill="#fffaf0" opacity=".94" />
        </g>
      </g>

      {/* vegetación del primer plano */}
      <Quenua x={26} y={560} s={1.25} />
      <Quenua x={52} y={572} s={0.9} tone="#3b7a55" />
      <Quenua x={622} y={536} s={1.2} />
      <Quenua x={600} y={550} s={0.85} tone="#3b7a55" />
      <g>
        <Ichu x={8} y={590} s={1.2} />
        <Ichu x={90} y={602} s={1.1} />
        <Ichu x={310} y={606} s={1.1} />
        <Ichu x={420} y={560} />
        <Ichu x={520} y={552} s={1.1} />
        <Ichu x={634} y={578} s={1.2} />
      </g>
      <g fill="#8a8580">
        <ellipse cx="350" cy="590" rx="6" ry="3.500" />
        <ellipse cx="358" cy="592" rx="4" ry="2.500" fill="#9a958f" />
        <ellipse cx="560" cy="570" rx="5" ry="3" />
      </g>
      <g className="bird" stroke="#6b5a4a" strokeWidth="1.600" fill="none" strokeLinecap="round">
        <path d="M300 130 q6 -7 12 0 q6 -7 12 0" />
        <path d="M340 154 q5 -6 10 0 q5 -6 10 0" />
        <path d="M250 170 q4 -5 8 0 q4 -5 8 0" />
      </g>
    </svg>
  );
}
