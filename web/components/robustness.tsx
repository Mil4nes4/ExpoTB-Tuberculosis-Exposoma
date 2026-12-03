"use client";

import { useQuery } from "@tanstack/react-query";
import { modelLabels, robustnessQueryFor, type Robustness } from "@/lib/api";
import { useModelSet } from "@/lib/model-set";
import { bars } from "@/lib/charts";
import { number, percentage } from "@/lib/scenario";
import { Chart } from "./chart";
import { Kpis, Note } from "./common";
import { DataTable } from "./data-table";

const incomeNames: Record<string, string> = {
  LIC: "Ingreso bajo",
  LMC: "Ingreso medio bajo",
  UMC: "Ingreso medio alto",
  HIC: "Ingreso alto",
};
const order = ["ensamble", "svr", "xgboost", "random_forest"];
// Nombres cortos para que los pares quepan en el eje del gráfico.
const shortNames: Record<string, string> = {
  pm25: "PM2.5",
  clean_fuel: "Combustibles limpios",
  urban_pop: "Población urbana",
  gdp_pc: "PIB per cápita",
  hiv: "VIH",
  undernourishment: "Desnutrición",
  alcohol: "Alcohol",
  sanitation: "Saneamiento",
  health_exp: "Gasto en salud",
  bcg: "BCG",
  pop_density: "Densidad",
  water: "Agua potable",
  unemployment: "Desempleo",
  pop_65: "Mayores de 65",
  smoking: "Tabaco",
  diabetes: "Diabetes",
  u5_mortality: "Mortalidad infantil",
  life_exp: "Esperanza de vida",
  physicians: "Médicos",
  oop_exp: "Gasto de bolsillo",
  tb_success: "Éxito del tratamiento",
};
const featureName = (key: string) => shortNames[key] ?? key;
const pm = (value: { media: number; de: number } | undefined, digits = 3) =>
  value
    ? `${number(value.media, digits, digits)} ± ${number(value.de, digits, digits)}`
    : "—";

function useRobustness() {
  const { modelSet } = useModelSet();
  return useQuery(robustnessQueryFor(modelSet));
}

/* ---------- Pestaña «Por país»: validación repetida y elección del ensamble ---------- */
export function RepeatedValidation({ single }: { single?: number }) {
  const { data } = useRobustness();
  if (!data) return null;
  const ens = data.modelos.ensamble;
  const svr = data.modelos.svr;
  const folds = data.pliegues_ensamble;
  const rows = order
    .filter((id) => data.modelos[id])
    .map((id) => ({
      Modelo: modelLabels[id] ?? id,
      "R² (media ± DE)": pm(data.modelos[id]?.r2),
      "R² log": pm(data.modelos[id]?.r2_log),
      MAE: number(data.modelos[id]?.mae.media, 1, 1),
      "Sesgo en ≥ 200": number(data.modelos[id]?.sesgo_alto.media, 1, 1),
    }));
  const span = folds.r2_max - Math.min(folds.r2_min, single ?? folds.r2_min);
  const low = Math.min(folds.r2_min, single ?? folds.r2_min);
  const at = (value: number) => `${(100 * (value - low)) / (span || 1)}%`;
  return (
    <section className="panel-section robust">
      <h2>Validación por país repetida</h2>
      <p>
        Una sola partición depende de qué países caen en la prueba. Para
        comprobarlo, se repitió la validación por país {data.protocolo.semillas}{" "}
        veces con {data.protocolo.pliegues} pliegues: los{" "}
        {data.protocolo.n_paises} países pasan por la prueba en cada repetición.
      </p>
      <Kpis
        items={[
          [
            "Ensamble, R² medio",
            number(ens?.r2.media, 2, 2),
            `± ${number(ens?.r2.de, 2, 2)} entre repeticiones`,
            "#2f5f8f",
            "r2",
          ],
          [
            "SVR, R² medio",
            number(svr?.r2.media, 2, 2),
            `± ${number(svr?.r2.de, 2, 2)} entre repeticiones`,
            "#b24a2a",
            "r2",
          ],
          [
            `R² del ensamble en los ${folds.n} pliegues`,
            `${number(folds.r2_min, 2, 2)} a ${number(folds.r2_max, 2, 2)}`,
            `mediana ${number(folds.r2_mediana, 2, 2)}`,
            "#7a8a99",
          ],
        ]}
      />
      {single != null && (
        <div
          className="fold-strip"
          role="img"
          aria-label={`Los ${folds.n} pliegues van de ${number(folds.r2_min, 2, 2)} a ${number(folds.r2_max, 2, 2)}; la partición principal da ${number(single, 2, 2)}.`}
        >
          <i
            className="fold-range"
            style={{
              left: at(folds.r2_min),
              width: `calc(${at(folds.r2_max)} - ${at(folds.r2_min)})`,
            }}
          />
          <b className="fold-median" style={{ left: at(folds.r2_mediana) }} />
          <b className="fold-single" style={{ left: at(single) }} />
          <span className="fold-label single" style={{ left: at(single) }}>
            Partición principal {number(single, 2, 2)}
          </span>
          <span
            className="fold-label median"
            style={{ left: at(folds.r2_mediana) }}
          >
            Mediana {number(folds.r2_mediana, 2, 2)}
          </span>
        </div>
      )}
      <DataTable
        compact
        columns={[
          "Modelo",
          "R² (media ± DE)",
          "R² log",
          "MAE",
          "Sesgo en ≥ 200",
        ]}
        rows={rows}
        filename="expotb_validacion_por_pais_repetida.csv"
      />
      <Note>
        La partición principal (la de la tabla de arriba) quedó en el extremo
        bajo: reúne en la prueba a varios países con incidencia mucho mayor que
        la de sus pares. La cifra repetida es más representativa, aunque puede
        ser algo optimista porque los hiperparámetros se eligieron con parte de
        esos mismos países.
      </Note>
      <Note>
        <strong>¿Por qué la estimación principal es el ensamble?</strong>{" "}
        Combina tres mecanismos de aprendizaje distintos (árboles
        independientes, refuerzo secuencial y kernel), así que no depende de uno
        solo; además, el rango plausible se calibró para el ensamble y SHAP
        explica a XGBoost, que forma parte de él. Aun así, SVR obtiene mejores
        métricas en países nuevos y en la prueba temporal: por eso su estimación
        aparece junto a las demás en Predicción y queda como alternativa.
      </Note>
    </section>
  );
}

