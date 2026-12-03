"use client";
/* Figuras de puntos: pulmones anatómicos, íconos del exposoma y formaciones de cada página. */
/* eslint-disable react/display-name -- m.HIT no es un componente */
import { clamp, COL_TIPO, DIMCOL, fmt, fmtV, lerp, MK, MODELOS, TIPO, VARS, type Clave } from "@/lib/meta";
import type { Metricas } from "@/lib/datos";
import { FN, N, type Destino, type Motor, type Zona } from "./motor";
const f = (n: number) => Math.round(n * FN);

const NS = "http://www.w3.org/2000/svg";
let svgTmp: SVGSVGElement | null = null;
function svg() {
  if (!svgTmp) {
    svgTmp = document.createElementNS(NS, "svg");
    svgTmp.setAttribute("width", "0"); svgTmp.setAttribute("height", "0");
    svgTmp.style.position = "absolute"; svgTmp.style.left = "-9999px";
    svgTmp.setAttribute("aria-hidden", "true");
    document.body.appendChild(svgTmp);
  }
  return svgTmp;
}
/** Puntos alrededor de un trazo, no sobre él: posición al azar a lo largo, desvío perpendicular
 *  (triangular, con `sesgo` hacia un lado) y una distancia mínima entre puntos (disco de Poisson). */
