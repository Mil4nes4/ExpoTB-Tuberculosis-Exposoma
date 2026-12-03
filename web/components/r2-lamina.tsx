"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "motion/react";
import { modelLabels, modelType, type Metrics } from "@/lib/api";
import { number } from "@/lib/scenario";

const protocols = ["aleatorio", "por_pais", "temporal"] as const;
type Protocol = (typeof protocols)[number];
const names: Record<Protocol, string> = {
  aleatorio: "Partición aleatoria",
  por_pais: "Países no vistos",
  temporal: "Años futuros",
};
const titles: Record<Protocol, string> = {
  aleatorio: "Con registros al azar, el R² parece muy alto",
  por_pais: "Con países nuevos, el R² se desploma",
  temporal: "Con años futuros de países conocidos, el R² se sostiene",
};
const typeColors: Record<string, string> = {
  "Caja blanca": "#7a8a99",
  "Caja negra": "#b24a2a",
  Ensamble: "#2f5f8f",
};
const ROW = 46;

// Cifra que cuenta desde el valor anterior hasta el nuevo (como un contador),
// con salida suave. Con movimiento reducido salta directo al valor final.
export function useCountTo(target: number, duration = 900) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) {
      from.current = target;
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      const value = start + (target - start) * eased;
      from.current = value;
      setShown(value);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduced]);
  return reduced ? target : shown;
}

function Counter({ value, digits }: { value: number; digits: number }) {
  const shown = useCountTo(value);
  return <>{number(shown, digits, digits)}</>;
}

function scoresOf(metrics: Metrics, id: string, protocol: Protocol) {
  const model = metrics.modelos[id]!;
  return protocol === "aleatorio"
    ? model.prueba
    : protocol === "temporal"
      ? model.temporal
      : model.por_pais.prueba;
}

