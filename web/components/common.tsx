import Link from "next/link";
import type { ReactNode } from "react";
import { routes } from "@/lib/visual";
import { MaterialIcon } from "./material-icon";

export function Heading({
  title,
  description,
}: {
  title: string;
  description: string;
  next?: [string, string];
}) {
  const index = routes.findIndex((route) => route.title === title);
  const route = routes[index];
  const next = routes[index + 1];
  return (
    <>
      <header className="xhead">
        <div className="xico">
          <MaterialIcon name={route?.icon ?? "info"} size={24} />
        </div>
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </header>
      <nav className="module-links" aria-label="Ruta del módulo">
        <Link href="/">
          <MaterialIcon name="home" />
          Inicio
        </Link>
        <span>
          <MaterialIcon name={route?.moduleIcon ?? "info"} />
          Módulo {index} de 4 · {route?.short}
        </span>
        {next && (
          <Link href={next.href}>
            <MaterialIcon name={next.moduleIcon} />
            Siguiente · {next.short}
          </Link>
        )}
      </nav>
    </>
  );
}
export function Guide({
  children,
  title = "Cómo usar esta página",
  icon = "help",
}: {
  children: ReactNode;
  title?: string;
  icon?: string;
}) {
  return (
    <details className="guide">
      <summary>
        <MaterialIcon name={icon} />
        <span>{title}</span>
      </summary>
      <div>{children}</div>
    </details>
  );
}
export function Note({
  children,
  warn = false,
}: {
  children: ReactNode;
  warn?: boolean;
}) {
  return (
    <div className={warn ? "xnote warn" : "xnote"}>
      {children}
      <span className="xwatermark">
        <MaterialIcon name={warn ? "warning" : "info"} size={68} />
      </span>
    </div>
  );
}
export function Status({
  pending,
  error,
  retry,
}: {
  pending?: boolean;
  error?: Error | null;
  retry?: () => void;
}) {
  if (pending)
    return (
      <div className="skeleton" role="status">
        <span className="sr-only">Cargando datos…</span>
      </div>
    );
  if (error)
    return (
      <div className="note warning" role="alert">
        <p>
          {error.message === "Failed to fetch"
            ? "No hay conexión con la API de ExpoTB."
            : error.message}
        </p>
        {retry && (
          <button className="button" type="button" onClick={retry}>
            Reintentar
          </button>
        )}
      </div>
    );
  return null;
}
export function Kpis({
  items,
}: {
  items: readonly (readonly [string, ReactNode, string?, string?])[];
}) {
  return (
    <dl className="xgrid kpis">
      {items.map(([label, value, detail, color]) => (
        <div
          key={label}
          className={color ? "xcard xtop" : "xcard"}
          style={{ borderTopColor: color }}
        >
          <dt className="xlabel">{label}</dt>
          <dd className="xvalue">{value}</dd>
          {detail && <dd className="xsub">{detail}</dd>}
        </div>
      ))}
    </dl>
  );
}