function nubeTrazo(d: string, n: number, amp: number, rmin: number, az: () => number, sesgo = 0, lado?: (x: number, y: number) => boolean): [number, number][] {
  const el = document.createElementNS(NS, "path"); el.setAttribute("d", d); svg().appendChild(el);
  const L = el.getTotalLength(), out: [number, number][] = [], celda = rmin, grid = new Map<string, [number, number][]>();
  const clave = (x: number, y: number) => Math.floor(x / celda) + "," + Math.floor(y / celda);
  const libre = (x: number, y: number) => { const gx = Math.floor(x / celda), gy = Math.floor(y / celda);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grid.get(gx + a + "," + (gy + b)) ?? []) if ((q[0] - x) ** 2 + (q[1] - y) ** 2 < rmin * rmin) return false;
    return true; };
  for (let intento = 0; out.length < n && intento < n * 12; intento++) {
    const t = az() * L, a = el.getPointAtLength(t), b = el.getPointAtLength(Math.min(L, t + 0.8)), c = el.getPointAtLength(Math.max(0, t - 0.8));
    let nx = -(b.y - c.y), ny = b.x - c.x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    // la normal apunta hacia el lado indicado (p. ej., el interior del lóbulo)
    if (lado && !lado(a.x + nx * 3, a.y + ny * 3)) { nx = -nx; ny = -ny; }
    const o = (az() + az() - 1) * amp + sesgo * amp, x = a.x + nx * o, y = a.y + ny * o;
    if (!libre(x, y)) continue;
    out.push([x, y]); const k = clave(x, y); if (!grid.has(k)) grid.set(k, []); grid.get(k)!.push([x, y]);
  }
  el.remove(); return out;
}
const largo = (d: string) => { const el = document.createElementNS(NS, "path"); el.setAttribute("d", d); svg().appendChild(el); const L = el.getTotalLength(); el.remove(); return L; };
let semF = 17;
const azF = () => (semF = (semF * 48271) % 2147483647) / 2147483647;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// ---------------- pulmones anatómicos ----------------
type PuntoP = { x: number; y: number; tipo: string; z: number };
let PUL: PuntoP[] | null = null;
function puntosPulmon(n: number): PuntoP[] {
  const LD = "M262 130 C250 100 228 84 206 92 C172 104 150 150 134 200 C112 268 96 350 88 430 C82 488 84 530 104 548 C128 566 170 542 206 530 C232 522 256 526 272 536 C282 500 281 454 275 410 C269 372 262 344 270 318 C278 292 280 268 276 240 C272 200 270 160 262 130 Z";
  const LI = "M338 130 C350 100 372 84 394 92 C428 104 450 150 466 200 C488 268 504 350 512 430 C518 488 516 530 496 548 C472 566 436 550 408 540 C388 533 372 521 361 502 C353 487 346 472 334 463 C322 452 326 420 330 396 C334 368 336 344 328 318 C320 292 320 268 324 240 C328 200 330 160 338 130 Z";
  const FIS = ["M270 252 C232 300 172 380 104 504", "M207 342 C172 338 134 342 99 352", "M330 238 C370 292 430 380 496 494"];
  const pD = new Path2D(LD), pI = new Path2D(LI);
  const oc = document.createElement("canvas").getContext("2d")!;
  const dentro = (x: number, y: number) => oc.isPointInPath(pD, x, y) || oc.isPointInPath(pI, x, y);
  const ramas: { x: number; y: number; x2: number; y2: number; w: number }[] = [];
  function rama(x: number, y: number, ang: number, L: number, w: number, prof: number) {
    if (prof > 7 || L < 6) return;
    const x2 = x + Math.cos(ang) * L, y2 = y + Math.sin(ang) * L;
    if (!dentro(x2, y2) && prof > 1) return;
    ramas.push({ x, y, x2, y2, w });
    const ab = 0.42 + azF() * 0.25;
    rama(x2, y2, ang - ab, L * (0.7 + azF() * 0.12), w * 0.72, prof + 1);
    rama(x2, y2, ang + ab * (0.8 + azF() * 0.4), L * (0.66 + azF() * 0.12), w * 0.72, prof + 1);
  }
  const bD = [258, 292] as const, bI = [340, 302] as const;
  rama(bD[0], bD[1], Math.PI * 0.62, 46, 6, 1); rama(bD[0], bD[1], Math.PI * 0.95, 34, 5, 2); rama(bD[0], bD[1], Math.PI * 1.25, 40, 5, 2);
  rama(bI[0], bI[1], Math.PI * 0.4, 48, 6, 1); rama(bI[0], bI[1], Math.PI * 0.08, 34, 5, 2); rama(bI[0], bI[1], -Math.PI * 0.3, 40, 5, 2);
  const out: PuntoP[] = [];
  const add = (x: number, y: number, tipo: string) => out.push({ x, y, tipo, z: 0 });
  // contornos como nube de puntos (no como línea): algo menos densos, con desvío hacia dentro del lóbulo
  const rp = Math.sqrt(4200 / n), nC = Math.round(n * 0.145);
  for (const C of [LD, LI]) nubeTrazo(C, nC / 2, 3.2, 2.1 * rp, azF, 0.55, dentro).forEach(([x, y]) => add(x, y, "borde"));
  const nC2 = Math.round(n * 0.045);
  for (const C of [LD, LI]) nubeTrazo(C, nC2 / 2, 2.4, 2.6 * rp, azF, 0, dentro).forEach(([x, y]) => { const cx = x < 300 ? 180 : 420, cy = 340, k = 0.965; add(cx + (x - cx) * k, cy + (y - cy) * k, "borde2"); });
  const nF = Math.round(n * 0.05), Ls = FIS.map(largo), Lt = Ls.reduce((a, b) => a + b, 0);
  FIS.forEach((d, j) => nubeTrazo(d, Math.round((nF * Ls[j]!) / Lt), 2.4, 2.4 * rp, azF).forEach(([x, y]) => add(x, y, "cisura")));
  const nT = Math.round(n * 0.075);
  const tubo = ["M288 26 L288 230", "M312 26 L312 230", `M288 230 L${bD[0] - 6} ${bD[1] - 10}`, `M300 246 L${bD[0] + 6} ${bD[1] + 6}`, `M312 230 L${bI[0] + 6} ${bI[1] - 12}`, `M300 246 L${bI[0] - 6} ${bI[1] + 6}`];
  for (let y = 40; y < 226; y += 13) tubo.push(`M288 ${y} Q300 ${y + 5} 312 ${y}`);
  const Lsum = tubo.map(largo), Ltot = Lsum.reduce((a, b) => a + b, 0);
  tubo.forEach((d, j) => nubeTrazo(d, Math.max(2, Math.round((nT * Lsum[j]!) / Ltot)), 1.7, 2 * rp, azF).forEach(([x, y]) => add(x, y, "traquea")));
  const nB = Math.round(n * 0.2), Lb = ramas.map((r) => Math.hypot(r.x2 - r.x, r.y2 - r.y) * (0.6 + r.w / 6)), Lbt = Lb.reduce((a, b) => a + b, 0);
  ramas.forEach((r, j) => {
    const m = Math.max(1, Math.round((nB * Lb[j]!) / Lbt));
    for (let q = 0; q < m; q++) {
      const t = azF(), off = (azF() + azF() - 1) * Math.max(r.w * 0.75, 2.6), nx = -(r.y2 - r.y), ny = r.x2 - r.x, nl = Math.hypot(nx, ny) || 1;
      add(lerp(r.x, r.x2, t) + (nx / nl) * off, lerp(r.y, r.y2, t) + (ny / nl) * off, "bronquio");
    }
  });
  const borde = out.filter((o) => o.tipo === "borde");
  const grid = new Map<string, PuntoP[]>(); const key = (x: number, y: number) => ((x / 20) | 0) + "," + ((y / 20) | 0);
  borde.forEach((b) => { const k = key(b.x, b.y); if (!grid.has(k)) grid.set(k, []); grid.get(k)!.push(b); });
  const distBorde = (x: number, y: number) => { let m = 1e9; const gx = (x / 20) | 0, gy = (y / 20) | 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const l = grid.get(gx + a + "," + (gy + b)); if (l) for (const q of l) m = Math.min(m, Math.hypot(q.x - x, q.y - y)); } return m; };
  let intentos = 0;
  while (out.length < n && intentos < 200000) {
    intentos++; const x = 80 + azF() * 440, y = 85 + azF() * 470;
    if (!dentro(x, y)) continue;
    const d = distBorde(x, y), pr = 0.22 + 0.78 * Math.exp(-d / 16);
    if (azF() < pr) add(x, y, "interior");
  }
  const ZMAX = 92;
  for (const o of out) {
    if (o.tipo === "traquea") { const dx = clamp(o.x - 300, -12, 12), h = Math.sqrt(Math.max(0, 144 - dx * dx)); o.z = (azF() < 0.5 ? 1 : -1) * h + 10; continue; }
    const d = o.tipo === "borde" ? 0 : distBorde(o.x, o.y), T = ZMAX * Math.sqrt(Math.min(1, d / 70)) * (o.y > 470 ? 0.8 : 1);
    if (o.tipo === "borde") o.z = (azF() - 0.5) * 14;
    else if (o.tipo === "borde2") o.z = (azF() < 0.5 ? 1 : -1) * Math.max(8, T * 0.9);
    else if (o.tipo === "cisura") o.z = T * 0.92;
    else if (o.tipo === "bronquio") o.z = 10 + (azF() - 0.5) * T * 0.35;
    else o.z = azF() < 0.62 ? (azF() < 0.5 ? 1 : -1) * T * (0.9 + azF() * 0.1) : (azF() * 2 - 1) * T * 0.85;
  }
  return out;
}
export function fPulmon(m: Motor, z: Zona): Destino[] {
  if (!PUL) PUL = puntosPulmon(N - 60);
  const c = { x: 70, y: 20, w: 460, h: 560 }, s = Math.min(z.w / c.w, z.h / c.h) * 0.96, ox = z.x + (z.w - c.w * s) / 2 - c.x * s, oy = z.y + (z.h - c.h * s) / 2 - c.y * s;
  const R = m.rep(), pts = PUL;
  const COL: Record<string, string> = { borde: "#d9d4c8", borde2: "#b4bbc0", cisura: "#9aa4aa", traquea: "#e6e1d6", bronquio: "#cfa98c", interior: "#8a97a0" };
  R.tomar(pts.length, (j, _i, p) => { const q = pts[j]!; const caso = q.tipo === "interior" && p.rnd < 0.07;
    return { x: ox + q.x * s, y: oy + q.y * s, z: q.z * s, c: caso ? "#e08a4a" : COL[q.tipo], r: 1.45, a: q.tipo === "interior" ? 0.7 : 0.95 }; });
  m.resp = { x: ox + 300 * s, y: oy + 330 * s, k: 0.035 };
  m.vol = { cx: ox + 300 * s, cy: oy + 320 * s, F: 900 * s, zmax: 80 * s, ang: -0.22, amp: 0.38, cb: Math.cos(0.1), sb: Math.sin(0.1) };
  return R.fin();
}

