"use client";
import { useEffect, useRef } from "react";

// País compartido entre páginas: el último país elegido en el Explorador,
// Predicción o Explicabilidad se guarda en el navegador y se usa como punto
// de partida en las demás páginas cuando la dirección no trae uno.
const KEY = "expotb-pais";

export function readSharedCountry() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveSharedCountry(code: string) {
  try {
    if (code) localStorage.setItem(KEY, code);
    else localStorage.removeItem(KEY);
  } catch {
    // Sin almacenamiento (modo privado o bloqueado): cada página va por su cuenta.
  }
}

/**
 * Sincroniza el país de la página con el país compartido.
 * - Cuando la página está lista (`ready`) y la dirección no trae país, aplica
 *   el guardado si la página lo conoce (`known`).
 * - Después, cada cambio de país se guarda para las demás páginas.
 * - Con `enabled` en falso (por ejemplo, un enlace compartido con un
 *   escenario) no toca nada.
 */
export function useSharedCountry({
  current,
  apply,
  ready,
  known,
  enabled = true,
}: {
  current: string | null | undefined;
  apply: (code: string) => void;
  ready: boolean;
  known: (code: string) => boolean;
  enabled?: boolean;
}) {
  const started = useRef(false);
  const callbacks = useRef({ apply, known });
  useEffect(() => {
    callbacks.current = { apply, known };
  });
  useEffect(() => {
    if (!enabled || !ready) return;
    if (!started.current) {
      started.current = true;
      if (!current) {
        const saved = readSharedCountry();
        if (saved && callbacks.current.known(saved))
          callbacks.current.apply(saved);
        return;
      }
    }
    saveSharedCountry(current ?? "");
  }, [current, enabled, ready]);
}