/* ---------- Pestaña «Líneas base y errores»: de dónde viene el sesgo ---------- */
export function BiasOrigin() {
  const { data } = useRobustness();
  const { modelSet } = useModelSet();
  if (!data) return null;
  const bias = data.sesgo_carga_alta;
  const top = bias.paises.filter((row) => row.parte_del_sesgo > 0).slice(0, 8);
  const shown = top.reduce((sum, row) => sum + row.parte_del_sesgo, 0);
  const weighted = data.ponderacion.modelos;
  const base = data.modelos;
  return (
    <section className="panel-section robust">
      <h3>¿De dónde viene la subestimación en incidencias altas?</h3>
      <p>
        En la partición por país, los registros con 200 casos o más por 100 000
        hab. ({bias.n_registros_alto}) se subestiman en promedio{" "}
        {number(-bias.sesgo_medio_alto, 0)} casos. Ese error se concentra en
        pocos países: los {top.length} del gráfico explican el{" "}
        {percentage(shown)} del total. Tienen mucha más tuberculosis de la que
        anticipan sus {modelSet === "completo" ? 21 : 16} indicadores, por
        factores que el modelo no mide
        (transmisión acumulada, historia de la epidemia y calidad de la
        detección).
      </p>
      <div className="wide-plot">
        <Chart
          height={Math.max(220, top.length * 34)}
          label="Parte de la subestimación en incidencias altas que aporta cada país"
          option={bars(
            [...top].reverse().map((row) => ({
              name: `${row.pais} (${number(row.observada_media, 0)} → ${number(row.estimada_media, 0)})`,
              value: 100 * row.parte_del_sesgo,
              color: "#b24a2a",
            })),
            { unit: "Parte de la subestimación (%)", labels: 0 },
          )}
        />
      </div>
      <p className="muted">
        Entre paréntesis: incidencia registrada media → estimada media (casos
        por 100 000 hab.).
      </p>
      <h3>¿Ayuda dar más peso a los registros de carga alta?</h3>
      <p>
        Se probó en la validación repetida con pesos 1, 2 y 3 según el nivel de
        incidencia (menos de 50, de 50 a 200 y 200 o más). La subestimación casi
        no cambia y empeoran el R² y la estimación de los países con incidencia
        baja, así que el modelo servido no usa pesos.
      </p>
      <DataTable
        compact
        columns={[
          "Modelo",
          "Variante",
          "R²",
          "Sesgo en ≥ 200",
          "Sesgo en < 50",
        ]}
        rows={["ensamble", "svr"].flatMap((id) =>
          [
            ["Sin pesos", base[id]],
            ["Pesos 1/2/3", weighted[id]],
          ].map(([variant, scores]) => {
            const s = scores as Robustness["modelos"][string] | undefined;
            return {
              Modelo: modelLabels[id] ?? id,
              Variante: variant as string,
              "R²": number(s?.r2.media, 3, 3),
              "Sesgo en ≥ 200": number(s?.sesgo_alto.media, 1, 1),
              "Sesgo en < 50": number(s?.sesgo_bajo.media, 1, 1),
            };
          }),
        )}
      />
      <h3>Cobertura del rango plausible por grupo de ingreso</h3>
      <p>
        En promedio, el rango del {percentage(data.intervalo.nivel)} contiene el{" "}
        {number(100 * data.intervalo.global, 1, 1)} % de los valores reales en
        países no vistos, pero no por igual en todos los grupos: es demasiado
        estrecho en ingreso medio alto y holgado en ingreso bajo.
      </p>
      <Chart
        height={220}
        label="Cobertura del rango plausible por grupo de ingreso"
        option={bars(
          ["HIC", "UMC", "LMC", "LIC"].map((group) => ({
            name: incomeNames[group] ?? group,
            value: 100 * (data.intervalo.por_ingreso[group] ?? 0),
            color: "#2f5f8f",
          })),
          {
            unit: "Cobertura (%)",
            labels: 0,
            real: 100 * data.intervalo.nivel,
            realLabel: "Nivel prometido",
          },
        )}
      />
      <p className="muted">
        La línea marca el nivel prometido ({percentage(data.intervalo.nivel)}).
      </p>
    </section>
  );
}

