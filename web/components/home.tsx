"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { dimensions, percentage } from "@/lib/scenario";
import { metricsQuery } from "@/lib/api";
import { routes } from "@/lib/visual";
import { Guide, Kpis, Note, Status } from "./common";
import { MaterialIcon } from "./material-icon";

const dimensionIcons = ["air", "home", "groups", "biotech"];
const descriptions = [
  "mapa mundial, ranking y evolución por país",
  "simula indicadores y estima la incidencia",
  "métricas con tres protocolos de validación",
  "contribución de cada indicador y dimensión (SHAP)",
];
export function Home() {
  const { data, isPending, error, refetch } = useQuery(metricsQuery);
  const ensemble = data?.modelos.ensamble;
  return (
    <>
      <header className="xbanner">
        <span className="xline" aria-hidden />
        <div className="xmain">
          <span className="xeyebrow">
            <i aria-hidden />
            Exposoma y tuberculosis
          </span>
          <h1 className="xtitle">
            Expo<em>TB</em>
          </h1>
          <p className="xheadline">
            Aprendizaje automático para estimar la incidencia de tuberculosis
          </p>
          <p className="xlead">
            Se estima la incidencia anual de tuberculosis por país (casos nuevos
            por 100 000 habitantes) a partir de diez indicadores del exposoma y
            se explica su contribución a la estimación.
          </p>
        </div>
        <nav className="xsteps" aria-label="Acciones de ExpoTB">
          {[routes[1], routes[2], routes[4]].map((route, index) => (
            <Link className="xstep" key={route.href} href={route.href}>
              <b aria-hidden>{String(index + 1).padStart(2, "0")}</b>
              <MaterialIcon name={route.moduleIcon} />
              {route.short}
            </Link>
          ))}
        </nav>
      </header>
      {data ? (
        <Kpis
          items={[
            [
              "Registros país-año",
              String(data.n_registros).replace(/\B(?=(\d{3})+(?!\d))/g, " "),
              "2000–2019",
            ],
            ["Países", data.n_paises, "con datos completos suficientes"],
            ["Indicadores", 10, "en cuatro dimensiones"],
            [
              "Modelos",
              Object.keys(data.modelos).length,
              "caja blanca, negra y ensamble",
            ],
          ]}
        />
      ) : (
        <Status
          pending={isPending}
          error={error}
          retry={() => void refetch()}
        />
      )}
      {ensemble && (
        <section>
          <h2>¿Qué tan confiable es la estimación?</h2>
          <Kpis
            items={[
              [
                "R² con países ya vistos",
                ensemble.prueba.r2.toFixed(2),
                "partición aleatoria: optimista",
                "#94A3B8",
              ],
              [
                "R² en países nuevos",
                ensemble.por_pais.prueba.r2.toFixed(2),
                "países que el modelo no vio: cifra realista",
                "#2563EB",
              ],
              [
                "Error medio en países nuevos",
                ensemble.por_pais.prueba.mae.toFixed(0),
                "casos por 100 000 hab. (MAE)",
                "#2563EB",
              ],
              ...(data?.intervalo?.cobertura_por_pais != null
                ? [
                    [
                      `Rango plausible al ${percentage(data.intervalo.nivel)}`,
                      percentage(data.intervalo.cobertura_por_pais),
                      "de los países no vistos cayó dentro",
                      "#0F766E",
                    ] as const,
                  ]
                : []),
            ]}
          />
          <Note warn>
            Valores del ensamble. Si se mezclan países al azar, el modelo
            reconoce países que ya vio y el R² parece muy alto; con países que
            nunca vio, el R² baja de forma marcada. Por eso ExpoTB sirve para{" "}
            <strong>orientar y comparar escenarios</strong>, siempre con su
            rango de incertidumbre, y no para dar una cifra exacta de un país.
          </Note>
        </section>
      )}
      <section>
        <h2>Las cuatro dimensiones del exposoma</h2>
        <div className="xgrid">
          {dimensions.map(({ name, color, description }, index) => (
            <article key={name} className="xcard">
              <div className="xbadge" style={{ background: color }}>
                <MaterialIcon
                  name={dimensionIcons[index] ?? "info"}
                  size={20}
                />
              </div>
              <h3>{name}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2>Cómo usar la herramienta</h2>
        <div className="module-grid">
          {routes.slice(1).map(({ href, title, icon }, index) => (
            <Link key={href} href={href}>
              <MaterialIcon name={icon} />
              <span>
                <strong>{index === 3 ? "Explicabilidad" : title}</strong>:{" "}
                {descriptions[index]}
              </span>
            </Link>
          ))}
        </div>
      </section>
      <Note warn>
        Los resultados orientan la priorización de intervenciones, pero no
        sustituyen la vigilancia epidemiológica ni constituyen un diagnóstico.
        La incidencia estimada depende de la calidad de los datos de la OMS y
        del Banco Mundial.
      </Note>
      <Guide title="Guía rápida de ExpoTB">
        <ol>
          <li>Consultar el mapa y comparar países en el Explorador.</li>
          <li>Ajustar los indicadores en Predicción y escenarios.</li>
          <li>
            Revisar el desempeño de los modelos y consultar la contribución de
            cada factor.
          </li>
        </ol>
        <p>
          <strong>Exposoma.</strong> Conjunto de exposiciones a lo largo de la
          vida. Aquí se aproxima con diez indicadores.
        </p>
        <p>
          <strong>Incidencia.</strong> Casos nuevos estimados durante un año por
          cada 100 000 habitantes.
        </p>
      </Guide>
    </>
  );
}
