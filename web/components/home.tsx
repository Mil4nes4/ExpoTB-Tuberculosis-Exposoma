"use client";
import { useQuery } from "@tanstack/react-query";
import { number, percentage } from "@/lib/scenario";
import { metricsQuery } from "@/lib/api";
import { Guide, Kpis, Note } from "./common";
import { ExposomeSection } from "./exposome-section";
import { InView } from "./in-view";
import { HomeHero } from "./home-hero";
import {
  AboutStrip,
  DestinationCards,
  HomeMap,
  ImageBand,
  KeyIdeas,
  StatStrip,
} from "./home-parts";

export function Home() {
  const { data } = useQuery(metricsQuery);
  const ensemble = data?.modelos.ensamble;
  return (
    <>
      <HomeHero />
      <AboutStrip />
      <StatStrip />
      <section className="home-section">
        <InView minHeight={470}>
          <HomeMap />
        </InView>
      </section>
      <section className="home-section">
        <span className="eyebrow">Ideas clave</span>
        <h2>Cuatro mensajes que dejan los datos</h2>
        <InView minHeight={640}>
          <KeyIdeas />
        </InView>
      </section>
      <section className="home-section expo">
        <span className="eyebrow">¿Qué es el exposoma?</span>
        <h2>Todo lo que nos rodea también cuenta</h2>
        <p className="section-lead">
          Es el conjunto de exposiciones que acumulamos a lo largo de la vida.
          ExpoTB mira cuatro dimensiones con 16 indicadores. Baja para
          recorrerlas o elige una.
        </p>
        <ExposomeSection pinned />
      </section>
      <ImageBand />
      {ensemble && (
        <section className="home-section">
          <h2>¿Qué tan confiable es la estimación?</h2>
          <Kpis
            items={[
              [
                "R² con países ya vistos",
                number(ensemble.prueba.r2, 2, 2),
                "partición aleatoria: optimista",
                "#7a8a99",
                "r2",
              ],
              [
                "R² en países nuevos",
                number(ensemble.por_pais.prueba.r2, 2, 2),
                "países que el modelo no vio: cifra realista",
                "#2f5f8f",
                "r2",
              ],
              [
                "Error medio en países nuevos",
                number(ensemble.por_pais.prueba.mae, 0),
                "casos por 100 000 hab. (MAE)",
                "#2f5f8f",
                "mae",
              ],
              ...(data?.intervalo?.cobertura_por_pais != null
                ? [
                    [
                      `Rango plausible al ${percentage(data.intervalo.nivel)}`,
                      percentage(data.intervalo.cobertura_por_pais),
                      "de los países no vistos cayó dentro",
                      "#4f8a63",
                      "intervalo",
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
      <section className="home-section">
        <h2>¿Por dónde seguir?</h2>
        <DestinationCards />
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
          vida. Aquí se aproxima con 16 indicadores; el modelo suma cinco de
          contexto sanitario.
        </p>
        <p>
          <strong>Incidencia.</strong> Casos nuevos estimados durante un año por
          cada 100 000 habitantes.
        </p>
      </Guide>
    </>
  );
}
