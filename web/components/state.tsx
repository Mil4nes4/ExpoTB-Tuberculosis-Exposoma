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
          <path d="M34 32h6M56 32h6" />
          <path d="M44 24l-4 8h6l-4 8" className="spark" />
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