// ---------------- íconos dibujados con puntos ----------------
type Dib = (c: CanvasRenderingContext2D) => void;
const DIBUJO: Record<string, Dib> = {
  fabrica(c) { c.beginPath(); c.moveTo(8, 108); c.lineTo(8, 62); c.lineTo(30, 48); c.lineTo(30, 62); c.lineTo(52, 48); c.lineTo(52, 62); c.lineTo(74, 48); c.lineTo(74, 62); c.lineTo(80, 62); c.lineTo(80, 24); c.lineTo(96, 24); c.lineTo(96, 108); c.closePath(); c.fill();
    c.beginPath(); c.arc(92, 14, 8, 0, 7); c.arc(106, 8, 6, 0, 7); c.fill();
    c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 3; i++) c.fillRect(16 + i * 22, 78, 12, 12); c.fillRect(82, 84, 10, 24); c.globalCompositeOperation = "source-over"; },
  particulas(c) { c.beginPath(); c.arc(42, 40, 20, 0, 7); c.arc(64, 30, 24, 0, 7); c.arc(86, 42, 18, 0, 7); c.fill(); c.fillRect(42, 40, 44, 20);
    [[22, 78], [40, 72], [58, 82], [76, 74], [94, 84], [30, 96], [50, 100], [70, 94], [88, 104], [104, 70], [16, 106], [62, 112]].forEach(([x, y]) => { c.beginPath(); c.arc(x!, y!, 4.2, 0, 7); c.fill(); }); },
  casa(c) { c.beginPath(); c.moveTo(12, 60); c.lineTo(60, 18); c.lineTo(108, 60); c.lineTo(96, 60); c.lineTo(96, 108); c.lineTo(24, 108); c.lineTo(24, 60); c.closePath(); c.fill();
    c.globalCompositeOperation = "destination-out"; c.fillRect(50, 72, 20, 36); c.fillRect(32, 70, 12, 12); c.fillRect(76, 70, 12, 12); c.globalCompositeOperation = "source-over"; },
  llama(c) { c.beginPath(); c.moveTo(60, 8); c.bezierCurveTo(78, 34, 92, 52, 88, 76); c.bezierCurveTo(85, 96, 72, 104, 60, 104); c.bezierCurveTo(48, 104, 34, 96, 32, 78); c.bezierCurveTo(30, 60, 46, 48, 50, 30); c.bezierCurveTo(54, 46, 62, 50, 64, 58); c.bezierCurveTo(68, 42, 64, 26, 60, 8); c.fill();
    c.globalCompositeOperation = "destination-out"; c.beginPath(); c.moveTo(60, 60); c.bezierCurveTo(70, 74, 72, 84, 68, 92); c.bezierCurveTo(64, 98, 56, 98, 52, 92); c.bezierCurveTo(48, 84, 54, 74, 60, 60); c.fill(); c.globalCompositeOperation = "source-over"; c.fillRect(20, 108, 80, 6); },
  inodoro(c) { c.fillRect(30, 10, 44, 30); c.beginPath(); c.ellipse(56, 58, 38, 13, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(22, 58); c.bezierCurveTo(26, 84, 44, 90, 48, 94); c.lineTo(44, 110); c.lineTo(72, 110); c.lineTo(68, 94); c.bezierCurveTo(76, 88, 90, 80, 92, 58); c.fill(); c.fillRect(48, 40, 16, 8); },
  gota(c) { c.beginPath(); c.moveTo(60, 8); c.bezierCurveTo(76, 38, 94, 56, 94, 76); c.bezierCurveTo(94, 98, 78, 110, 60, 110); c.bezierCurveTo(42, 110, 26, 98, 26, 76); c.bezierCurveTo(26, 56, 44, 38, 60, 8); c.fill(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 6; c.beginPath(); c.arc(60, 78, 20, Math.PI * 0.55, Math.PI * 1.05); c.stroke(); c.globalCompositeOperation = "source-over"; },
  ciudad(c) { c.fillRect(8, 46, 30, 64); c.fillRect(42, 16, 34, 94); c.fillRect(80, 58, 32, 52); c.globalCompositeOperation = "destination-out";
    for (let y = 26; y < 100; y += 14) { c.fillRect(48, y, 8, 8); c.fillRect(62, y, 8, 8); } for (let y = 56; y < 100; y += 14) { c.fillRect(15, y, 6, 7); c.fillRect(26, y, 6, 7); } for (let y = 68; y < 104; y += 13) { c.fillRect(87, y, 7, 7); c.fillRect(99, y, 7, 7); } c.globalCompositeOperation = "source-over"; },
  moneda(c) { c.beginPath(); c.arc(60, 60, 46, 0, 7); c.fill(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 5; c.beginPath(); c.arc(60, 60, 38, 0, 7); c.stroke(); c.font = "bold 58px Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("$", 60, 63); c.globalCompositeOperation = "source-over"; },
  salud(c) { c.fillRect(14, 44, 92, 66); c.beginPath(); c.moveTo(8, 48); c.lineTo(60, 14); c.lineTo(112, 48); c.fill(); c.globalCompositeOperation = "destination-out"; c.fillRect(52, 56, 16, 40); c.fillRect(40, 68, 40, 16); c.globalCompositeOperation = "source-over"; },
  maletin(c) { c.lineWidth = 8; c.beginPath(); c.moveTo(42, 40); c.lineTo(42, 22); c.lineTo(78, 22); c.lineTo(78, 40); c.stroke(); c.beginPath(); c.rect(12, 38, 96, 68); c.fill(); c.globalCompositeOperation = "destination-out"; c.fillRect(12, 64, 96, 5); c.globalCompositeOperation = "source-over"; c.fillRect(52, 58, 16, 16); },
  persona(c) { c.beginPath(); c.arc(60, 22, 15, 0, 7); c.fill(); c.beginPath(); c.moveTo(36, 46); c.lineTo(84, 46); c.lineTo(90, 82); c.lineTo(78, 82); c.lineTo(74, 62); c.lineTo(74, 112); c.lineTo(62, 112); c.lineTo(62, 84); c.lineTo(58, 84); c.lineTo(58, 112); c.lineTo(46, 112); c.lineTo(46, 62); c.lineTo(42, 82); c.lineTo(30, 82); c.closePath(); c.fill(); },
  gente(c) { const pp = (x: number, y: number, s: number) => { c.beginPath(); c.arc(x, y - 30 * s, 9 * s, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 14 * s, y - 16 * s); c.lineTo(x + 14 * s, y - 16 * s); c.lineTo(x + 12 * s, y + 22 * s); c.lineTo(x - 12 * s, y + 22 * s); c.fill(); }; pp(28, 66, 0.9); pp(92, 66, 0.9); pp(60, 74, 1.15); },
  mayor(c) { c.beginPath(); c.arc(54, 20, 13, 0, 7); c.fill(); c.beginPath(); c.moveTo(40, 38); c.lineTo(66, 36); c.lineTo(74, 70); c.lineTo(66, 112); c.lineTo(54, 112); c.lineTo(58, 76); c.lineTo(48, 112); c.lineTo(36, 112); c.lineTo(44, 70); c.closePath(); c.fill(); c.lineWidth = 6; c.beginPath(); c.moveTo(72, 56); c.lineTo(88, 62); c.lineTo(90, 112); c.stroke(); },
  lazo(c) { c.lineWidth = 15; c.lineCap = "round"; c.beginPath(); c.moveTo(38, 108); c.lineTo(70, 52); c.bezierCurveTo(82, 30, 76, 12, 60, 12); c.bezierCurveTo(44, 12, 38, 30, 50, 52); c.lineTo(84, 108); c.stroke(); },
  cuenco(c) { c.beginPath(); c.moveTo(10, 56); c.lineTo(110, 56); c.bezierCurveTo(108, 92, 84, 104, 60, 104); c.bezierCurveTo(36, 104, 12, 92, 10, 56); c.fill(); c.fillRect(44, 104, 32, 8); c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(70, 46); c.lineTo(98, 12); c.stroke(); c.beginPath(); c.ellipse(64, 50, 9, 6, -0.8, 0, 7); c.fill(); },
  botella(c) { c.fillRect(30, 8, 18, 10); c.fillRect(32, 18, 14, 22); c.beginPath(); c.moveTo(32, 40); c.bezierCurveTo(18, 48, 18, 56, 18, 62); c.lineTo(18, 110); c.lineTo(60, 110); c.lineTo(60, 62); c.bezierCurveTo(60, 56, 60, 48, 46, 40); c.fill();
    c.beginPath(); c.moveTo(70, 50); c.lineTo(108, 50); c.lineTo(96, 84); c.lineTo(82, 84); c.closePath(); c.fill(); c.fillRect(86, 84, 6, 20); c.fillRect(76, 104, 26, 6); },
  jeringa(c) { c.translate(60, 60); c.rotate(-Math.PI / 4); c.fillRect(-36, -12, 56, 24); c.fillRect(20, -4, 10, 8); c.fillRect(30, -1.5, 30, 3); c.fillRect(-48, -4, 12, 8); c.fillRect(-56, -14, 8, 28); c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 4; i++) c.fillRect(-26 + i * 12, -12, 3, 9); c.globalCompositeOperation = "source-over"; c.setTransform(1, 0, 0, 1, 0, 0); },
  cigarrillo(c) { c.fillRect(8, 76, 92, 16); c.globalCompositeOperation = "destination-out"; c.fillRect(30, 76, 3, 16); c.globalCompositeOperation = "source-over"; c.fillRect(102, 76, 10, 16); c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(106, 68); c.bezierCurveTo(96, 54, 116, 44, 104, 30); c.bezierCurveTo(96, 20, 106, 12, 104, 6); c.stroke(); },
  glucosa(c) { DIBUJO.gota!(c); c.globalCompositeOperation = "destination-out"; c.fillRect(54, 58, 12, 36); c.fillRect(42, 70, 36, 12); c.globalCompositeOperation = "source-over"; },
  bebe(c) { c.beginPath(); c.arc(60, 32, 22, 0, 7); c.fill(); c.beginPath(); c.ellipse(60, 84, 34, 28, 0, 0, 7); c.fill(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 4; c.beginPath(); c.moveTo(32, 78); c.lineTo(88, 92); c.stroke(); c.globalCompositeOperation = "source-over"; },
  reloj(c) { c.fillRect(22, 8, 76, 10); c.fillRect(22, 102, 76, 10); c.beginPath(); c.moveTo(30, 18); c.lineTo(90, 18); c.lineTo(64, 60); c.lineTo(90, 102); c.lineTo(30, 102); c.lineTo(56, 60); c.closePath(); c.fill(); c.globalCompositeOperation = "destination-out"; c.beginPath(); c.moveTo(40, 24); c.lineTo(80, 24); c.lineTo(60, 52); c.closePath(); c.fill(); c.globalCompositeOperation = "source-over"; },
  estetoscopio(c) { c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); c.moveTo(30, 10); c.lineTo(30, 50); c.bezierCurveTo(30, 80, 70, 80, 70, 50); c.lineTo(70, 10); c.stroke(); c.beginPath(); c.moveTo(50, 74); c.bezierCurveTo(50, 104, 92, 110, 92, 82); c.stroke(); c.beginPath(); c.arc(92, 72, 13, 0, 7); c.fill(); },
  billetera(c) { c.beginPath(); c.rect(10, 30, 100, 76); c.fill(); c.globalCompositeOperation = "destination-out"; c.fillRect(70, 54, 40, 28); c.globalCompositeOperation = "source-over"; c.beginPath(); c.arc(86, 68, 7, 0, 7); c.fill(); c.fillRect(20, 18, 70, 8); },
  check(c) { c.lineWidth = 8; c.beginPath(); c.arc(60, 60, 46, 0, 7); c.stroke(); c.lineWidth = 13; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(36, 62); c.lineTo(54, 80); c.lineTo(86, 42); c.stroke(); },
};
export const ICONO_DIM: Record<string, string> = { Externa: "fabrica", Hogar: "casa", Social: "ciudad", Biológica: "persona", "Contexto sanitario": "salud" };
export const ICONO_VAR: Record<Clave, string> = { pm25: "particulas", pop_density: "gente", clean_fuel: "llama", sanitation: "inodoro", water: "gota", urban_pop: "ciudad", gdp_pc: "moneda", health_exp: "salud", unemployment: "maletin", pop_65: "mayor",
  hiv: "lazo", undernourishment: "cuenco", alcohol: "botella", bcg: "jeringa", smoking: "cigarrillo", diabetes: "glucosa", u5_mortality: "bebe", life_exp: "reloj", physicians: "estetoscopio", oop_exp: "billetera", tb_success: "check" };
const CACHE_IC: Record<string, [number, number][]> = {};
function icono(nombre: string, n: number) {
  const k = nombre + "|" + n; if (CACHE_IC[k]) return CACHE_IC[k];
  const S_ = 120, cvs = document.createElement("canvas"); cvs.width = cvs.height = S_;
  const c = cvs.getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = "#fff"; c.strokeStyle = "#fff"; DIBUJO[nombre]!(c);
  const d = c.getImageData(0, 0, S_, S_).data, en = (x: number, y: number) => x >= 0 && y >= 0 && x < S_ && y < S_ && d[(y * S_ + x) * 4 + 3]! > 120;
  const borde: [number, number][] = [], relleno: [number, number][] = [];
  for (let y = 0; y < S_; y++) for (let x = 0; x < S_; x++) if (en(x, y)) { if (!en(x - 1, y) || !en(x + 1, y) || !en(x, y - 1) || !en(x, y + 1)) borde.push([x, y]); else relleno.push([x, y]); }
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out: [number, number][] = [], nb = Math.round(n * 0.55);
  for (let i = 0; i < n; i++) { const src = i < nb ? borde : relleno.length ? relleno : borde; const q = src[Math.floor(r() * src.length)]!; out.push([(q[0] + r() - 60) / S_, (q[1] + r() - 60) / S_]); }
  return (CACHE_IC[k] = out);
}
type Rep = ReturnType<Motor["rep"]>;
function anillo(R: Rep, o: { ox: number; oy: number }, nr: number, col: string, ri: number, rad: number, alpha = 0.72) {
  R.tomar(nr, (_q, _i, p) => { const a = p.rnd * 6.283, rr = Math.sqrt(lerp(ri * ri, 1, p.rnd2)) * rad; return { x: o.ox + Math.cos(a) * rr, y: o.oy + Math.sin(a) * rr, c: col, r: 1.4, a: alpha }; });
}
function ponerIcono(R: Rep, nombre: string, cx: number, cy: number, tam: number, n: number, col: string) {
  const pts = icono(nombre, n); R.tomar(n, (q) => ({ x: cx + pts[q]![0] * tam, y: cy + pts[q]![1] * tam, c: col, r: 1.45, a: 0.97 }));
}

// ---------------- espera: la API está despertando ----------------
export function fEspera(m: Motor, z: Zona, texto: string): Destino[] {
  const R = m.rep(), cx = z.x + z.w / 2, cy = z.y + z.h / 2, Rr = Math.min(z.w, z.h) * 0.22;
  R.tomar(1600, (_q, _i, p) => { const a = p.rnd * 6.283, rr = Rr * (0.78 + 0.22 * Math.sqrt(p.rnd2)); return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, c: p.rnd3 < 0.12 ? "#e08a4a" : "#8a97a0", r: 1.3, a: 0.75 }; });
  m.resp = { x: cx, y: cy, k: 0.08 };
  m.capa = () => { m.tx(texto, cx, cy, { al: "center", t: 11, c: "rgba(234,230,221,.62)" }); };
  return R.fin();
}
export const fPolvo = (m: Motor) => m.rep().fin();

// ---------------- exposoma ----------------
export type DimInfo = { id: string; keys: Clave[]; color: string };
type Circulo = { d: DimInfo; w: number; ox: number; oy: number; rad: number };
export function fExpoCuatro(m: Motor, z: Zona, dims: DimInfo[], shapDim: Record<string, number>, elegir: (d: string) => void): Destino[] {
  const totD = dims.reduce((a, d) => a + (shapDim[d.id] ?? 0), 0), n = dims.length, filas = n > 4 ? [3, 2] : [2, 2];
  const Rmax = Math.min(z.w / (filas[0]! * 2.25), z.h / (z.w < 520 ? 5.6 : 4.3));
  let j = 0; const pos: Circulo[] = [];
  filas.forEach((nf, f) => { for (let q = 0; q < nf && j < n; q++, j++) { const d = dims[j]!, w = (shapDim[d.id] ?? 0) / totD;
    pos.push({ d, w, ox: z.x + (z.w * (q + 0.5)) / nf, oy: z.y + (z.h * (f + 0.52)) / filas.length, rad: Math.max(z.w < 520 ? 36 : 74, Math.sqrt(w / 0.45) * Rmax) }); } });
  const R = m.rep(), tot = pos.reduce((a, o) => a + o.w, 0);
  pos.forEach((o) => { const nr = Math.round((N * 0.62 * o.w) / tot) + f(120); anillo(R, o, nr, o.d.color, 0.66, o.rad); ponerIcono(R, ICONO_DIM[o.d.id] ?? "persona", o.ox, o.oy, o.rad * 1.12, f(300), "#ece7dc"); });
  m.capa = () => pos.forEach((o) => {
    m.tx(o.d.id, o.ox, o.oy - o.rad - 22, { al: "center", t: 19, f: "sans", c: "#eae6dd" });
    m.tx(fmt(o.w * 100) + " % de la importancia" + (o.d.id === "Contexto sanitario" ? " · no es exposoma" : ""), o.ox, o.oy + o.rad + 18, { al: "center", c: o.d.color });
  });
  m.HIT = (x, y) => { for (const o of pos) if ((x - o.ox) ** 2 + (y - o.oy) ** 2 < (o.rad + 8) ** 2) return { html: `<b>${o.d.id}</b> · ${fmt(o.w * 100)} % de la importancia<br><small>Clic: ver sus indicadores</small>`, clic: () => elegir(o.d.id) }; return null; };
  return R.fin();
}
export type SubCirculo = { k: Clave; w: number; ox: number; oy: number; rad: number };
export function geoDim(z: Zona, d: DimInfo, shapF: Record<string, number>): SubCirculo[] {
  const ks = d.keys, totD = ks.reduce((a, k) => a + (shapF[k] ?? 0), 0), n = ks.length, filas = n > 3 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n];
  const maxR = Math.min(z.w / (filas[0]! * 2.4), z.h / (filas.length * 2.9));
  const subs: SubCirculo[] = []; let j = 0;
  filas.forEach((nf, f) => { for (let q = 0; q < nf; q++, j++) { const k = ks[j]!, w = (shapF[k] ?? 0) / totD; subs.push({ k, w, ox: z.x + (z.w * (q + 0.5)) / nf, oy: z.y + ((z.h - 40) * (f + 0.55)) / filas.length, rad: Math.max(z.w < 520 ? 30 : 46, Math.sqrt(w * n) * maxR * 0.78) }); } });
  return subs;
}
export function fExpoDim(m: Motor, z: Zona, d: DimInfo, shapF: Record<string, number>, totF: number, med2019: Partial<Record<Clave, number | null>>, elegir: (k: Clave) => void): Destino[] {
  const subs = geoDim(z, d, shapF), R = m.rep();
  subs.forEach((s) => { anillo(R, s, Math.round(N * 0.42 * s.w) + f(90), d.color, 0.64, s.rad); ponerIcono(R, ICONO_VAR[s.k], s.ox, s.oy, s.rad * 1.1, f(260), "#ece7dc"); });
  m.capa = () => subs.forEach((s) => {
    m.tx(VARS[s.k].label, s.ox, s.oy - s.rad - 30, { al: "center", t: 16, f: "sans", c: "#eae6dd" });
    m.tx(fmt(((shapF[s.k] ?? 0) / totF) * 100, 1) + " % de la importancia total", s.ox, s.oy - s.rad - 12, { al: "center", c: d.color });
    m.tx("mediana 2019: " + fmtV(s.k, med2019[s.k]), s.ox, s.oy + s.rad + 16, { al: "center" });
  });
  m.HIT = (x, y) => { for (const s of subs) if ((x - s.ox) ** 2 + (y - s.oy) ** 2 < (s.rad + 8) ** 2) return { html: `<b>${VARS[s.k].largo}</b><br>${VARS[s.k].ayuda}<br><small>Clic: ver su evolución 2000–2019</small>`, clic: () => elegir(s.k) }; return null; };
  return R.fin();
}
function nice(lo: number, hi: number, n: number): [number, number] {
  const paso0 = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(paso0 || 1)), r = paso0 / mag, paso = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * mag;
  return [Math.floor(lo / paso) * paso, Math.ceil(hi / paso) * paso];
}
function ptsSerie(arr: (number | null)[], X_: (yi: number) => number, Y_: (v: number) => number) { const pts: [number, number, number][] = []; arr.forEach((v, yi) => { if (v != null) pts.push([X_(yi), Y_(v), yi]); }); return pts; }
function alLargo(pts: [number, number, number][], n: number): [number, number][] {
  if (pts.length < 2) return pts.length ? Array.from({ length: n }, () => [pts[0]![0], pts[0]![1]]) : [];
  const seg: number[] = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]); seg.push(l); tot += l; }
  const out: [number, number][] = [];
  for (let j = 0; j < n; j++) { let d = ((j + 0.5) / n) * tot, i = 0; while (i < seg.length - 1 && d > seg[i]!) { d -= seg[i]!; i++; } const t = seg[i] ? d / seg[i]! : 0; out.push([lerp(pts[i]![0], pts[i + 1]![0], t), lerp(pts[i]![1], pts[i + 1]![1], t)]); }
  return out;
}
export function fExpoLinea(m: Motor, z: Zona, o: { k: Clave; nombre: string; serie: (number | null)[]; med: (number | null)[]; anios: number[]; color: string }): Destino[] {
  const { k, serie, med, anios } = o, YI = anios.length - 1;
  const todos = [...serie, ...med].filter((v): v is number => v != null);
  const mx = Math.max(...todos, 1e-6);
  const rango = nice(Math.min(0, Math.min(...todos, 0)), mx * 1.06, 4);
  const lo = rango[0]; let hi = rango[1];
  if (VARS[k].u === "%" && mx <= 100) hi = Math.min(hi, 100);
  if (hi <= lo) hi = lo + 1;
  const estrecho = z.w < 520;
  const L = { x0: z.x + (estrecho ? 46 : 64), x1: z.x + z.w - (estrecho ? 62 : 120), y0: z.y + 36, y1: z.y + z.h - 46 };
  const X_ = (yi: number) => L.x0 + (yi / YI) * (L.x1 - L.x0), Y_ = (v: number) => L.y1 - ((v - lo) / (hi - lo)) * (L.y1 - L.y0);
  const R = m.rep(), pS = ptsSerie(serie, X_, Y_), pM = ptsSerie(med, X_, Y_);
  const aS = alLargo(pS, f(1300)), aM = alLargo(pM, f(800));
  R.tomar(aS.length, (j, _i, p) => ({ x: aS[j]![0] + (p.rnd - 0.5) * 1.6, y: aS[j]![1] + (p.rnd2 - 0.5) * 1.6, c: o.color, r: 1.6, a: 0.98 }));
  R.tomar(aM.length, (j, _i, p) => ({ x: aM[j]![0] + (p.rnd - 0.5) * 1.2, y: aM[j]![1] + (p.rnd2 - 0.5) * 1.2, c: "#b9c0c4", r: 1.25, a: 0.75 }));
  pS.forEach(([x, y]) => R.tomar(f(14), (_j, _i, p) => { const a = p.rnd * 6.283, rr = Math.sqrt(p.rnd2) * 4.2; return { x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr, c: "#f3ede2", r: 1.4, a: 1 }; }));
  if (pS.length > 1) R.tomar(f(700), (_j, _i, p) => { const u = p.rnd * (pS.length - 1), a = Math.floor(u), b = Math.min(a + 1, pS.length - 1), t = u - a; const x = lerp(pS[a]![0], pS[b]![0], t), yt = lerp(pS[a]![1], pS[b]![1], t); return { x, y: lerp(yt, L.y1, Math.pow(p.rnd2, 0.7)), c: o.color, r: 1, a: 0.22 }; });
  m.capa = () => {
    for (let q = 0; q <= 4; q++) { const v = lo + ((hi - lo) * q) / 4, y = Y_(v); m.linea(L.x0, y, L.x1, y, "rgba(234,230,221,.07)"); m.tx(fmtV(k, v), L.x0 - 10, y, { al: "right", c: "rgba(234,230,221,.55)" }); }
    [0, 5, 10, 15, YI].forEach((yi) => m.tx(String(anios[yi]), X_(yi), L.y1 + 18, { al: "center", c: "rgba(234,230,221,.6)" }));
    const ul = pS[pS.length - 1], um = pM[pM.length - 1];
    if (ul && !estrecho) m.tx(o.nombre, ul[0] + 12, ul[1] + (um && Math.abs(um[1] - ul[1]) < 16 ? (ul[1] < um[1] ? -8 : 8) : 0), { c: o.color, t: 12, f: "sans", peso: 500 });
    if (um) m.tx(estrecho ? "mediana" : "mediana mundial", um[0] + 12, um[1] + (ul && Math.abs(um[1] - ul[1]) < 16 ? (um[1] <= ul[1] ? -8 : 8) : 0), { c: "#b9c0c4" });
    if (!pS.length) m.tx("Sin datos de este indicador para " + o.nombre, (L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2, { al: "center", c: "rgba(234,230,221,.6)" });
    m.tx(estrecho ? VARS[k].label + " · " + o.nombre : VARS[k].largo + " · " + o.nombre + " frente a la mediana mundial", L.x0, L.y0 - 18, { c: "#eae6dd", t: 12 });
    if (m.mx >= L.x0 && m.mx <= L.x1 && m.my >= L.y0 && m.my <= L.y1) { const yi = Math.round(((m.mx - L.x0) / (L.x1 - L.x0)) * YI); m.linea(X_(yi), L.y0, X_(yi), L.y1, "rgba(234,230,221,.35)", [3, 3]); }
  };
  m.cruz = (x, y) => x >= L.x0 && x <= L.x1 && y >= L.y0 - 10 && y <= L.y1 + 10;
  m.HIT = (x, y) => {
    if (!m.cruz!(x, y)) return null;
    const yi = clamp(Math.round(((x - L.x0) / (L.x1 - L.x0)) * YI), 0, YI);
    return { html: `<b>${anios[yi]}</b><br>${esc(o.nombre)}: ${fmtV(k, serie[yi])}${serie[yi] == null ? " (sin dato)" : ""}<br>Mediana mundial: ${fmtV(k, med[yi])}` };
  };
  return R.fin();
}

// ---------------- modelos: columnas de partículas ----------------
export type Prot = "aleatorio" | "por_pais" | "temporal";
export const r2De = (mt: Metricas, k: string, p: Prot) => {
  const m = mt.modelos[k]; if (!m) return 0;
  return p === "aleatorio" ? m.prueba.r2 : p === "por_pais" ? m.por_pais.prueba.r2 : m.temporal.r2;
};
export const baseDe = (mt: Metricas, p: Prot) => mt.linea_base?.mediana_global?.[p]?.r2 ?? null;
export function geoBarras(z: Zona, mt: Metricas, prot?: Prot) {
  const vs: number[] = [];
  // la escala baja solo hasta lo que necesita la forma de separar elegida: las columnas llegan cerca de los nombres
  for (const k of MK) for (const p of (prot ? [prot] : ["aleatorio", "por_pais", "temporal"]) as Prot[]) { vs.push(r2De(mt, k, p)); const b = baseDe(mt, p); if (b != null) vs.push(b); }
  const lo = Math.min(-0.1, Math.floor((Math.min(...vs) - 0.06) * 20) / 20), hi = 1.0;
  const Y = (v: number) => z.y + z.h - 30 - ((v - lo) / (hi - lo)) * (z.h - 60);
  const cw = z.w / MK.length;
  return { lo, hi, Y, cw, X: (j: number) => z.x + cw * (j + 0.5), bw: Math.min(64, cw * 0.56) };
}
export function fBarras(m: Motor, z: Zona, mt: Metricas, prot: Prot, sel: string, elegir: (k: string) => void): Destino[] {
  const g = geoBarras(z, mt, prot), R = m.rep(), base = baseDe(mt, prot), zero = g.Y(0);
  const area = MK.reduce((a, k) => a + Math.abs(zero - g.Y(r2De(mt, k, prot))) * g.bw, 0), dens = Math.min(0.11, (N * 0.82) / area);
  MK.forEach((k, j) => { const v = r2De(mt, k, prot), top = g.Y(v), x = g.X(j), col = COL_TIPO[TIPO[k]!]!, s = k === sel;
    const alto = Math.abs(zero - top), n = Math.max(30, Math.round(alto * g.bw * dens));
    R.tomar(n, (_q, _i, p) => ({ x: x - g.bw / 2 + p.rnd * g.bw, y: Math.min(zero, top) + p.rnd2 * alto, c: col, r: s ? 1.7 : 1.45, a: s ? 1 : 0.86, hub: { x, y: zero, r: g.bw } })); });
  m.capa = () => {
    m.linea(z.x, zero, z.x + z.w, zero, "rgba(234,230,221,.35)");
    [0.25, 0.5, 0.75, 1].forEach((v) => { m.linea(z.x, g.Y(v), z.x + z.w, g.Y(v), "rgba(234,230,221,.06)"); m.tx(fmt(v, 2), z.x - 6, g.Y(v), { al: "right", c: "rgba(234,230,221,.45)" }); });
    m.tx("0", z.x - 6, zero, { al: "right", c: "rgba(234,230,221,.45)" });
    if (base != null) { const yb = g.Y(base); m.linea(z.x, yb, z.x + z.w, yb, "#d9603b", [5, 4]); m.tx("mediana global (línea base): " + fmt(base, 2), z.x + z.w, yb + 12, { al: "right", c: "#e98a6a" }); }
    MK.forEach((k, j) => {
      const v = r2De(mt, k, prot), x = g.X(j);
      m.tx(fmt(v, 2), x, g.Y(Math.max(0, v)) - 12, { al: "center", t: 12, c: k === sel ? "#ffffff" : "#eae6dd" });
      const cn = { al: "center" as const, f: "sans" as const, c: k === sel ? "#ffffff" : "#c5c7c2", peso: k === sel ? 600 : 400 };
      if (g.cw < 104) {
        const ps = MODELOS[k]!.replace("Árbol de decisión", "Árbol decisión").replace("Gradient Boosting", "Gradient Boost.").split(" ");
        ps.forEach((w, q) => m.tx(w, x, z.y + z.h + 18 + q * 13, { ...cn, t: 11 }));
      } else {
        m.tx(MODELOS[k]!, x, z.y + z.h + 22, { ...cn, t: 11.5 });
        m.tx(TIPO[k]!, x, z.y + z.h + 37, { al: "center", t: 9.5, c: "rgba(141,150,156,.9)" });
      }
    });
  };
  m.cruz = (x, y) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
  m.HIT = (x, y) => {
    const j = Math.floor((x - z.x) / g.cw); if (j < 0 || j >= MK.length || y < z.y || y > z.y + z.h) return null;
    const k = MK[j]!, mm = mt.modelos[k]; if (!mm) return null;
    const r = prot === "aleatorio" ? mm.prueba : prot === "por_pais" ? mm.por_pais.prueba : mm.temporal;
    return { html: `<b>${MODELOS[k]}</b> · ${TIPO[k]}<br>R² ${fmt(r.r2, 3)} · MAE ${fmt(r.mae, 1)}<br><small>Clic: ver su detalle</small>`, clic: () => elegir(k) };
  };
  return R.fin();
}

// ---------------- explicabilidad: barras SHAP de partículas ----------------
export type FilaShap = { id: string; et: string; v: number; col: string; dim?: string };
export function fShap(m: Motor, z: Zona, filas: FilaShap[]): Destino[] {
  const R = m.rep(), n = filas.length, nameW = z.w < 520 ? Math.round(z.w * 0.36) : 170, rowH = Math.min(46, (z.h - 30) / n), maxV = Math.max(...filas.map((f) => f.v)), maxL = z.w - nameW - (z.w < 520 ? 44 : 90);
  const y = (j: number) => z.y + 18 + j * rowH + rowH / 2, bh = Math.min(16, rowH * 0.56), total = filas.reduce((a, f) => a + f.v, 0);
  const area = filas.reduce((a, f) => a + (f.v / maxV) * maxL * bh, 0), dens = Math.min(0.2, (N * 0.8) / area);
  filas.forEach((f, j) => { const Lb = (f.v / maxV) * maxL, nn = Math.max(12, Math.round(Lb * bh * dens));
    R.tomar(nn, (_q, _i, p) => ({ x: z.x + nameW + p.rnd * Lb, y: y(j) - bh / 2 + p.rnd2 * bh, c: f.col, r: 1.5, a: 0.92, hub: { x: z.x + nameW, y: y(j), r: 6 } })); });
  const angosto = z.w < 520;
  m.capa = () => filas.forEach((f, j) => { m.tx(f.et, z.x + nameW - (angosto ? 8 : 12), y(j), { al: "right", c: "#eae6dd", t: angosto ? 11.5 : 12.5, f: "sans" }); m.tx(angosto ? fmt((f.v / total) * 100) + " %" : fmt(f.v, 3) + " · " + fmt((f.v / total) * 100) + " %", z.x + nameW + (f.v / maxV) * maxL + (angosto ? 6 : 10), y(j), { c: "rgba(234,230,221,.7)" }); });
  m.cruz = (x, yy) => x >= z.x + nameW && x <= z.x + z.w && yy >= z.y && yy <= z.y + z.h;
  m.HIT = (x, yy) => { const j = Math.floor((yy - z.y - 18) / rowH); if (j < 0 || j >= n || x < z.x) return null; const f = filas[j]!;
    return { html: `<b>${esc(f.et)}</b>${f.dim ? " · " + f.dim : ""}<br>SHAP medio |valor| ${fmt(f.v, 3)} (${fmt((f.v / total) * 100, 1)} % del total)` }; };
  return R.fin();
}

// ---------------- asistente: el orbe que respira ----------------
export function fOrbe(m: Motor, z: Zona, habla: boolean, dst: { x: number; y: number }): Destino[] {
  const cx = z.x + z.w / 2, cy = z.y + z.h * 0.5, Rr = Math.min(z.w, z.h) * 0.34, R = m.rep();
  const cols = [DIMCOL.Externa!, DIMCOL.Hogar!, DIMCOL.Social!, DIMCOL["Biológica"]!];
  R.tomar(N, (_q, _i, p) => { const col = cols[Math.min(3, Math.floor(p.rnd3 * 4))]!;
    if (habla && (p.rnd3 * 7) % 1 < 0.3) { const a = p.rnd * 6.283, sx = cx + Math.cos(a) * Rr * 0.5, sy = cy + Math.sin(a) * Rr * 0.5, of = (p.rnd2 - 0.5) * 30;
      return { x: lerp(sx, dst.x, p.rnd2), y: lerp(sy, dst.y, p.rnd2) + of, c: col, r: 1.3, a: 0.7, f: { x0: sx, y0: sy, x1: dst.x, y1: dst.y, v: 0.5 + p.rnd * 0.4, nx: 0, ny: 1, o: of } }; }
    const a = p.rnd * 6.283, rr = Rr * Math.pow(p.rnd2, 0.7); return { x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr, c: rr < Rr * 0.3 ? "#eae6dd" : col, r: 1.4, a: 0.85 }; });
  m.resp = { x: cx, y: cy, k: habla ? 0.09 : 0.05 };
  m.capa = () => m.tx(habla ? "respondiendo…" : "en espera", cx, cy + Rr + 22, { al: "center", c: "rgba(234,230,221,.5)" });
  return R.fin();
}

// ---------------- predicción: el rango probable como nube de partículas ----------------
export type RangoPart = { el: Element | null; ancho: number; alto: number; ens: number; inf: number; sup: number; real: number | null; tapar?: Element | null };
/** Nube en escala logarítmica: densa junto a la estimación y más rala hacia los extremos del rango; columnas para la estimación y el valor real. */
export function fPrediccion(m: Motor, o: RangoPart | null): Destino[] {
  const R = m.rep();
  if (o && o.el) {
    const rc = o.el.getBoundingClientRect(), k = Math.min(rc.width / o.ancho, rc.height / o.alto), ox = rc.left + (rc.width - o.ancho * k) / 2, oy = rc.top + (rc.height - o.alto * k) / 2;
    const X = (v: number) => ox + (10 + (Math.log10(clamp(v, 1, 1500)) / Math.log10(1500)) * (o.ancho - 24)) * k, Y = (y: number) => oy + y * k;
    const lc = Math.log10(Math.max(1, o.ens)), li = Math.log10(Math.max(1, o.inf)), ls = Math.log10(Math.max(1, o.sup));
    R.tomar(f(1100), (_q, _i, p) => {
      const z = (p.rnd + p.rnd2 + p.rnd3 - 1.5) * 2.2, l = lc + (z < 0 ? (lc - li) : (ls - lc)) * (z / 2.2) * 1.15;
      const yy = 61 + (p.rnd2 - 0.5) * 32 * (0.55 + 0.45 * (1 - Math.min(1, Math.abs(z) / 3))), dentro = l >= li && l <= ls;
      return { x: X(10 ** l), y: Y(yy), c: dentro ? (Math.abs(z) < 0.5 ? "#f3c79a" : "#e08a4a") : "#8a6a52", r: 1.35, a: dentro ? 0.95 - Math.abs(z) * 0.15 : 0.45 };
    });
    R.tomar(f(90), (j, _i, p) => ({ x: X(o.ens) + (p.rnd - 0.5) * 2.2 * k, y: Y(14 + (j / f(90)) * 68), c: "#f0b88a", r: 1.5, a: 1 }));
    if (o.real != null) { const xr = X(Math.max(1, o.real)); R.tomar(f(60), (j, _i, p) => ({ x: xr + (p.rnd - 0.5) * 1.8 * k, y: Y(30 + (j / f(60)) * 52), c: "#7fc4c9", r: 1.45, a: 0.95 })); }
  }
  // el resto, campo tenue de fondo (muy atenuado detrás de la cifra para no restar lectura)
  const T = R.fin(), tp = o?.tapar?.getBoundingClientRect();
  if (tp) for (let i = R.i; i < N; i++) { const t = T[i]!; if (t.x > tp.left && t.x < tp.right && t.y > tp.top && t.y < tp.bottom) t.a = 0.14; }
  return T;
}
