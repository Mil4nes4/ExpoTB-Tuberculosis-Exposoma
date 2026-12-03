"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fEspera } from "@/components/motor/formas";
import { useFormacion } from "@/components/motor/lienzo";
import { esMovil, obtenerMotor } from "@/components/motor/motor";
import { Hoja } from "@/components/hoja";
import { BotonCsv, Descifrar, ESPERA, Sub } from "@/components/ui";
import { tablaComparar, tablaFicha, tablaMapa, tablaRanking, tablaSerie } from "@/lib/exportar";
import { api, entradaDe, useRecurso, valor, type ConjuntoInfo, type Dataset, type Pais } from "@/lib/datos";
import { quieto, useEstado, type SubExp } from "@/lib/estado";
import { escala, listaRanking, listaSerie, percentil, RK_N, SIN_DATO, varMeta } from "@/lib/explorador";
import { decDe, DIMCOL, fmt, fmtV, INGRESO, VARS, esClave, type Clave } from "@/lib/meta";
import { useModelSet } from "@/lib/model-set";
import { leerParam, ponerParams } from "@/lib/usos";
import type { EstadoGlobo } from "@/components/globo/globo";

const VistaGlobo = dynamic(() => import("@/components/globo/vista-globo"), { ssr: false });

const SUBS: [SubExp, string][] = [["globo", "Globo"], ["serie", "Serie 2000–2019"], ["ranking", "Ranking"], ["comparar", "Comparar"], ["ficha", "Ficha del país"]];
const esSub = (s: string | null): s is SubExp => SUBS.some((x) => x[0] === s);

function OpcionesVar({ completo }: { completo: ConjuntoInfo | undefined }) {
  return (
    <>
      <option value="inc">Incidencia de tuberculosis</option>
      {completo && Object.entries(completo.dimensiones).map(([d, ks]) => (
        <optgroup key={d} label={d + (d === "Contexto sanitario" ? " (no es exposoma)" : "")}>
          {ks.map((k) => <option key={k} value={k}>{VARS[k].largo}</option>)}
        </optgroup>
      ))}
    </>
  );
}
function OpcionesPais({ D, vacio }: { D: Dataset; vacio?: boolean }) {
  return (
    <>
      {vacio && <option value="">Elige un país…</option>}
      {D.orden.map((p) => <option key={p.i} value={p.i}>{p.n}</option>)}
    </>
  );
}

