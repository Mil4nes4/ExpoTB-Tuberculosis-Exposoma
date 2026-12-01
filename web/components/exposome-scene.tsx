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

// Persona sin rostro. (x, y) es el punto de los pies.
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
  return (
    <g
      transform={`translate(${x} ${y}) scale(${(flip ? -s : s) * k} ${s * k})`}
    >
      <ellipse cy="0.6" rx="7.5" ry="1.7" fill={SHADE} opacity=".12" />
      {kind === "woman" ? (
        <>
          <rect x="-2.4" y="-5" width="2" height="5" rx="1" fill={skin} />
          <rect x=".5" y="-5" width="2" height="5" rx="1" fill={skin} />
          <path d="M-5.5 -14 H5.5 L8 -4 H-8Z" fill={shirt} />
          <path d="M1 -14 H5.5 L8 -4 H2Z" fill={SHADE} opacity=".12" />
          <path
            d="M-4.6 -14 Q-5 -21 -2.4 -22 H2.4 Q5 -21 4.6 -14Z"
            fill="#c9785f"
          />
        </>
      ) : (
        <>
          <rect
            x="-3.4"
            y="-10"
            width="3"
            height="10"
            rx="1.4"
            fill="#4b423c"
          />
          <rect x=".4" y="-10" width="3" height="10" rx="1.4" fill="#3d3530" />
          <path
            d="M-4.8 -9 Q-5.4 -20 -2.6 -21.5 H2.6 Q5.4 -20 4.8 -9Z"
            fill={coat}
          />
        </>
      )}
      <path
        d={
          kind === "woman"
            ? "M.5 -22 H2.4 Q5 -21 4.6 -14 H.5Z"
            : "M.5 -21.5 H2.6 Q5.4 -20 4.8 -9 H.5Z"
        }
        fill={SHADE}
        opacity=".13"
      />
      {/* brazos: cápsulas del mismo tono, un poco más oscuras */}
      <rect x="-7.2" y="-20" width="2.6" height="10" rx="1.3" fill={coat} />
      <rect
        x="-7.2"
        y="-20"
        width="2.6"
        height="10"
        rx="1.3"
        fill={SHADE}
        opacity=".1"
      />
      <rect x="4.6" y="-20" width="2.6" height="10" rx="1.3" fill={coat} />
      <rect
        x="4.6"
        y="-20"
        width="2.6"
        height="10"
        rx="1.3"
        fill={SHADE}
        opacity=".2"
      />
      <circle cy="-26" r="4.2" fill={skin} />
      <path d="M0 -30.2 A4.2 4.2 0 0 1 0 -21.8Z" fill={SHADE} opacity=".1" />
      {kind === "nurse" ? (
        <path d="M-4.4 -27 a4.4 4.4 0 0 1 8.8 0Z" fill="#f7f4ee" />
      ) : kind === "woman" ? (
        <>
          <path d="M-4.3 -26.4 a4.3 4.3 0 0 1 8.6 0Z" fill={hair} />
          <ellipse cy="-29.6" rx="5.6" ry="1.3" fill="#5d4034" />
          <path d="M-2.8 -29.6 a2.8 2.6 0 0 1 5.6 0Z" fill="#6f4c3d" />
        </>
      ) : (
        <path d="M-4.3 -26.4 a4.3 4.3 0 0 1 8.6 0Z" fill={hair} />
      )}
      {kind === "nurse" && (
        <>
          <rect x="-.5" y="-18" width="1" height="3.4" fill="#c4563f" />
          <rect x="-1.7" y="-16.8" width="3.4" height="1" fill="#c4563f" />
        </>
      )}
    </g>
  );
}

