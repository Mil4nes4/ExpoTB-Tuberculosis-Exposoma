"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";

// Planos de cámara (x, y, ancho, alto) para cada dimensión y el general.
export const sceneViews: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [0, 170, 320, 260],
  [300, 276, 300, 244],
  [380, 180, 260, 211],
  [90, 309, 260, 211],
  [0, 0, 640, 520],
];

type Props = {
  id: string;
  /** Dimensión resaltada (0 a 3) o -1 para el plano general. */
  active: number;
  label?: string;
};

/* ---------- piezas reutilizables ---------- */

// Persona estilizada, sin rostro. (x, y) es el punto de los pies.
function Person({
  x,
  y,
  body,
  s = 1,
}: {
  x: number;
  y: number;
  body: string;
  s?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-3" y="-8" width="2.6" height="8" rx="1.2" fill="#5a3b2a" />
      <rect x=".4" y="-8" width="2.6" height="8" rx="1.2" fill="#5a3b2a" />
      <rect x="-4.5" y="-19" width="9" height="13" rx="4" fill={body} />
      <circle cy="-23" r="3.8" fill="#d9a07a" />
      <path d="M-3.8 -24 a3.8 3.8 0 0 1 7.6 0z" fill="#3b2a1c" />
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
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff8ea">
        <ellipse cx="0" cy="0" rx="34" ry="9" opacity=".85" />
        <ellipse cx="-12" cy="-7" rx="16" ry="10" opacity=".9" />
        <ellipse cx="10" cy="-10" rx="20" ry="12" opacity=".9" />
        <ellipse cx="0" cy="4" rx="40" ry="5" fill="#f1d9b0" opacity=".5" />
      </g>
    </g>
  );
}

function Tree({
  x,
  y,
  r = 14,
  tone = "#2f6a4a",
}: {
  x: number;
  y: number;
  r?: number;
  tone?: string;
}) {
  return (
    <g>
      <rect
        x={x - 1.8}
        y={y - r * 0.2}
        width="3.6"
        height={r * 0.9}
        fill="#5a3b2a"
      />
      <circle cx={x} cy={y - r * 0.6} r={r} fill={tone} />
      <circle
        cx={x - r * 0.35}
        cy={y - r * 0.9}
        r={r * 0.55}
        fill="#fff"
        opacity=".1"
      />
      <circle
        cx={x + r * 0.45}
        cy={y - r * 0.3}
        r={r * 0.6}
        fill="#000"
        opacity=".12"
      />
    </g>
  );
}

