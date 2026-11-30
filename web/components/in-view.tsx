"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

// Monta su contenido cuando está cerca de la pantalla. Evita descargar el
// código de los gráficos y los datos de las secciones que aún no se ven.
export function InView({
  children,
  minHeight,
  margin = "500px",
}: {
  children: ReactNode;
  minHeight: number;
  margin?: string;
}) {
  const node = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const element = node.current;
    if (seen || !element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true);
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [seen, margin]);
  return (
    <div ref={node} style={seen ? undefined : { minHeight }}>
      {seen ? children : null}
    </div>
  );
}