export function Explorador() {
  const conj = useModelSet((s) => s.modelSet);
  const ex = useEstado((s) => s.exp);
  const pais = useEstado((s) => s.pais);
  const parte = useEstado((s) => s.parte);
  const poner = useEstado((s) => s.poner);
  const ds = useRecurso(() => api.dataset(), []);
  const conjs = useRecurso(() => api.conjuntos(), []);
  const D = ds.datos;
  const info = conjs.datos?.find((c) => c.id === conj);
  const completo = conjs.datos?.find((c) => c.id === "completo") ?? info;
  const YI = D ? D.anios.length - 1 : 19;
  const yi = ex.yi ?? YI;
  const [globoListo, setGloboListo] = useState(false);
  const [errGeo, setErrGeo] = useState<string | null>(null);
  const zona = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const subs = useRef<HTMLDivElement>(null);
  const dentro = useRef<HTMLDivElement>(null);
  const etqs = useRef<HTMLDivElement>(null);
  const cruz = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);

  // vista y modo desde la URL (?vista=ranking, ?modo=2d)
  useEffect(() => {
    const v = leerParam("vista"), m = leerParam("modo"), va = leerParam("var");
    const cambio: Partial<typeof ex> = {};
    if (esSub(v)) cambio.sub = v;
    if (m === "2d" || m === "3d") cambio.modo = m;
    if (va && (va === "inc" || esClave(va))) cambio.var = va;
    if (Object.keys(cambio).length) parte("exp", cambio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { ponerParams({ vista: ex.sub === "globo" ? null : ex.sub, modo: ex.sub === "globo" && ex.modo === "2d" ? "2d" : null }); }, [ex.sub, ex.modo]);

  // si el país elegido no está en los datos, se vuelve a Perú
  useEffect(() => { if (D && !D.porIso[pais]) poner({ pais: "PER" }); }, [D, pais, poner]);

  // espera con partículas mientras llegan los datos y la geometría
  const cargando = !D || !completo || !globoListo;
  useFormacion(
    cargando ? (m) => fEspera(m, m.zona(zona.current), ds.error || conjs.error || errGeo ? "No se pudieron cargar los datos. Vuelve a intentarlo en un momento." : D ? "Preparando el mapa…" : ESPERA) : null,
    [cargando, !!D, ds.error, conjs.error, errGeo],
  );

  // con el globo activo, los puntos 2D se ocultan (una espera pendiente no debe volver a mostrarlos)
  useEffect(() => {
    if (!globoListo) return;
    const m = obtenerMotor();
    const id = requestAnimationFrame(() => { m.visObj = 0; m.capa = null; m.HIT = null; m.resp = null; });
    // cuando el fundido ya pasó, se apaga del todo aunque el navegador vaya lento
    const t = setTimeout(() => { if (m.visObj === 0) m.vis = 0; }, 700);
    return () => { cancelAnimationFrame(id); clearTimeout(t); };
  }, [globoListo]);

  const colorDe = useCallback((k: Clave) => {
    for (const [d, ks] of Object.entries(completo?.dimensiones ?? {})) if (ks.includes(k)) return DIMCOL[d] ?? "#e08a4a";
    return "#e08a4a";
  }, [completo]);
  const claves = useMemo(() => info?.indicadores ?? [], [info]);
  const st: EstadoGlobo | null = useMemo(
    () => (D && D.porIso[pais] ? { sub: ex.sub, modo: ex.modo, var: ex.var, yi, pais, comp: ex.comp, orden: ex.orden, grupo: ex.grupo, claves, colorDe } : null),
    [D, ex.sub, ex.modo, ex.var, yi, pais, ex.comp, ex.orden, ex.grupo, claves, colorDe],
  );

  const irSub = useCallback((s: SubExp) => { setPlay(false); parte("exp", { sub: s }); }, [parte]);
  const elegirPais = useCallback((iso: string) => poner({ pais: iso }), [poner]);
  const avisos = useMemo(() => ({ elegirPais, irSub }), [elegirPais, irSub]);
  const zonaLibre = useCallback(() => {
    // celular: el mapa ocupa la zona libre sobre la hoja inferior
    if (esMovil() && zona.current) { const z = zona.current.getBoundingClientRect(); return { l: z.left, r: z.right, t: z.top, b: z.bottom }; }
    const pr = panel.current?.getBoundingClientRect(), sr = subs.current?.getBoundingClientRect();
    return { l: 24, r: (pr?.left ?? innerWidth - 400) - 24, t: (sr?.bottom ?? 120) + 14, b: innerHeight - 30 };
  }, []);

  // reproducir los años
  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => {
      const y = useEstado.getState().exp.yi ?? YI;
      if (y >= YI) { setPlay(false); return; }
      parte("exp", { yi: y + 1 });
    }, quieto() ? 400 : 900);
    return () => clearInterval(id);
  }, [play, YI, parte]);

  const hayDatos = !!D;
  // animación de entrada del panel al cambiar de vista
  useEffect(() => {
    const el = dentro.current; if (!el) return;
    el.scrollTop = 0; el.classList.remove("entra"); void el.offsetWidth; el.classList.add("entra");
  }, [ex.sub, hayDatos]);

  const ponerVar = (v: string) => { if (v === "inc" || esClave(v)) parte("exp", { var: v }); };
  const ponerAnio = (y: number) => parte("exp", { yi: y });
  const compAgregar = (iso: string) => { if (iso && !ex.comp.includes(iso)) parte("exp", { comp: [...ex.comp.filter((x) => x !== pais || ex.sub === "comparar"), iso].slice(-4) }); };
  const compQuitar = (iso: string) => parte("exp", { comp: ex.comp.filter((x) => x !== iso) });

  const p = D ? D.porIso[pais] ?? D.porIso.PER : undefined;
  const P = { D: D!, p: p!, yi, YI, ex, pais, completo, info, claves, colorDe, ponerVar, ponerAnio, play, setPlay, elegirPais, irSub, compAgregar, compQuitar, parte, conj };

  return (
    <section className="vista" id="v-explorador">
      <h1 className="sr">Explorador</h1>
      {st && D && <VistaGlobo D={D} st={st} avisos={avisos} zonaLibre={zonaLibre} etqs={etqs} cruz={cruz} listo={(ok, e) => { setGloboListo(ok); setErrGeo(e ?? null); }} />}
      <div className="zona" id="z-explorador" ref={zona} />
      <div className="ex-subs" ref={subs}>
        <Sub etiqueta="Vistas del explorador" op={SUBS.map(([v, n]) => [v, n] as [SubExp, string])} valor={ex.sub} cambiar={irSub} />
        {ex.sub === "globo" && <Sub sec etiqueta="Vista del mapa" op={[["3d", "3D", "Globo"], ["2d", "2D", "Mapa plano"]]} valor={ex.modo} cambiar={(m) => parte("exp", { modo: m })} />}
      </div>
      <div id="etqs" ref={etqs} aria-hidden="true" />
      <Hoja />
      <aside className="panel hp" ref={panel} aria-label="Controles del explorador">
        <div className="dentro" ref={dentro}>
          {!D || !p ? (
            <>
              <div className="eti">Explorador</div>
              <h2>Cargando datos</h2>
              <p className="cargando">{ds.error ? "La API no respondió. Vuelve a intentarlo en un momento." : ESPERA}</p>
            </>
          ) : ex.sub === "globo" ? <PanelGlobo {...P} />
            : ex.sub === "serie" ? <PanelSerie {...P} />
            : ex.sub === "ranking" ? <PanelRanking {...P} />
            : ex.sub === "comparar" ? <PanelComparar {...P} />
            : <PanelFicha {...P} />}
        </div>
      </aside>
      <div id="cruz" ref={cruz} hidden><i className="h" /><i className="v" /><span /></div>
    </section>
  );
}