// Árbol: copa de dos círculos con sombra a la derecha y tronco.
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
      <rect x="-1.8" y="-14" width="3.6" height="15" rx="1.4" fill="#7a5038" />
      <circle cx="-4" cy="-20" r="9" fill={tone} />
      <circle cx="5" cy="-24" r="10" fill={tone} />
      <path
        d="M5 -34 A10 10 0 0 1 5 -14 A12 12 0 0 0 5 -34Z"
        fill={SHADE}
        opacity=".14"
      />
      <circle cx="-6" cy="-23" r="3.4" fill="#fff" opacity=".12" />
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
      <path
        d={`M${x - 6} ${top + 1} L${x + w / 2} ${top - w * 0.42} L${x + w + 6} ${top + 1}Z`}
        fill={roof}
      />
      <path
        d={`M${x + w / 2} ${top - w * 0.42} L${x + w + 6} ${top + 1} L${x + w / 2} ${top + 1}Z`}
        fill={SHADE}
        opacity=".16"
      />
      {tin && (
        <path
          d={`M${x - 6} ${top + 1} L${x + w / 2} ${top - w * 0.42} L${x + w + 6} ${top + 1}Z`}
          fill="#fff"
          opacity=".08"
        />
      )}
      <rect x={x} y={top} width={w} height="2.4" fill={SHADE} opacity=".1" />
      <rect
        x={x + w * 0.16}
        y={y - 16}
        width="9"
        height="16"
        rx="1"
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
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={fill} />
      <rect
        x={x + w - Math.max(4, w * 0.22)}
        y={top}
        width={Math.max(4, w * 0.22)}
        height={h}
        fill={SHADE}
        opacity=".12"
      />
      <rect
        x={x - 1}
        y={top - 2}
        width={w + 2}
        height="2.4"
        fill={SHADE}
        opacity=".14"
      />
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
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fffaf1">
        <rect x="-26" y="-4" width="56" height="12" rx="6" />
        <circle cx="-8" cy="-4" r="9" />
        <circle cx="8" cy="-8" r="11" />
        <rect
          x="-26"
          y="4"
          width="56"
          height="4"
          rx="2"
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
        <Person x={456} y={341} s={0.8} kind="woman" shirt="#c56a54" />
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
          d="M56 296 L74 282 V296 L92 282 V296 L110 282 V296 L128 282 V296 L146 282 V296 L160 296Z"
          fill="#8f4f3a"
        />
        <rect
          x="136"
          y="282"
          width="24"
          height="54"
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
        <rect x="78" y="244" width="10" height="52" fill="#9f5a41" />
        <rect x="78" y="252" width="10" height="4" fill="#efdcbc" />
        <rect x="84" y="244" width="4" height="52" fill="#000" opacity=".14" />
        <rect x="114" y="256" width="9" height="40" fill="#9f5a41" />
        <rect x="114" y="263" width="9" height="4" fill="#efdcbc" />
        <rect x="119" y="256" width="4" height="40" fill="#000" opacity=".14" />
        <Smoke x={84} y={236} r={7} />
        <Smoke x={119} y={248} r={6} />
        {/* tanques */}
        <rect x="166" y="310" width="16" height="26" rx="5" fill="#c7ced3" />
        <rect
          x="176"
          y="310"
          width="6"
          height="26"
          rx="3"
          fill="#000"
          opacity=".1"
        />
        <rect x="186" y="316" width="14" height="20" rx="5" fill="#d4dade" />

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
          <rect
            x="-18"
            y="-13"
            width="24"
            height="13"
            rx="1.5"
            fill="#d9a960"
          />
          <rect
            x="-18"
            y="-13"
            width="24"
            height="4"
            fill="#fff"
            opacity=".18"
          />
          <rect x="7" y="-10" width="11" height="10" rx="2" fill="#c7613d" />
          <rect x="11" y="-8" width="5" height="4" rx="1" fill="#cfe0ea" />
          <circle cx="-11" cy="1" r="3" fill="#3a3532" />
          <circle cx="12" cy="1" r="3" fill="#3a3532" />
        </g>
        {/* bus */}
        <g transform="translate(196 400)">
          <ellipse cy="5" rx="22" ry="2" fill="#000" opacity=".14" />
          <rect x="-20" y="-14" width="40" height="15" rx="3" fill="#3f6f96" />
          <rect x="-17" y="-11" width="34" height="5" rx="1" fill="#cfe0ea" />
          <rect
            x="8"
            y="-14"
            width="12"
            height="15"
            rx="3"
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
        <rect x="388" y="432" width="8" height="21" fill="#8f4f3a" />
        <rect x="392" y="432" width="4" height="21" fill="#000" opacity=".14" />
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
          <path d="M-7 -9 H7 V-5 Q7 -2 4 -2 H-4 Q-7 -2 -7 -5Z" fill="#3e3632" />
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
        <path d="M557 471 H583 L580 465 H560Z" fill="#8a9aa8" />
        <rect x="566" y="476" width="7" height="14" rx="1" fill="#8a5a40" />
        <rect x="600" y="440" width="2.2" height="50" fill="#6f8796" />
        <rect x="618" y="440" width="2.2" height="50" fill="#6f8796" />
        <rect x="596" y="424" width="28" height="18" rx="4" fill="#7fa6bf" />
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
        <rect x="56" y="498" width="144" height="9" rx="2" fill="#5f8f7a" />
        <rect x="56" y="504" width="144" height="3" fill="#000" opacity=".12" />
        <rect x="114" y="524" width="22" height="32" rx="1.5" fill="#bcd6d6" />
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
        <rect x="121" y="460" width="6" height="16" rx="1" fill="#c9503a" />
        <rect x="116" y="465" width="16" height="6" rx="1" fill="#c9503a" />

        <Person x={210} y={560} kind="nurse" shirt="#f7f4ee" />
        <Person x={230} y={562} kind="woman" shirt="#c56a54" />
        <Person x={244} y={563} kind="child" shirt="#d9a441" />
        <Person x={264} y={562} shirt="#4f7f9a" flip />

        {/* burbuja con pulmones: el órgano que afecta la tuberculosis */}
        <circle cx="262" cy="490" r="24" fill="#fbf4e8" />
        <path d="M254 512 L262 524 L268 511Z" fill="#fbf4e8" />
        <path
          d="M262 478 V490"
          stroke="#b5513f"
          strokeWidth="2"
          strokeLinecap="round"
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
          d="M262 490 Q258 492 256 496 M262 490 Q266 492 268 496"
          stroke="#b5513f"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        />

        <Tree x={30} y={548} s={1.1} tone="#5a8460" />
        <Tree x={300} y={548} s={0.9} />
      </g>

      {/* aves lejanas */}
      <g
        className="bird"
        stroke="#7a6a5a"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
        opacity=".7"
      >
        <path d="M240 150 q5 -6 10 0 q5 -6 10 0" />
        <path d="M276 168 q4 -5 8 0 q4 -5 8 0" />
      </g>
    </svg>
  );
}
