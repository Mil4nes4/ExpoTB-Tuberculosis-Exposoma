"use client";
import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useQuery } from "@tanstack/react-query";
import type { EChartsOption } from "echarts";
import { useReducedMotion } from "motion/react";
import { datasetQuery, metricsQuery } from "@/lib/api";
import {
  incomeColors,
  incomeNames,
  incomeOrder,
  incidenceColors,
  incidenceCuts,
  latestYear,
  median,
  medianByIncome,
  pearson,
  ranking,
} from "@/lib/home-data";
import { navGroups } from "@/lib/nav";
import { number } from "@/lib/scenario";
import { photos } from "@/lib/photos";
import { photoLoader } from "@/lib/image-loader";
import { Chart } from "./chart";
import { KeyArt } from "./key-art";
import { Status } from "./common";
import { NavArt } from "./nav-art";
import { PhotoCredit } from "./photo-credit";

/* ---------- qué es, para quién y qué no es ---------- */
export function AboutStrip() {
  const { data } = useQuery(metricsQuery);
  const r2 = data?.modelos.ensamble?.por_pais.prueba.r2;
  return (
    <section className="about-strip" aria-label="Qué es ExpoTB">
      <div style={{ "--c": "#b24a2a" } as CSSProperties}>
        <h2>Qué es</h2>
        <p>
          Una herramienta que estima la incidencia anual de tuberculosis de un
          país (casos nuevos por 100 000 habitantes) a partir de 21 indicadores:
          16 del entorno (aire, hogar, condiciones sociales y salud de la
          población) y cinco del sistema sanitario.
        </p>
      </div>
      <div style={{ "--c": "#2f5f8f" } as CSSProperties}>
        <h2>Para quién</h2>
        <p>
          Para quien planifica o estudia el control de la tuberculosis: equipos
          de salud pública, docentes y estudiantes que quieren comparar países y
          probar escenarios.
        </p>
      </div>
      <div style={{ "--c": "#d9732f" } as CSSProperties}>
        <h2>Qué no es</h2>
        <p>
          No es un diagnóstico ni una cifra exacta.{" "}
          {r2 != null
            ? `En países que no vio, el modelo explica cerca del ${Math.round(r2 * 100)} % de la variación; `
            : "Con países nuevos el modelo acierta solo en parte; "}
          úsalo para orientar y comparar escenarios, siempre con su rango de
          incertidumbre.
        </p>
      </div>
    </section>
  );
}

/* ---------- cifras del estudio, con conteo animado ---------- */
function CountUp({ end }: { end: number }) {
  const node = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    const element = node.current;
    if (!element || reduced) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / 1100);
          setValue(Math.round(end * (1 - Math.pow(1 - k, 3))));
          if (k < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [end, reduced]);
  const shown = reduced ? end : value;
  return (
    <strong ref={node}>
      {String(shown).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}
    </strong>
  );
}
export function StatStrip() {
  const { data, isPending, error, refetch } = useQuery(metricsQuery);
  if (!data)
    return (
      <div className="stat-strip">
        <Status
          pending={isPending}
          error={error}
          retry={() => void refetch()}
        />
      </div>
    );
  const items: [string, number, string, string][] = [
    ["#d9732f", data.n_registros, "registros país-año", "⌂"],
    ["#7a8a99", data.n_paises, "países con datos suficientes", "〰"],
    ["#d9a441", 10, "indicadores del exposoma", "▥"],
    ["#4f8a63", Object.keys(data.modelos).length, "modelos comparados", "✚"],
  ];
  return (
    <dl className="stat-strip" aria-label="Alcance del estudio">
      {items.map(([color, value, label, glyph]) => (
        <div key={label} style={{ "--c": color } as CSSProperties}>
          <i aria-hidden>{glyph}</i>
          <dd>
            <CountUp end={value} />
          </dd>
          <dt>{label}</dt>
        </div>
      ))}
    </dl>
  );
}

