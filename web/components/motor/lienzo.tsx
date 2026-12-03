"use client";
import { useEffect, useRef } from "react";
import { useEstado } from "@/lib/estado";
import { obtenerMotor, type Formacion, type OpcMover } from "./motor";

/** Lienzo único de partículas: se monta una vez en el layout y persiste entre rutas. */
export function Lienzo() {
  const cv = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const m = obtenerMotor();
    const quitar = m.montar(cv.current!, tip.current!);
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => useEstado.getState().poner({ reducido: mq.matches });
    sync();
    mq.addEventListener("change", sync);
    // para la verificación automática
    (window as unknown as { __motor: unknown }).__motor = m;
    (window as unknown as { __est: unknown }).__est = (k: "expo" | "exp" | "expl" | "pred" | "mod", v: object) => useEstado.getState().parte(k, v as never);
    return () => {
      quitar();
      mq.removeEventListener("change", sync);
    };
  }, []);
  return (
    <>
      <canvas id="c" ref={cv} aria-hidden="true" />
      <div id="tip" ref={tip} role="status" />
    </>
  );
}

/** Cambia el destino de las partículas cuando cambian las dependencias. */
export function useFormacion(f: Formacion | null, deps: unknown[], opc?: OpcMover | ((primera: boolean) => OpcMover)) {
  const primera = useRef(true);
  useEffect(() => {
    if (!f) return;
    const m = obtenerMotor();
    // espera a que el diseño esté medido (fuentes y paneles) antes de leer las zonas
    const id = requestAnimationFrame(() => {
      m.visObj = 1;
      const o = typeof opc === "function" ? opc(primera.current) : opc;
      m.establecer(f, o ?? { modo: "arco", dur: 1800 });
      primera.current = false;
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