type PP = {
  D: Dataset; p: Pais; yi: number; YI: number; ex: ReturnType<typeof useEstado.getState>["exp"]; pais: string; completo: ConjuntoInfo | undefined; info: ConjuntoInfo | undefined; claves: Clave[];
  colorDe: (k: Clave) => string; ponerVar: (v: string) => void; ponerAnio: (y: number) => void; play: boolean; setPlay: (b: boolean) => void; elegirPais: (i: string) => void; irSub: (s: SubExp) => void;
  compAgregar: (i: string) => void; compQuitar: (i: string) => void; parte: ReturnType<typeof useEstado.getState>["parte"]; conj: string;
};

function Leyenda({ D, ex, yi, colorDe }: PP) {
  const k = ex.var, es = escala(D, k, yi, k === "inc" ? "#e08a4a" : colorDe(k)), dec = decDe(k);
  return (
    <>
      <div className="escala" aria-hidden="true">{es.cols.map((c) => <i key={c} style={{ background: c }} />)}<i style={{ background: SIN_DATO }} title="sin dato" /></div>
      <div className="leyenda"><span>&lt;{fmt(es.cortes[0], dec)}</span><span>{fmt(es.cortes[1], dec)}</span><span>{fmt(es.cortes[2], dec)}</span><span>≥{fmt(es.cortes[3], dec)}</span><span>sin dato</span></div>
    </>
  );
}

function Anio({ D, p, yi, YI, ex, ponerAnio, play, setPlay }: PP) {
  const vs = D.anios.map((_, y) => valor(D, p, ex.var, y)), mx = Math.max(...vs.filter((v): v is number => v != null), 1e-9);
  return (
    <>
      <div className="contador"><span className="big" id="ex-anio-o">{D.anios[yi]}</span><span className="mini">{String(yi + 1).padStart(2, "0")} / {D.anios.length}</span></div>
      <div className="fila2">
        <input type="range" id="ex-anio" min={0} max={YI} value={yi} aria-label="Año" onChange={(e) => { setPlay(false); ponerAnio(+e.target.value); }} />
        <button type="button" className="btn sec chico" aria-pressed={play} onClick={() => { if (!play && yi === YI) ponerAnio(0); setPlay(!play); }}>{play ? "Detener" : "Reproducir"}</button>
      </div>
      <div className="horizonte" aria-hidden="true">
        {vs.map((v, y) => <i key={y} className={(y === yi ? "act" : "") + (v == null ? " sin" : "")} style={{ height: v == null ? "100%" : `${Math.max(7, (v / mx) * 100)}%` }} title={`${D.anios[y]}: ${v == null ? "sin dato" : fmtV(ex.var, v)}`} onClick={() => { setPlay(false); ponerAnio(y); }} />)}
      </div>
      <div className="leyenda"><span>{D.anios[0]}</span><span>{p.n}</span><span>{D.anios[YI]}</span></div>
    </>
  );
}

