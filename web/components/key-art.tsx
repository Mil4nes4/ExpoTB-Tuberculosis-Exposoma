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

const defs = (
  <defs>
    <pattern id="ka-teja" width="6" height="4.5" patternUnits="userSpaceOnUse">
      <path d="M0 4.2 H6 M3 0 V4.2" stroke="#000" strokeWidth=".7" opacity=".22" />
    </pattern>
    <pattern id="ka-calam" width="4" height="8" patternUnits="userSpaceOnUse">
      <rect width="2" height="8" fill="#fff" opacity=".3" />
      <rect x="2" width="2" height="8" fill="#000" opacity=".15" />
    </pattern>
  </defs>
);

function Lungs() {
  return (
    <g>
      <ellipse cx="160" cy="112" rx="64" ry="4" fill="#000" opacity=".1" />
      <path
        d="M160 18 v40 M160 58 c-8 6 -14 10 -22 12 M160 58 c8 6 14 10 22 12"
        stroke="#b24a2a"
        strokeWidth="4.5"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M156 18 v40" stroke="#fff" strokeWidth="1" opacity=".35" strokeLinecap="round" />
      <path
        d="M134 38 c-18 2 -34 30 -38 58 c-2 15 9 19 24 15 c11 -3 20 -11 20 -24 z"
        fill="#ec9f84"
        stroke="#b24a2a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M186 38 c18 2 34 30 38 58 c2 15 -9 19 -24 15 c-11 -3 -20 -11 -20 -24 z"
        fill="#ec9f84"
        stroke="#b24a2a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <g stroke="#b24a2a" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".55">
        <path d="M130 62 q-8 12 -10 28 M124 54 q-10 10 -14 24 M130 78 q-4 8 -4 18 M120 90 l-8 4" />
        <path d="M190 62 q8 12 10 28 M196 54 q10 10 14 24 M190 78 q4 8 4 18 M200 90 l8 4" />
      </g>
      <path d="M96 96 c-2 15 9 19 24 15 c11 -3 20 -11 20 -24 c-8 12 -20 16 -30 12 c-6 -2 -10 -2 -14 -3z" fill="#c9735a" opacity=".55" />
      <path d="M224 96 c2 15 -9 19 -24 15 c-11 -3 -20 -11 -20 -24 c8 12 20 16 30 12 c6 -2 10 -2 14 -3z" fill="#c9735a" opacity=".55" />
      <path d="M112 54 c4 -8 10 -13 16 -14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".4" fill="none" />
      <path d="M208 54 c-4 -8 -10 -13 -16 -14" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".25" fill="none" />
    </g>
  );
}

function Dots() {
  // Partículas de distinto tamaño, algunas con halo.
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
    [104, 50, 2.5],
    [226, 48, 2.5],
    [76, 56, 2],
    [250, 84, 2],
    [118, 20, 2],
  ];
  return (
    <g fill="#b24a2a">
      {dots.map(([x, y, r]) => (
        <g key={x + "-" + y}>
          {r > 3.4 && <circle cx={x} cy={y} r={r * 2} opacity=".1" />}
          <circle cx={x} cy={y} r={r} opacity=".5" />
        </g>
      ))}
      <path d="M92 40 q14 4 28 14 M232 40 q-14 4 -28 14" stroke="#b24a2a" strokeWidth="1" strokeDasharray="2 4" fill="none" opacity=".4" />
    </g>
  );
}

function Coin({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y + 2} rx="11" ry="4" fill="#8a6416" />
      <ellipse cx={x} cy={y} rx="11" ry="4" fill="#d9a441" stroke="#8a6416" />
      <ellipse cx={x} cy={y - 0.5} rx="7" ry="2" fill="#f1c34f" opacity=".7" />
    </g>
  );
}

