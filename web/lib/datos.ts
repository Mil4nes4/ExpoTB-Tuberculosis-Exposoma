"use client";
// Acceso a la API de ExpoTB desde el navegador (a través del puente /api/expotb) con caché en memoria
// y reintentos: el servicio gratuito de Render puede tardar casi un minuto en despertar.
import { useEffect, useState } from "react";
import { mediana, TODAS, type Clave } from "./meta";
import type { ModelSet } from "./model-set";

export type Conj = ModelSet;
export type Puntajes = { r2: number; mae: number; rmse: number; r2_log?: number; rmsle?: number };
export type MetricasModelo = {
  prueba: Puntajes;
  temporal: Puntajes;
  por_pais: { prueba: Puntajes; cv?: Record<string, { media: number; std: number }> };
  temporal_repetido?: { origenes: Record<string, Puntajes> };
};
export type Metricas = {
  n_registros: number;
  n_paises: number;
  modelos: Record<string, MetricasModelo>;
  linea_base?: Record<string, { aleatorio: Puntajes; por_pais: Puntajes; temporal: Puntajes }>;
  intervalo?: { nivel: number; q_inf: number; q_sup: number; cobertura_por_pais?: number | null };
};
export type Shap = { features: Record<string, number>; dimensions: Record<string, number> };
export type Explicacion = Shap & { base_value_log: number };
export type Intervalo = { ensamble: number; inferior: number; superior: number; nivel: number; cobertura_por_pais?: number | null };
type MediaDe = { media: number; de: number };
export type Robustez = {
  protocolo: { semillas: number; pliegues: number; n_paises: number; advertencia: string };
  modelos: Record<string, { r2: MediaDe; mae: MediaDe; sesgo_alto: MediaDe }>;
  pliegues_ensamble: { n: number; r2_min: number; r2_mediana: number; r2_max: number };
  ponderacion: { pesos: Record<string, number>; modelos: Record<string, { r2: MediaDe }> };
  intervalo: { nivel: number; global: number; por_ingreso: Record<string, number>; por_incidencia: Record<string, number> };
  sesgo_carga_alta: {
    r2_particion: number;
    n_registros_alto: number;
    sesgo_medio_alto: number;
    paises: { iso3: string; pais: string; n: number; observada_media: number; estimada_media: number; parte_del_sesgo: number }[];
  };
  interacciones?: {
    modelo: string;
    n_muestra: number;
    parte_interacciones: number;
    efectos_principales: Record<string, number>;
    pares: { a: string; b: string; valor: number }[];
  };
};
export type ConjuntoInfo = { id: Conj; por_defecto: boolean; indicadores: Clave[]; dimensiones: Record<string, Clave[]>; disponible: boolean };
export type Pais = { i: string; n: string; r: string | null; g: string | null; s: (number | null)[]; a: Record<Clave, (number | null)[]> };
export type Dataset = {
  anios: number[];
  paises: Pais[];
  porIso: Record<string, Pais>;
  orden: Pais[];
  medAnio: (number | null)[];
  medVarAnio: Record<Clave, (number | null)[]>;
};

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
export class ErrorApi extends Error {}

async function pedir<T>(url: string, init?: RequestInit, intentos = 4): Promise<T> {
  let ultimo = "La API de ExpoTB no está disponible.";
  for (let n = 0; n < intentos; n++) {
    try {
      const r = await fetch(url, init);
      if (r.ok) return (await r.json()) as T;
      const det = (await r.json().catch(() => null)) as { detail?: string } | null;
      ultimo = det?.detail ?? ultimo;
      if (r.status < 500) throw new ErrorApi(ultimo);
    } catch (e) {
      if (e instanceof ErrorApi) throw e;
    }
    await espera(1500 * (n + 1));
  }
  throw new ErrorApi(ultimo);
}

const cache = new Map<string, Promise<unknown>>();
function cacheado<T>(clave: string, fn: () => Promise<T>): Promise<T> {
  let p = cache.get(clave) as Promise<T> | undefined;
  if (!p) {
    p = fn();
    p.catch(() => cache.delete(clave));
    cache.set(clave, p);
  }
  return p;
}