function PanelGlobo(P: PP) {
  const { D, p, yi, ex, completo, irSub, compAgregar, elegirPais, ponerVar } = P, k = ex.var, v = valor(D, p, k, yi);
  const l = D.paises.map((q) => ({ q, v: valor(D, q, k, yi) })).filter((x) => x.v != null).sort((a, b) => b.v! - a.v!), rk = l.findIndex((x) => x.q.i === p.i) + 1;
  return (
    <>
      <div className="eti">{ex.modo === "3d" ? "Globo" : "Mapa plano"} · cada esquirla es un trozo de superficie</div>
      <h2>{k === "inc" ? "Dónde pesa la tuberculosis" : varMeta(k).largo}</h2>
      <label className="ctl" htmlFor="ex-var">Variable del color</label>
      <select id="ex-var" value={k} onChange={(e) => ponerVar(e.target.value)}><OpcionesVar completo={completo} /></select>
      <div className="faceta"><Anio {...P} /></div>
      <label className="ctl" htmlFor="ex-pais">País</label>
      <select id="ex-pais" value={p.i} onChange={(e) => elegirPais(e.target.value)}><OpcionesPais D={D} /></select>
      <div className="faceta">
        <div className="mini">{p.n} · {INGRESO[p.g ?? ""] ?? "sin grupo"}{p.r ? " · " + p.r : ""}</div>
        <div className="cifra-m"><span className="medio" id="ex-valor">{fmtV(k, v)}</span><span className="mini">{k === "inc" ? "casos por 100 000" : VARS[k].u} en {D.anios[yi]}{rk ? ` · puesto ${rk} de ${l.length}` : ""}</span></div>
        <div className="chips">
          <button type="button" className="btn chico" onClick={() => irSub("ficha")}>Abrir ficha</button>
          <button type="button" className="btn sec chico" disabled={ex.comp.includes(p.i)} onClick={() => compAgregar(p.i)}>{ex.comp.includes(p.i) ? "Ya en comparación" : "Añadir a comparar"}</button>
        </div>
      </div>
      <Leyenda {...P} />
      <div className="acciones-csv"><BotonCsv tabla={() => tablaMapa(D, k, yi)} /><span className="mini">Valor de cada país en {D.anios[yi]}</span></div>
      <p className="nota">
        Las esquirlas cubren la superficie de cada país en proporción a su área. Los territorios pequeños sin silueta en el mapa base aparecen en ranking, comparación y ficha.{" "}
        {ex.modo === "3d" ? "Arrastra para girar; clic en un país para elegirlo." : "Clic en un país para marcar su contorno; en pantallas táctiles, pellizca para acercar."}
        {k === "inc" ? " Incidencia estimada por la OMS." : " Color por quintiles del año."}
      </p>
    </>
  );
}

function PanelSerie(P: PP) {
  const { D, ex, pais, completo, ponerVar, elegirPais, compAgregar, compQuitar } = P, l = listaSerie(D, pais, ex.comp);
  return (
    <>
      <div className="eti">Serie 2000–2019</div>
      <h2>{varMeta(ex.var).largo}</h2>
      <p>La línea brillante es el país elegido; las tenues, hasta cuatro países de referencia; la gris, la mediana mundial.</p>
      <label className="ctl" htmlFor="ex-var">Variable</label>
      <select id="ex-var" value={ex.var} onChange={(e) => ponerVar(e.target.value)}><OpcionesVar completo={completo} /></select>
      <label className="ctl" htmlFor="ex-pais">País resaltado</label>
      <select id="ex-pais" value={pais} onChange={(e) => elegirPais(e.target.value)}><OpcionesPais D={D} /></select>
      <div className="chips">{l.slice(1).map((q) => <span key={q.i} className="chip">{q.n}<button type="button" aria-label={`Quitar ${q.n}`} onClick={() => compQuitar(q.i)}>×</button></span>)}</div>
      {ex.comp.filter((x) => x !== pais).length < 4 ? (
        <>
          <label className="ctl" htmlFor="ex-add">Añadir país de referencia</label>
          <select id="ex-add" value="" onChange={(e) => compAgregar(e.target.value)}><OpcionesPais D={D} vacio /></select>
        </>
      ) : <p className="mini">Máximo cuatro países de referencia.</p>}
      <div className="acciones-csv"><BotonCsv tabla={() => tablaSerie(D, ex.var, pais, ex.comp)} /><span className="mini">{D.anios[0]}–{D.anios[D.anios.length - 1]}, países de la gráfica</span></div>
      <p className="nota">Los años sin dato quedan sin línea. Pasa el cursor por la línea para ver cada año.</p>
    </>
  );
}

