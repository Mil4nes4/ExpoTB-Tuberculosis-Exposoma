"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { ApiError, api, apiUrl, metricsQuery } from "@/lib/api";
import { routes } from "@/lib/visual";
import { MaterialIcon } from "./material-icon";

const Chat = dynamic(() => import("./chat").then((module) => module.Chat), {
  ssr: false,
});
export function Shell({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: (count, error) =>
              count < 2 && !(error instanceof ApiError && error.status < 500),
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <NuqsAdapter>
        <Frame>{children}</Frame>
      </NuqsAdapter>
    </QueryClientProvider>
  );
}
function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [chatLoaded, setChatLoaded] = useState(false);
  const [menu, setMenu] = useState(false);
  const health = useQuery({
    queryKey: ["health"],
    queryFn: api.health,
    refetchInterval: 45_000,
  });
  const { data: values } = useQuery(metricsQuery);
  const connected = !!health.data?.modelos_cargados.length;
  return (
    <>
      <a href="#contenido" className="skip">
        Saltar al contenido
      </a>
      <button
        className="mobile-menu button"
        aria-expanded={menu}
        aria-controls="barra-lateral"
        onClick={() => setMenu(!menu)}
      >
        <MaterialIcon name="menu" />
        Menú
      </button>
      <div className="shell">
        <aside id="barra-lateral" className="sidebar" data-open={menu}>
          <nav aria-label="Módulos">
            {["Visión general", "Análisis", "Modelos"].map((group) => (
              <div className="nav-group" key={group}>
                <span>{group}</span>
                {routes
                  .filter((route) => route.group === group)
                  .map(({ href, title, icon }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenu(false)}
                      aria-current={pathname === href ? "page" : undefined}
                    >
                      <MaterialIcon name={icon} size={16} />
                      {title}
                    </Link>
                  ))}
              </div>
            ))}
          </nav>
          <div className="sidebar-meta">
            <div className="xbrand">
              <Link href="/">
                <b>ExpoTB</b>
                <span>Exposoma y tuberculosis</span>
              </Link>
            </div>
            <div
              className="api-state"
              data-error={!connected && !health.isPending}
              role="status"
            >
              <MaterialIcon
                name={connected ? "check_circle" : "error"}
                size={20}
              />
              <div>
                <span>
                  {health.isPending
                    ? "Conectando con la API…"
                    : connected
                      ? "API conectada"
                      : "API no disponible"}
                </span>
                {!health.isPending && (
                  <>
                    {" "}
                    en <a href={apiUrl}>{apiUrl}</a>
                  </>
                )}
              </div>
            </div>
            {values && (
              <dl className="xside">
                {[
                  ["registros", values.n_registros],
                  ["países", values.n_paises],
                  ["modelos", Object.keys(values.modelos).length],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <details>
              <summary>
                <MaterialIcon name="database" />
                Fuentes de datos
              </summary>
              <p>
                Incidencia de tuberculosis: Organización Mundial de la Salud,
                vía Our World in Data. Indicadores del exposoma y grupo de
                ingreso: Banco Mundial. Periodo 2000–2019.
              </p>
            </details>
            <details>
              <summary>
                <MaterialIcon name="account_tree" />
                Cómo se estima
              </summary>
              <ol className="xsteplist">
                <li>Se integran las dos fuentes por país y año.</li>
                <li>
                  Se imputan los faltantes con la mediana de su grupo de
                  ingreso.
                </li>
                <li>
                  Se entrenan seis modelos y un ensamble
                  {values?.optimizacion?.activa &&
                    ", con hiperparámetros elegidos por búsqueda aleatoria"}
                  .
                </li>
                <li>
                  Se evalúan con tres protocolos: aleatorio, por país y
                  temporal.
                </li>
                <li>Se explica cada estimación con SHAP.</li>
              </ol>
            </details>
            <details>
              <summary>
                <MaterialIcon name="api" />
                Para desarrolladores
              </summary>
              <p>
                Documentación interactiva de la API:{" "}
                <a href={apiUrl + "/docs"}>{apiUrl}/docs</a>
              </p>
            </details>
            <p className="sidebar-caption">
              Prototipo académico del curso de Inteligencia Artificial,
              FISI-UNMSM. No es una herramienta clínica.
            </p>
          </div>
          <div id="controles-laterales" />
        </aside>
        <main id="contenido" tabIndex={-1}>
          {children}
          <footer className="xfoot">
            <span>
              <b>Fuentes:</b> Organización Mundial de la Salud (Global
              Tuberculosis Report, vía Our World in Data) y Banco Mundial (World
              Development Indicators), 2000–2019.
            </span>
            <span>
              Prototipo académico. No es una herramienta clínica ni de
              diagnóstico.
            </span>
          </footer>
        </main>
      </div>
      {chatLoaded ? (
        <Chat />
      ) : (
        <button
          type="button"
          className="button primary chat-launch"
          onClick={() => setChatLoaded(true)}
        >
          <MaterialIcon name="chat" />
          Pregúntale a ExpoTB
        </button>
      )}
    </>
  );
}
