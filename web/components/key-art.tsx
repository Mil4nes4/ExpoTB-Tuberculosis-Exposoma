import type { CSSProperties, ReactNode } from "react";

// Color de cada idea clave (texto sobre crema con contraste AA) y su fondo.
const tones: readonly { text: string; tint: string; line: string }[] = [
  { text: "#8f3a1f", tint: "#f6e3cf", line: "#b24a2a" },
  { text: "#2b4f78", tint: "#e1e8ee", line: "#2f5f8f" },
  { text: "#8a4310", tint: "#f8e4c4", line: "#d9732f" },
  { text: "#4a5967", tint: "#e4e6e3", line: "#7a8a99" },
];

type Props = {
  tab: number;
  /** Cifras destacadas: valor ya formateado y su descripción. */
  figures: readonly (readonly [string, string])[];
};

function Lungs() {
  return (
    <g>
      <path
        d="M160 24 v34 M160 58 c-8 6 -14 10 -22 12 M160 58 c8 6 14 10 22 12"
        stroke="#b24a2a"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M134 40 c-16 2 -30 28 -34 54 c-2 14 8 18 22 14 c10 -3 18 -10 18 -22 z"
        fill="#e9a58a"
        stroke="#b24a2a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M186 40 c16 2 30 28 34 54 c2 14 -8 18 -22 14 c-10 -3 -18 -10 -18 -22 z"
        fill="#e9a58a"
        stroke="#b24a2a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <g stroke="#b24a2a" strokeWidth="1.6" strokeLinecap="round" opacity=".6">
        <path d="M124 62 q-6 14 -8 26 M130 72 q-2 12 -6 22" fill="none" />
        <path d="M196 62 q6 14 8 26 M190 72 q2 12 6 22" fill="none" />
      </g>
    </g>
  );
}

function Dots() {
  const dots: [number, number, number][] = [
    [40, 30, 5],
    [64, 78, 3.5],
    [88, 22, 3],
    [262, 26, 4.5],
    [284, 74, 3.5],
    [240, 100, 3],
    [58, 104, 4],
    [292, 100, 5],
    [20, 70, 3],
    [306, 40, 3],
  ];
  return (
    <g fill="#b24a2a" opacity=".45">
      {dots.map(([x, y, r]) => (
        <circle key={x + "-" + y} cx={x} cy={y} r={r} />
      ))}
    </g>
  );
}

function Gap() {
  const coin = (x: number, y: number) => (
    <g key={x + "-" + y}>
      <ellipse cx={x} cy={y} rx="11" ry="4" fill="#d9a441" stroke="#8a6416" />
    </g>
  );
  return (
    <g>
      {/* ingreso bajo: choza y pocas monedas */}
      <g transform="translate(34 66)">
        <rect y="14" width="46" height="26" fill="#e8cfa5" />
        <path d="M-6 16 L23 -6 L52 16z" fill="#b9532b" />
        <rect x="19" y="24" width="10" height="16" fill="#8b5a43" />
      </g>
      {coin(112, 100)}
      {coin(112, 94)}
      {/* ingreso alto: edificios y más monedas */}
      <g transform="translate(206 20)">
        <rect x="0" y="22" width="30" height="58" fill="#7f98ae" />
        <rect x="34" y="6" width="34" height="74" fill="#6f8aa0" />
        <rect x="72" y="32" width="26" height="48" fill="#8fa6b8" />
        <g fill="#f5e6c0">
          {[0, 1, 2, 3, 4].map((row) => (
            <g key={row}>
              <rect x="6" y={30 + row * 10} width="5" height="5" />
              <rect x="18" y={30 + row * 10} width="5" height="5" />
              <rect x="40" y={14 + row * 11} width="5" height="5" />
              <rect x="54" y={14 + row * 11} width="5" height="5" />
            </g>
          ))}
        </g>
      </g>
      {[0, 1, 2, 3, 4].map((n) => coin(166, 104 - n * 6))}
      {/* línea descendente */}
      <path
        d="M52 36 C110 24 160 44 192 70"
        stroke="#2f5f8f"
        strokeWidth="2.5"
        strokeDasharray="5 5"
        fill="none"
        strokeLinecap="round"
        opacity=".7"
      />
      <path
        d="M184 60 l12 12 l-16 2z"
        fill="#2f5f8f"
        opacity=".7"
        transform="rotate(8 190 68)"
      />
    </g>
  );
}