function PanelRanking(P: PP) {
  const { D, yi, ex, pais, completo, ponerVar, parte } = P, l = listaRanking(D, ex.var, yi, ex.grupo, ex.orden), pos = l.findIndex((x) => x.p.i === pais) + 1;
  return (
    <>
      <div className="eti">Ranking · {D.anios[yi]}</div>
      <h2>{ex.orden === "mayor" ? "Valores más altos" : "Valores más bajos"}</h2>
      <label className="ctl" htmlFor="ex-var">Variable</label>
      <select id="ex-var" value={ex.var} onChange={(e) => ponerVar(e.target.value)}><OpcionesVar completo={completo} /></select>
      <div className="faceta"><Anio {...P} /></div>
      <div className="seg">
        {(["mayor", "menor"] as const).map((o) => <button key={o} type="button" className={"btn chico" + (ex.orden === o ? "" : " sec")} aria-pressed={ex.orden === o} onClick={() => parte("exp", { orden: o })}>{o === "mayor" ? "Mayor" : "Menor"}</button>)}
      </div>
      <div className="seg">
        {[["todos", "Todos"], ...Object.entries(INGRESO)].map(([g, n]) => <button key={g} type="button" className={"btn chico" + (ex.grupo === g ? "" : " sec")} aria-pressed={ex.grupo === g} onClick={() => parte("exp", { grupo: g! })}>{n}</button>)}
      </div>
      <p className="mini">{D.porIso[pais]?.n}: {pos ? `puesto ${pos} de ${l.length}` : "fuera de este grupo o sin dato"}.</p>
      <div className="acciones-csv"><BotonCsv tabla={() => tablaRanking(D, ex.var, yi, ex.grupo, ex.orden)} /><span className="mini">Los {l.length} países del ranking</span></div>
      <p className="nota">Se muestran los {RK_N} primeros. Al cambiar de año, cada país conserva sus esquirlas y cambia de fila. Clic en una barra para abrir la ficha.</p>
    </>
  );
}

function PanelComparar(P: PP) {
  const { D, yi, YI, ex, completo, claves, ponerVar, compAgregar, compQuitar } = P, l = ex.comp.map((i) => D.porIso[i]).filter((q): q is Pais => !!q);
  return (
    <>
      <div className="eti">Comparar · hasta cuatro países</div>
      <h2>Lado a lado</h2>
      <p>Cada cristal es un país; su tamaño crece con el valor de la variable en {D.anios[yi]}.</p>
      <label className="ctl" htmlFor="ex-var">Variable</label>
      <select id="ex-var" value={ex.var} onChange={(e) => ponerVar(e.target.value)}><OpcionesVar completo={completo} /></select>
      <div className="chips">{l.map((q) => <span key={q.i} className="chip">{q.n}<button type="button" aria-label={`Quitar ${q.n}`} onClick={() => compQuitar(q.i)}>×</button></span>)}</div>
      {l.length < 4 && (
        <>
          <label className="ctl" htmlFor="ex-add">Añadir país</label>
          <select id="ex-add" value="" onChange={(e) => compAgregar(e.target.value)}><OpcionesPais D={D} vacio /></select>
        </>
      )}
      <table className="t">
        <thead><tr><th>{D.anios[YI]}</th>{l.map((q) => <th key={q.i} title={q.n}>{q.n.length > 11 ? q.n.slice(0, 10) + "…" : q.n}</th>)}</tr></thead>
        <tbody>
          <tr className="dest"><td>Incidencia</td>{l.map((q) => <td key={q.i}>{fmt(valor(D, q, "inc", YI))}</td>)}</tr>
          {claves.map((k) => <tr key={k}><td>{VARS[k].label}{VARS[k].u === "%" ? " (%)" : k === "gdp_pc" ? " (US$)" : ""}</td>{l.map((q) => <td key={q.i}>{fmt(q.a[k][YI], decDe(k))}</td>)}</tr>)}
        </tbody>
      </table>
      <div className="acciones-csv"><BotonCsv tabla={() => tablaComparar(D, ex.comp, claves, YI)} /></div>
      <p className="nota">La tabla muestra los indicadores del modelo elegido en la cabecera; «s/d» indica que el país no reporta ese año.</p>
    </>
  );
}

