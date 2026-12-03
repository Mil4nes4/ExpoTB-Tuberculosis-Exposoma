"use client";
import { useRef, useState } from "react";
import { Hoja } from "@/components/hoja";
import { tablaMetricas } from "@/lib/exportar";
import { baseDe, fBarras, fEspera, fPolvo, r2De, type Prot } from "@/components/motor/formas";
import { useFormacion } from "@/components/motor/lienzo";
import type { OpcMover } from "@/components/motor/motor";
import { obtenerMotor } from "@/components/motor/motor";
import { Aviso, BotonCsv, Contar, ESPERA, Pal, Sub } from "@/components/ui";
import { api, useRecurso, type Metricas, type Puntajes, type Robustez } from "@/lib/datos";
import { useEstado } from "@/lib/estado";
import { COL_TIPO, fmt, INGRESO, MK, MODELOS, TIPO } from "@/lib/meta";
import { useModelSet } from "@/lib/model-set";
import { nombreEs } from "@/lib/nombres";

const PROT: Record<Prot, string> = { aleatorio: "Partición aleatoria", por_pais: "Países no vistos", temporal: "Temporal" };
const TXT_PROT: Record<Prot, string> = {
  aleatorio: "Los registros de un mismo país quedan repartidos entre entrenamiento y prueba (80/20): el modelo ya «conoce» al país por otros años. Por eso el R² es tan alto.",
  por_pais: "Se prueba con países que el modelo nunca vio. Es la pregunta real de ExpoTB y el R² cae con fuerza: aprender un país no es conocer otro.",
  temporal: "Se entrena con los primeros años y se prueba con los últimos. Mide si el modelo anticipa años futuros de países que ya conoce.",
};
const punt = (mt: Metricas, k: string, p: Prot): Puntajes | undefined => { const m = mt.modelos[k]; return m && (p === "aleatorio" ? m.prueba : p === "por_pais" ? m.por_pais.prueba : m.temporal); };

