"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useEstado } from "@/lib/estado";
import { useModelSet, useRestoreModelSet, type ModelSet } from "@/lib/model-set";
import { Sub, usePildora } from "./ui";

export const RUTAS = [
  { href: "/", t: "Inicio" },
  { href: "/exposoma", t: "Exposoma" },
  { href: "/explorador", t: "Explorador" },
  { href: "/prediccion", t: "Predicción" },
  { href: "/comparacion", t: "Modelos", title: "Comparación de modelos" },
  { href: "/explicabilidad", t: "Explicabilidad" },
  { href: "/asistente", t: "Asistente" },
];

export function Cabecera() {
  const ruta = usePathname();
  const nav = useRef<HTMLElement>(null);
  usePildora(nav, ruta);
  const { modelSet, setModelSet } = useModelSet();
  useRestoreModelSet();
  const pausa = useEstado((s) => s.pausa);
  const poner = useEstado((s) => s.poner);
  // celular: las secciones, el modelo y la pausa van en un menú desplegable
  const [abierto, setAbierto] = useState(false);
  const cab = useRef<HTMLElement>(null);
  useEffect(() => { setAbierto(false); }, [ruta]);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!cab.current?.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierto(false); };
    addEventListener("pointerdown", fuera); addEventListener("keydown", tecla);
    return () => { removeEventListener("pointerdown", fuera); removeEventListener("keydown", tecla); };
  }, [abierto]);
  const actual = RUTAS.find((r) => r.href === ruta);
  return (
    <header className={`cab${abierto ? " abierto" : ""}`} ref={cab}>
      <Link href="/" className="marca" aria-label="ExpoTB, inicio">
        Expo<b>TB</b>
      </Link>
      <span className="seccion-movil solo-movil" aria-hidden="true">{actual?.t}</span>
      <button type="button" className="menu-movil solo-movil" aria-expanded={abierto} aria-controls="menu-cuerpo" onClick={() => setAbierto(!abierto)}>
        <span className="sr">Secciones</span><i aria-hidden="true" />
      </button>
      <div className="menu-cuerpo" id="menu-cuerpo">
      <nav className="prin" aria-label="Secciones" ref={nav}>
        <span className="pil" />
        {RUTAS.map((r) => (
          <Link key={r.href} href={r.href} title={r.title} aria-current={r.href === ruta ? "page" : undefined}>
            {r.t}
          </Link>
        ))}
      </nav>
      <div className="herr">
        <Sub<ModelSet>
          etiqueta="Modelo"
          sec
          className="modelo"
          valor={modelSet}
          cambiar={setModelSet}
          op={[
            ["exposoma", "Exposoma · 16", "Modelo por defecto: 16 indicadores del exposoma."],
            ["completo", "Completo · 21", "Suma 5 indicadores de contexto sanitario, que no son exposoma."],
          ]}
        />
        <button id="pausa" type="button" aria-pressed={pausa} onClick={() => poner({ pausa: !pausa })}>
          {pausa ? "Reanudar movimiento" : "Pausar movimiento"}
        </button>
      </div>
      </div>
    </header>
  );
}
