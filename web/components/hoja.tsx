"use client";
// Celular (≤ 768 px): los paneles forman una hoja inferior que se sube o se baja, con pestañas
// internas cuando la página tiene varios paneles. En escritorio no se muestra nada.
import { useEffect, useLayoutEffect } from "react";
import { useEstado, type Estado } from "@/lib/estado";
import { Sub } from "./ui";

const NIVELES: Estado["hoja"][] = ["min", "medio", "max"];
const avisar = () => requestAnimationFrame(() => dispatchEvent(new Event("expotb:hoja")));

/** Pestañas solo para celular. `fija`: la hoja queda alta y sin botones (paneles que no acompañan a una figura). */
export function Hoja<T extends string>({ op, valor, cambiar, fija, etiqueta = "Paneles" }: { op?: [T, string][]; valor?: T; cambiar?: (v: T) => void; fija?: boolean; etiqueta?: string }) {
  const hoja = useEstado((s) => s.hoja);
  const poner = useEstado((s) => s.poner);
  const nivel = fija ? "max" : hoja;
  // cada página empieza con la hoja a media altura
  useEffect(() => { poner({ hoja: "medio" }); }, [poner]);
  useLayoutEffect(() => {
    document.documentElement.dataset.hoja = nivel;
    avisar();
  }, [nivel]);
  useEffect(() => () => { delete document.documentElement.dataset.hoja; }, []);
  const i = NIVELES.indexOf(nivel);
  const ir = (d: number) => { const n = NIVELES[Math.max(0, Math.min(2, i + d))]!; poner({ hoja: n }); };
  if (fija && !op) return null;
  return (
    <div className="hoja-barra solo-movil">
      {op && valor != null && cambiar ? <Sub etiqueta={etiqueta} op={op} valor={valor} cambiar={(v) => { cambiar(v); if (!fija && hoja === "min") poner({ hoja: "medio" }); }} /> : <span className="hoja-tit">{nivel === "min" ? "Panel oculto" : ""}</span>}
      {!fija && (
        <span className="hoja-btns">
          <button type="button" className="hoja-btn" aria-label="Reducir panel" title="Reducir panel" disabled={i === 0} onClick={() => ir(-1)}>▾</button>
          <button type="button" className="hoja-btn" aria-label="Ampliar panel" title="Ampliar panel" disabled={i === 2} onClick={() => ir(1)}>▴</button>
        </span>
      )}
    </div>
  );
}
