"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { quieto, useEstado } from "@/lib/estado";
import { descargarCsv } from "@/lib/csv";
import type { Tabla } from "@/lib/exportar";
import { ease, fmt } from "@/lib/meta";

type R = { l: number; t: number; w: number; h: number };
/** Mueve la píldora de un grupo hasta el botón activo; se estira (inhala) por el camino. */
export function usePildora(cont: React.RefObject<HTMLElement | null>, clave: unknown) {
  const ant = useRef<R | null>(null);
  useLayoutEffect(() => {
    const el = cont.current; if (!el) return;
    const mover = (suave: boolean) => {
      const pil = el.querySelector<HTMLElement>(":scope > .pil"), btn = el.querySelector<HTMLElement>('[aria-selected="true"],[aria-current="page"]');
      if (!pil) return;
      if (!btn) { pil.style.width = "0px"; return; }
      const to = { l: btn.offsetLeft, t: btn.offsetTop, w: btn.offsetWidth, h: btn.offsetHeight }, fr = ant.current;
      ant.current = to;
      const k = (r: R) => ({ transform: `translate(${r.l}px,${r.t}px)`, width: r.w + "px", height: r.h + "px" });
      Object.assign(pil.style, k(to));
      if (!suave || !fr || quieto() || fr.t !== to.t || (fr.l === to.l && fr.w === to.w)) return;
      const u = { l: Math.min(fr.l, to.l), t: to.t, w: Math.max(fr.l + fr.w, to.l + to.w) - Math.min(fr.l, to.l), h: to.h };
      pil.animate([k(fr), { ...k(u), offset: 0.45 }, k(to)], { duration: 520, easing: "cubic-bezier(.6,0,.2,1)" });
    };
    mover(true);
    const ro = new ResizeObserver(() => mover(false));
    ro.observe(el);
    document.fonts?.ready.then(() => mover(false));
    return () => ro.disconnect();
  }, [cont, clave]);
}

export function Sub<T extends string>({ op, valor, cambiar, sec, etiqueta, apretado, className }: {
  op: [T, ReactNode, string?][]; valor: T; cambiar: (v: T) => void; sec?: boolean; etiqueta: string; apretado?: boolean; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  usePildora(ref, valor + op.length);
  const tecla = (e: React.KeyboardEvent, j: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = op[(j + (e.key === "ArrowRight" ? 1 : op.length - 1)) % op.length]!;
    cambiar(n[0]);
    requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  };
  return (
    <div ref={ref} className={`sub${sec ? " sec2" : ""}${apretado ? " apretado" : ""}${className ? " " + className : ""}`} role="tablist" aria-label={etiqueta}>
      <span className="pil" />
      {op.map(([v, t, title], j) => (
        <button key={v} type="button" role="tab" aria-selected={v === valor} tabIndex={v === valor ? 0 : -1} title={title} onClick={() => v !== valor && cambiar(v)} onKeyDown={(e) => tecla(e, j)}>
          {t}
        </button>
      ))}
    </div>
  );
}

/** Título que entra palabra por palabra. */
export function Pal({ texto }: { texto: string }) {
  const [ver, setVer] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => requestAnimationFrame(() => setVer(true))); return () => cancelAnimationFrame(id); }, []);
  return (
    <span className={ver ? "visible" : ""}>
      {/* el texto completo para lectores de pantalla; las palabras animadas quedan ocultas para ellos */}
      <span className="sr">{texto}</span>
      {texto.split(" ").map((w, i) => (
        <span key={i} aria-hidden="true">
          <span className="pal"><span style={{ transitionDelay: `${i * 60}ms` }}>{w}</span></span>{" "}
        </span>
      ))}
    </span>
  );
}

/** Cifra que cuenta hasta su valor. */
export function Contar({ v, dec = 0, dur = 900, suf = "", className, id }: { v: number | null | undefined; dec?: number; dur?: number; suf?: string; className?: string; id?: string }) {
  const ref = useRef<HTMLSpanElement>(null), ult = useRef(0);
  const pausa = useEstado((s) => s.pausa || s.reducido);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (v == null || !Number.isFinite(v)) { el.textContent = "—"; return; }
    const ini = ult.current; ult.current = v;
    if (pausa || ini === v) { el.textContent = fmt(v, dec) + suf; return; }
    const t0 = performance.now(); let raf = 0;
    const f = (t: number) => { const q = Math.min(1, (t - t0) / dur); el.textContent = fmt(ini + (v - ini) * ease.out(q), dec) + suf; if (q < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [v, dec, dur, suf, pausa]);
  return <span ref={ref} className={className} id={id}>{v == null ? "—" : "0"}</span>;
}

/** Texto que se descifra al aparecer. */
export function Descifrar({ texto }: { texto: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (quieto()) { el.textContent = texto; return; }
    const ch = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789#%+/", t0 = performance.now(); let raf = 0;
    const paso = (t: number) => { const p = Math.min(1, (t - t0) / 600), n = Math.floor(p * texto.length); el.textContent = texto.slice(0, n) + texto.slice(n).replace(/\S/g, () => ch[(Math.random() * ch.length) | 0]!); if (p < 1) raf = requestAnimationFrame(paso); else el.textContent = texto; };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [texto]);
  return <span ref={ref}>{texto}</span>;
}

/** Aviso dentro de un panel mientras la API responde o si falla. */
export function Aviso({ error, texto = "Consultando la API de ExpoTB…" }: { error?: string | null; texto?: string }) {
  if (error) return <p className="nota ambar" role="alert">{error} Se reintentará al volver a esta sección.</p>;
  return <p className="mini cargando" aria-live="polite"><i /><i /><i /> {texto}</p>;
}
export const ESPERA = "Despertando la API de ExpoTB (puede tardar un minuto)…";

/** Botón «Descargar CSV» (UTF-8 con BOM, «;» y coma decimal) con los datos de la vista. */
export function BotonCsv({ tabla, className = "" }: { tabla: () => Tabla | null; className?: string }) {
  return (
    <button
      type="button"
      className={`btn sec chico csv ${className}`.trim()}
      onClick={() => {
        const t = tabla();
        if (t) descargarCsv(t.nombre, t.columnas, t.filas);
      }}
    >
      Descargar CSV
    </button>
  );
}
