"use client";
// Lienzo WebGL del Explorador. Se importa con next/dynamic (sin SSR) solo en /explorador,
// así three.js y la geometría del mundo no pesan en el resto de páginas.
import { useEffect, useRef, useState } from "react";
import { obtenerMotor } from "@/components/motor/motor";
import type { Dataset } from "@/lib/datos";
import { quieto } from "@/lib/estado";
import { Globo, type Avisos, type EstadoGlobo, type Esquirlas, type Mundo } from "./globo";

let geometria: Promise<[Mundo, Esquirlas]> | null = null;
const cargarGeometria = () =>
  (geometria ??= Promise.all([
    fetch("/world.geojson").then((r) => r.json() as Promise<Mundo>),
    fetch("/esquirlas.json").then((r) => r.json() as Promise<Esquirlas>),
  ]).catch((e: unknown) => {
    geometria = null;
    throw e;
  }));

type Props = {
  D: Dataset;
  st: EstadoGlobo;
  avisos: Avisos;
  zonaLibre: () => { l: number; r: number; t: number; b: number };
  etqs: React.RefObject<HTMLDivElement | null>;
  cruz: React.RefObject<HTMLDivElement | null>;
  listo: (ok: boolean, error?: string) => void;
};

export default function VistaGlobo({ D, st, avisos, zonaLibre, etqs, cruz, listo }: Props) {
  const cv = useRef<HTMLCanvasElement>(null);
  const globo = useRef<Globo | null>(null);
  const ultimo = useRef(st);
  ultimo.current = st;
  const av = useRef(avisos);
  av.current = avisos;
  const zl = useRef(zonaLibre);
  zl.current = zonaLibre;
  const [, forzar] = useState(0);

  useEffect(() => {
    let vivo = true;
    cargarGeometria().then(
      ([mundo, esq]) => {
        if (!vivo || !cv.current || !etqs.current || !cruz.current) return;
        const tip = document.getElementById("tip") as HTMLElement;
        const g = new Globo(cv.current, etqs.current, cruz.current, tip, () => zl.current(), mundo, esq, D, ultimo.current,
          { elegirPais: (i) => av.current.elegirPais(i), irSub: (s) => av.current.irSub(s) }, quieto);
        globo.current = g;
        const m = obtenerMotor();
        m.HIT = null; m.cruz = null;
        // espera un cuadro para que el panel esté medido
        requestAnimationFrame(() => { if (vivo) { g.entrar(m); listo(true); forzar((n) => n + 1); } });
        (window as unknown as { __globo: unknown }).__globo = g;
      },
      () => vivo && listo(false, "No se pudo cargar la geometría del mapa."),
    );
    return () => {
      vivo = false;
      const g = globo.current;
      if (g) { g.salir(obtenerMotor()); g.destruir(); globo.current = null; }
      delete (window as unknown as { __globo?: unknown }).__globo;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    globo.current?.actualizar(st);
  }, [st]);

  return <canvas id="g" ref={cv} aria-label="Mapa del mundo con esquirlas de color por país" role="img" />;
}