function Hearth() {
  return (
    <g>
      {/* cocina con leña */}
      <g transform="translate(36 40)">
        <rect y="22" width="70" height="46" fill="#e8cfa5" />
        <rect x="52" y="0" width="9" height="26" fill="#8b5a43" />
        <path d="M-6 24 L35 -8 L76 24z" fill="#b9532b" />
        <rect x="26" y="40" width="16" height="28" fill="#8b5a43" />
        <g fill="#8a8580" opacity=".6">
          <circle cx="57" cy="-8" r="6" />
          <circle cx="64" cy="-20" r="8" />
          <circle cx="58" cy="-34" r="10" />
        </g>
      </g>
      <path d="M118 100 c6 -12 10 -8 8 -22 c10 8 14 16 8 22z" fill="#d9732f" />
      <rect x="112" y="100" width="28" height="6" rx="3" fill="#6e4636" />
      {/* cocina limpia */}
      <g transform="translate(200 42)">
        <rect y="22" width="70" height="46" fill="#f6e8c8" />
        <path d="M-6 24 L35 -8 L76 24z" fill="#c9622f" />
        <rect x="14" y="36" width="18" height="16" fill="#cfe0d6" />
        <path d="M23 50 c-6 -5 -2 -9 0 -12 c1 3 6 5 0 12z" fill="#2f7fbf" />
        <rect x="44" y="40" width="14" height="28" rx="5" fill="#4f8a63" />
        <rect x="47" y="36" width="8" height="5" rx="2" fill="#3f7556" />
      </g>
      <path
        d="M154 24 v18 M148 36 l6 8 l6 -8"
        stroke="#8a4310"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".5"
      />
    </g>
  );
}

function Air() {
  return (
    <g>
      <rect y="70" width="320" height="50" fill="#b9c4cb" opacity=".6" />
      <g transform="translate(50 36)">
        <rect y="30" width="64" height="34" fill="#8b5a43" />
        <rect x="8" y="2" width="9" height="30" fill="#6e4636" />
        <rect x="34" y="12" width="9" height="20" fill="#6e4636" />
        <g fill="#8a8580" opacity=".55">
          <circle cx="12" cy="-6" r="7" />
          <circle cx="22" cy="-18" r="9" />
          <circle cx="40" cy="-1" r="6" />
          <circle cx="50" cy="-12" r="8" />
        </g>
      </g>
      <g stroke="#7a8a99" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M150 52 q30 -10 60 0 q16 4 26 -4" />
        <path d="M170 72 q30 -10 56 0 q18 5 34 -4" />
        <path d="M150 92 q26 -8 52 0" />
      </g>
      <g fill="#6f625a" opacity=".5">
        <circle cx="132" cy="44" r="2.5" />
        <circle cx="158" cy="64" r="2" />
        <circle cx="196" cy="86" r="3" />
        <circle cx="236" cy="62" r="2.5" />
        <circle cx="270" cy="82" r="2" />
        <circle cx="288" cy="50" r="3" />
        <circle cx="120" cy="84" r="2" />
      </g>
    </g>
  );
}

const scenes: readonly (() => ReactNode)[] = [
  () => (
    <>
      <Dots />
      <Lungs />
    </>
  ),
  () => <Gap />,
  () => <Hearth />,
  () => <Air />,
];

// Cifra grande y escena decorativa que acompañan a cada idea clave.
export function KeyArt({ tab, figures }: Props) {
  const tone = tones[tab] ?? tones[0]!;
  const Scene = scenes[tab] ?? scenes[0]!;
  return (
    <div
      className="ki-feature"
      style={
        {
          "--ki-text": tone.text,
          "--ki-tint": tone.tint,
          "--ki-line": tone.line,
        } as CSSProperties
      }
    >
      <div className="ki-figures">
        {figures.map(([value, label]) => (
          <p key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </p>
        ))}
      </div>
      <svg
        className="ki-art"
        viewBox="0 0 320 120"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
        focusable="false"
      >
        <Scene />
      </svg>
    </div>
  );
}
