"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { glossary, type GlossaryKey } from "@/lib/glossary";

const WIDTH = 288;
const MARGIN = 12;

// Término con definición breve. Se abre al pasar el cursor, al enfocarlo con
// el teclado o al tocarlo, y se cierra con Escape, al salir o al desplazarse.
// La definición se dibuja sobre <body> para que ningún contenedor la recorte
// y se ubica debajo del término sin salirse de la pantalla.
export function Term({
  id,
  children,
  icon = false,
}: {
  id: GlossaryKey;
  children?: ReactNode;
  /** Solo muestra un ícono de ayuda junto al texto que ya está en pantalla. */
  icon?: boolean;
}) {
  const tip = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<CSSProperties | null>(null);
  const entry = glossary[id];
  const show = () => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(WIDTH, innerWidth - 2 * MARGIN);
    const center = rect.left + rect.width / 2;
    const left = Math.min(
      Math.max(center - width / 2, MARGIN),
      innerWidth - width - MARGIN,
    );
    // Cerca del borde inferior se abre hacia arriba.
    const up = rect.bottom + 170 > innerHeight && rect.top > 170;
    setPosition({
      ...(up
        ? { bottom: innerHeight - rect.top + 10 }
        : { top: rect.bottom + 10 }),
      left,
      width,
      ["--arrow" as string]: `${center - left}px`,
    });
  };
  const hide = () => setPosition(null);
  useEffect(() => {
    if (!position) return;
    addEventListener("scroll", hide, { passive: true, capture: true });
    addEventListener("resize", hide);
    return () => {
      removeEventListener("scroll", hide, { capture: true });
      removeEventListener("resize", hide);
    };
  }, [position]);
  return (
    <span
      className={icon ? "term term-icon" : "term"}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      <button
        ref={trigger}
        type="button"
        className="term-trigger"
        aria-expanded={!!position}
        aria-describedby={position ? tip : undefined}
        aria-label={icon ? `Qué es ${entry.term}` : undefined}
        onClick={show}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(event) => {
          if (event.key === "Escape") hide();
        }}
      >
        {icon ? "?" : (children ?? entry.term)}
      </button>
      {position &&
        createPortal(
          <span
            role="tooltip"
            id={tip}
            className={"bottom" in position ? "term-tip up" : "term-tip"}
            style={position}
          >
            <strong>{entry.term}</strong>
            {entry.text}
          </span>,
          document.body,
        )}
    </span>
  );
}