function Gap() {
  return (
    <g>
      <rect y="104" width="320" height="16" fill="#000" opacity=".05" />
      {/* ingreso bajo: choza y pocas monedas */}
      <g transform="translate(30 60)">
        <ellipse cx="26" cy="42" rx="34" ry="3" fill="#000" opacity=".15" />
        <rect y="14" width="46" height="28" fill="#e8cfa5" stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
        <rect x="38" y="14" width="8" height="28" fill="#000" opacity=".1" />
        <path d="M-6 16 L23 -6 L52 16z" fill="#b9532b" stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
        <path d="M-6 16 L23 -6 L52 16z" fill="url(#ka-teja)" />
        <rect x="19" y="26" width="10" height="16" fill="#8b5a43" />
        <rect x="5" y="22" width="8" height="8" fill="#9ec3d4" />
      </g>
      <Coin x={116} y={100} />
      <Coin x={116} y={94} />
      {/* ingreso alto: edificios y más monedas */}
      <g transform="translate(206 16)">
        <ellipse cx="50" cy="88" rx="56" ry="3" fill="#000" opacity=".15" />
        <rect x="0" y="22" width="30" height="66" fill="#7f98ae" stroke="#3b4a58" strokeWidth=".8" />
        <rect x="34" y="6" width="34" height="82" fill="#6f8aa0" stroke="#3b4a58" strokeWidth=".8" />
        <rect x="72" y="32" width="26" height="56" fill="#8fa6b8" stroke="#3b4a58" strokeWidth=".8" />
        <rect x="34" y="6" width="2" height="82" fill="#fff" opacity=".25" />
        <rect x="64" y="6" width="4" height="82" fill="#000" opacity=".14" />
        <path d="M51 6 v-8" stroke="#5a6772" strokeWidth="1.5" />
        <circle cx="51" cy="-2" r="1.6" fill="#d9573f" />
        <g fill="#f5e6c0">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <g key={row}>
              <rect x="6" y={30 + row * 10} width="5" height="5" opacity={row % 3 === 1 ? 0.4 : 0.95} />
              <rect x="18" y={30 + row * 10} width="5" height="5" opacity={row % 2 ? 0.95 : 0.45} />
              <rect x="40" y={14 + row * 11} width="5" height="5" opacity={row % 2 ? 0.45 : 0.95} />
              <rect x="54" y={14 + row * 11} width="5" height="5" opacity={row % 3 === 0 ? 0.4 : 0.95} />
              <rect x="78" y={40 + row * 8} width="4" height="4" opacity={row % 2 ? 0.95 : 0.5} />
              <rect x="88" y={40 + row * 8} width="4" height="4" opacity={row % 3 === 1 ? 0.45 : 0.95} />
            </g>
          ))}
        </g>
      </g>
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <Coin key={n} x={170} y={104 - n * 6} />
      ))}
      <g opacity=".75">
        <path
          d="M52 38 C110 22 160 42 196 70"
          stroke="#2f5f8f"
          strokeWidth="2.5"
          strokeDasharray="5 5"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M184 60 l12 12 l-16 2z" fill="#2f5f8f" transform="rotate(8 190 68)" />
      </g>
    </g>
  );
}

