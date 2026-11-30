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

// Valle andino ilustrado. Cada dimensión del exposoma es un grupo que se
// resalta y hacia el que viaja la cámara.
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
        "Valle andino con una fábrica, viviendas con humo de cocina, una ciudad y un centro de salud"
      }
    >
      <defs>
        <linearGradient id={id + "-sky"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7c987" />
          <stop offset=".55" stopColor="#fbe3b9" />
          <stop offset="1" stopColor="#fdf3df" />
        </linearGradient>
        <linearGradient id={id + "-far"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9eb3c6" />
          <stop offset="1" stopColor="#c7d2d8" />
        </linearGradient>
        <linearGradient id={id + "-mid"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fa68c" />
          <stop offset="1" stopColor="#a9c4a8" />
        </linearGradient>
      </defs>
      <rect width="640" height="520" fill={`url(#${id}-sky)`} />
      <circle
        className="sun-glow"
        cx="470"
        cy="150"
        r="96"
        fill="#f6a94a"
        opacity=".28"
      />
      <circle cx="470" cy="150" r="58" fill="#f4a145" />
      <path
        d="M0 300 L80 222 L150 280 L240 190 L330 285 L420 212 L520 290 L600 238 L640 268 V520 H0Z"
        fill={`url(#${id}-far)`}
      />
      <path
        d="M240 190 l-22 30 l16 -8 l8 14 l10 -12 l12 10z M420 212 l-20 26 l14 -6 l8 12 l10 -10 l12 8z"
        fill="#f4f0e8"
        opacity=".85"
      />
      <g className="dim dim2">
        <g fill="#6f8aa3">
          <rect x="478" y="268" width="26" height="78" />
          <rect x="506" y="250" width="30" height="96" />
          <rect x="538" y="276" width="24" height="70" />
          <rect x="564" y="258" width="34" height="88" />
          <rect x="600" y="284" width="30" height="62" />
        </g>
        <g fill="#f5e6c0" opacity=".9">
          <rect x="483" y="276" width="5" height="5" />
          <rect x="493" y="290" width="5" height="5" />
          <rect x="513" y="262" width="5" height="5" />
          <rect x="523" y="278" width="5" height="5" />
          <rect x="513" y="300" width="5" height="5" />
          <rect x="572" y="270" width="5" height="5" />
          <rect x="584" y="288" width="5" height="5" />
          <rect x="544" y="292" width="5" height="5" />
        </g>
      </g>
      <path
        d="M0 362 C80 312 160 332 240 346 C330 362 400 302 490 322 C560 336 600 332 640 322 V520 H0Z"
        fill={`url(#${id}-mid)`}
      />
      <g className="dim dim0">
        <rect x="62" y="306" width="62" height="26" fill="#8b5a43" />
        <rect x="62" y="302" width="62" height="6" fill="#6e4636" />
        <rect x="70" y="268" width="9" height="36" fill="#6e4636" />
        <rect x="92" y="278" width="9" height="26" fill="#6e4636" />
        <g fill="#fff" opacity="0">
          <circle className="smoke" cx="75" cy="262" r="9" />
          <circle className="smoke s2" cx="83" cy="248" r="11" />
          <circle className="smoke s3" cx="78" cy="236" r="12" />
          <circle className="smoke s2" cx="97" cy="270" r="8" />
          <circle className="smoke" cx="104" cy="256" r="10" />
        </g>
      </g>
      <path
        d="M0 432 C100 392 220 402 320 422 C420 442 520 402 640 412 V520 H0Z"
        fill="#5f9372"
      />
      <g className="dim dim1">
        <g transform="translate(372 404)">
          <rect y="14" width="40" height="26" fill="#f1dfbc" />
          <path d="M-5 16 L20 -6 L45 16Z" fill="#b9532b" />
          <rect x="16" y="24" width="9" height="16" fill="#8b5a43" />
          <rect x="30" y="0" width="7" height="12" fill="#8b5a43" />
          <g fill="#fff" opacity="0">
            <circle className="smoke" cx="33" cy="-4" r="5" />
            <circle className="smoke s2" cx="37" cy="-14" r="6" />
            <circle className="smoke s3" cx="34" cy="-22" r="7" />
          </g>
        </g>
        <g transform="translate(432 410)">
          <rect y="12" width="34" height="22" fill="#f6e8c8" />
          <path d="M-4 14 L17 -4 L38 14Z" fill="#c9622f" />
          <rect x="13" y="20" width="8" height="14" fill="#8b5a43" />
        </g>
        <g transform="translate(484 404)">
          <rect y="14" width="40" height="26" fill="#efd8b0" />
          <path d="M-5 16 L20 -6 L45 16Z" fill="#a8412a" />
          <rect x="16" y="24" width="9" height="16" fill="#8b5a43" />
          <rect x="4" y="22" width="8" height="8" fill="#9ec3d4" />
        </g>
      </g>
      <path
        d="M0 482 C120 452 260 472 360 492 C470 512 560 472 640 482 V520 H0Z"
        fill="#3f7556"
      />
      <path
        d="M262 520 C280 494 306 478 296 456 C290 442 312 432 340 428"
        stroke="#cfe6ee"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <g className="dim dim3">
        <g transform="translate(168 436)">
          <rect width="74" height="40" rx="3" fill="#fffaf0" />
          <rect width="74" height="7" fill="#4f8a63" />
          <rect x="30" y="16" width="14" height="24" fill="#cfe0d6" />
          <rect x="55" y="14" width="12" height="4" fill="#d9573f" />
          <rect x="59" y="10" width="4" height="12" fill="#d9573f" />
        </g>
      </g>
      <g fill="#2f6a4a">
        <circle cx="30" cy="462" r="15" />
        <circle cx="52" cy="470" r="12" />
        <circle cx="590" cy="470" r="16" />
        <circle cx="612" cy="478" r="11" />
      </g>
      <g fill="#5a3b2a">
        <rect x="28" y="470" width="4" height="12" />
        <rect x="588" y="478" width="4" height="12" />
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
      </g>
    </svg>
  );
}
