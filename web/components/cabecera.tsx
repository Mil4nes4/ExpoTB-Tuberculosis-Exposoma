"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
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
  return (
    <header className="cab">
      <Link href="/" className="marca" aria-label="ExpoTB, inicio">
        Expo<b>TB</b>
      </Link>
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
    </header>
  );
}