function Hearth() {
  return (
    <g>
      <rect y="104" width="320" height="16" fill="#000" opacity=".05" />
      {/* cocina con leña */}
      <g transform="translate(30 38)">
        <ellipse cx="38" cy="68" rx="48" ry="3.5" fill="#000" opacity=".15" />
        <rect y="22" width="70" height="46" fill="#e8cfa5" stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
        <rect x="62" y="22" width="8" height="46" fill="#000" opacity=".1" />
        <rect x="52" y="0" width="9" height="26" fill="#8b5a43" />
        <rect x="50" y="-2" width="13" height="3" fill="#6e4636" />
        <path d="M-6 24 L35 -8 L76 24z" fill="#b9532b" stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
        <path d="M-6 24 L35 -8 L76 24z" fill="url(#ka-teja)" />
        <path d="M35 -8 L76 24 L40 24z" fill="#000" opacity=".16" />
        <rect x="26" y="40" width="16" height="28" fill="#4a3027" />
        <rect x="26" y="40" width="16" height="28" fill="#e8622a" opacity=".2" />
        <rect x="8" y="36" width="12" height="10" fill="#b8a58e" />
        <path d="M14 36 v10 M8 41 h12" stroke="#fffaf0" strokeWidth="1" />
        <path
          d="M56 -4 c-5 -9 8 -14 3 -24 c-5 -10 9 -15 4 -28"
          stroke="#8a8580"
          strokeWidth="9"
          strokeLinecap="round"
          fill="none"
          opacity=".25"
        />
        <g fill="#8a8580" opacity=".55">
          <circle cx="57" cy="-8" r="6" />
          <circle cx="64" cy="-20" r="8" />
          <circle cx="58" cy="-34" r="10" />
        </g>
      </g>
      <g>
        <path d="M118 100 c6 -12 10 -8 8 -22 c10 8 14 16 8 22z" fill="#d9732f" />
        <path d="M122 100 c2 -6 5 -5 4 -11 c5 4 7 8 4 11z" fill="#f6c453" />
        <rect x="110" y="100" width="30" height="6" rx="3" fill="#6e4636" />
        <rect x="112" y="97" width="26" height="4" rx="2" fill="#8b5a43" />
        <ellipse cx="116" cy="108" rx="5" ry="3" fill="#8a8580" />
        <ellipse cx="134" cy="108" rx="5" ry="3" fill="#9a958f" />
      </g>
      {/* cocina limpia */}
      <g transform="translate(200 40)">
        <ellipse cx="38" cy="68" rx="48" ry="3.5" fill="#000" opacity=".15" />
        <rect y="22" width="70" height="46" fill="#f6e8c8" stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
        <rect x="62" y="22" width="8" height="46" fill="#000" opacity=".08" />
        <path d="M-6 24 L35 -8 L76 24z" fill="#8e9aa4" stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
        <path d="M-6 24 L35 -8 L76 24z" fill="url(#ka-calam)" />
        <path d="M35 -8 L76 24 L40 24z" fill="#000" opacity=".14" />
        <rect x="14" y="36" width="18" height="16" fill="#cfe0d6" />
        <rect x="14" y="36" width="18" height="6" fill="#fff" opacity=".3" />
        <path d="M23 36 v16 M14 44 h18" stroke="#fffaf0" strokeWidth="1" />
        <path d="M23 50 c-6 -5 -2 -9 0 -12 c1 3 6 5 0 12z" fill="#2f7fbf" />
        <path d="M24 49 c-3 -3 -1 -5 0 -7 c1 2 3 3 0 7z" fill="#9ed0f0" />
        <rect x="44" y="40" width="14" height="28" rx="5" fill="#4f8a63" />
        <rect x="44" y="40" width="5" height="28" rx="2.5" fill="#fff" opacity=".22" />
        <rect x="47" y="36" width="8" height="5" rx="2" fill="#3f7556" />
        <path d="M-9 68 h6 v-6 h-6z" fill="#b24a2a" />
        <circle cx="-6" cy="58" r="3" fill="#e6788a" />
        <path d="M-6 62 v-4" stroke="#2f6a4a" strokeWidth="1" />
      </g>
      <path
        d="M154 22 v18 M148 34 l6 8 l6 -8"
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
      <path d="M0 76 L40 58 L80 74 L130 44 L180 72 L226 50 L280 76 L320 62 V120 H0z" fill="#9fb2c4" opacity=".55" />
      <path d="M0 74 Q40 66 90 72 T200 70 T320 74 V120 H0Z" fill="#b79c7c" opacity=".3" />
      <rect y="100" width="320" height="20" fill="#6f8a73" opacity=".5" />
      <g transform="translate(46 34)">
        <ellipse cx="36" cy="62" rx="52" ry="3.5" fill="#000" opacity=".18" />
        <rect y="30" width="64" height="32" fill="#8b5a43" stroke="#4a2f22" strokeWidth=".9" strokeLinejoin="round" />
        <path d="M0 30 V20 L16 28 V20 L32 28 V20 L48 28 V20 L64 26 V30z" fill="#6e4636" />
        <rect x="8" y="2" width="9" height="30" fill="#6e4636" />
        <rect x="8" y="12" width="9" height="4" fill="#e9dcc0" />
        <rect x="34" y="12" width="9" height="20" fill="#6e4636" />
        <rect x="34" y="18" width="9" height="3" fill="#e9dcc0" />
        <g fill="#f5e6c0" opacity=".9">
          <rect x="6" y="42" width="7" height="5" />
          <rect x="20" y="42" width="7" height="5" />
          <rect x="34" y="42" width="7" height="5" />
        </g>
        <path
          d="M12 0 c-8 -10 8 -16 2 -26 M40 10 c-6 -8 6 -14 2 -22"
          stroke="#8a8580"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
          opacity=".22"
        />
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
      <g stroke="#fff" strokeWidth="1" strokeLinecap="round" fill="none" opacity=".5">
        <path d="M156 50 q26 -8 50 -1 M176 70 q26 -8 46 -1" />
      </g>
      <g fill="#6f625a" opacity=".5">
        <circle cx="132" cy="44" r="2.5" />
        <circle cx="158" cy="64" r="2" />
        <circle cx="196" cy="86" r="3" />
        <circle cx="236" cy="62" r="2.5" />
        <circle cx="270" cy="82" r="2" />
        <circle cx="288" cy="50" r="3" />
        <circle cx="120" cy="84" r="2" />
        <circle cx="210" cy="30" r="2" />
        <circle cx="250" cy="100" r="2.5" />
      </g>
      <g transform="translate(236 100)">
        <rect y="-9" width="20" height="10" fill="#c9622f" />
        <rect x="20" y="-6" width="9" height="7" fill="#e7d3a8" />
        <circle cx="5" cy="2" r="2.6" fill="#2b2520" />
        <circle cx="24" cy="2" r="2.6" fill="#2b2520" />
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
        {defs}
        <Scene />
      </svg>
    </div>
  );
}
