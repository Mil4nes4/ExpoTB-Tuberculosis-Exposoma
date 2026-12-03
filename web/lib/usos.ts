"use client";
import { useEffect, useState } from "react";

/** Valor que solo cambia cuando deja de cambiar durante `ms` milisegundos. */
export function useDiferido<T>(v: T, ms = 250): T {
  const [d, set] = useState(v);
  useEffect(() => {
    const id = setTimeout(() => set(v), ms);
    return () => clearTimeout(id);
  }, [v, ms]);
  return d;
}

/** Lee y escribe parámetros de la URL sin recargar (vista, modo, etc.). */
export function leerParam(nombre: string): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(nombre);
}
export function ponerParams(p: Record<string, string | null>) {
  const u = new URL(window.location.href);
  for (const [k, v] of Object.entries(p)) {
    if (v == null) u.searchParams.delete(k);
    else u.searchParams.set(k, v);
  }
  window.history.replaceState(window.history.state, "", u.pathname + (u.search ? u.search : ""));
}