export function Modelos() {
  const conj = useModelSet((s) => s.modelSet);
  const st = useEstado((s) => s.mod);
  const parte = useEstado((s) => s.parte);
  const met = useRecurso(() => api.metricas(conj), [conj]);
  const rob = useRecurso(st.sub === "robustez" ? () => api.robustez(conj) : null, [conj, st.sub]);
  const zona = useRef<HTMLDivElement>(null);
  const prox = useRef<OpcMover | null>(null);
  const mt = met.datos;
  const elegir = (k: string) => { prox.current = { modo: "directo", dur: 500 }; parte("mod", { sel: k }); };

  useFormacion(
    (m) => {
      if (st.sub === "robustez") return fPolvo(m);
      const z = m.zona(zona.current);
      if (!mt) return fEspera(m, z, met.error ? "La API no respondió. Vuelve a intentarlo en un momento." : ESPERA);
      return fBarras(m, z, mt, st.prot, st.sel, elegir);
    },
    [!!mt, conj, st.sub, st.prot, st.sel],
    (primera) => { const o = prox.current; prox.current = null; return primera ? { modo: "arco", dur: 1800 } : o ?? { dur: 1300 }; },
  );
  const cambiarProt = (p: Prot) => {
    const z = obtenerMotor().zona(zona.current);
    prox.current = { modo: "hub", dur: 1500, retardo: (_i, pp, t) => (t.hub ? ((t.x - z.x) / z.w) * 500 : 0) + pp.rnd * 80 };
    parte("mod", { prot: p });
  };

  const best = mt ? MK.reduce((a, k) => (r2De(mt, k, st.prot) > r2De(mt, a, st.prot) ? k : a), MK[0]!) : null;
  const r2 = st.sub === "r2";
  // celular: pestañas internas entre el resumen y el detalle (o la robustez)
  const [pm, setPm] = useState<"res" | "det">("res");
  return (
    <section className={`vista${r2 ? "" : " fija"}`} id="v-modelos">
      <h1 className="sr">Modelos</h1>
      <Hoja fija={!r2} etiqueta="Paneles de modelos" valor={pm} cambiar={setPm} op={[["res", "Resumen"], ["det", r2 ? "Detalle" : "Robustez"]]} />
      <div className="mod-izq hp" data-om={pm !== "res" || undefined}>
        <div className="eti">Comparación de modelos</div>
        <h2><Pal texto="Aprender un país no es conocer otro" /></h2>
        <Sub etiqueta="Vista" valor={st.sub} cambiar={(v) => parte("mod", { sub: v })} op={[["r2", "R² de los 7 modelos"], ["robustez", "Robustez"]]} />
        {r2 ? (
          <div>
            <Sub sec etiqueta="Forma de separar los datos" className="prot" valor={st.prot} cambiar={cambiarProt} op={(Object.keys(PROT) as Prot[]).map((p) => [p, PROT[p]])} />
            <div className="grandes">
              <div><Contar className="gigante" v={mt && best ? r2De(mt, best, st.prot) : null} dec={2} dur={1000} /><span className="mini">{best ? "Mejor: " + MODELOS[best] : "Mejor modelo"}</span></div>
              <div><Contar className="gigante" v={mt ? r2De(mt, "ensamble", st.prot) : null} dec={2} dur={1000} /><span className="mini">Ensamble</span></div>
            </div>
            <p>{TXT_PROT[st.prot]} {mt && <span className="mini">Modelo {conj === "completo" ? "completo (21 indicadores)" : "de exposoma (16 indicadores)"} · {fmt(mt.n_registros)} registros de {mt.n_paises} países.</span>}</p>
            {!mt && <Aviso error={met.error} texto={ESPERA} />}
          </div>
        ) : (
          <div>
            <p>El R² de una sola partición puede ser cuestión de suerte. Aquí la prueba con países no vistos se repite muchas veces y se mira lo que la cifra sola no cuenta: cuánto varía, si el rango del 80 % de verdad contiene el 80 % de los casos y dónde se equivoca más el modelo.</p>
            <p className="nota ambar">Lectura clave: el modelo acierta la forma general pero subestima a los países con carga muy alta.</p>
            {rob.datos && <p className="nota">{rob.datos.protocolo.advertencia}</p>}
          </div>
        )}
      </div>
      {r2 ? (
        <>
          <div className="mod-centro"><div className="zona-b" id="z-barras" ref={zona} /></div>
          <aside className="mod-der hp" data-om={pm !== "det" || undefined}>{mt ? <Detalle mt={mt} prot={st.prot} sel={st.sel} elegir={elegir} conj={conj} /> : <Aviso error={met.error} texto={ESPERA} />}</aside>
        </>
      ) : (
        <div className="robustez hp" data-om={pm !== "det" || undefined}>{rob.datos ? <Robustez R={rob.datos} /> : <div className="caja-c"><Aviso error={rob.error} /></div>}</div>
      )}
    </section>
  );
}

