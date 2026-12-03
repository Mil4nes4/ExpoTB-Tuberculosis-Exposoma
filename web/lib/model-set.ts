"use client";
import { useEffect } from "react";
import { create } from "zustand";

// Modelo elegido, compartido por Predicción, Explicabilidad y Comparación.
// «exposoma» (16 indicadores) es el modelo por defecto; «completo» (21) suma
// cinco indicadores de contexto sanitario y estima con más precisión.
export type ModelSet = "exposoma" | "completo";
export const modelSets: {
  id: ModelSet;
  label: string;
  short: string;
  detail: string;
}[] = [
  {
    id: "exposoma",
    label: "Exposoma (16 indicadores)",
    short: "Exposoma",
    detail:
      "Solo factores del exposoma. Es el modelo por defecto y el que se usa para explicar el papel del entorno.",
  },
  {
    id: "completo",
    label: "Completo (21 indicadores)",
    short: "Completo",
    detail:
      "Suma cinco indicadores de contexto sanitario (mortalidad infantil, esperanza de vida, médicos, gasto de bolsillo y éxito del tratamiento). Estima con más precisión, pero esos indicadores no son exposoma y en parte dependen de la propia TB.",
  },
];
export const DEFAULT_MODEL_SET: ModelSet = "exposoma";
const KEY = "expotb-modelo";

export const isModelSet = (value: unknown): value is ModelSet =>
  value === "exposoma" || value === "completo";

export const useModelSet = create<{
  modelSet: ModelSet;
  setModelSet: (value: ModelSet) => void;
}>((set) => ({
  modelSet: DEFAULT_MODEL_SET,
  setModelSet: (modelSet) => {
    try {
      localStorage.setItem(KEY, modelSet);
    } catch {
      // Sin almacenamiento: la elección dura mientras la página esté abierta.
    }
    set({ modelSet });
  },
}));

/** Recupera la última elección guardada en el navegador (una vez, al montar). */
export function useRestoreModelSet() {
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (isModelSet(saved) && saved !== useModelSet.getState().modelSet)
        useModelSet.setState({ modelSet: saved });
    } catch {
      // Sin almacenamiento: se queda el modelo por defecto.
    }
  }, []);
}
