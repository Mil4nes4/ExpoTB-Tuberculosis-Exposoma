import Link from "next/link";
import type { ReactNode } from "react";
import { photos, type PhotoKey } from "@/lib/photos";
import { routes } from "@/lib/visual";
import { HeadingPhoto } from "./heading-photo";
import { FichaTecnica } from "./lamina";
import { MaterialIcon } from "./material-icon";
import { PhotoCredit } from "./photo-credit";
import { Term } from "./term";
import type { GlossaryKey } from "@/lib/glossary";

// Foto de cada página de análisis y encuadre para que el sujeto quede a la derecha
const headingPhotos: Record<string, { photo: PhotoKey; position: string }> = {
  "Explorador del exposoma": { photo: "cusco", position: "50% 62%" },
  "Predicción y escenarios": { photo: "barrio", position: "50% 55%" },
  "Comparación de modelos": { photo: "salud", position: "50% 45%" },
  "Explicabilidad (SHAP)": { photo: "aire", position: "50% 40%" },
};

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
  const art = headingPhotos[title];
  return (
    <>
      <header className={art ? "xhead xhead-photo" : "xhead"}>
        {art && <HeadingPhoto name={art.photo} position={art.position} />}
        <div className="xico">
          <MaterialIcon name={route?.icon ?? "info"} size={24} />
        </div>
        <div className="xhead-copy">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {art && (
          <p className="xhead-credit">
            <PhotoCredit photo={photos[art.photo]} />
          </p>
        )}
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
      <FichaTecnica index={index} />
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
      {/* Ícono decorativo dibujado con ::before para que no cuente como texto. */}
      <span
        className="xwatermark xi"
        aria-hidden="true"
        data-icon={warn ? "warning" : "info"}
      />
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
  items: readonly (readonly [
    string,
    ReactNode,
    string?,
    string?,
    GlossaryKey?,
  ])[];
}) {
  return (
    <dl className="xgrid kpis">
      {items.map(([label, value, detail, color, help]) => (
        <div
          key={label}
          className={color ? "xcard xtop" : "xcard"}
          style={{ borderTopColor: color }}
        >
          <dt className="xlabel">
            {label}
            {help && <Term id={help} icon />}
          </dt>
          <dd className="xvalue">{value}</dd>
          {detail && <dd className="xsub">{detail}</dd>}
        </div>
      ))}
    </dl>
  );
}