function Detalle({ mt, prot, sel, elegir, conj }: { mt: Metricas; prot: Prot; sel: string; elegir: (k: string) => void; conj: string }) {
  const lo = -0.45, e01 = (v: number) => ((Math.max(lo, v) - lo) / (1 - lo)) * 100, z0 = e01(0), base = baseDe(mt, prot);
  const orden = [...MK].sort((a, b) => r2De(mt, b, prot) - r2De(mt, a, prot));
  const s = mt.modelos[sel];
  return (
    <>
      <div className="eti">R² · {PROT[prot]}</div>
      <div className="lista-r2">
        {orden.map((k) => { const v = r2De(mt, k, prot); return (
          <div key={k} className={`r${k === sel ? " sel" : ""}`} role="button" tabIndex={0} onClick={() => elegir(k)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && elegir(k)}>
            <span>{MODELOS[k]}</span>
            <span className="b">{base != null && <u style={{ left: `${e01(base)}%` }} />}<i style={{ "--z": `${Math.min(z0, e01(v))}%`, width: `${Math.abs(e01(v) - z0)}%`, background: COL_TIPO[TIPO[k]!] } as React.CSSProperties} /></span>
            <span>{fmt(v, 3)}</span>
          </div>); })}
      </div>
      <div className="ley"><span><i style={{ background: "#9aa6ad" }} />Caja blanca</span><span><i style={{ background: "#e08a4a" }} />Caja negra</span><span><i style={{ background: "#7fc4c9" }} />Ensamble</span><span><i style={{ borderTop: "1px dashed #d9603b", height: 0 }} />Línea base</span></div>
      <h3>{MODELOS[sel]}{TIPO[sel] !== MODELOS[sel] ? " · " + TIPO[sel] : ""}</h3>
      {s && (
        <table className="t">
          <thead><tr><th>Prueba</th><th>R²</th><th>MAE</th><th>R² log</th></tr></thead>
          <tbody>
            {(Object.keys(PROT) as Prot[]).map((p) => { const q = punt(mt, sel, p); return <tr key={p} className={p === prot ? "sel" : ""}><td>{PROT[p]}</td><td>{fmt(q?.r2, 3)}</td><td>{fmt(q?.mae, 1)}</td><td>{fmt(q?.r2_log, 3)}</td></tr>; })}
            {s.por_pais.cv?.r2 && <tr><td>Validación cruzada por país</td><td>{fmt(s.por_pais.cv.r2.media, 3)}</td><td>{fmt(s.por_pais.cv.mae?.media, 1)}</td><td /></tr>}
            {s.temporal_repetido && <tr><td>Temporal con origen {Object.keys(s.temporal_repetido.origenes).join(" · ")}</td><td colSpan={3}>{Object.values(s.temporal_repetido.origenes).map((v) => fmt(v.r2, 2)).join(" · ")}</td></tr>}
          </tbody>
        </table>
      )}
      <div className="acciones-csv"><BotonCsv tabla={() => tablaMetricas(mt, prot, conj)} /><span className="mini">Los 7 modelos · {PROT[prot]}</span></div>
      <p className="nota">MAE en casos por 100 000. El ensamble promedia Random Forest, XGBoost y SVR. Cifras de /metrics{conj === "completo" ? "?conjunto=completo" : ""} en la API.</p>
    </>
  );
}

