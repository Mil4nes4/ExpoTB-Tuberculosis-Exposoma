"use client";
import Link from "next/link";
import { useRef } from "react";
import { fPulmon } from "@/components/motor/formas";
import { useFormacion } from "@/components/motor/lienzo";
import { Hoja } from "@/components/hoja";
import { Contar, Pal } from "@/components/ui";
import { api, useRecurso } from "@/lib/datos";
import { useModelSet } from "@/lib/model-set";

export function Inicio() {
  const zona = useRef<HTMLDivElement>(null);
  const conj = useModelSet((s) => s.modelSet);
  const met = useRecurso(() => api.metricas("exposoma"), []);
  const conjs = useRecurso(() => api.conjuntos(), []);
  const mods = useRecurso(() => api.modelos("exposoma"), []);
  const ds = useRecurso(() => api.dataset(), []);
  useFormacion((m) => fPulmon(m, m.zona(zona.current)), []);
  const nExpo = conjs.datos?.find((c) => c.id === "exposoma")?.indicadores.length;
  const nComp = conjs.datos?.find((c) => c.id === "completo")?.indicadores.length;
  const anios = ds.datos?.anios;
  const rango = anios?.length ? `${anios[0]}–${anios[anios.length - 1]}` : "2000–2019";
  return (
    <section className="vista" id="v-inicio">
      <Hoja />
      <div className="izq centro hp">
        <div className="eti">Tuberculosis y exposoma · {rango}</div>
        <h1><Pal texto="Cada respiración guarda un país" /></h1>
        <p>
          La tuberculosis no depende solo del bacilo: también del aire, del hogar, de la economía y del estado del cuerpo. ExpoTB estima los
          casos nuevos por cada 100 000 habitantes de cada país a partir de <b>{nExpo ?? 16} indicadores del exposoma</b>. Un segundo modelo, el
          completo, añade {nExpo && nComp ? nComp - nExpo : 5} de contexto sanitario{conj === "completo" ? " (es el que está elegido ahora)" : ""}.
        </p>
        <div className="kpis">
          <div><b><Contar v={met.datos?.n_paises} dur={2200} /></b><span>países en el modelo</span></div>
          <div><b><Contar v={met.datos?.n_registros} dur={2200} /></b><span>registros país-año</span></div>
          <div><b><Contar v={nExpo} dur={2200} /></b><span>indicadores del exposoma</span></div>
          <div><b><Contar v={mods.datos?.length} dur={2200} /></b><span>modelos comparados</span></div>
          <div><b><Contar v={anios?.length} dur={2200} /></b><span>años, {rango}</span></div>
        </div>
        {(met.error || met.cargando) && (
          <p className="mini cargando" aria-live="polite">
            {met.error ? <span className="err">{met.error}</span> : <><i /><i /><i /> Despertando la API de ExpoTB…</>}
          </p>
        )}
        <div className="acciones">
          <Link className="btn" href="/exposoma">Recorrer el exposoma</Link>
          <Link className="btn sec" href="/explorador">Abrir el mapa</Link>
        </div>
        <p className="mini">Los pulmones están hechos de las mismas partículas que forman cada gráfico: al cambiar de sección viajan y se reordenan. Acerca el cursor para moverlas.</p>
      </div>
      <div className="zona" id="z-inicio" ref={zona} />
    </section>
  );
}
