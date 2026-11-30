"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, apiUrl, metricsQuery } from "@/lib/api";
import { MaterialIcon } from "./material-icon";

// Pie de página: estado de la API, fuentes, método y créditos.
export function SiteFooter() {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: api.health,
    refetchInterval: 45_000,
  });
  const { data: values } = useQuery(metricsQuery);
  const connected = !!health.data?.modelos_cargados.length;
  return (
    <footer className="site-foot">
      <div className="site-foot-in">
        <div className="sf-brand">
          <Link href="/" className="sh-brand">
            <span className="sh-mark" aria-hidden />
            ExpoTB
          </Link>
          <p>
            Prototipo académico del curso de Inteligencia Artificial,
            FISI-UNMSM. No es una herramienta clínica ni de diagnóstico.
          </p>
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
                  <dd>{String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div>
          <h2>Fuentes de datos</h2>
          <p>
            Incidencia de tuberculosis: Organización Mundial de la Salud (Global
            Tuberculosis Report), vía Our World in Data. Indicadores del
            exposoma y grupo de ingreso: Banco Mundial. Periodo 2000–2019.
          </p>
          <p>
            Documentación de la API:{" "}
            <a href={apiUrl + "/docs"}>{apiUrl}/docs</a>
          </p>
        </div>
        <div>
          <h2>Cómo se estima</h2>
          <ol className="xsteplist">
            <li>Se integran las dos fuentes por país y año.</li>
            <li>
              Se imputan los faltantes con la mediana de su grupo de ingreso.
            </li>
            <li>
              Se entrenan seis modelos y un ensamble
              {values?.optimizacion?.activa &&
                ", con hiperparámetros elegidos por búsqueda aleatoria"}
              .
            </li>
            <li>
              Se evalúan con tres protocolos: aleatorio, por país y temporal.
            </li>
            <li>Se explica cada estimación con SHAP.</li>
          </ol>
        </div>
      </div>
      <nav className="sf-links" aria-label="Módulos de ExpoTB">
        {(
          [
            ["/explorador", "Explorador"],
            ["/prediccion", "Predicción"],
            ["/comparacion", "Comparación"],
            ["/explicabilidad", "Explicabilidad"],
            ["/exposoma", "Exposoma"],
          ] as const
        ).map(([href, text]) => (
          <Link key={href} href={href}>
            {text}
          </Link>
        ))}
      </nav>
      <p className="sf-disclaimer">
        <MaterialIcon name="health_and_safety" size={18} />
        Herramienta educativa: no sustituye el criterio clínico ni la
        vigilancia epidemiológica oficial.
      </p>
      <p className="sf-credits">
        Fotografías de Wikimedia Commons con licencias Creative Commons; autoría
        y licencia junto a cada imagen y en{" "}
        <a href="/img/CREDITOS.md">/img/CREDITOS.md</a>.
      </p>
    </footer>
  );
}