// Lámina con el R² de los siete modelos en el protocolo elegido. La cifra
// grande es la del ensamble (la estimación que sirve la web); las barras se
// reordenan y crecen al cambiar de protocolo, y al pasar el cursor (o con el
// teclado) cada fila muestra su detalle.
export function R2Lamina({ metrics }: { metrics: Metrics }) {
  const [protocol, setProtocol] = useState<Protocol>("por_pais");
  const ids = Object.keys(metrics.modelos);
  const [focus, setFocus] = useState(
    ids.includes("ensamble") ? "ensamble" : (ids[0] ?? ""),
  );
  const rows = ids
    .map((id) => ({ id, ...scoresOf(metrics, id, protocol) }))
    .sort((a, b) => b.r2 - a.r2);
  const baseline = metrics.linea_base?.mediana_global?.[protocol]?.r2;
  const values = [
    ...protocols.flatMap((key) =>
      ids.map((id) => scoresOf(metrics, id, key).r2),
    ),
    // Escala fija entre protocolos: incluye todas las líneas base.
    ...protocols.map(
      (key) => metrics.linea_base?.mediana_global?.[key]?.r2 ?? 0,
    ),
  ];
  const lo = Math.min(-0.2, Math.floor(Math.min(...values) * 5) / 5);
  const x = (value: number) => ((value - lo) / (1 - lo)) * 100;
  const ticks: number[] = [];
  for (let t = lo; t <= 1.0001; t += 0.2) ticks.push(Math.round(t * 10) / 10);
  const ensemble = metrics.modelos.ensamble ? "ensamble" : rows[0]?.id;
  const ens = ensemble ? scoresOf(metrics, ensemble, protocol) : undefined;
  const random = ensemble
    ? scoresOf(metrics, ensemble, "aleatorio")
    : undefined;
  const country = ensemble
    ? scoresOf(metrics, ensemble, "por_pais")
    : undefined;
  const best = rows[0];
  const detail = rows.find((row) => row.id === focus) ?? rows[0];
  const caption =
    protocol === "aleatorio"
      ? `Los registros de un mismo país quedan a ambos lados de la partición, así que el modelo reconoce países que ya vio. El ensamble llega a ${number(ens?.r2, 3, 3)}.`
      : protocol === "por_pais"
        ? `Ningún año de los países de prueba se usó para entrenar. El ensamble pasa de ${number(random?.r2, 3, 3)} (partición aleatoria) a ${number(country?.r2, 3, 3)}: explica cerca del ${Math.round((country?.r2 ?? 0) * 100)} % de la variación en un país nuevo.`
        : `Se entrena con 2000–2015 y se evalúa con 2016–2019 de los mismos países. El ensamble obtiene ${number(ens?.r2, 3, 3)}; la cifra para un país nuevo sigue siendo la de países no vistos (${number(country?.r2, 3, 3)}).`;
  return (
    <section className="r2-lamina panel-section" aria-labelledby="r2-titulo">
      <span className="eyebrow">Comparación de modelos · R² de prueba</span>
      <h3 id="r2-titulo" aria-live="polite">
        {titles[protocol]}
      </h3>
      <div className="r2-head">
        <div className="r2-big">
          <strong>
            <Counter value={ens?.r2 ?? 0} digits={3} />
          </strong>
          <span>R² del ensamble · {names[protocol].toLowerCase()}</span>
        </div>
        <div className="segments r2-switch" role="group" aria-label="Protocolo">
          {protocols.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={protocol === key}
              onClick={() => setProtocol(key)}
            >
              {names[key]}
            </button>
          ))}
        </div>
      </div>
      <div
        className="r2-plate"
        style={{ "--r2-h": rows.length * ROW + "px" } as CSSProperties}
      >
        <div className="r2-axis" aria-hidden>
          <span />
          <div className="r2-axis-track">
            {ticks.map((tick) => (
              <i
                key={tick}
                className={
                  tick === 0
                    ? "zero"
                    : Math.round(Math.abs(tick) * 10) % 4 === 2
                      ? "minor"
                      : undefined
                }
                style={{ left: x(tick) + "%" }}
              >
                <em>{number(tick, 1, 1)}</em>
              </i>
            ))}
            {baseline != null && (
              <b className="r2-base" style={{ left: x(baseline) + "%" }}>
                <em>línea base</em>
              </b>
            )}
          </div>
          <span />
        </div>
        <ol className="r2-rows" style={{ height: rows.length * ROW }}>
          {rows.map((row, rank) => {
            const type = modelType(row.id);
            const left = x(Math.min(0, row.r2));
            const width = Math.abs(x(row.r2) - x(0));
            return (
              <li
                key={row.id}
                tabIndex={0}
                aria-label={`${modelLabels[row.id] ?? row.id}: R² ${number(row.r2, 3, 3)}, MAE ${number(row.mae, 1, 1)}`}
                data-focus={detail?.id === row.id}
                style={{ transform: `translateY(${rank * ROW}px)` }}
                onPointerEnter={() => setFocus(row.id)}
                onFocus={() => setFocus(row.id)}
              >
                <span className="r2-name">
                  {modelLabels[row.id] ?? row.id}
                  <small>{type}</small>
                </span>
                <span className="r2-track">
                  <span
                    className="r2-bar"
                    style={{
                      left: left + "%",
                      width: width + "%",
                      background: typeColors[type],
                    }}
                  />
                </span>
                <span className="r2-value">
                  <Counter value={row.r2} digits={3} />
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      {detail && (
        <dl className="r2-detail" aria-live="polite">
          <div>
            <dt>Modelo</dt>
            <dd>
              {modelLabels[detail.id] ?? detail.id}
              <small> · {modelType(detail.id)}</small>
            </dd>
          </div>
          <div>
            <dt>R²</dt>
            <dd>{number(detail.r2, 3, 3)}</dd>
          </div>
          <div>
            <dt>MAE</dt>
            <dd>{number(detail.mae, 1, 1)}</dd>
          </div>
          <div>
            <dt>RMSE</dt>
            <dd>{number(detail.rmse, 1, 1)}</dd>
          </div>
          <div>
            <dt>Puesto</dt>
            <dd>
              {rows.indexOf(detail) + 1} de {rows.length}
            </dd>
          </div>
        </dl>
      )}
      <p className="muted r2-caption">
        {caption} Mejor modelo en este protocolo:{" "}
        <strong>{modelLabels[best?.id ?? ""] ?? best?.id}</strong> (
        {number(best?.r2, 3, 3)}). La línea base predice siempre la mediana
        mundial
        {baseline != null ? ` (R² ${number(baseline, 3, 3)})` : ""}; la línea
        continua marca R² = 0. MAE y RMSE en casos por 100 000 hab.
      </p>
    </section>
  );
}
