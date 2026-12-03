// Cálculos compartidos por el panel del Explorador y el globo (sin three.js).
import { valor, type Dataset, type Pais } from "./datos";
import { colorInc, CORTES_INC, ESC_INC, VARS, type Clave } from "./meta";

export type VarExp = Clave | "inc";
export const varMeta = (k: VarExp) => (k === "inc" ? { label: "Incidencia", largo: "Incidencia de TB (casos por 100 000 hab.)", u: "casos por 100 000" } : VARS[k]);

const hex2rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const; };
const rgb2hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
export function mezclar(a: string, b: string, t: number) { const x = hex2rgb(a), y = hex2rgb(b); return rgb2hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
function aclarar(h: string, l: number) { return mezclar(h, "#ffffff", l); }

export type Escala = { col: (v: number) => string; cortes: number[]; cols: string[] };
/** Incidencia: 5 clases de la OMS. Indicadores: quintiles del año, en el color de su dimensión. */
export function escala(D: Dataset, k: VarExp, yi: number, colorDim: string): Escala {
  if (k === "inc") return { col: colorInc, cortes: CORTES_INC, cols: ESC_INC };
  const vs = D.paises.map((p) => valor(D, p, k, yi)).filter((v): v is number => v != null).sort((a, b) => a - b);
  const q = (f: number) => vs[Math.min(vs.length - 1, Math.floor(f * (vs.length - 1)))] ?? 0;
  const cortes = [q(0.2), q(0.4), q(0.6), q(0.8)], tope = aclarar(colorDim, 0.12);
  const cols = [0, 1, 2, 3, 4].map((j) => mezclar("#3b4952", tope, 0.12 + j * 0.22));
  return { col: (v) => { let j = 0; while (j < 4 && v >= cortes[j]!) j++; return cols[j]!; }, cortes, cols };
}
export const SIN_DATO = "#39434b";
export const CMP_COL = ["#f2ede4", "#7ab3c9", "#e08a4a", "#9fd39b", "#d9a3e0"];
export const RK_N = 15;

export function listaRanking(D: Dataset, k: VarExp, yi: number, grupo: string, orden: "mayor" | "menor") {
  const l = D.paises.filter((p) => grupo === "todos" || p.g === grupo).map((p) => ({ p, v: valor(D, p, k, yi) })).filter((x): x is { p: Pais; v: number } => x.v != null);
  l.sort((a, b) => (orden === "mayor" ? b.v - a.v : a.v - b.v));
  return l;
}
export function listaSerie(D: Dataset, pais: string, comp: string[]) {
  return [pais, ...comp.filter((x) => x !== pais)].slice(0, 5).map((i) => D.porIso[i]).filter((p): p is Pais => !!p);
}
/** Percentil del valor del país entre todos los países, en el último año con dato. */
export function percentil(D: Dataset, k: Clave, p: Pais): number | null {
  const YI = D.anios.length - 1, x = valor(D, p, k, YI);
  if (x == null) return null;
  const vs = D.paises.map((q) => valor(D, q, k, YI)).filter((v): v is number => v != null);
  return vs.filter((v) => v <= x).length / vs.length;
}
