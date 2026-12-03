"use client";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { exposomeDimensions, features, type Feature } from "@/lib/scenario";
import { photos, type PhotoKey } from "@/lib/photos";
import { photoLoader } from "@/lib/image-loader";
import { ExposomeScene } from "./exposome-scene";
import { PhotoCredit } from "./photo-credit";

const meta: readonly {
  name: string;
  sub: string;
  color: string;
  glyph: string;
  text: string;
  photo: PhotoKey;
}[] = [
  {
    name: "Aire exterior",
    sub: "Dimensión externa",
    color: "#7a8a99",
    glyph: "〰",
    text: "Las partículas finas (PM2.5) salen de fábricas, tráfico e incendios y pueden llegar a los pulmones. En ExpoTB resumen el aire que se respira fuera de casa.",
    photo: "aire",
  },
  {
    name: "Hogar",
    sub: "Dimensión del hogar",
    color: "#d9732f",
    glyph: "⌂",
    text: "Cocinar con leña o carbón llena la vivienda de humo. Se mide el acceso a combustibles limpios para cocinar y a saneamiento básico.",
    photo: "hogar",
  },
  {
    name: "Condiciones sociales",
    sub: "Dimensión social",
    color: "#d9a441",
    glyph: "▥",
    text: "Vivir en ciudad y contar con recursos cambia el acceso a vivienda, salud y alimentación. Se resume con población urbana, ingreso por persona y gasto en salud.",
    photo: "barrio",
  },
  {
    name: "Salud de la población",
    sub: "Dimensión biológica",
    color: "#4f8a63",
    glyph: "✚",
    text: "El VIH y la desnutrición debilitan las defensas del organismo; el consumo de alcohol y la cobertura de BCG completan el contexto sanitario de un país.",
    photo: "salud",
  },
];

function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () => matchMedia(query).matches,
    () => false,
  );
}

const STICKY_TOP = 84;