/* ---------- mapa que se enciende país por país ---------- */
export function HomeMap() {
  const dataset = useQuery(datasetQuery);
  const reduced = useReducedMotion();
  const holder = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState(0);
  const rows = useMemo(() => ranking(dataset.data ?? []), [dataset.data]);
  const year = dataset.data ? latestYear(dataset.data) : 0;
  const total = rows.length;
  useEffect(() => {
    const element = holder.current;
    if (!element || reduced || !total) return;
    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        timer = window.setInterval(() => {
          setLit((value) => {
            if (value + 2 >= total) window.clearInterval(timer);
            return Math.min(total, value + 2);
          });
        }, 70);
      },
      { threshold: 0.45 },
    );
    observer.observe(element);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [reduced, total]);
  const shown = reduced ? total : lit;
  const last = shown > 0 && shown < total ? rows[shown - 1] : undefined;
  const option = useMemo<EChartsOption>(
    () => ({
      tooltip: {
        trigger: "item",
        renderMode: "richText",
        formatter: (item) => {
          const entry = Array.isArray(item) ? item[0] : item;
          const row = rows.find((r) => r.iso3 === entry?.name);
          return row
            ? `${row.country}\n${number(row.incidence ?? 0)} casos por 100 000`
            : "Sin datos";
        },
      },
      visualMap: {
        type: "piecewise",
        show: false,
        pieces: incidenceColors.map((color, index) => ({
          color,
          ...(index ? { gte: incidenceCuts[index - 1] } : {}),
          ...(index < incidenceCuts.length ? { lt: incidenceCuts[index] } : {}),
        })),
        outOfRange: { color: "#e3e1d6" },
      },
      series: [
        {
          type: "map",
          map: "expo-world",
          nameProperty: "iso3",
          roam: false,
          itemStyle: {
            areaColor: "#e3e1d6",
            borderColor: "#ddd3c2",
            borderWidth: 0.6,
          },
          emphasis: {
            label: { show: false },
            itemStyle: {
              areaColor: "#f08a3c",
              borderColor: "#7a2f12",
              borderWidth: 1.5,
              shadowBlur: 16,
              shadowColor: "rgba(217,115,47,.7)",
            },
          },
          data: rows
            .slice(0, shown)
            .map((row) => ({ name: row.iso3, value: row.incidence ?? 0 })),
        },
      ],
    }),
    [rows, shown],
  );
  return (
    <div className="map-section">
      <div className="map-copy">
        <span className="eyebrow">Incidencia en {year || "…"}</span>
        <h2>Dónde pesa más la tuberculosis</h2>
        <p>
          Casos nuevos por 100 000 habitantes. Pasa el cursor sobre un país para
          verlo y abre el explorador para recorrer los años.
        </p>
        <div className="scale" aria-hidden>
          {incidenceColors.map((color) => (
            <i key={color} style={{ background: color }} />
          ))}
        </div>
        <div className="scale-labels" aria-hidden>
          <span>menos</span>
          <span>más</span>
        </div>
        <Link className="text-link" href="/explorador">
          Abrir el explorador →
        </Link>
      </div>
      <div ref={holder} className="map-glow">
        {dataset.data ? (
          <Chart
            option={option}
            world
            height={410}
            label={`Mapa mundial de la incidencia de tuberculosis en ${year}`}
          />
        ) : (
          <Status
            pending={dataset.isPending}
            error={dataset.error}
            retry={() => void dataset.refetch()}
          />
        )}
        <span className="map-caption" aria-hidden>
          {last
            ? `${last.country} · ${number(last.incidence ?? 0)}`
            : `Incidencia de TB · ${year}`}
        </span>
      </div>
    </div>
  );
}

