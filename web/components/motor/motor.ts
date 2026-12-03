"use client";
/* Motor de partículas 2D compartido por todas las páginas. Vive en el layout raíz: las partículas
   nunca se crean ni se borran, cada página solo cambia su destino. El cursor las empuja siempre,
   también con el movimiento pausado o reducido. */
import { quieto } from "@/lib/estado";
import { clamp, ease, lerp } from "@/lib/meta";

export type Flujo = { x0: number; y0: number; x1: number; y1: number; v: number; nx?: number; ny?: number; o?: number };
export type Destino = { x: number; y: number; c?: string; r?: number; a?: number; f?: Flujo | null; hl?: number; z?: number | null; hub?: { x: number; y: number; r?: number } };
export type Particula = {
  x: number; y: number; sx: number; sy: number; tx: number; ty: number; cx: number; cy: number; hx: number; hy: number;
  c: string; c0: string; c1: string; r: number; r0: number; r1: number; a: number; a0: number; a1: number;
  rnd: number; rnd2: number; rnd3: number; d: number; modo: string; t0: number; dur: number; llego: boolean;
  f: Flujo | null; tl: number; hl: number; ox: number; oy: number; z3: number; zt: number | null; px: number; py: number;
};
export type Zona = { x: number; y: number; w: number; h: number };
export type Hit = { html: string; clic?: () => void } | null | undefined;
export type OpcMover = {
  dur?: number; modo?: "arco" | "hub" | "caer" | "directo"; curva?: number; instant?: boolean;
  retardo?: (i: number, p: Particula, t: Destino) => number;
  hub?: (i: number, p: Particula, t: Destino) => { x: number; y: number; r?: number } | null;
  modoDe?: (i: number, p: Particula, t: Destino) => string;
};
export type Formacion = (m: Motor) => Destino[];
type Vol = { cx: number; cy: number; F: number; zmax: number; ang: number; amp: number; cb: number; sb: number };

/** Partículas: 4200 en escritorio; en pantallas de celular o tablet (≤ 768 px) menos, según el área. */
export const N = typeof window === "undefined" || innerWidth > 768 ? 4200 : Math.round(Math.min(3000, Math.max(1700, 4200 * Math.sqrt((innerWidth * innerHeight) / (1440 * 900)))));
/** Factor para las cantidades fijas de las formaciones (1 en escritorio). */
export const FN = N / 4200;
/** Celular o tablet en vertical: diseño de hoja inferior. */
export const esMovil = () => typeof window !== "undefined" && matchMedia("(max-width: 768px)").matches;
/** Escala de la interfaz en pantallas anchas (zoom CSS de main); 1 hasta 1600 px. */
export function escalaUI() {
  if (typeof document === "undefined") return 1;
  const el = document.getElementById("contenido");
  return (el && parseFloat(getComputedStyle(el).zoom)) || 1;
}
export const SANS = 'var(--font-manrope),"Manrope",system-ui,sans-serif';
export const MONO = 'var(--font-plex),"IBM Plex Mono",ui-monospace,monospace';
const bounce = (t: number) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

export class Motor {
  P: Particula[] = [];
  W = 1440; H = 900; DPR = 1; esc = 1;
  cv: HTMLCanvasElement | null = null;
  ctx: CanvasRenderingContext2D | null = null;
  tip: HTMLElement | null = null;
  capa: ((ka: number, t: number) => void) | null = null;
  tCapa = 0;
  HIT: ((x: number, y: number) => Hit) | null = null;
  cruz: ((x: number, y: number) => boolean) | null = null;
  resp: { x: number; y: number; k: number } | null = null;
  vol: Vol | null = null;
  vis = 1; visObj = 1;
  desplazadas = 0;
  mx = -999; my = -999;
  formacion: Formacion | null = null;
  ultimaT: Destino[] | null = null;
  private fuentes: string[] = [];
  private raf = 0;

