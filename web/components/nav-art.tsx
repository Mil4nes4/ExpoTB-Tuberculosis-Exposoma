import { useId } from "react";
import type { NavItem } from "@/lib/nav";
import "../app/menu-arte.css";

// Paleta de las miniaturas: color plano + un tono de sombra por objeto.
const INK = "#2b2520";
const CREAM = "#fbf3e2";
const PAPER = "#fffdf8";
const LINE = "#e3d3b6";
const EXT = ["#5b6b7a", "#3f4c58"]; // externa
const HOG = ["#b24a2a", "#8c3920"]; // hogar
const SOC = ["#c99a3b", "#9d7524"]; // social
const BIO = ["#38694a", "#274b34"]; // biológica
const SCALE = ["#f3d9a6", "#e9b46a", "#d9732f", "#b24a2a", "#7d2f1c"];

// Barra de cascada con punta de flecha; la mitad derecha lleva el tono de sombra.
function Flecha({
  x,
  from,
  to,
  w = 16,
  c,
}: {
  x: number;
  from: number;
  to: number;
  w?: number;
  c: string[];
}) {
  const top = Math.min(from, to);
  const bot = Math.max(from, to);
  const tip = Math.min(4, (bot - top) / 2);
  const m = x + w / 2;
  const up = to < from;
  const body = up
    ? `M${x} ${bot}V${top + tip}L${m} ${top}L${x + w} ${top + tip}V${bot}Z`
    : `M${x} ${top}H${x + w}V${bot - tip}L${m} ${bot}L${x} ${bot - tip}Z`;
  const half = up
    ? `M${m} ${bot}H${x + w}V${top + tip}L${m} ${top}Z`
    : `M${m} ${top}H${x + w}V${bot - tip}L${m} ${bot}Z`;
  return (
    <g className="na-step">
      <path d={body} fill={c[0]} />
      <path d={half} fill={c[1]} />
    </g>
  );
}

// Barra divergente horizontal con punta; dir 1 = derecha, -1 = izquierda.
function Divergente({
  axis,
  y,
  w,
  dir,
  c,
  h = 12,
}: {
  axis: number;
  y: number;
  w: number;
  dir: 1 | -1;
  c: string[];
  h?: number;
}) {
  const e = axis + dir * w;
  const t = e - dir * 4;
  const m = y + h / 2;
  return (
    <g className={dir === 1 ? "na-div na-div-r" : "na-div na-div-l"}>
      <path d={`M${axis} ${y}H${t}L${e} ${m}L${t} ${y + h}H${axis}Z`} fill={c[0]} />
      <path d={`M${axis} ${m}H${e}L${t} ${y + h}H${axis}Z`} fill={c[1]} />
    </g>
  );
}

