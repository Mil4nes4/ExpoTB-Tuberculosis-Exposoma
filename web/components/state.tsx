"use client";

import { useEffect, useState } from "react";

type Shape = "panel" | "chart" | "cards";

// Estados de carga y de error de las páginas de análisis.
// El esqueleto conserva la clase "skeleton" mientras hay una carga en curso.
function Bars() {
  const heights = [34, 58, 46, 72, 52, 84, 62, 40];
  return (
    <svg viewBox="0 0 240 100" aria-hidden className="sk-art">
      <path d="M8 92h224" className="sk-axis" />
      {heights.map((h, i) => (
        <rect
          key={i}
          x={14 + i * 28}
          y={92 - h}
          width="18"
          height={h}
          rx="3"
          style={{ animationDelay: `${i * 90}ms` }}
        />
      ))}
    </svg>
  );
}

export function LoadState({
  pending,
  error,
  retry,
  shape = "panel",
  label = "Cargando datos",
}: {
  pending?: boolean;
  error?: Error | null;
  retry?: () => void;
  shape?: Shape;
  label?: string;
}) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const id = window.setTimeout(() => setSlow(true), 4000);
    return () => {
      window.clearTimeout(id);
      setSlow(false);
    };
  }, [pending]);
  if (pending)
    return (
      <div className={`skeleton sk-${shape}`} role="status">
        {shape === "cards" && (
          <div className="sk-cards" aria-hidden>
            <span />
            <span />
            <span />
            <span />
          </div>
        )}
        <Bars />
        <p className="sk-text">
          {label}…
          {slow && (
            <small>
              Despertando el servidor, puede tardar hasta un minuto.
            </small>
          )}
        </p>
      </div>
    );
  if (error)
    return (
      <div className="state-error" role="alert">
        <svg viewBox="0 0 96 64" aria-hidden>
          <rect x="4" y="22" width="30" height="20" rx="10" />
          <rect x="62" y="22" width="30" height="20" rx="10" />
          <rect x="33" y="30.5" width="8" height="3" rx="1.5" className="cord" />
          <rect x="55" y="30.5" width="8" height="3" rx="1.5" className="cord" />
          <path
            d="M46.5 20.5 L39.2 32.6 Q38.6 33.6 39.8 33.6 H44 L41.6 43.2 Q41.4 44.2 42.1 43.4 L50.4 31.6 Q51 30.6 49.8 30.6 H45.9 L48.2 21.2 Q48.3 20 46.5 20.5Z"
            className="spark"
          />
          <circle cx="20" cy="32" r="3" />
          <circle cx="76" cy="32" r="3" />
        </svg>
        <div>
          <strong>No se pudieron cargar los datos</strong>
          <p>
            {error.message === "Failed to fetch"
              ? "No hay conexión con la API de ExpoTB. Si el servidor estaba dormido, vuelve a intentarlo en unos segundos."
              : error.message}
          </p>
          {retry && (
            <button className="button primary" type="button" onClick={retry}>
              Reintentar
            </button>
          )}
        </div>
      </div>
    );
  return null;
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="state-empty">
      <svg viewBox="0 0 120 80" aria-hidden>
        <ellipse cx="60" cy="72" rx="34" ry="4" className="ground" />
        <path d="M60 66C46 52 40 44 40 34a20 20 0 0 1 40 0c0 10-6 18-20 32z" />
        <circle cx="60" cy="34" r="7" className="dot" />
      </svg>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