// Exposoma en cuatro dimensiones. En pantallas amplias la sección queda fija
// y la cámara viaja al bajar; en las demás avanza sola o por pestañas.
export function ExposomeSection({ pinned = false }: { pinned?: boolean }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const wide = useMedia("(min-width: 900px)");
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const pin = pinned && wide && !still;
  const box = useRef<HTMLDivElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const global = useQuery({
    // La portada habla del exposoma: siempre usa ese modelo.
    queryKey: ["shap", "global", "exposoma"],
    queryFn: () => api.global("exposoma"),
  });

  const range = useCallback(
    () =>
      (box.current?.offsetHeight ?? 0) - (sticky.current?.offsetHeight ?? 0),
    [],
  );
  // Dimensión según el avance del scroll
  useEffect(() => {
    if (!pin) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const top = box.current?.getBoundingClientRect().top ?? 0;
        const progress = Math.max(
          0,
          Math.min(0.999, (STICKY_TOP - top) / Math.max(1, range())),
        );
        box.current?.style.setProperty("--p", progress.toFixed(3));
        setActive(Math.floor(progress * 4));
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [pin, range]);
  // Avance automático cuando está a la vista y no hay scroll anclado
  useEffect(() => {
    const node = stage.current;
    if (pin || still || !auto || !node) return;
    let timer = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearInterval(timer);
        if (entry?.isIntersecting)
          timer = window.setInterval(
            () => setActive((value) => (value + 1) % 4),
            7000,
          );
      },
      { threshold: 0.55 },
    );
    observer.observe(node);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [pin, still, auto]);

  const go = (index: number) => {
    if (pin) {
      const top = box.current?.getBoundingClientRect().top ?? 0;
      scrollTo({
        top: scrollY + top - STICKY_TOP + ((index + 0.5) / 4) * range(),
        behavior: "smooth",
      });
      return;
    }
    setAuto(false);
    setActive(index);
  };
  const onKey = (event: React.KeyboardEvent) => {
    if (!["ArrowRight", "ArrowLeft"].includes(event.key)) return;
    event.preventDefault();
    const next = (active + (event.key === "ArrowRight" ? 1 : 3)) % 4;
    go(next);
    document.getElementById("expo-tab-" + next)?.focus();
  };

  const current = meta[active] ?? meta[0]!;
  const keys = (exposomeDimensions[active]?.keys ?? []) as readonly Feature[];
  const importance = global.data?.features;
  const total = importance
    ? Object.values(importance).reduce((sum, value) => sum + Math.abs(value), 0)
    : 0;
  const photo = photos[current.photo];

  return (
    <div
      ref={box}
      className="expo-scroll"
      data-pinned={pin}
      style={{ "--c": current.color } as CSSProperties}
    >
      <div ref={sticky} className="expo-sticky">
        <div className="expo-grid">
          <div ref={stage} className="expo-stage" data-active={active}>
            <ExposomeScene id="expo" active={active} />
            <div className="expo-badge">
              <i style={{ background: current.color }} />
              <span>{current.sub}</span>
            </div>
            <ol
              className="expo-steps"
              aria-label="Pasos del recorrido"
              style={{ "--step": active } as CSSProperties}
            >
              {meta.map((item, index) => (
                <li key={item.name}>
                  <button
                    type="button"
                    aria-current={active === index ? "step" : undefined}
                    data-done={index < active}
                    style={{ "--c": item.color } as CSSProperties}
                    onClick={() => go(index)}
                  >
                    <span aria-hidden>{index + 1}</span>
                    <small>
                      <span className="sr-only">Paso {index + 1}: </span>
                      <span className="step-name">{item.name}</span>
                    </small>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className="expo-side">
            <div
              className="expo-tabs"
              role="tablist"
              aria-label="Dimensiones del exposoma"
              onKeyDown={onKey}
            >
              {meta.map((item, index) => (
                <button
                  key={item.name}
                  id={"expo-tab-" + index}
                  type="button"
                  role="tab"
                  aria-selected={active === index}
                  aria-controls="expo-detail"
                  tabIndex={active === index ? 0 : -1}
                  style={{ "--c": item.color } as CSSProperties}
                  data-auto={auto && !pin && !still && active === index}
                  onClick={() => go(index)}
                >
                  <span aria-hidden>{item.glyph}</span> {item.name}
                  <small>{item.sub}</small>
                </button>
              ))}
            </div>
            <div
              className="expo-detail"
              id="expo-detail"
              role="tabpanel"
              aria-labelledby={"expo-tab-" + active}
              key={active}
            >
              <h3>{current.name}</h3>
              <p>{current.text}</p>
              <ul>
                {keys.map((key) => {
                  const share =
                    importance && total
                      ? (Math.abs(importance[key] ?? 0) / total) * 100
                      : null;
                  return (
                    <li key={key}>
                      <div>
                        <span>{features[key].label}</span>
                        <strong>
                          {share == null ? "…" : share.toFixed(0) + " %"}
                        </strong>
                      </div>
                      <div className="bar">
                        <b
                          style={{
                            width: Math.min(100, (share ?? 0) * 2.2) + "%",
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="chart-note">
                {global.error
                  ? "No se pudo cargar la importancia de los indicadores."
                  : "Importancia global de cada indicador en el modelo (SHAP), como porcentaje del total."}
              </p>
              <figure className="foto">
                <Image
                  src={"/img/" + photo.file}
                  width={photo.width}
                  height={photo.height}
                  alt={photo.alt}
                  sizes="(min-width: 900px) 40vw, 90vw"
                  loader={photoLoader}
                />
                <figcaption>
                  <PhotoCredit photo={photo} />
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
        {pinned && (
          <p className="scroll-hint" aria-hidden>
            Sigue bajando para recorrer las cuatro dimensiones ↓
          </p>
        )}
      </div>
    </div>
  );
}