/* ---------- Explicabilidad: interacciones entre indicadores ---------- */
export function Interactions() {
  const { data } = useRobustness();
  if (!data) return null;
  const inter = data.interacciones;
  const pairs = inter.pares.slice(0, 6);
  return (
    <section className="panel-section robust">
      <h2>¿Pesan los indicadores por separado o combinados?</h2>
      <p>
        El modelo también aprende <strong>combinaciones</strong>: el efecto de
        un indicador cambia según el valor de otro. Con los valores de
        interacción SHAP de XGBoost ({number(inter.n_muestra, 0)} registros), el{" "}
        <strong>{percentage(inter.parte_interacciones)}</strong> de la
        influencia total corresponde a pares de indicadores y el resto a cada
        indicador por sí solo.
      </p>
      <div className="wide-plot">
        <Chart
          height={Math.max(220, pairs.length * 38)}
          label="Pares de indicadores con mayor interacción"
          option={bars(
            [...pairs].reverse().map((pair) => ({
              name: `${featureName(pair.a)} × ${featureName(pair.b)}`,
              value: pair.valor,
              color: "#7a5c99",
            })),
            { unit: "Interacción media (|SHAP|, escala log)", labels: 3 },
          )}
        />
      </div>
      <Note>
        Por ejemplo, el peso del saneamiento depende del ingreso del país y del
        acceso a combustibles limpios. Pobreza y hacinamiento no se miden a
        escala de país en estos datos, así que combinaciones como «pobreza sin
        hacinamiento» no pueden analizarse aquí; requieren datos subnacionales.
      </Note>
    </section>
  );
}

/* ---------- Limitaciones de los datos (Comparación) ---------- */
export function DataLimits() {
  return (
    <details className="guide">
      <summary>
        <span className="xi" aria-hidden="true">
          info
        </span>
        Limitaciones de los datos
      </summary>
      <ul>
        <li>
          <strong>La incidencia es una estimación de la OMS</strong>, no un
          conteo de casos: se tomó la serie publicada por Our World in Data
          (Global Tuberculosis Report), descargada el 19 de noviembre de 2026.
          La OMS revisa toda la serie histórica en cada edición, así que una
          descarga posterior puede dar otras cifras.
        </li>
        <li>
          <strong>El grupo de ingreso</strong> es la clasificación actual del
          Banco Mundial aplicada a todos los años; solo se usa para imputar.
        </li>
        <li>
          <strong>BCG:</strong> 31 países (28 de ingreso alto) no tienen ningún
          dato entre 2000 y 2019, en su mayoría porque no vacunan de forma
          universal; se les imputa la mediana de su grupo (98 % en ingreso
          alto), lo que no refleja su situación.
        </li>
        <li>
          <strong>El rango plausible</strong> refleja el error del modelo frente
          a la estimación de la OMS, no la incertidumbre de la propia
          estimación.
        </li>
      </ul>
    </details>
  );
}
