"use client";
import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useRef } from "react";
import { photos } from "@/lib/photos";
import { photoLoader } from "@/lib/image-loader";
import { PhotoCredit } from "./photo-credit";
import { Term } from "./term";

const words = [
  "Aire,",
  "hogar",
  "y",
  "ciudad:",
  "el",
  "*entorno*",
  "detrás",
  "de",
  "la",
  "tuberculosis.",
];
const dots = ["#7a8a99", "#d9732f", "#d9a441", "#4f8a63"];

// Portada: foto a pantalla completa con apertura en iris, titular palabra por
// palabra, anillos de puntos con los colores de las cuatro dimensiones y
// parallax suave al bajar.
export function HomeHero() {
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        hero.current?.style.setProperty(
          "--py",
          Math.min(scrollY, 900) * -0.16 + "px",
        );
      });
    };
    addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", update);
    };
  }, []);
  const photo = photos.portada;
  return (
    <section ref={hero} className="home-hero">
      <div className="hero-bg" aria-hidden>
        <Image
          className="hero-photo"
          src={"/img/" + photo.file}
          width={photo.width}
          height={photo.height}
          alt=""
          priority
          sizes="100vw"
          loader={photoLoader}
        />
      </div>
      <svg className="rings" viewBox="-270 -270 540 540" aria-hidden>
        {[250, 205, 160, 115].map((radius, index) => (
          <circle
            key={radius}
            r={radius}
            fill="none"
            stroke={dots[index]}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`0.1 ${(6.4 + index * 0.5).toFixed(1)}`}
            style={
              {
                "--s": index % 2 ? 1 : -1,
                animationDuration: 90 + index * 40 + "s",
              } as React.CSSProperties
            }
          />
        ))}
      </svg>
      <div className="hero-in">
        <div className="hero-copy">
          <span className="eyebrow">Exposoma y tuberculosis</span>
          <h1 aria-label="Aire, hogar y ciudad: el entorno detrás de la tuberculosis.">
            {words.map((word, index) => (
              <Fragment key={index}>
                <span className="w" aria-hidden>
                  <span style={{ "--i": index } as React.CSSProperties}>
                    {word.startsWith("*") ? <em>{word.slice(1, -1)}</em> : word}
                  </span>
                </span>{" "}
              </Fragment>
            ))}
          </h1>
          <p className="lead">
            Se estima la incidencia anual de tuberculosis por país a partir de
            21 indicadores del <Term id="exposoma">exposoma</Term> y del
            contexto sanitario, se compara entre países y se prueba un
            escenario.
          </p>
          <div className="actions">
            <Link className="button primary big" href="/explorador">
              Explorar el mundo
            </Link>
            <Link className="text-link" href="/prediccion">
              o estimar un escenario →
            </Link>
          </div>
        </div>
        <span className="chip c1">
          <i style={{ background: dots[0] }}>〰</i>Aire · PM2.5
        </span>
        <span className="chip c2">
          <i style={{ background: dots[1] }}>⌂</i>Hogar · combustible
        </span>
        <span className="chip c3">
          <i style={{ background: dots[2] }}>▥</i>Ciudad · ingreso
        </span>
        <p className="hero-credit">
          <PhotoCredit photo={photo} />
        </p>
      </div>
    </section>
  );
}