const g = <T,>(ruta: string, conj?: Conj) =>
  cacheado<T>(`${ruta}|${conj ?? ""}`, () => pedir<T>(`/api/expotb/${ruta}${conj ? `?conjunto=${conj}` : ""}`));

export const api = {
  metricas: (c: Conj) => g<Metricas>("metrics", c),
  shapGlobal: (c: Conj) => g<Shap>("explain/global", c),
  robustez: (c: Conj) => g<Robustez>("robustez", c),
  conjuntos: () => g<ConjuntoInfo[]>("conjuntos"),
  modelos: (c: Conj) => g<{ id: string; nombre: string; tipo: string }[]>("models", c),
  dataset: () => cacheado("dataset", async () => prepararDataset(await pedir<{ anios: number[]; paises: Pais[] }>("/api/datos"))),
  // cálculos: se recuerdan por entrada para no repetir consultas al volver atrás
  predecir: (c: Conj, cuerpo: Entrada) => post<Record<string, number>>("predict", c, cuerpo),
  intervalo: (c: Conj, cuerpo: Entrada) => post<Intervalo>("predict/intervalo", c, cuerpo),
  explicar: (c: Conj, cuerpo: Entrada) => post<Explicacion>("explain", c, cuerpo),
};
export type Entrada = Partial<Record<Clave, number | null>> & { income?: string | null };
function post<T>(ruta: string, c: Conj, cuerpo: Entrada) {
  const json = JSON.stringify(cuerpo);
  return cacheado<T>(`${ruta}|${c}|${json}`, () =>
    pedir<T>(`/api/expotb/${ruta}?conjunto=${c}`, { method: "POST", headers: { "content-type": "application/json" }, body: json }, 3),
  );
}

function prepararDataset(d: { anios: number[]; paises: Pais[] }): Dataset {
  const porIso = Object.fromEntries(d.paises.map((p) => [p.i, p]));
  const orden = [...d.paises].sort((a, b) => a.n.localeCompare(b.n, "es"));
  const medAnio = d.anios.map((_, j) => mediana(d.paises.map((p) => p.s[j])));
  const medVarAnio = Object.fromEntries(TODAS.map((k) => [k, d.anios.map((_, j) => mediana(d.paises.map((p) => p.a[k][j])))])) as Record<Clave, (number | null)[]>;
  return { ...d, porIso, orden, medAnio, medVarAnio };
}

/** Valor del año; si falta, el último anterior o el primero posterior (solo para describir y colorear). */
export function valor(ds: Dataset, p: Pais, k: Clave | "inc", yi: number): number | null {
  const s = k === "inc" ? p.s : p.a[k];
  for (let d = 0; d < ds.anios.length; d++) {
    if (yi - d >= 0 && s[yi - d] != null) return s[yi - d]!;
    if (k === "inc" && yi + d < ds.anios.length && s[yi + d] != null) return s[yi + d]!;
  }
  if (k !== "inc") for (let j = yi + 1; j < ds.anios.length; j++) if (s[j] != null) return s[j]!;
  return null;
}
/** Fila que se envía a la API: el registro del país y año tal cual (los vacíos los imputa la API). */
export function entradaDe(p: Pais, yi: number, claves: readonly Clave[]): Entrada {
  const e: Entrada = { income: p.g };
  for (const k of claves) e[k] = p.a[k][yi] ?? null;
  return e;
}

/** Hook mínimo para promesas con estado de carga y error. */
export function useRecurso<T>(fn: (() => Promise<T>) | null, deps: unknown[]) {
  const [estado, set] = useState<{ datos: T | null; error: string | null; cargando: boolean }>({ datos: null, error: null, cargando: !!fn });
  useEffect(() => {
    if (!fn) return;
    let vivo = true;
    set((s) => ({ ...s, cargando: true, error: null }));
    fn().then(
      (datos) => vivo && set({ datos, error: null, cargando: false }),
      (e: unknown) => vivo && set((s) => ({ ...s, error: e instanceof Error ? e.message : "Error inesperado.", cargando: false })),
    );
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return estado;
}
