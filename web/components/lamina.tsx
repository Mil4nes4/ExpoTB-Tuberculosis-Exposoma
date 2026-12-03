"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { metricsQuery } from "@/lib/api";
import { routes } from "@/lib/visual";

const miles = (value: number) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

// Ficha técnica bajo el encabezado de cada módulo: código de lámina, panel,
// tamaño de la muestra y fuentes, en rótulos de ficha de laboratorio. Las
// cifras salen de las métricas de la API (las mismas del pie de página).
export function FichaTecnica({ index }: { index: number }) {
  const { data } = useQuery(metricsQuery);
  const items: readonly (readonly [string, string])[] = [
    ["Lámina", `0${index} / 04`],
    ["Panel", "2000–2019"],
    ["Países", data ? miles(data.n_paises) : "…"],
    ["Registros", data ? miles(data.n_registros) : "…"],
    ["Modelos", data ? String(Object.keys(data.modelos).length) : "…"],
    ["Fuentes", "OMS · Banco Mundial"],
    ["Uso", "Prototipo académico, no clínico"],
  ];
  return (
    <dl className="ficha-tecnica" aria-label="Ficha técnica del módulo">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Pie de lámina: anterior y siguiente, para recorrer los módulos en orden
// sin volver al menú.
export function LaminaPie({ title }: { title: string }) {
  const index = routes.findIndex((route) => route.title === title);
  const prev = routes[index - 1];
  const next = routes[index + 1] ?? routes[0];
  const code = (route: (typeof routes)[number]) => {
    const n = routes.indexOf(route);
    return n === 0 ? "Portada" : `Lámina 0${n}`;
  };
  return (
    <nav className="lamina-pie" aria-label="Módulo anterior y siguiente">
      {prev ? (
        <Link href={prev.href} rel="prev">
          <small>← Anterior · {code(prev)}</small>
          <strong>{prev.title}</strong>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.href} rel="next" data-side="next">
          <small>
            {routes[index + 1] ? "Siguiente" : "Volver"} · {code(next)} →
          </small>
          <strong>{next.title}</strong>
        </Link>
      )}
    </nav>
  );
}

const DIGITS = "0123456789".split("");

// Odómetro: solo ruedan las cifras que cambian. El valor completo queda como
// texto para lectores de pantalla; las columnas son decorativas.
export function Odometro({ value }: { value: number | undefined }) {
  const text = value == null ? "" : String(value);
  return (
    <span className="odometro">
      <span className="sr-only">{text}</span>
      <span aria-hidden className="odo-digits">
        {[...text].map((digit, place) => (
          <span key={place} className="odo-col">
            <span style={{ transform: `translateY(-${Number(digit) * 10}%)` }}>
              {DIGITS.map((n) => (
                <i key={n}>{n}</i>
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