/* ---------- cuatro mensajes con pestañas ---------- */
const tabLabels = [
  "Sigue siendo común",
  "Brecha por ingreso",
  "El humo del hogar",
  "Aire exterior",
];
export function KeyIdeas() {
  const dataset = useQuery(datasetQuery);
  const [tab, setTab] = useState(0);
  const rows = dataset.data;
  const ideas = useMemo(() => {
    if (!rows) return null;
    const last = ranking(rows);
    const top = last.slice(0, 10);
    const { years, series } = medianByIncome(rows);
    const at = (group: string) =>
      series.find((s) => s.group === group)?.values.at(-1) ?? null;
    const corr = (key: "clean_fuel" | "pm25") => {
      const pairs = last.filter((row) => row[key] != null);
      return pearson(
        pairs.map((row) => row[key] as number),
        pairs.map((row) => Math.log(Math.max(0.1, row.incidence ?? 0.1))),
      );
    };
    // Recorrido de Perú año a año, para dibujarlo sobre las dispersiones.
    const peru = rows
      .filter((row) => row.iso3 === "PER" && row.incidence != null)
      .sort((a, b) => a.year - b.year);
    return {
      peru,
      last,
      top,
      years,
      series,
      all: median(last.map((row) => row.incidence ?? 0)),
      high: at("HIC"),
      low: at("LIC"),
      fuel: corr("clean_fuel"),
      pm: corr("pm25"),
    };
  }, [rows]);
  if (!ideas)
    return (
      <Status
        pending={dataset.isPending}
        error={dataset.error}
        retry={() => void dataset.refetch()}
      />
    );
  const fmt = (value: number | null) => (value == null ? "—" : number(value));
  const peruLine = (key: "clean_fuel" | "pm25") => {
    const points = ideas.peru.filter((row) => row[key] != null);
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last || first === last) return "";
    return `La línea oscura sigue a Perú de ${first.year} a ${last.year}: su incidencia pasó de ${fmt(first.incidence)} a ${fmt(last.incidence)} casos por 100 000.`;
  };
  const fmtR = (value: number | null) =>
    value == null ? "—" : number(value, 2, 2);
  const texts: { title: string; body: string[] }[] = [
    {
      title: "La tuberculosis sigue siendo común en muchos países",
      body: [
        `En ${ideas.top[0]?.year}, ${ideas.top[0]?.country} registra ${fmt(ideas.top[0]?.incidence ?? null)} casos por 100 000 habitantes, y la mediana de los países es de ${fmt(ideas.all)} casos.`,
        "Los colores indican el grupo de ingreso de cada país.",
      ],
    },
    {
      title: "La incidencia cae a medida que sube el ingreso",
      body: [
        `La mediana de los países de ingreso bajo es de ${fmt(ideas.low)} casos por 100 000, y la de ingreso alto, de ${fmt(ideas.high)}.`,
        "El ingreso resume muchas condiciones a la vez: vivienda, alimentación y acceso a salud.",
      ],
    },
    {
      title: "Cocinar con combustibles limpios se asocia con menos casos",
      body: [
        `Entre los países con datos, la correlación entre combustibles limpios y el logaritmo de la incidencia es de ${fmtR(ideas.fuel ?? null)}.`,
        "Es una asociación entre países, no una prueba de causa: el ingreso y otros factores se mueven a la vez.",
        peruLine("clean_fuel"),
      ].filter(Boolean),
    },
    {
      title: "El aire que se respira fuera de casa también cuenta",
      body: [
        `La correlación entre PM2.5 y el logaritmo de la incidencia es de ${fmtR(ideas.pm ?? null)} en estos datos.`,
        "Ninguna variable explica sola la tuberculosis: por eso ExpoTB las combina en un modelo.",
        peruLine("pm25"),
      ].filter(Boolean),
    },
  ];
  const legend = {
    top: 0,
    icon: "circle",
    itemWidth: 10,
    itemHeight: 10,
    textStyle: { color: "#5f564c" },
  };
  const axis = (name: string, extra: object = {}) => ({
    name,
    nameLocation: "middle" as const,
    nameGap: 36,
    nameTextStyle: { color: "#5f564c" },
    axisLabel: { color: "#5f564c" },
    splitLine: { lineStyle: { color: "#e6dcc9" } },
    ...extra,
  });
  const scatter = (key: "clean_fuel" | "pm25"): EChartsOption => ({
    grid: { top: 52, left: 62, right: 18, bottom: 48 },
    legend,
    tooltip: {
      trigger: "item",
      renderMode: "richText",
      formatter: (item) => {
        const entry = Array.isArray(item) ? item[0] : item;
        const [x, y] = (entry?.value ?? []) as number[];
        return `${entry?.name ?? ""}
${
  key === "clean_fuel"
    ? `Combustibles limpios: ${number(x, 0)} %`
    : `PM2.5: ${number(x)} µg/m³`
}
Incidencia: ${number(y, 0)} por 100 000`;
      },
    },
    xAxis: {
      type: "value",
      ...axis(
        key === "clean_fuel"
          ? "Población con combustibles limpios (%)"
          : "PM2.5 (µg/m³)",
      ),
    },
    yAxis: {
      type: "log",
      min: 1,
      ...axis("Casos por 100 000 (escala log)", { nameGap: 46 }),
    },
    series: [
      ...incomeOrder.map((group) => ({
        type: "scatter" as const,
        name: incomeNames[group],
        symbolSize: 9,
        itemStyle: {
          color: incomeColors[group],
          opacity: 0.8,
          borderColor: "#fffdf8",
          borderWidth: 1,
        },
        emphasis: { scale: 1.6 },
        data: ideas.last
          .filter((row) => row.income === group && row[key] != null)
          .map((row) => ({
            value: [row[key] as number, row.incidence ?? 0],
            name: row.country,
          })),
      })),
      ...trail(key),
    ],
  });
  // Rastro de Perú: la línea se dibuja de su primer año al último y termina
  // en un punto que late. La etiqueta viaja con la punta de la línea.
  function trail(key: "clean_fuel" | "pm25") {
    const points = ideas!.peru.filter((row) => row[key] != null);
    if (points.length < 2) return [];
    const first = points[0]!;
    const last = points.at(-1)!;
    const name = `Recorrido de Perú (${first.year}–${last.year})`;
    return [
      {
        type: "line" as const,
        name,
        z: 5,
        smooth: 0.25,
        symbol: "circle",
        symbolSize: 4,
        showSymbol: true,
        lineStyle: { color: "#1f1a16", width: 2.2 },
        itemStyle: { color: "#1f1a16" },
        animationDuration: 2600,
        animationEasing: "cubicOut" as const,
        endLabel: {
          show: true,
          formatter: () => "Perú",
          color: "#1f1a16",
          fontWeight: "bold" as const,
          distance: 8,
        },
        label: {
          show: true,
          position: "left" as const,
          color: "#5f564c",
          fontSize: 11,
          formatter: (item: { dataIndex: number }) =>
            item.dataIndex === 0 ? String(first.year) : "",
        },
        data: points.map((row) => ({
          value: [row[key] as number, row.incidence ?? 0],
          name: `Perú, ${row.year}`,
        })),
      },
      {
        type: "effectScatter" as const,
        name,
        z: 6,
        symbolSize: 11,
        rippleEffect: { scale: 3, brushType: "stroke" as const },
        showEffectOn: "render" as const,
        animationDelay: 2400,
        itemStyle: {
          color: "#b24a2a",
          borderColor: "#fffdf8",
          borderWidth: 1.5,
        },
        data: [
          {
            value: [last[key] as number, last.incidence ?? 0],
            name: `Perú, ${last.year}`,
          },
        ],
      },
    ];
  }
  const options: EChartsOption[] = [
    {
      grid: { top: 52, left: 120, right: 44, bottom: 40 },
      legend,
      tooltip: {
        trigger: "item",
        renderMode: "richText",
        formatter: (item) => {
          const entry = Array.isArray(item) ? item[0] : item;
          return `${entry?.name ?? ""}
${number(entry?.value as number, 0)} casos por 100 000
${entry?.seriesName ?? ""}`;
        },
      },
      xAxis: { type: "value", ...axis("Casos por 100 000 habitantes") },
      yAxis: {
        type: "category",
        data: [...ideas.top].reverse().map((row) => row.country),
        axisLabel: { color: "#2b2520" },
        axisLine: { lineStyle: { color: "#ddd3c2" } },
      },
      // Una serie por grupo de ingreso (apiladas: cada país está en una sola)
      // para que la leyenda explique el color de cada barra.
      series: incomeOrder
        .filter((group) => ideas.top.some((row) => row.income === group))
        .map((group) => ({
          type: "bar" as const,
          name: incomeNames[group],
          stack: "ranking",
          barWidth: "62%",
          itemStyle: { color: incomeColors[group], borderRadius: [0, 3, 3, 0] },
          label: {
            show: true,
            position: "right" as const,
            color: "#5f564c",
            formatter: (item: { value: unknown }) =>
              item.value == null ? "" : number(item.value as number, 0),
          },
          data: [...ideas.top]
            .reverse()
            .map((row) =>
              row.income === group ? Math.round(row.incidence ?? 0) : null,
            ),
        })),
    },
    {
      grid: { top: 34, left: 58, right: 18, bottom: 44 },
      legend,
      tooltip: {
        trigger: "axis",
        renderMode: "richText",
        valueFormatter: (value) => number(value as number, 0),
      },
      xAxis: {
        type: "category",
        data: ideas.years,
        ...axis("Año", { nameGap: 30 }),
        splitLine: { show: false },
      },
      yAxis: {
        type: "value",
        ...axis("Mediana, casos por 100 000", { nameGap: 42 }),
      },
      series: ideas.series.map((s) => ({
        name: incomeNames[s.group],
        type: "line" as const,
        showSymbol: false,
        lineStyle: { width: 2.5 },
        itemStyle: { color: incomeColors[s.group] },
        data: s.values,
      })),
    },
    scatter("clean_fuel"),
    scatter("pm25"),
  ];
  const text = texts[tab] ?? texts[0]!;
  const figures: (readonly (readonly [string, string])[])[] = [
    [
      [
        fmt(ideas.top[0]?.incidence ?? null),
        "casos por 100 000 en " + (ideas.top[0]?.country ?? "el primer país"),
      ],
      [fmt(ideas.all), "mediana de los países"],
    ],
    [
      [fmt(ideas.low), "mediana en ingreso bajo"],
      [fmt(ideas.high), "mediana en ingreso alto"],
    ],
    [[fmtR(ideas.fuel), "correlación con combustibles limpios"]],
    [[fmtR(ideas.pm), "correlación con PM2.5"]],
  ];
  const key = (index: number) => {
    const next = (tab + index + 4) % 4;
    setTab(next);
    document.getElementById("ki-tab-" + next)?.focus();
  };
  return (
    <div className="ki-box">
      <div
        className="ki-tabs"
        role="tablist"
        aria-label="Ideas clave"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") key(1);
          if (event.key === "ArrowLeft") key(-1);
        }}
      >
        {tabLabels.map((label, index) => (
          <button
            key={label}
            id={"ki-tab-" + index}
            type="button"
            role="tab"
            aria-selected={tab === index}
            aria-controls="ki-panel"
            tabIndex={tab === index ? 0 : -1}
            onClick={() => setTab(index)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className="ki-panel"
        id="ki-panel"
        role="tabpanel"
        aria-labelledby={"ki-tab-" + tab}
      >
        <div className="ki-text" key={tab}>
          <h3>{text.title}</h3>
          {text.body.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <KeyArt tab={tab} figures={figures[tab] ?? []} />
        </div>
        <div className="ki-chartwrap">
          <Chart
            world={false}
            height={360}
            option={options[tab] ?? options[0]!}
            label={text.title}
          />
          <p className="chart-note">
            Fuente: Organización Mundial de la Salud y Banco Mundial, datos de
            la API de ExpoTB.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- banda de imagen con parallax ---------- */
export function ImageBand() {
  const band = useRef<HTMLElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = band.current?.getBoundingClientRect();
        if (!r || r.bottom < -100 || r.top > innerHeight + 100) return;
        band.current?.style.setProperty(
          "--py",
          (r.top + r.height / 2 - innerHeight / 2) * 0.12 + "px",
        );
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", update);
    };
  }, []);
  const photo = photos.cusco;
  return (
    <section ref={band} className="band" aria-label="Cusco y los Andes">
      <Image
        src={"/img/" + photo.file}
        width={photo.width}
        height={photo.height}
        alt={photo.alt}
        sizes="100vw"
        loader={photoLoader}
      />
      <div className="band-copy">
        <span className="eyebrow">Cada lugar, un entorno distinto</span>
        <p>
          Detrás de cada punto del mapa hay una ciudad, una cocina y un cielo
          concretos. ExpoTB los resume en 16 indicadores del exposoma.
        </p>
      </div>
      <p className="band-credit">
        <PhotoCredit photo={photo} />
      </p>
    </section>
  );
}

/* ---------- tarjetas de acceso ---------- */
export function DestinationCards() {
  const items = navGroups.flatMap((group) => group.items);
  return (
    <div className="pc-grid">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="pc"
          style={{ "--c": item.color } as CSSProperties}
        >
          <span className="pc-art" aria-hidden>
            <NavArt kind={item.art} />
          </span>
          <span className="pc-body">
            <b>{item.label}</b>
            <span>{item.text}</span>
            <em>Abrir →</em>
          </span>
        </Link>
      ))}
    </div>
  );
}