  constructor() {
    let s = 3;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const W = typeof window === "undefined" ? 1440 : innerWidth, H = typeof window === "undefined" ? 900 : innerHeight;
    for (let i = 0; i < N; i++) {
      const x = rnd() * W, y = rnd() * H;
      this.P.push({ x, y, sx: x, sy: y, tx: x, ty: y, cx: x, cy: y, hx: x, hy: y, c: "#3a4650", c0: "#3a4650", c1: "#3a4650", r: 1.2, r0: 1.2, r1: 1.2, a: 0.3, a0: 0.3, a1: 0.3,
        rnd: rnd(), rnd2: rnd(), rnd3: rnd(), d: rnd(), modo: "arco", t0: 0, dur: 1, llego: true, f: null, tl: 0, hl: 0, ox: 0, oy: 0, z3: 0, zt: null, px: x, py: y });
    }
  }

  montar(cv: HTMLCanvasElement, tip: HTMLElement) {
    this.cv = cv; this.tip = tip;
    this.ctx = cv.getContext("2d");
    this.medir();
    const cs = getComputedStyle(document.documentElement);
    this.fuentes = [cs.getPropertyValue("--font-manrope").trim(), cs.getPropertyValue("--font-plex").trim()];
    const mover = (e: PointerEvent) => { this.mx = e.clientX; this.my = e.clientY; };
    const fuera = () => { this.mx = this.my = -999; };
    // con el dedo, al levantarlo las partículas vuelven a su sitio
    const soltar = (e: PointerEvent) => { if (e.pointerType !== "mouse") fuera(); };
    // al subir o bajar la hoja inferior (celular) cambian las zonas: la figura se reacomoda
    const hoja = () => { if (this.formacion) this.aplicar({ dur: 900, modo: "directo" }); };
    const tam = () => { this.medir(); if (this.formacion) this.aplicar({ instant: true }); };
    let tRes = 0;
    const tamD = () => { clearTimeout(tRes); tRes = window.setTimeout(tam, 150); };
    addEventListener("pointermove", mover, { passive: true });
    addEventListener("pointerdown", mover, { passive: true });
    addEventListener("pointerup", soltar);
    addEventListener("pointercancel", soltar);
    addEventListener("expotb:hoja", hoja);
    document.addEventListener("pointerleave", fuera);
    addEventListener("resize", tamD);
    const onMove = (e: PointerEvent) => this.mostrarTip(e.clientX, e.clientY);
    const onLeave = () => { if (this.tip) this.tip.style.opacity = "0"; };
    const onClick = (e: MouseEvent) => { const h = this.mostrarTip(e.clientX, e.clientY); if (h && h.clic) h.clic(); };
    cv.addEventListener("pointermove", onMove);
    cv.addEventListener("pointerleave", onLeave);
    cv.addEventListener("click", onClick);
    this.raf = requestAnimationFrame(this.dibujar);
    if (this.formacion) this.aplicar({ instant: true });
    return () => {
      cancelAnimationFrame(this.raf);
      removeEventListener("pointermove", mover);
      removeEventListener("pointerdown", mover);
      removeEventListener("pointerup", soltar);
      removeEventListener("pointercancel", soltar);
      removeEventListener("expotb:hoja", hoja);
      document.removeEventListener("pointerleave", fuera);
      removeEventListener("resize", tamD);
      cv.removeEventListener("pointermove", onMove);
      cv.removeEventListener("pointerleave", onLeave);
      cv.removeEventListener("click", onClick);
      this.cv = null; this.ctx = null;
    };
  }

  medir() {
    if (!this.cv || !this.ctx) return;
    this.DPR = Math.min(esMovil() ? 1.5 : 2, devicePixelRatio || 1); this.W = innerWidth; this.H = innerHeight; this.esc = escalaUI();
    this.cv.width = this.W * this.DPR; this.cv.height = this.H * this.DPR;
    this.ctx.setTransform(this.DPR, 0, 0, this.DPR, 0, 0);
  }

  zona(el: Element | null | undefined): Zona {
    if (!el) return { x: 0, y: 0, w: this.W, h: this.H };
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }

  polvo(i: number): Destino {
    const p = this.P[i]!;
    return { x: 8 + p.rnd * (this.W - 16), y: 70 + p.rnd2 * (this.H - 80), c: "#2e3a44", r: 1, a: 0.42 };
  }

  rep() {
    const T: (Destino | undefined)[] = new Array(N);
    let i = 0;
    const P = this.P;
    return {
      get i() { return i; },
      tomar(n: number, gen: (j: number, i: number, p: Particula) => Destino) { for (let j = 0; j < n && i < N; j++, i++) T[i] = gen(j, i, P[i]!); },
      fin: (): Destino[] => { for (let k = 0; k < N; k++) if (!T[k]) T[k] = this.polvo(k); return T as Destino[]; },
    };
  }

  /** Fija la formación de la página y la anima. La función se vuelve a llamar al redimensionar. */
  establecer(f: Formacion, o: OpcMover = {}) {
    this.formacion = f;
    this.aplicar(o);
  }
  aplicar(o: OpcMover = {}) {
    if (!this.formacion || !this.ctx) return;
    this.capa = null; this.HIT = null; this.resp = null; this.cruz = null; this.vol = null;
    const T = this.formacion(this);
    this.ultimaT = T; this.tCapa = performance.now();
    this.mover(T, o);
  }

  mover(T: Destino[], o: OpcMover = {}) {
    const now = performance.now(), dur = o.dur || 1400, q0 = quieto();
    for (let i = 0; i < N; i++) {
      const p = this.P[i]!, t = T[i] || this.polvo(i);
      p.sx = p.x; p.sy = p.y; p.tx = t.x; p.ty = t.y; p.c0 = p.c; p.c1 = t.c || "#8d969c";
      p.r0 = p.r; p.r1 = t.r || 1.3; p.a0 = p.a; p.a1 = t.a == null ? 0.85 : t.a; p.f = t.f || null; p.hl = t.hl || 0; p.zt = t.z == null ? null : t.z;
      const modo = o.modoDe ? o.modoDe(i, p, t) : o.modo || "arco";
      p.modo = modo;
      p.t0 = now + (o.retardo ? o.retardo(i, p, t) : p.d * dur * 0.3);
      p.dur = dur * (0.82 + p.rnd3 * 0.36);
      if (modo === "arco") {
        const mx = (p.sx + p.tx) / 2, my = (p.sy + p.ty) / 2, dx = p.tx - p.sx, dy = p.ty - p.sy, k = (p.rnd - 0.5) * (o.curva == null ? 0.9 : o.curva);
        p.cx = mx - dy * k; p.cy = my + dx * k;
      } else if (modo === "hub") {
        const h = (o.hub && o.hub(i, p, t)) || t.hub || { x: p.tx, y: p.ty };
        const r = h.r == null ? 10 : h.r;
        p.hx = h.x + (p.rnd - 0.5) * r; p.hy = h.y + (p.rnd2 - 0.5) * r;
      } else if (modo === "caer") {
        p.cx = p.tx + (p.rnd - 0.5) * 40; p.cy = Math.min(p.sy, p.ty) - 140 - p.rnd2 * 220;
      }
      if (q0 || o.instant) { p.x = p.tx; p.y = p.ty; p.c = p.c1; p.r = p.r1; p.a = p.a1; p.llego = true; p.tl = now; } else p.llego = false;
    }
  }

  private paso(p: Particula, q: number) {
    const m = p.modo;
    if (m === "arco" || m === "caer") {
      const e = m === "caer" ? bounce(q) : ease.inOut(q), a = 1 - e;
      p.x = a * a * p.sx + 2 * a * e * p.cx + e * e * p.tx; p.y = a * a * p.sy + 2 * a * e * p.cy + e * e * p.ty;
    } else if (m === "hub") {
      if (q < 0.45) { const e = ease.inOut(q / 0.45); p.x = lerp(p.sx, p.hx, e); p.y = lerp(p.sy, p.hy, e); }
      else { const e = ease.inOut((q - 0.45) / 0.55); p.x = lerp(p.hx, p.tx, e); p.y = lerp(p.hy, p.ty, e); }
    } else { const e = ease.inOut(q); p.x = lerp(p.sx, p.tx, e); p.y = lerp(p.sy, p.ty, e); }
    p.c = q > 0.5 ? p.c1 : p.c0; p.r = lerp(p.r0, p.r1, q); p.a = lerp(p.a0, p.a1, q);
  }