function Tuft({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y} l-3 -9 M${x} ${y} l0 -11 M${x} ${y} l3 -9`}
      stroke="#2f6a4a"
      strokeWidth="1.6"
      strokeLinecap="round"
      fill="none"
    />
  );
}

// Humo: círculos grises que suben (la animación está en ilustraciones.css).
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
    <g fill={fill} opacity=".55">
      <circle className="smoke" cx={x} cy={y} r={r} />
      <circle className="smoke s2" cx={x + 5} cy={y - 12} r={r * 1.2} />
      <circle className="smoke s3" cx={x + 3} cy={y - 24} r={r * 1.4} />
    </g>
  );
}

// Ciudad en ladera: dos filas de edificios sobre una cresta inclinada.
const ridge = (x: number) => 300 - (x - 380) * 0.28;
const backRow: readonly (readonly [number, number, number, string])[] = [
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
const frontRow: readonly (readonly [number, number, number, string])[] = [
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
}: {
  x: number;
  w: number;
  h: number;
  base: number;
  fill: string;
  lit: string;
  dark: string;
}) {
  const top = base - h;
  const cols = Math.max(1, Math.floor((w - 6) / 8));
  const rows = Math.max(1, Math.floor((h - 10) / 12));
  const cells: [number, number][] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) cells.push([r, c]);
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={fill} />
      <rect
        x={x + w - 5}
        y={top}
        width="5"
        height={h}
        fill="#000"
        opacity=".14"
      />
      <rect
        x={x - 1}
        y={top - 3}
        width={w + 2}
        height="3.5"
        fill="#000"
        opacity=".22"
      />
      {cells.map(([r, c]) => (
        <rect
          key={r + "-" + c}
          x={x + 4 + c * 8}
          y={top + 7 + r * 12}
          width="4"
          height="5.5"
          fill={(r * 3 + c * 5 + Math.floor(x)) % 4 === 0 ? lit : dark}
          opacity={(r * 3 + c * 5 + Math.floor(x)) % 4 === 0 ? 0.95 : 0.5}
        />
      ))}
    </g>
  );
}

// Casa andina de adobe con techo de teja.
function Adobe({
  w = 54,
  wall,
  roof,
  children,
}: {
  w?: number;
  wall: string;
  roof: string;
  children?: React.ReactNode;
}) {
  return (
    <g>
      <rect x="0" y="20" width={w} height="34" fill={wall} />
      <rect x={w - 8} y="20" width="8" height="34" fill="#000" opacity=".12" />
      <rect x="0" y="50" width={w} height="4" fill="#000" opacity=".1" />
      <path d={`M-7 23 L${w / 2} -8 L${w + 7} 23z`} fill={roof} />
      <path
        d={`M${w / 2} -8 L${w + 7} 23 L${w / 2 + 3} 23z`}
        fill="#000"
        opacity=".16"
      />
      <path
        d={`M-3 17 H${w + 3} M0 11 H${w} M5 5 H${w - 5}`}
        stroke="#000"
        strokeWidth=".8"
        opacity=".18"
        fill="none"
      />
      {children}
    </g>
  );
}

/* ---------- escena ---------- */

// Valle andino ilustrado en capas. Cada dimensión del exposoma es un grupo
// que se resalta y hacia el que viaja la cámara.
export function ExposomeScene({ id, active, label }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const view = useRef<number[]>([0, 0, 640, 520]);
  const frame = useRef(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = svg.current;
    if (!node) return;
    const target = sceneViews[active < 0 ? 4 : active];
    if (!target) return;
    cancelAnimationFrame(frame.current);
    const apply = (values: number[]) => {
      view.current = values;
      node.setAttribute("viewBox", values.join(" "));
    };
    if (reduced) return apply([...target]);
    const from = [...view.current];
    const t0 = performance.now();
    const duration = 900;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / duration);
      const e = 1 - Math.pow(1 - k, 3);
      apply(from.map((v, n) => v + ((target[n] ?? v) - v) * e));
      if (k < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [active, reduced]);

  const pm: readonly (readonly [number, number, number, string])[] = [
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
  ];

  return (
    <svg
      ref={svg}
      className="scene"
      data-active={active}
      viewBox="0 0 640 520"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={
        label ??
        "Valle andino con una fábrica, viviendas con humo de cocina, una ciudad en la ladera y un centro de salud"
      }
    >
      <defs>
        <linearGradient id={id + "-sky"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efb06b" />
          <stop offset=".38" stopColor="#f8cf98" />
          <stop offset=".7" stopColor="#fbe5bf" />
          <stop offset="1" stopColor="#fdf3df" />
        </linearGradient>
        <radialGradient id={id + "-sun"} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff2c9" stopOpacity=".95" />
          <stop offset=".35" stopColor="#f8b95f" stopOpacity=".55" />
          <stop offset="1" stopColor="#f6a94a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + "-far"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9bb0c4" />
          <stop offset="1" stopColor="#d3dadb" />
        </linearGradient>
        <linearGradient id={id + "-ridge"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d9a9a" />
          <stop offset="1" stopColor="#b6c8b9" />
        </linearGradient>
        <linearGradient id={id + "-mid"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fa68c" />
          <stop offset="1" stopColor="#a9c4a8" />
        </linearGradient>
        <linearGradient id={id + "-near"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6aa07b" />
          <stop offset="1" stopColor="#4f8a63" />
        </linearGradient>
        <linearGradient id={id + "-haze"} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#bfa384" stopOpacity=".75" />
          <stop offset=".7" stopColor="#cdb89a" stopOpacity=".4" />
          <stop offset="1" stopColor="#d8c7ac" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + "-mist"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf3df" stopOpacity="0" />
          <stop offset="1" stopColor="#fdf3df" stopOpacity=".7" />
        </linearGradient>
      </defs>

      {/* cielo, sol y nubes */}
      <rect width="640" height="520" fill={`url(#${id}-sky)`} />
      <circle
        className="sun-glow"
        cx="470"
        cy="140"
        r="120"
        fill={`url(#${id}-sun)`}
      />
      <circle cx="470" cy="140" r="46" fill="#fbc05e" />
      <circle cx="470" cy="140" r="38" fill="#fdd283" opacity=".7" />
      <Cloud x={120} y={86} s={1.1} cls="c1" />
      <Cloud x={300} y={64} s={0.8} cls="c2" />
      <Cloud x={580} y={80} s={0.9} cls="c3" />
      <Cloud x={380} y={190} s={0.6} cls="c2" />

      {/* montañas lejanas con luz y sombra */}
      <path
        d="M0 300 L60 238 L110 272 L190 186 L252 250 L332 202 L402 270 L474 214 L560 282 L640 240 V520 H0Z"
        fill={`url(#${id}-far)`}
      />
      <g fill="#6f89a4" opacity=".5">
        <path d="M190 186 L252 250 L214 262 L204 226Z" />
        <path d="M332 202 L402 270 L360 276 L346 234Z" />
        <path d="M474 214 L560 282 L510 290 L492 246Z" />
        <path d="M60 238 L110 272 L82 276 L72 256Z" />
      </g>
      <g fill="#fffaf0" opacity=".92">
        <path d="M190 186 L170 214 L180 208 L188 220 L198 208 L206 214Z" />
        <path d="M332 202 L314 228 L322 224 L330 234 L340 224 L348 230Z" />
        <path d="M474 214 L458 238 L466 234 L474 244 L482 234 L490 240Z" />
      </g>
      <path
        d="M0 332 L92 282 L172 322 L262 270 L352 328 L432 298 L522 338 L640 290 V520 H0Z"
        fill={`url(#${id}-ridge)`}
      />
      <g fill="#34524f" opacity=".28">
        <path d="M262 270 L352 328 L300 332 L284 296Z" />
        <path d="M92 282 L172 322 L128 328 L112 300Z" />
        <path d="M432 298 L522 338 L470 340 L452 316Z" />
      </g>
      <rect x="0" y="300" width="640" height="60" fill={`url(#${id}-mist)`} />

      {/* Aire exterior: incendio lejano, neblina, tráfico y fábrica */}
      <g className="dim dim0">
        <ellipse
          className="fire-glow"
          cx="300"
          cy="300"
          rx="22"
          ry="10"
          fill="#f08a3c"
          opacity=".5"
        />
        <g className="flame">
          <path
            d="M292 304 q-3 -9 2 -14 q1 5 4 6 q1 -6 5 -9 q0 7 3 9 q4 -2 3 -8 q6 8 -1 16z"
            fill="#e8622a"
          />
          <path d="M297 304 q-1 -5 3 -8 q1 4 3 5 q1 3 -1 6z" fill="#f6c453" />
        </g>
        <g fill="#6b625b" opacity=".55">
          <circle className="smoke" cx="302" cy="286" r="7" />
          <circle className="smoke s2" cx="308" cy="272" r="9" />
          <circle className="smoke s3" cx="316" cy="256" r="11" />
        </g>
        <rect x="0" y="262" width="400" height="92" fill={`url(#${id}-haze)`} />
        <g fill="#7b6e63">
          {pm.map(([x, y, r, c]) => (
            <circle
              key={x + "-" + y}
              className={"pm " + c}
              cx={x}
              cy={y}
              r={r}
              opacity=".5"
            />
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
          strokeWidth="1.4"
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
        {/* torre con antena */}
        <g>
          <rect x="530" y="150" width="2" height="22" fill="#5a6772" />
          <circle cx="531" cy="150" r="2" fill="#d9573f" />
        </g>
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
        {/* tanques de agua y calle en zigzag */}
        <g fill="#6f89a4">
          <rect x="478" y="250" width="8" height="7" rx="2" />
          <rect x="604" y="224" width="8" height="7" rx="2" />
        </g>
        <path
          d="M392 318 L450 308 L470 300 L540 284 L560 272 L640 252"
          stroke="#f0dfc0"
          strokeWidth="3"
          strokeLinejoin="round"
          fill="none"
          opacity=".85"
        />
        <g fill="#b24a2a">
          <rect x="430" y="305" width="7" height="3.5" rx="1" />
          <rect x="520" y="287" width="7" height="3.5" rx="1" />
          <rect x="590" y="262" width="7" height="3.5" rx="1" />
        </g>
      </g>

      {/* colinas intermedias */}
      <path
        d="M0 362 C80 312 160 332 240 346 C330 362 400 302 490 322 C560 336 600 332 640 322 V520 H0Z"
        fill={`url(#${id}-mid)`}
      />
      <path
        d="M0 362 C80 312 160 332 240 346 C330 362 400 302 490 322"
        stroke="#fff"
        strokeWidth="2"
        opacity=".18"
        fill="none"
      />

      {/* Aire exterior: carretera, camiones y complejo industrial */}
      <g className="dim dim0">
        <path
          d="M0 382 C60 362 130 364 200 376 C250 384 292 368 336 350"
          stroke="#5a5550"
          strokeWidth="9"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M0 382 C60 362 130 364 200 376 C250 384 292 368 336 350"
          stroke="#f3e3b8"
          strokeWidth="1.2"
          strokeDasharray="7 7"
          fill="none"
        />
        <g transform="translate(36 362)">
          <rect y="-9" width="22" height="10" fill="#c9622f" />
          <rect x="22" y="-6" width="9" height="7" fill="#e7d3a8" />
          <circle cx="6" cy="2" r="2.6" fill="#2b2520" />
          <circle cx="26" cy="2" r="2.6" fill="#2b2520" />
        </g>
        <g transform="translate(170 372)">
          <rect y="-8" width="18" height="9" fill="#2f5f8f" />
          <rect x="18" y="-5" width="8" height="6" fill="#e7d3a8" />
          <circle cx="5" cy="2" r="2.4" fill="#2b2520" />
          <circle cx="22" cy="2" r="2.4" fill="#2b2520" />
        </g>
        <g fill="#6b625b" opacity=".5">
          <circle className="smoke s2" cx="46" cy="350" r="4" />
          <circle className="smoke s3" cx="178" cy="362" r="4" />
        </g>
        {/* fábrica */}
        <g transform="translate(46 0)">
          <rect x="0" y="312" width="86" height="28" fill="#8b5a43" />
          <rect x="0" y="312" width="86" height="28" fill="#000" opacity=".1" />
          <path
            d="M0 312 V296 L18 306 V296 L36 306 V296 L54 306 V296 L72 306 V296 L86 304 V312Z"
            fill="#6e4636"
          />
          <g fill="#f5e6c0" opacity=".9">
            <rect x="8" y="322" width="9" height="6" />
            <rect x="24" y="322" width="9" height="6" />
            <rect x="40" y="322" width="9" height="6" />
            <rect x="56" y="322" width="9" height="6" />
          </g>
          <rect x="70" y="326" width="12" height="14" fill="#4a3027" />
          <rect x="10" y="262" width="11" height="40" fill="#6e4636" />
          <rect x="10" y="272" width="11" height="5" fill="#e9dcc0" />
          <rect x="10" y="284" width="11" height="5" fill="#e9dcc0" />
          <rect x="44" y="274" width="10" height="30" fill="#6e4636" />
          <rect x="44" y="282" width="10" height="4" fill="#e9dcc0" />
          <rect x="8" y="259" width="15" height="4" fill="#4a3027" />
          <rect x="42" y="271" width="14" height="4" fill="#4a3027" />
          <Smoke x={16} y={252} />
          <Smoke x={49} y={264} fill="#a39d96" r={6} />
          <g>
            <rect x="96" y="312" width="26" height="28" rx="6" fill="#a9b4bb" />
            <rect
              x="96"
              y="312"
              width="26"
              height="28"
              rx="6"
              fill="#000"
              opacity=".1"
            />
            <rect x="94" y="318" width="30" height="2" fill="#6f7d87" />
            <rect x="94" y="328" width="30" height="2" fill="#6f7d87" />
            <path
              d="M122 322 H136 V332"
              stroke="#6f7d87"
              strokeWidth="3"
              fill="none"
            />
          </g>
        </g>
      </g>

      {/* ladera cultivada con andenes */}
      <path
        d="M0 432 C100 392 220 402 320 422 C420 442 520 402 640 412 V520 H0Z"
        fill={`url(#${id}-near)`}
      />
      <path
        d="M330 440 C420 456 520 424 640 428 M360 424 C440 438 530 410 640 414 M300 458 C400 474 520 446 640 446"
        stroke="#9fcf9c"
        strokeWidth="2"
        fill="none"
        opacity=".45"
      />

      {/* Hogar: vivienda con fogón de leña y vivienda con cocina limpia */}
      <g className="dim dim1">
        <g transform="translate(326 402)">
          <Adobe wall="#e8cfa5" roof="#b9532b">
            <rect x="21" y="34" width="12" height="20" fill="#8b5a43" />
            <rect x="6" y="30" width="10" height="9" fill="#9ec3d4" />
            <rect x="38" y="6" width="8" height="17" fill="#8b5a43" />
            <rect x="37" y="4" width="10" height="3" fill="#6e4636" />
          </Adobe>
          <Smoke x={42} y={-4} r={5} />
          {/* fogón de tres piedras y leña */}
          <g transform="translate(-30 40)">
            <path
              d="M6 14 q3 -9 9 -4 q-1 -8 5 -12 q0 7 5 9 q3 -3 1 -8 q8 8 2 15z"
              className="flame"
              fill="#e8622a"
            />
            <path d="M12 14 q0 -5 4 -7 q1 3 3 4 q1 2 -1 4z" fill="#f6c453" />
            <rect x="2" y="14" width="26" height="4" rx="2" fill="#6e4636" />
            <ellipse cx="8" cy="19" rx="5" ry="3" fill="#8a8580" />
            <ellipse cx="22" cy="19" rx="5" ry="3" fill="#9a958f" />
            <path d="M6 2 h18 v6 q-9 4 -18 0z" fill="#3b3733" />
            <Smoke x={16} y={-6} r={4} />
          </g>
          <g fill="#8b5a43" transform="translate(58 38)">
            <rect y="12" width="22" height="4" rx="2" />
            <rect x="2" y="8" width="22" height="4" rx="2" fill="#6e4636" />
            <rect y="4" width="22" height="4" rx="2" />
            <circle cx="22" cy="14" r="2" fill="#d8b48c" />
            <circle cx="24" cy="10" r="2" fill="#d8b48c" />
          </g>
        </g>
        <g transform="translate(432 408)">
          <Adobe w={50} wall="#f6e8c8" roof="#c9622f">
            <rect x="19" y="34" width="12" height="20" fill="#7a8a99" />
            <rect x="5" y="30" width="11" height="10" fill="#cfe0d6" />
            <path
              d="M10.500 38 c-4 -3 -1 -6 0 -8 c1 2 4 3 0 8z"
              fill="#2f7fbf"
            />
            <rect x="36" y="36" width="10" height="18" rx="4" fill="#4f8a63" />
            <rect
              x="38.500"
              y="33"
              width="5"
              height="4"
              rx="1.500"
              fill="#3f7556"
            />
          </Adobe>
          <g transform="translate(-10 50)">
            <rect x="0" y="0" width="8" height="5" rx="1" fill="#b24a2a" />
            <circle cx="2" cy="-3" r="2.200" fill="#e6788a" />
            <circle cx="6" cy="-4" r="2.200" fill="#f1c34f" />
            <path d="M2 0 v-3 M6 0 v-4" stroke="#2f6a4a" strokeWidth="1" />
          </g>
        </g>
        <g transform="translate(508 406)">
          <Adobe w={46} wall="#efd8b0" roof="#a8412a">
            <rect x="17" y="34" width="11" height="20" fill="#8b5a43" />
            <rect x="4" y="30" width="9" height="9" fill="#9ec3d4" />
          </Adobe>
          <g transform="translate(56 6)">
            <rect x="0" y="0" width="14" height="14" rx="3" fill="#7fa8c4" />
            <rect
              x="-1"
              y="-2"
              width="16"
              height="3"
              rx="1.500"
              fill="#5f87a3"
            />
            <path
              d="M3 14 L1 52 M11 14 L13 52"
              stroke="#6e4636"
              strokeWidth="2"
            />
          </g>
        </g>
        {/* llama y gallina */}
        <g transform="translate(470 460)" fill="#d8c6a8">
          <ellipse cx="12" cy="8" rx="11" ry="6" />
          <rect x="3" y="10" width="2.600" height="9" rx="1.200" />
          <rect x="9" y="10" width="2.600" height="9" rx="1.200" />
          <rect x="16" y="10" width="2.600" height="9" rx="1.200" />
          <rect x="21" y="10" width="2.600" height="9" rx="1.200" />
          <path d="M19 6 q4 -4 3 -14 l4 -1 q1 8 -2 16z" />
          <ellipse cx="25" cy="-9" rx="4" ry="3" />
          <path
            d="M24 -13 l-1 -4 M27 -13 l1 -4"
            stroke="#d8c6a8"
            strokeWidth="1.600"
          />
        </g>
      </g>

      {/* primer plano: colina, camino y matorrales */}
      <path
        d="M0 482 C120 452 260 472 360 492 C470 512 560 472 640 482 V520 H0Z"
        fill="#3f7556"
      />
      <path
        d="M0 482 C120 452 260 472 360 492"
        stroke="#9fcf9c"
        strokeWidth="2"
        opacity=".3"
        fill="none"
      />
      <path
        d="M300 520 C292 494 262 486 232 474"
        stroke="#efdcb4"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M300 520 C292 494 262 486 232 474"
        stroke="#c9b387"
        strokeWidth="14"
        strokeLinecap="round"
        strokeDasharray="1 14"
        fill="none"
        opacity=".5"
      />

      {/* Salud de la población: centro de salud, personas y pulmones */}
      <g className="dim dim3">
        <g transform="translate(150 418)">
          <ellipse cx="55" cy="60" rx="66" ry="7" fill="#000" opacity=".15" />
          <rect x="0" y="12" width="110" height="48" rx="3" fill="#fffaf0" />
          <rect
            x="94"
            y="12"
            width="16"
            height="48"
            fill="#000"
            opacity=".06"
          />
          <rect x="-4" y="6" width="118" height="9" rx="2" fill="#4f8a63" />
          <rect x="-4" y="6" width="118" height="3" fill="#fff" opacity=".2" />
          <rect x="42" y="30" width="22" height="30" fill="#cfe0d6" />
          <rect x="52.500" y="30" width="1" height="30" fill="#7fa28e" />
          <rect x="38" y="26" width="30" height="5" fill="#3f7556" />
          <g fill="#9ec3d4">
            <rect x="8" y="26" width="18" height="14" />
            <rect x="82" y="26" width="18" height="14" />
          </g>
          <path
            d="M8 33 H26 M17 26 V40 M82 33 H100 M91 26 V40"
            stroke="#fff"
            strokeWidth="1.200"
            opacity=".7"
          />
          <rect x="49" y="-30" width="6" height="40" fill="#8a8580" />
          <rect
            x="34"
            y="-34"
            width="36"
            height="28"
            rx="5"
            fill="#fffaf0"
            stroke="#d9573f"
            strokeWidth="2"
          />
          <rect x="48" y="-30" width="8" height="20" fill="#d9573f" />
          <rect x="42" y="-24" width="20" height="8" fill="#d9573f" />
        </g>
        {/* ambulancia */}
        <g transform="translate(272 462)">
          <rect y="-14" width="30" height="14" rx="3" fill="#fffaf0" />
          <rect x="30" y="-10" width="10" height="10" rx="2" fill="#e7d3a8" />
          <rect x="32" y="-9" width="6" height="4" fill="#9ec3d4" />
          <rect x="13" y="-11" width="3" height="9" fill="#d9573f" />
          <rect x="10" y="-8" width="9" height="3" fill="#d9573f" />
          <circle cx="8" cy="1" r="3" fill="#2b2520" />
          <circle cx="32" cy="1" r="3" fill="#2b2520" />
          <rect x="5" y="-17" width="6" height="3" rx="1" fill="#d9573f" />
        </g>
        <Person x={128} y={478} body="#4f8a63" s={1.2} />
        <Person x={140} y={480} body="#d9a441" s={0.9} />
        <Person x={214} y={484} body="#b24a2a" s={1.1} />
        <Person x={228} y={487} body="#2f5f8f" s={1.2} />
        <Person x={252} y={492} body="#7a8a99" s={1.1} />
        {/* burbuja con pulmones */}
        <g transform="translate(266 378)">
          <circle
            r="30"
            fill="#fffaf0"
            opacity=".92"
            stroke="#e5d6bd"
            strokeWidth="1.500"
          />
          <path
            d="M0 -17 v14 M0 -3 c-3 3 -6 4 -9 5 M0 -3 c3 3 6 4 9 5"
            stroke="#b24a2a"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M-5 -10 c-9 1 -15 12 -16 24 c-1 6 3 8 9 6 c4 -1 7 -4 7 -9z"
            fill="#e9a58a"
            stroke="#b24a2a"
            strokeWidth="1.400"
            strokeLinejoin="round"
          />
          <path
            d="M5 -10 c9 1 15 12 16 24 c1 6 -3 8 -9 6 c-4 -1 -7 -4 -7 -9z"
            fill="#e9a58a"
            stroke="#b24a2a"
            strokeWidth="1.400"
            strokeLinejoin="round"
          />
          <path d="M-4 31 L4 38 L12 31z" fill="#fffaf0" opacity=".92" />
        </g>
      </g>

      {/* vegetación del primer plano */}
      <Tree x={28} y={474} r={16} />
      <Tree x={54} y={482} r={12} tone="#3b7a55" />
      <Tree x={592} y={476} r={17} />
      <Tree x={616} y={486} r={12} tone="#3b7a55" />
      <Tree x={90} y={500} r={9} tone="#2a6044" />
      <g>
        <Tuft x={10} y={500} />
        <Tuft x={72} y={510} />
        <Tuft x={120} y={506} />
        <Tuft x={330} y={512} />
        <Tuft x={420} y={504} />
        <Tuft x={540} y={510} />
        <Tuft x={628} y={512} />
      </g>
      <g
        className="bird"
        stroke="#6b5a4a"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      >
        <path d="M300 110 q6 -7 12 0 q6 -7 12 0" />
        <path d="M340 134 q5 -6 10 0 q5 -6 10 0" />
        <path d="M250 150 q4 -5 8 0 q4 -5 8 0" />
      </g>
    </svg>
  );
}
