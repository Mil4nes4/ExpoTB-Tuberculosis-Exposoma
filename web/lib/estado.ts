"use client";
// Estado compartido entre páginas (se conserva al navegar): país elegido, movimiento y
// la configuración de cada sección.
import { create } from "zustand";
import type { Clave } from "./meta";

export type SubExp = "globo" | "serie" | "ranking" | "comparar" | "ficha";
export type Estado = {
  pausa: boolean;
  reducido: boolean;
  /** Celular: altura de la hoja inferior con los paneles. */
  hoja: "min" | "medio" | "max";
  pais: string;
  expo: { dim: string; ind: Clave | null; pais: string };
  pred: { pais: string; yi: number | null; cambios: Partial<Record<Clave, number>>; ref: number | null; modo: "dim" | "ind" };
  expl: { sub: "global" | "anios" | "inter"; g: "ind" | "dim"; pais: string; a: number; b: number | null; corte: number; par: number };
  mod: { sub: "r2" | "robustez"; prot: "aleatorio" | "por_pais" | "temporal"; sel: string };
  exp: { sub: SubExp; modo: "3d" | "2d"; var: Clave | "inc"; yi: number | null; comp: string[]; orden: "mayor" | "menor"; grupo: string };
  poner: (p: Partial<Omit<Estado, "poner" | "parte">>) => void;
  parte: <K extends "expo" | "pred" | "expl" | "mod" | "exp">(k: K, v: Partial<Estado[K]>) => void;
};

export const useEstado = create<Estado>((set) => ({
  pausa: false,
  reducido: false,
  hoja: "medio",
  pais: "PER",
  expo: { dim: "todas", ind: null, pais: "PER" },
  pred: { pais: "PER", yi: null, cambios: {}, ref: null, modo: "dim" },
  expl: { sub: "global", g: "ind", pais: "ZAF", a: 0, b: null, corte: 0.5, par: 0 },
  mod: { sub: "r2", prot: "aleatorio", sel: "ensamble" },
  exp: { sub: "globo", modo: "3d", var: "inc", yi: null, comp: ["PER", "IND", "ZAF", "BRA"], orden: "mayor", grupo: "todos" },
  poner: (p) => set(p),
  parte: (k, v) => set((s) => ({ [k]: { ...s[k], ...v } }) as Partial<Estado>),
}));

/** Movimiento automático detenido (pausa o preferencia del sistema). El cursor sigue empujando puntos. */
export const quieto = () => {
  const s = useEstado.getState();
  return s.pausa || s.reducido;
};