  // ---------- dibujo auxiliar para las capas de rótulos ----------
  fuente(f: "sans" | "mono") {
    const v = f === "sans" ? this.fuentes[0] : this.fuentes[1];
    return (v ? v + "," : "") + (f === "sans" ? '"Manrope",system-ui,sans-serif' : '"IBM Plex Mono",ui-monospace,monospace');
  }
  tx(s: string, x: number, y: number, o: { peso?: number; t?: number; f?: "sans" | "mono"; al?: CanvasTextAlign; bl?: CanvasTextBaseline; c?: string } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    ctx.font = `${o.peso || 400} ${((o.t || 11) + 1) * this.esc}px ${this.fuente(o.f || "mono")}`;
    ctx.textAlign = o.al || "left"; ctx.textBaseline = o.bl || "middle";
    ctx.fillStyle = o.c || "rgba(234,230,221,.78)"; ctx.fillText(s, x, y);
  }
  linea(x0: number, y0: number, x1: number, y1: number, c = "rgba(234,230,221,.22)", dash?: number[], w = 1) {
    const ctx = this.ctx; if (!ctx) return;
    ctx.strokeStyle = c; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
  }

  private dibujar = (t: number) => {
    this.raf = requestAnimationFrame(this.dibujar);
    const ctx = this.ctx; if (!ctx) return;
    const q0 = quieto(), W = this.W, H = this.H;
    this.vis += (this.visObj - this.vis) * 0.12;
    // fondo: se borra del todo salvo durante los viajes (estela corta); en volumen nunca deja estela
    let viajando = false;
    if (!q0 && !this.vol) for (let i = 0; i < N; i += 7) if (!this.P[i]!.llego) { viajando = true; break; }
    ctx.globalAlpha = 1;
    if (viajando) { ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "source-over"; }
    else ctx.clearRect(0, 0, W, H);
    if (this.vis < 0.01) { this.desplazadas = 0; return; }
    if (this.capa) {
      const ka = q0 ? 1 : clamp((t - this.tCapa - 420) / 420);
      if (ka > 0) { ctx.save(); ctx.globalAlpha = ka * this.vis; this.capa(ka, t); ctx.restore(); }
    }
    const ciclo = Math.sin((t / 5000) * Math.PI * 2);
    let nd = 0, vCos = 1, vSin = 0;
    const V = this.vol;
    if (V) { const a = V.ang + (q0 ? 0 : V.amp * Math.sin((t / 11000) * Math.PI * 2)); vCos = Math.cos(a); vSin = Math.sin(a); }
    const E = this.esc, RADIO = 78 * E, EMPUJE = 20 * E, mx = this.mx, my = this.my, R = this.resp, kr = 1 + (E - 1) * 0.7;
    for (const p of this.P) {
      if (!p.llego) { const q = (t - p.t0) / p.dur; if (q >= 0) { this.paso(p, Math.min(1, q)); if (q >= 1) { p.llego = true; p.tl = t; } } }
      else if (p.f) { const f = p.f, ph = q0 ? p.rnd : (p.rnd + ((t - p.tl) * f.v) / 1000) % 1; p.x = lerp(f.x0, f.x1, ph) + (f.nx || 0) * (f.o || 0); p.y = lerp(f.y0, f.y1, ph) + (f.ny || 0) * (f.o || 0); }
      let x = p.x, y = p.y, r = p.r, al = 1;
      p.z3 += ((p.zt == null ? 0 : p.zt) - p.z3) * (q0 ? 1 : 0.07);
      if (V && p.zt != null) {
        const dx = x - V.cx, dy = y - V.cy, z = p.z3;
        const X1 = dx * vCos + z * vSin, Z1 = -dx * vSin + z * vCos, Y1 = dy * V.cb - Z1 * V.sb, Z2 = dy * V.sb + Z1 * V.cb, k = V.F / (V.F - Z2);
        x = V.cx + X1 * k; y = V.cy + Y1 * k;
        const pr = clamp((Z2 / V.zmax + 1) / 2, 0, 1); r *= 0.82 + 0.3 * pr; al = 0.48 + 0.52 * pr;
      }
      if (!q0) {
        if (R && p.a > 0.5) { const k = 1 + ciclo * R.k; x = R.x + (x - R.x) * k; y = R.y + (y - R.y) * (1 + ciclo * R.k * 0.7); }
        else { x += Math.sin(t / 900 + p.rnd * 30) * 0.5; y += Math.cos(t / 1100 + p.rnd2 * 30) * 0.5; }
      }
      p.px = x; p.py = y;
      const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
      let ox = 0, oy = 0;
      if (d2 < RADIO * RADIO) { const d = Math.sqrt(d2) || 1, fz = (1 - d / RADIO) ** 1.4 * EMPUJE; ox = (dx / d) * fz; oy = (dy / d) * fz; }
      p.ox += (ox - p.ox) * 0.25; p.oy += (oy - p.oy) * 0.25;
      x += p.ox; y += p.oy;
      if (Math.abs(p.ox) + Math.abs(p.oy) > 1.5) nd++;
      if (p.hl) r *= 1.5;
      r *= kr;
      ctx.globalAlpha = p.a * al * this.vis; ctx.fillStyle = p.c; ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }
    this.desplazadas = nd;
    ctx.globalAlpha = 1;
  };