// Miniaturas decorativas de cada página para el menú ampliado.
export function NavArt({ kind }: { kind: NavItem["art"] }) {
  const common = {
    viewBox: "0 0 200 120",
    "aria-hidden": true,
    focusable: false,
    className: "na",
  } as const;
  const u = useId().replace(/:/g, "");
  const fondo = <rect width="200" height="120" fill={CREAM} />;

  switch (kind) {
    case "explorer":
      return (
        <svg {...common}>
          <defs>
            <clipPath id={`${u}na-globo`}>
              <circle cx="78" cy="62" r="48" />
            </clipPath>
            <path
              id={`${u}na-nam`}
              d="M26 44L38 32L52 27L64 31L70 38L62 44L56 52L48 56L40 50L30 52Z"
            />
            <path
              id={`${u}na-sam`}
              d="M50 58L61 55L72 61L75 71L68 80L64 92L58 107L52 102L51 86L45 74L43 64Z"
            />
            <path
              id={`${u}na-afr`}
              d="M80 48L92 43L104 46L114 54L111 63L106 70L105 82L97 95L90 91L88 78L84 67L77 60L77 52Z"
            />
            <path
              id={`${u}na-eur`}
              d="M82 41L86 33L96 28L108 31L110 38L102 42L96 40L90 44Z"
            />
            <path
              id={`${u}na-asi`}
              d="M112 40L118 30L132 28L140 40L136 58L126 66L118 62L114 52L108 46Z"
            />
            <clipPath id={`${u}na-c-nam`}>
              <use href={`#${u}na-nam`} />
            </clipPath>
            <clipPath id={`${u}na-c-sam`}>
              <use href={`#${u}na-sam`} />
            </clipPath>
            <clipPath id={`${u}na-c-afr`}>
              <use href={`#${u}na-afr`} />
            </clipPath>
            <clipPath id={`${u}na-c-eur`}>
              <use href={`#${u}na-eur`} />
            </clipPath>
            <clipPath id={`${u}na-c-asi`}>
              <use href={`#${u}na-asi`} />
            </clipPath>
          </defs>
          {fondo}
          <path d="M0 108H200V120H0Z" fill="#f1e4cc" />
          {/* globo */}
          <g clipPath={`url(#${u}na-globo)`}>
            <circle cx="78" cy="62" r="48" fill="#b7cad1" />
            <circle cx="73" cy="58" r="47" fill="#d3e1e6" />
            <g fill="none" stroke="#b7cad1" strokeWidth="0.8">
              <ellipse cx="78" cy="62" rx="22" ry="48" />
              <path d="M30 62H126M34 40H122M34 84H122" />
            </g>
            <use href={`#${u}na-nam`} fill="#e9b46a" />
            <g clipPath={`url(#${u}na-c-nam)`}>
              <rect x="20" y="22" width="60" height="12" fill="#f3d9a6" />
              <rect x="20" y="46" width="60" height="14" fill="#d9732f" />
            </g>
            <use href={`#${u}na-sam`} fill="#d9732f" />
            <g clipPath={`url(#${u}na-c-sam)`}>
              <circle cx="62" cy="68" r="9" fill="#b24a2a" />
              <rect x="40" y="94" width="40" height="16" fill="#f3d9a6" />
            </g>
            <use href={`#${u}na-afr`} fill="#b24a2a" />
            <g clipPath={`url(#${u}na-c-afr)`}>
              <rect x="70" y="40" width="50" height="16" fill="#e9b46a" />
              <rect x="70" y="78" width="50" height="24" fill="#d9732f" />
              <circle cx="105" cy="64" r="6" fill="#7d2f1c" />
            </g>
            <use href={`#${u}na-eur`} fill="#f3d9a6" />
            <g clipPath={`url(#${u}na-c-eur)`}>
              <circle cx="92" cy="38" r="5" fill="#e9b46a" />
            </g>
            <use href={`#${u}na-asi`} fill="#e9b46a" />
            <g clipPath={`url(#${u}na-c-asi)`}>
              <rect x="100" y="24" width="50" height="12" fill="#f3d9a6" />
              <circle cx="122" cy="56" r="8" fill="#7d2f1c" />
            </g>
            <g fill="none" stroke={CREAM} strokeWidth="1" strokeLinejoin="round">
              <use href={`#${u}na-nam`} />
              <use href={`#${u}na-sam`} />
              <use href={`#${u}na-afr`} />
              <use href={`#${u}na-eur`} />
              <use href={`#${u}na-asi`} />
            </g>
          </g>
          <circle
            cx="78"
            cy="62"
            r="48"
            fill="none"
            stroke={INK}
            strokeWidth="2"
          />
          {/* pin sobre un país */}
          <g className="na-pin">
            <path
              d="M105 78C99 70 97 66 97 61A8 8 0 0 1 113 61C113 66 111 70 105 78Z"
              fill={INK}
              stroke={CREAM}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="105" cy="61" r="3" fill={CREAM} />
          </g>
          {/* lupa */}
          <g className="na-lupa">
            <path
              d="M44 99L34 110"
              stroke={INK}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle cx="52" cy="91" r="13" fill={PAPER} stroke={INK} strokeWidth="3" />
            <path
              d="M44 94L48 86L56 84L60 90L56 98L48 99Z"
              fill="#b24a2a"
              stroke={PAPER}
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path
              d="M42 88A11 11 0 0 1 50 80"
              fill="none"
              stroke="#d3e1e6"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
          {/* leyenda y ranking */}
          <rect x="134" y="14" width="58" height="52" rx="6" fill={PAPER} stroke={LINE} />
          <rect x="140" y="20" width="26" height="3" rx="1.5" fill={INK} />
          {SCALE.map((c, i) => (
            <g key={c}>
              <rect x="140" y={28 + i * 7.6} width="10" height="6" rx="1.5" fill={c} />
              <rect
                x="154"
                y={29.5 + i * 7.6}
                width={30 - i * 3.5}
                height="3"
                rx="1.5"
                fill="#d8c9ac"
              />
            </g>
          ))}
          <rect x="134" y="74" width="58" height="32" rx="6" fill={PAPER} stroke={LINE} />
          {[
            [40, SCALE[4]],
            [32, SCALE[3]],
            [22, SCALE[2]],
          ].map(([w, c], i) => (
            <g key={i}>
              <rect x="140" y={80 + i * 8.4} width="6" height="5" rx="1.5" fill="#d8c9ac" />
              <rect
                x="150"
                y={80 + i * 8.4}
                width={w as number}
                height="5"
                rx="2.5"
                fill={c as string}
              />
            </g>
          ))}
        </svg>
      );

    case "predict": {
      // Segmentos del medidor (centro 72,80; radios 50 y 36).
      const P = [
        [22, 80],
        [31.55, 50.6],
        [56.55, 32.45],
        [87.45, 32.45],
        [112.45, 50.6],
        [122, 80],
      ];
      const Q = [
        [36, 80],
        [42.88, 58.83],
        [60.88, 45.76],
        [83.12, 45.76],
        [101.12, 58.83],
        [108, 80],
      ];
      const sliders = [
        { y: 34, k: 150, c: EXT },
        { y: 58, k: 172, c: HOG },
        { y: 82, k: 158, c: BIO },
      ];
      return (
        <svg {...common}>
          {fondo}
          <path d="M0 108H200V120H0Z" fill="#f1e4cc" />
          {/* medidor */}
          <path d="M16 82H128V90H16Z" fill="#e6d6ba" />
          {SCALE.map((c, i) => (
            <path
              key={c}
              d={`M${P[i]![0]!} ${P[i]![1]!}A50 50 0 0 1 ${P[i + 1]![0]!} ${P[i + 1]![1]!}L${Q[i + 1]![0]!} ${Q[i + 1]![1]!}A36 36 0 0 0 ${Q[i]![0]!} ${Q[i]![1]!}Z`}
              fill={c}
              stroke={CREAM}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          ))}
          <path
            d="M39.3 33.3A57 57 0 0 1 81.9 23.9"
            fill="none"
            stroke={INK}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <g className="na-aguja">
            <path d="M72 34L76.5 80H67.5Z" fill={INK} />
            <circle cx="72" cy="80" r="8" fill={INK} />
            <circle cx="72" cy="80" r="3" fill={CREAM} />
          </g>
          <rect x="32" y="94" width="80" height="14" rx="7" fill={PAPER} stroke={LINE} />
          <rect x="37" y="98" width="30" height="6" rx="3" fill="#d9732f" />
          <rect x="70" y="99" width="32" height="4" rx="2" fill="#d8c9ac" />
          {/* deslizadores */}
          <rect x="130" y="14" width="62" height="92" rx="6" fill={PAPER} stroke={LINE} />
          {sliders.map((s) => (
            <g key={s.y} className="na-slider" style={{ ["--k" as string]: s.k }}>
              <rect x="138" y={s.y - 10} width={14 + s.y / 8} height="3" rx="1.5" fill="#d8c9ac" />
              <rect x="138" y={s.y} width="46" height="5" rx="2.5" fill="#e6d6ba" />
              <rect x="138" y={s.y} width={s.k - 138} height="5" rx="2.5" fill={s.c[0]} />
              <g className="na-knob">
                <circle cx={s.k + 1.5} cy={s.y + 4.5} r="6.5" fill={s.c[1]} />
                <circle cx={s.k} cy={s.y + 2.5} r="6.5" fill={PAPER} stroke={INK} strokeWidth="1.6" />
              </g>
            </g>
          ))}
        </svg>
      );
    }

    case "compare": {
      const filas = [
        { w: 40, c: BIO },
        { w: 62, c: EXT },
        { w: 80, c: EXT },
        { w: 98, c: EXT },
      ];
      const pruebas = [
        { y: 12, nombre: "azar" },
        { y: 46, nombre: "pais" },
        { y: 80, nombre: "tiempo" },
      ];
      return (
        <svg {...common}>
          {fondo}
          <path d="M0 108H200V120H0Z" fill="#f1e4cc" />
          {/* barras por modelo, la mejor (menor error) con corona */}
          <rect x="8" y="10" width="112" height="98" rx="6" fill={PAPER} stroke={LINE} />
          <path d="M20 18V100" stroke={INK} strokeWidth="1.6" />
          {filas.map((f, i) => (
            <g key={i} className="na-fila">
              <path
                d={`M20 ${25 + i * 20.5}H${20 + f.w}V${37 + i * 20.5}H20Z`}
                fill={f.c[0]}
              />
              <path
                d={`M20 ${31 + i * 20.5}H${20 + f.w}V${37 + i * 20.5}H20Z`}
                fill={f.c[1]}
              />
            </g>
          ))}
          <g className="na-corona">
            <path
              d="M70 34L69 22L75 27L80 19L85 27L91 22L90 34Z"
              fill="#d9a441"
              stroke="#9d7524"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path d="M69 34H90V37H69Z" fill="#9d7524" />
            <circle cx="80" cy="19" r="1.8" fill="#d9a441" stroke="#9d7524" strokeWidth="0.8" />
          </g>
          {/* tres pruebas */}
          {pruebas.map((p, i) => (
            <g key={p.nombre}>
              <rect x="128" y={p.y} width="64" height="28" rx="6" fill={PAPER} stroke={LINE} />
              {i === 0 && (
                <g>
                  {[
                    [137, 22, 0],
                    [145, 28, 1],
                    [152, 21, 0],
                    [141, 32, 1],
                    [149, 35, 0],
                    [156, 30, 1],
                  ].map(([x, y, t], j) => (
                    <circle key={j} cx={x} cy={y} r="2.4" fill={t ? BIO[0] : EXT[0]} />
                  ))}
                </g>
              )}
              {i === 1 && (
                <g>
                  <rect x="135" y="56" width="8" height="8" rx="2" fill={EXT[0]} />
                  <rect x="146" y="56" width="8" height="8" rx="2" fill={EXT[0]} />
                  <rect x="135" y="67" width="8" height="8" rx="2" fill={EXT[0]} />
                  <rect
                    x="146"
                    y="67"
                    width="8"
                    height="8"
                    rx="2"
                    fill={CREAM}
                    stroke={HOG[0]}
                    strokeWidth="1.6"
                    strokeDasharray="2.4 1.6"
                  />
                </g>
              )}
              {i === 2 && (
                <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M134 104L140 98L146 101L152 92" stroke={EXT[0]} strokeWidth="2" />
                  <path d="M152 92L158 95" stroke={BIO[0]} strokeWidth="2" />
                  <path d="M152 88V106" stroke={INK} strokeWidth="1" strokeDasharray="2 2" />
                </g>
              )}
              <rect x="164" y={p.y + 7} width="20" height="4.5" rx="2.25" fill={EXT[0]} />
              <rect x="164" y={p.y + 16} width="13" height="4.5" rx="2.25" fill={BIO[0]} />
            </g>
          ))}
        </svg>
      );
    }

    case "explain": {
      return (
        <svg {...common}>
          {fondo}
          <path d="M0 108H200V120H0Z" fill="#f1e4cc" />
          <rect x="8" y="8" width="132" height="100" rx="6" fill={PAPER} stroke={LINE} />
          {/* valor base */}
          <path
            d="M14 70H134"
            stroke="#b9a98c"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          {/* conectores */}
          <g stroke="#b9a98c" strokeWidth="1">
            <path d="M32 70H37M53 48H58M74 34H79M95 50H100M116 26H121" />
          </g>
          {/* barras de la cascada */}
          <path d="M16 70H32V100H16Z" fill="#c9bda6" />
          <path d="M24 70H32V100H24Z" fill="#a99c82" />
          <Flecha x={37} from={70} to={48} c={HOG} />
          <Flecha x={58} from={48} to={34} c={SOC} />
          <Flecha x={79} from={34} to={50} c={EXT} />
          <Flecha x={100} from={50} to={26} c={BIO} />
          <path d="M121 26H137V100H121Z" fill="#7d2f1c" />
          <path d="M129 26H137V100H129Z" fill="#5c2113" />
          <path d="M12 100H138" stroke={INK} strokeWidth="1.6" />
          {/* barras divergentes */}
          <rect x="146" y="8" width="46" height="100" rx="6" fill={PAPER} stroke={LINE} />
          <path d="M169 14V102" stroke={INK} strokeWidth="1.4" />
          <Divergente axis={169} y={20} w={17} dir={1} c={HOG} />
          <Divergente axis={169} y={40} w={14} dir={-1} c={EXT} />
          <Divergente axis={169} y={60} w={9} dir={1} c={SOC} />
          <Divergente axis={169} y={80} w={14} dir={1} c={BIO} />
        </svg>
      );
    }

    default: {
      // Cuatro dimensiones del exposoma alrededor de una persona en su hogar.
      const cuarto =
        "M45.55 -6.4A46 46 0 0 0 6.4 -45.55L3.34 -23.77A24 24 0 0 1 23.77 -3.34Z";
      const borde =
        "M45.55 -6.4A46 46 0 0 0 6.4 -45.55L5.5 -39.5A40 40 0 0 1 39.6 -5.6Z";
      const dims = [
        { r: 0, c: EXT },
        { r: 90, c: HOG },
        { r: 180, c: SOC },
        { r: 270, c: BIO },
      ];
      return (
        <svg {...common}>
          {fondo}
          <path d="M0 108H200V120H0Z" fill="#f1e4cc" />
          <g transform="translate(100 58)">
            {dims.map((d) => (
              <g key={d.r} transform={`rotate(${d.r})`} >
                <path d={cuarto} fill={d.c[0]} />
                <path d={borde} fill={d.c[1]} />
              </g>
            ))}
            <circle r="17" fill={PAPER} stroke={INK} strokeWidth="2" />
            <path
              d="M-9 4L0 -6L9 4V10H-9Z"
              fill="#f1e4cc"
              stroke={INK}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="-1.5" r="2.6" fill={HOG[0]} />
            <path d="M-3.5 10V5.5A3.5 3.5 0 0 1 3.5 5.5V10Z" fill={HOG[0]} />
          </g>
          {[
            [40, 24],
            [160, 24],
            [40, 92],
            [160, 92],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3" fill={dims[i]!.c[0]} />
          ))}
        </svg>
      );
    }
  }
}