function Robustez({ R }: { R: Robustez }) {
  const mods = Object.keys(R.modelos), it = R.intervalo, sesgo = R.sesgo_carga_alta;
  const xr = (v: number) => ((v - 0.3) / 0.5) * 100;
  const mx = Math.max(...sesgo.paises.slice(0, 8).map((p) => Math.max(p.observada_media, p.estimada_media))) * 1.05;
  return (
    <>
      <div className="caja-c">
        <div className="eti">Validación repetida por país</div>
        <p>{R.protocolo.semillas} semillas × {R.protocolo.pliegues} pliegues agrupados por país ({R.pliegues_ensamble.n} pruebas del ensamble). Media ± desviación del R².</p>
        {mods.map((k) => { const r = R.modelos[k]!.r2; return (
          <div className="fila col" key={k}>
            <div><span>{MODELOS[k] ?? k}</span><span className="mini">{fmt(r.media, 3)} ± {fmt(r.de, 3)}</span></div>
            <div className="barra" style={{ height: 10 }}><i style={{ position: "absolute", left: `${xr(r.media - r.de)}%`, width: `${xr(r.media + r.de) - xr(r.media - r.de)}%`, background: "rgba(127,196,201,.35)" }} /><i style={{ position: "absolute", left: `calc(${xr(r.media)}% - 1px)`, width: 3, background: "#7fc4c9" }} /></div>
          </div>); })}
        <div className="leyenda"><span>0,30</span><span>0,55</span><span>0,80</span></div>
        <p className="nota">Pliegues del ensamble: R² mínimo {fmt(R.pliegues_ensamble.r2_min, 2)}, mediana {fmt(R.pliegues_ensamble.r2_mediana, 2)}, máximo {fmt(R.pliegues_ensamble.r2_max, 2)}.{R.ponderacion.modelos.ensamble ? ` Con ponderación por carga (pesos ${Object.values(R.ponderacion.pesos).join(", ")}): ensamble ${fmt(R.ponderacion.modelos.ensamble.r2.media, 3)}.` : ""}</p>
      </div>
      <div className="caja-c">
        <div className="eti">Cobertura del intervalo del {fmt(it.nivel * 100)} %</div>
        <p>Parte de los casos reales que caen dentro del rango estimado, en países no vistos. Global: <b>{fmt(it.global * 100, 1)} %</b>.</p>
        <h3>Por grupo de ingreso</h3>
        {["LIC", "LMC", "UMC", "HIC"].filter((g) => it.por_ingreso[g] != null).map((g) => { const v = it.por_ingreso[g]!; return (
          <div className="fila col" key={g}><div><span>{INGRESO[g]}</span><span className="mini">{fmt(v * 100, 1)} %</span></div>
            <div className="barra" style={{ height: 8 }}><i style={{ width: `${v * 100}%`, background: v >= it.nivel ? "#7fc4c9" : "#e08a4a" }} /><i style={{ position: "absolute", top: 0, bottom: 0, left: `${it.nivel * 100}%`, width: 2, background: "#eae6dd" }} /></div></div>); })}
        <h3>Por nivel de incidencia</h3>
        {Object.entries(it.por_incidencia).map(([g, v]) => (
          <div className="fila col" key={g}><div><span>{g.replace(">=", "≥")} casos</span><span className="mini">{fmt(v * 100, 1)} %</span></div>
            <div className="barra" style={{ height: 8 }}><i style={{ width: `${v * 100}%`, background: v >= it.nivel ? "#7fc4c9" : "#e08a4a" }} /><i style={{ position: "absolute", top: 0, bottom: 0, left: `${it.nivel * 100}%`, width: 2, background: "#eae6dd" }} /></div></div>))}
        <p className="nota">La línea blanca marca el {fmt(it.nivel * 100)} % esperado.</p>
      </div>
      <div className="caja-c">
        <div className="eti">Sesgo en carga alta</div>
        <p>En países no vistos con 200 casos o más, el modelo subestima en promedio <b>{fmt(Math.abs(sesgo.sesgo_medio_alto))}</b> casos por 100 000 ({sesgo.n_registros_alto} registros; R² de esa partición {fmt(sesgo.r2_particion, 2)}).</p>
        {sesgo.paises.slice(0, 8).map((p) => (
          <div className="fila col" key={p.iso3}><div><span>{nombreEs(p.iso3, p.pais)}</span><span className="mini">real {fmt(p.observada_media)} · estimada {fmt(p.estimada_media)}</span></div>
            <div className="barra" style={{ height: 8 }}>
              <i style={{ position: "absolute", top: 0, bottom: 0, left: `${(Math.min(p.estimada_media, p.observada_media) / mx) * 100}%`, width: `${(Math.abs(p.observada_media - p.estimada_media) / mx) * 100}%`, background: "rgba(224,138,74,.45)" }} />
              <i style={{ position: "absolute", top: 0, bottom: 0, left: `${(p.estimada_media / mx) * 100}%`, width: 3, background: "#7fc4c9" }} />
              <i style={{ position: "absolute", top: 0, bottom: 0, left: `${(p.observada_media / mx) * 100}%`, width: 3, background: "#e08a4a" }} />
            </div></div>))}
        <p className="nota">Azul: estimada · ámbar: real (medias del país). Cifras de /robustez en la API.</p>
      </div>
    </>
  );
}