  mostrarTip(x: number, y: number): Hit {
    const tip = this.tip, cv = this.cv;
    if (!tip || !cv) return null;
    const h = this.HIT && this.HIT(x, y);
    const enCruz = this.cruz ? this.cruz(x, y) : false;
    if (!h) { tip.style.opacity = "0"; cv.style.cursor = enCruz ? "crosshair" : ""; return null; }
    tip.innerHTML = h.html;
    const w = tip.offsetWidth;
    tip.style.left = Math.min(x + 14, this.W - w - 8) + "px"; tip.style.top = Math.min(y + 14, this.H - 60) + "px"; tip.style.opacity = "1";
    cv.style.cursor = h.clic ? "pointer" : enCruz ? "crosshair" : "";
    return h;
  }

  /** Ráfaga: unas partículas salen desde un control y llegan a una cifra; luego vuelven a su sitio. */
  private tRaf = 0;
  rafaga(desde: { x: number; y: number }, hasta: { x: number; y: number; w: number; h: number }) {
    if (!this.ultimaT || quieto()) return;
    const T = this.ultimaT.slice();
    for (let i = N - 180; i < N; i++) {
      const p = this.P[i]!;
      p.x = desde.x + (p.rnd - 0.5) * 30; p.y = desde.y + (p.rnd2 - 0.5) * 8;
      T[i] = { x: hasta.x + (p.rnd - 0.5) * hasta.w, y: hasta.y + (p.rnd2 - 0.5) * hasta.h, c: "#e08a4a", r: 1.7, a: 0.95 };
    }
    this.mover(T, { dur: 650, curva: 1.4, retardo: (i) => (i < N - 180 ? 0 : (i - (N - 180)) * 2) });
    clearTimeout(this.tRaf);
    const ult = this.ultimaT;
    this.tRaf = window.setTimeout(() => { if (this.ultimaT === ult) this.mover(ult, { dur: 1400, modo: "caer" }); }, 900);
  }
}

let unico: Motor | null = null;
export function obtenerMotor(): Motor {
  if (!unico) unico = new Motor();
  return unico;
}