function PanelFicha(P: PP) {
  const { D, p, YI, info, claves, colorDe, elegirPais, conj } = P;
  const ord = D.orden, i = ord.indexOf(p), ant = ord[(i - 1 + ord.length) % ord.length]!, sig = ord[(i + 1) % ord.length]!;
  const inc = valor(D, p, "inc", YI), s0 = p.s.find((x) => x != null), ch = s0 && inc != null ? (inc - s0) / s0 : null;
  const rkL = D.paises.map((q) => ({ q, v: valor(D, q, "inc", YI) })).filter((x) => x.v != null).sort((a, b) => b.v! - a.v!), rk = rkL.findIndex((x) => x.q.i === p.i) + 1;
  const entrada = useMemo(() => (claves.length ? entradaDe(p, YI, claves) : null), [p, YI, claves]);
  const est = useRecurso(entrada ? () => api.intervalo(conj as "exposoma" | "completo", entrada) : null, [JSON.stringify(entrada), conj]);
  const r = est.datos;
  const dims = info ? Object.entries(info.dimensiones) : [];
  return (
    <>
      <div className="eti">Ficha del país · {INGRESO[p.g ?? ""] ?? "sin grupo"}{p.r ? " · " + p.r : ""}</div>
      <h2 id="ex-nombre"><Descifrar texto={p.n} /></h2>
      <select id="ex-pais" aria-label="Cambiar de país" value={p.i} onChange={(e) => elegirPais(e.target.value)}><OpcionesPais D={D} /></select>
      <div className="faceta">
        <div className="cifra-m"><span className="big" id="ex-inc">{fmt(inc)}</span><span className="mini">casos por 100 000 · {D.anios[YI]}<br />{rk ? `puesto ${rk} de ${rkL.length}` : "sin dato de la OMS"}</span></div>
        <div className="fila"><span>Cambio desde {D.anios[0]}</span><span>{ch == null ? "s/d" : `${ch > 0 ? "+" : ""}${fmt(ch * 100)} %`}</span></div>
        <div className="fila"><span>Estimación del ensamble · {info ? info.indicadores.length : "…"} indicadores</span><span>{r ? fmt(r.ensamble) : est.error ? "no disponible" : "calculando…"}</span></div>
        {r && <div className="fila"><span>Intervalo del {fmt(r.nivel * 100)} %</span><span>{fmt(r.inferior)} a {fmt(r.superior)}</span></div>}
        {r && <p className="mini" style={{ marginTop: 6 }}>Calculado por la API con los datos de {D.anios[YI]}; los indicadores que faltan los imputa con la mediana del grupo de ingreso.</p>}
      </div>
      <p>Cada rayo es un indicador del modelo {conj === "completo" ? "completo (21)" : "de exposoma (16)"}; su largo es el percentil del país entre los {D.paises.length} países (0 = el valor más bajo del mundo).</p>
      {dims.map(([d, ks]) => (
        <div key={d}>
          <div className="mini dimt"><i style={{ background: DIMCOL[d] }} />{d}</div>
          {ks.map((k) => {
            const v = valor(D, p, k, YI), pc = percentil(D, k, p), imp = p.a[k][YI] == null;
            return (
              <div key={k} className="fila col">
                <div><span>{VARS[k].label}{imp && <span className="mini"> ({v == null ? "sin dato" : "último dato disponible"})</span>}</span><span className="mini">{fmtV(k, v)}{pc != null ? ` · p${fmt(pc * 100)}` : ""}</span></div>
                <div className="barra"><i style={{ width: `${(pc ?? 0) * 100}%`, background: colorDe(k) }} /></div>
              </div>
            );
          })}
        </div>
      ))}
      <div className="acciones-csv"><BotonCsv tabla={() => tablaFicha(D, p, YI, dims, r)} /></div>
      <div className="navficha">
        <button type="button" className="btn sec chico" onClick={() => elegirPais(ant.i)}>← {ant.n}</button>
        <button type="button" className="btn sec chico" onClick={() => elegirPais(sig.i)}>{sig.n} →</button>
      </div>
    </>
  );
}
