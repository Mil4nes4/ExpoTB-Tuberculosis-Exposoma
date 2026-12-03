"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Hoja } from "@/components/hoja";
import { tablaEscenario } from "@/lib/exportar";
import { fPrediccion } from "@/components/motor/formas";
import { useFormacion } from "@/components/motor/lienzo";
import { obtenerMotor } from "@/components/motor/motor";
import { Aviso, BotonCsv, Contar, ESPERA, Sub } from "@/components/ui";
import { api, entradaDe, useRecurso, type Dataset, type Entrada, type Pais } from "@/lib/datos";
import { useEstado } from "@/lib/estado";
import { clamp, DIMCOL, fmt, fmtV, mediana, MK, MODELOS, TIPO, COL_TIPO, VARS, type Clave } from "@/lib/meta";
import { useModelSet } from "@/lib/model-set";
import { useAlto, useDiferido, useMovil } from "@/lib/usos";

const PRESETS: { id: string; n: string; f: (v: Partial<Record<Clave, number>>) => Partial<Record<Clave, number>> }[] = [
  { id: "aire", n: "Aire según la guía OMS", f: (v) => ({ ...v, pm25: 5 }) },
  { id: "cocina", n: "Cocina limpia para todos", f: (v) => ({ ...v, clean_fuel: 100 }) },
  { id: "san", n: "Agua y saneamiento universales", f: (v) => ({ ...v, sanitation: 100, water: 100 }) },
  { id: "nutri", n: "Sin desnutrición", f: (v) => ({ ...v, undernourishment: 2.5 }) },
  { id: "bcg", n: "BCG casi universal", f: (v) => ({ ...v, bcg: 99 }) },
];
// deslizadores logarítmicos para PIB y densidad
const aSl = (k: Clave, v: number) => (VARS[k].log ? Math.log10(Math.max(v, k === "gdp_pc" ? 100 : 1)) : v);
const deSl = (k: Clave, s: number) => (VARS[k].log ? Math.round(10 ** s / (k === "gdp_pc" ? 10 : 1)) * (k === "gdp_pc" ? 10 : 1) : s);
const fmtAp = (v: number) => (v >= 0 ? "+" : "−") + fmt(Math.abs(v), Math.abs(v) < 10 ? 1 : 0);

/** Valor que se muestra en el control cuando el dato falta: mediana del grupo de ingreso de ese año. */
function relleno(ds: Dataset, p: Pais, k: Clave, yi: number) {
  const vs = ds.paises.filter((q) => q.g === p.g).map((q) => q.a[k][yi]);
  return mediana(vs) ?? mediana(ds.paises.map((q) => q.a[k][yi])) ?? VARS[k].min;
}

export function Prediccion() {
  const conj = useModelSet((s) => s.modelSet);
  const pr = useEstado((s) => s.pred);
  const parte = useEstado((s) => s.parte);
  const poner = useEstado((s) => s.poner);
  const ds = useRecurso(() => api.dataset(), []);
  const conjs = useRecurso(() => api.conjuntos(), []);
  const info = conjs.datos?.find((c) => c.id === conj);
  const D = ds.datos;
  const p = D?.porIso[pr.pais];
  const YI = D ? D.anios.length - 1 : 0;
  const yi = pr.yi ?? YI;

  const claves = useMemo(() => info?.indicadores ?? [], [info]);
  const base: Entrada | null = useMemo(() => (p && claves.length ? entradaDe(p, yi, claves) : null), [p, yi, claves]);
  const escenario: Entrada | null = useMemo(() => {
    if (!base) return null;
    const e: Entrada = { ...base };
    for (const [k, v] of Object.entries(pr.cambios)) if (claves.includes(k as Clave)) e[k as Clave] = v;
    return e;
  }, [base, pr.cambios, claves]);
  const escD = useDiferido(escenario, 220);
  const intBase = useRecurso(base ? () => api.intervalo(conj, base) : null, [JSON.stringify(base), conj]);
  const intEsc = useRecurso(escD ? () => api.intervalo(conj, escD) : null, [JSON.stringify(escD), conj]);
  const expl = useRecurso(escD ? () => api.explicar(conj, escD) : null, [JSON.stringify(escD), conj]);
  const todos = useRecurso(escD ? () => api.predecir(conj, escD) : null, [JSON.stringify(escD), conj]);
  const real = p ? (p.s[yi] ?? null) : null;
  const r = intEsc.datos, rb = intBase.datos;
  const cifra = useRef<HTMLDivElement>(null);
  const rangoSvg = useRef<SVGSVGElement>(null);
  const cab = useRef<HTMLDivElement>(null);
  const lado = useRef<HTMLDivElement>(null);
  const altoLado = useAlto(lado);

  // al cambiar de modelo, se descartan los cambios de indicadores que el nuevo modelo no usa
  useEffect(() => {
    if (!info) return;
    const fuera = Object.keys(pr.cambios).filter((k) => !info.indicadores.includes(k as Clave));
    if (fuera.length) parte("pred", { cambios: Object.fromEntries(Object.entries(pr.cambios).filter(([k]) => info.indicadores.includes(k as Clave))) });
  }, [info, pr.cambios, parte]);

  function rafaga(desde: DOMRect, frac?: number) {
    const cf = cifra.current?.getBoundingClientRect(); if (!cf) return;
    obtenerMotor().rafaga({ x: desde.left + (frac == null ? desde.width / 2 : frac * desde.width), y: desde.top + desde.height / 2 }, { x: cf.left + cf.width / 2, y: cf.top + cf.height / 2, w: cf.width * 0.8, h: cf.height * 0.6 });
  }
  const valorDe = (k: Clave) => pr.cambios[k] ?? base?.[k] ?? (D && p ? relleno(D, p, k, yi) : VARS[k].min);
  const elegirPais = (iso: string) => { parte("pred", { pais: iso, cambios: {} }); poner({ pais: iso }); };

  const dims = info ? Object.entries(info.dimensiones).map(([id, keys]) => ({ id, keys, color: DIMCOL[id] ?? "#888" })) : [];
  const dif = r && rb ? r.ensamble - rb.ensamble : 0;
  const nCambios = Object.keys(pr.cambios).length;
  const cargando = !D || !info;
  // celular: la ficha queda arriba y los paneles en pestañas dentro de la hoja inferior
  const [pm, setPm] = useState<"esc" | "cas" | "mod">("esc");
  const movil = useMovil();
  const anchoR = movil ? 340 : 520;
  // partículas: el rango probable como nube (densa junto a la estimación), la estimación y el valor real
  useFormacion(
    (m) => fPrediccion(m, r ? { el: rangoSvg.current, ancho: anchoR, alto: 110, ens: r.ensamble, inf: r.inferior, sup: r.superior, real, tapar: cifra.current } : null),
    [r?.ensamble, r?.inferior, r?.superior, real, anchoR],
    (primera) => (primera ? { modo: "arco", dur: 1800 } : { modo: "directo", dur: 900 }),
  );
  const csv = () => p && D && info ? tablaEscenario({
    pais: p, anio: D.anios[yi]!, conj, claves, dims, valores: Object.fromEntries(claves.map((k) => [k, escenario?.[k] ?? null])), originales: base ?? {},
    cambiados: Object.keys(pr.cambios) as Clave[], intervalo: r, real, modelos: todos.datos, shap: expl.datos,
  }) : null;

  return (
    <section className="vista" id="v-prediccion">
      <h1 className="sr">Predicción y escenarios</h1>
      <Hoja etiqueta="Paneles de predicción" valor={pm} cambiar={setPm} op={[["esc", "Escenario"], ["cas", "Cascada"], ["mod", "Modelos"]]} />
      <aside className="lateral hp" data-om={pm !== "esc" || undefined}>
        <div className="eti">Predicción · ficha del escenario</div>
        {cargando ? <Aviso error={ds.error || conjs.error} texto={ESPERA} /> : (
          <>
            <div className="fila2">
              <div><label className="ctl" htmlFor="pr-pais">País de partida</label>
                <select id="pr-pais" value={pr.pais} onChange={(e) => elegirPais(e.target.value)}>{D.orden.map((q) => <option key={q.i} value={q.i}>{q.n}</option>)}</select></div>
              <div style={{ flex: "0 0 92px" }}><label className="ctl" htmlFor="pr-anio">Año</label>
                <select id="pr-anio" value={yi} onChange={(e) => parte("pred", { yi: +e.target.value, cambios: {} })}>{D.anios.map((a, j) => <option key={a} value={j}>{a}</option>)}</select></div>
            </div>
            <label className="ctl">¿Qué pasa si…?</label>
            <div className="chips">
              {PRESETS.filter((q) => Object.keys(q.f({})).every((k) => claves.includes(k as Clave))).map((q) => (
                <button key={q.id} type="button" className="btn sec chico" onClick={(e) => { parte("pred", { cambios: q.f({ ...pr.cambios }) }); rafaga(e.currentTarget.getBoundingClientRect()); }}>{q.n}</button>
              ))}
            </div>
            <div className="chips">
              <button type="button" className="btn sec chico" disabled={!nCambios} onClick={() => parte("pred", { cambios: {} })}>Volver al país</button>
              <BotonCsv tabla={csv} />
              <button type="button" className="btn sec chico" aria-pressed={pr.ref != null} disabled={!r && pr.ref == null} onClick={() => parte("pred", { ref: pr.ref != null ? null : r?.ensamble ?? null })}>{pr.ref != null ? "Quitar referencia" : "Fijar como referencia"}</button>
            </div>
            <div id="sliders">
              {dims.map((d, j) => {
                const apD = expl.datos?.dimensions[d.id];
                return (
                  <details className="dim" key={d.id} open={j < 2 || d.keys.some((k) => k in pr.cambios)}>
                    <summary><span className="tit"><i style={{ background: d.color }} />{d.id}</span><span className="ap" title="Aporte SHAP de la dimensión (XGBoost), en escala logarítmica">{apD == null ? "…" : `SHAP ${apD >= 0 ? "+" : "−"}${fmt(Math.abs(apD), 2)}`}</span></summary>
                    {d.keys.map((k) => {
                      const meta = VARS[k], v = valorDe(k), cambiado = k in pr.cambios, falta = base?.[k] == null;
                      const lo = meta.log ? aSl(k, k === "gdp_pc" ? 100 : 1) : meta.min, hi = aSl(k, meta.max);
                      return (
                        <div className="sl" key={k}>
                          <label htmlFor={`s-${k}`} title={meta.ayuda}><span>{meta.largo}{falta && !cambiado ? <span className="mini"> · sin dato</span> : null}</span><output className={cambiado ? "cambio" : ""}>{falta && !cambiado ? "imputado" : fmtV(k, v)}</output></label>
                          <input type="range" id={`s-${k}`} min={lo} max={hi} step={meta.log ? 0.01 : meta.paso} value={aSl(k, clamp(v, meta.min, meta.max))} style={{ "--c": d.color } as React.CSSProperties}
                            onChange={(e) => { const t = e.currentTarget; parte("pred", { cambios: { ...pr.cambios, [k]: deSl(k, +t.value) } }); rafaga(t.getBoundingClientRect(), (+t.value - +t.min) / (+t.max - +t.min)); }} />
                        </div>
                      );
                    })}
                  </details>
                );
              })}
            </div>
            <p className="mini">Los indicadores sin dato para ese país y año se envían vacíos: la API los completa con la mediana de su grupo de ingreso.</p>
          </>
        )}
      </aside>
      <div className="ficha">
        <div className="ficha-cab" ref={cab} onScroll={() => obtenerMotor().aplicar({ instant: true })}>
          <div>
            <div className="eti">Incidencia estimada · casos nuevos por 100 000 habitantes al año</div>
            <div className="cifra" ref={cifra}>{r ? <Contar v={r.ensamble} /> : intEsc.error ? "—" : <span className="mini cargando"><i /><i /><i /> {ESPERA}</span>}</div>
            <div className="delta">
              {p && D && (nCambios === 0 || !r || !rb || Math.abs(dif) < 0.5 ? <>Con los valores de {p.n} {D.anios[yi]}</> : <><span className={dif > 0 ? "sube" : "baja"}>{dif > 0 ? "+" : "−"}{fmt(Math.abs(dif))} ({dif > 0 ? "+" : "−"}{fmt(Math.abs(dif / rb.ensamble) * 100)} %)</span> frente a {p.n} {D.anios[yi]}</>)}
              <br />Valor real (estimación OMS) en {D?.anios[yi]}: <b>{real == null ? "s/d" : fmt(real)}</b>
              {pr.ref != null && r && <><br />Frente a la referencia fijada ({fmt(pr.ref)}): <span className={r.ensamble - pr.ref > 0 ? "sube" : "baja"}>{r.ensamble - pr.ref > 0 ? "+" : "−"}{fmt(Math.abs(r.ensamble - pr.ref))}</span></>}
              {intEsc.error && <><br /><span className="err">{intEsc.error}</span></>}
            </div>
            {p && D && <Horizonte p={p} D={D} yi={yi} elegir={(j) => parte("pred", { yi: j, cambios: {} })} />}
          </div>
          <div className="rango-caja">
            <div className="mini">{r ? `Rango probable (${fmt(r.nivel * 100)} %): ${fmt(r.inferior)} a ${fmt(r.superior)} casos · escala logarítmica` : "Rango probable · escala logarítmica"}</div>
            <Rango r={r} real={real} refV={pr.ref} ancho={anchoR} svgRef={rangoSvg} />
          </div>
        </div>
        <div className="ficha-cuerpo">
          <div className="caja-c hp" data-om={pm !== "cas" || undefined}>
            <div className="cab-c"><span className="eti">Cómo se llega a la estimación · SHAP</span>
              <Sub sec etiqueta="Detalle de la cascada" valor={pr.modo} cambiar={(v) => parte("pred", { modo: v })} op={[["dim", "Por dimensión"], ["ind", "Por indicador"]]} /></div>
            <div className="desliza" ref={lado}>{expl.datos && info ? <Cascada e={expl.datos} modo={pr.modo} dims={dims} claves={claves} angosto={movil} alto={movil ? 0 : altoLado} /> : <Aviso error={expl.error} />}</div>
          </div>
          <div className="caja-c lado hp" data-om={pm !== "mod" || undefined}>
            <div className="eti">Qué estima cada modelo</div>
            {todos.datos ? <Modelos est={todos.datos} real={real} /> : <Aviso error={todos.error} />}
            <p className="nota">
              La cifra grande es el ensamble (Random Forest + XGBoost + SVR) calculado por la API; el rango del {fmt((r?.nivel ?? 0.8) * 100)} % se calibró con países que el modelo no vio
              {r?.cobertura_por_pais != null ? ` (cobertura medida: ${fmt(r.cobertura_por_pais * 100)} %)` : ""}. La cascada son los valores SHAP del modelo XGBoost, el que explica la API: parte de su valor base y llega a la estimación de XGBoost, que puede diferir de la del ensamble.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Horizonte({ p, D, yi, elegir }: { p: Pais; D: Dataset; yi: number; elegir: (j: number) => void }) {
  const mx = Math.max(...p.s.filter((v): v is number => v != null), 1);
  return (
    <div className="horizonte" role="group" aria-label={`Incidencia real de ${p.n}, ${D.anios[0]}–${D.anios[D.anios.length - 1]}: elige un año`}>
      {p.s.map((v, j) => (
        <i key={j} role="button" tabIndex={-1} aria-label={`${D.anios[j]}`} className={`${j === yi ? "act" : ""}${v == null ? " sin" : ""}`} style={{ height: v == null ? "100%" : `${Math.max(7, (v / mx) * 100)}%` }} title={`${D.anios[j]}: ${v == null ? "sin dato" : fmt(v)}`} onClick={() => elegir(j)} />
      ))}
    </div>
  );
}

function Rango({ r, real, refV, ancho: ANCHO = 520, svgRef }: { r: { ensamble: number; inferior: number; superior: number } | null; real: number | null; refV: number | null; ancho?: number; svgRef?: React.Ref<SVGSVGElement> }) {
  const xLog = (v: number) => 10 + ((Math.log10(clamp(v, 1, 1500)) - 0) / Math.log10(1500)) * (ANCHO - 24);
  const tr = "transform .8s cubic-bezier(.2,.8,.2,1)";
  const x0 = r ? xLog(Math.max(1, r.inferior)) : 10, x1 = r ? xLog(Math.max(1, r.superior)) : 10, xe = r ? xLog(Math.max(1, r.ensamble)) : 10;
  const xr = real != null ? xLog(Math.max(1, real)) : 0;
  return (
    <svg ref={svgRef} className="graf" viewBox={`0 0 ${ANCHO} 110`} style={{ height: 110 }} role="img" aria-label={r ? `Estimación ${fmt(r.ensamble)}, rango ${fmt(r.inferior)} a ${fmt(r.superior)}` : "Rango probable"}>
      <line x1={10} x2={ANCHO - 14} y1={78} y2={78} stroke="#4a5660" />
      {[1, 10, 100, 1000].map((t) => <g key={t}><line x1={xLog(t)} x2={xLog(t)} y1={74} y2={82} stroke="#6a747b" /><text x={xLog(t)} y={98} textAnchor="middle">{fmt(t)}</text></g>)}
      {[2, 3, 5, 20, 30, 50, 200, 300, 500].map((t) => <line key={t} x1={xLog(t)} x2={xLog(t)} y1={76} y2={80} stroke="#3a444c" />)}
      {r && <rect x={x0} y={44} width={Math.max(2, x1 - x0)} height={34} fill="rgba(224,138,74,.04)" stroke="rgba(224,138,74,.55)" strokeDasharray="2 3" style={{ transition: "x .8s cubic-bezier(.2,.8,.2,1), width .8s cubic-bezier(.2,.8,.2,1)" }} />}
      {real != null && <g style={{ transform: `translateX(${xr}px)`, transition: tr }}><line y1={30} y2={82} stroke="#7fc4c9" strokeWidth={1.5} /><text y={26} x={!r || Math.abs(xr - xe) >= 70 ? 0 : xr >= xe ? 5 : -5} textAnchor={!r || Math.abs(xr - xe) >= 70 ? "middle" : xr >= xe ? "start" : "end"} style={{ fill: "#7fc4c9" }}>real {fmt(real)}</text></g>}
      {refV != null && <g style={{ transform: `translateX(${xLog(Math.max(1, refV))}px)`, transition: tr }}><line y1={36} y2={82} stroke="#c5c7c2" strokeDasharray="3 3" /><text y={32} textAnchor="middle">referencia</text></g>}
      {r && <g style={{ transform: `translateX(${xe}px)`, transition: tr }}><line y1={12} y2={82} stroke="#e08a4a" strokeWidth={2.5} /><text y={8} textAnchor="middle" style={{ fill: "#f0b88a" }}>estimación {fmt(r.ensamble)}</text></g>}
    </svg>
  );
}

type Paso = { id: string; et: string; v: number; col: string };
function Cascada({ e, modo, dims, claves, angosto, alto = 0 }: { e: { base_value_log: number; features: Record<string, number>; dimensions: Record<string, number> }; modo: "dim" | "ind"; dims: { id: string; keys: Clave[]; color: string }[]; claves: Clave[]; alto?: number; angosto?: boolean }) {
  const pasos: Paso[] = modo === "dim"
    ? dims.map((d) => ({ id: d.id, et: d.id, v: e.dimensions[d.id] ?? 0, col: d.color }))
    : claves.map((k) => ({ id: k, et: VARS[k].label, v: e.features[k] ?? 0, col: DIMCOL[dims.find((d) => d.keys.includes(k))?.id ?? ""] ?? "#888" })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  let acc = e.base_value_log;
  const filas = [{ id: "_base", et: "Valor base del modelo", a: acc, b: acc, col: "#c5c7c2", v: 0 }];
  for (const q of pasos) { filas.push({ id: q.id, et: q.et, a: acc, b: acc + q.v, col: q.col, v: q.v }); acc += q.v; }
  filas.push({ id: "_fin", et: "Estimación XGBoost", a: acc, b: acc, col: "#e08a4a", v: 0 });
  const inc = Math.expm1, mx = Math.max(...filas.map((f) => Math.max(inc(f.a), inc(f.b))), 10) * 1.12;
  const base = modo === "dim" ? (angosto ? 40 : 46) : 24;
  // en escritorio las filas se reparten en todo el alto del panel (más separación cuando sobra espacio)
  const rowH = alto > 0 ? clamp((alto - 42) / filas.length, base, base * 2.4) : base;
  const W = angosto ? 360 : 640, H = filas.length * rowH + 34, x0 = angosto ? 124 : 170, x1 = W - (angosto ? 50 : 70), x = (v: number) => x0 + (v / mx) * (x1 - x0);
  const ticks = (() => { const paso = 10 ** Math.floor(Math.log10(mx / 4)); const p2 = [1, 2, 5, 10].map((m) => m * paso).find((s) => mx / s <= 6) ?? paso * 10; const out = []; for (let t = 0; t <= mx; t += p2) out.push(t); return out; })();
  const tr = "transform .75s cubic-bezier(.65,0,.35,1)";
  return (
    <svg className="graf" viewBox={`0 0 ${W} ${H}`} style={{ height: H }} role="img" aria-label="Cascada de aportes SHAP hasta la estimación de XGBoost">
      {ticks.map((t) => <g key={t} style={{ transform: `translateX(${x(t)}px)`, transition: tr }}><line y1={18} y2={H - 4} stroke="rgba(234,230,221,.07)" /><text y={12} textAnchor="middle">{fmt(t)}</text></g>)}
      {filas.map((f, j) => {
        const especial = f.id.startsWith("_"), xa = x(inc(f.a)), xb = x(inc(f.b)), d = inc(f.b) - inc(f.a);
        return (
          <g key={f.id} style={{ transform: `translateY(${30 + j * rowH + rowH / 2}px)`, transition: tr }}>
            <text x={x0 - (angosto ? 8 : 12)} textAnchor="end" dy={4} style={{ fontFamily: "var(--sans)", fontSize: angosto ? 12.5 : 13, fill: "#d8d4cb", fontWeight: f.id === "_fin" ? 500 : 400 }}>{f.et}</text>
            {!especial && <rect y={-2.5} height={5} x={Math.min(xa, xb)} width={Math.max(1, Math.abs(xb - xa))} fill={f.col} style={{ transition: "x .75s cubic-bezier(.65,0,.35,1), width .75s cubic-bezier(.65,0,.35,1)" }} />}
            {j < filas.length - 1 && <line x1={0} x2={0} y1={0} y2={rowH} stroke="rgba(234,230,221,.35)" style={{ transform: `translateX(${xb}px)`, transition: tr }} />}
            {especial && <circle r={6} cx={0} fill={f.id === "_base" ? "none" : f.col} stroke={f.id === "_base" ? "#eae6dd" : "none"} style={{ transform: `translateX(${xb}px)`, transition: tr }} />}
            <text x={W - 4} textAnchor="end" dy={4} style={{ fill: f.id === "_fin" ? "#f0b88a" : f.v > 0.002 ? "#e98a6a" : f.v < -0.002 ? "#7fc4c9" : "#9aa2a7" }}>{especial ? fmt(inc(f.b)) : fmtAp(d)}</text>
          </g>
        );
      })}
    </svg>
  );
}

function Modelos({ est, real }: { est: Record<string, number>; real: number | null }) {
  const ks = MK.filter((k) => est[k] != null);
  const mx = Math.max(...ks.map((k) => est[k]!), real ?? 0, 1) * 1.08;
  return (
    <div className="modelos-est">
      {ks.map((k) => (
        <div key={k} className={`r${k === "ensamble" ? " ens" : ""}`} title={`${MODELOS[k]} · ${TIPO[k]}`}>
          <span>{MODELOS[k]}</span>
          <span className="b"><i style={{ width: `${(est[k]! / mx) * 100}%`, background: COL_TIPO[TIPO[k]!] }} />{real != null && <u style={{ position: "absolute", top: -3, bottom: -3, left: `${(real / mx) * 100}%`, borderLeft: "1px dashed #7fc4c9" }} />}</span>
          <span>{fmt(est[k], est[k]! < 10 ? 1 : 0)}</span>
        </div>
      ))}
      <div className="ley"><span><i style={{ background: "#9aa6ad" }} />Caja blanca</span><span><i style={{ background: "#e08a4a" }} />Caja negra</span><span><i style={{ background: "#7fc4c9" }} />Ensamble</span>{real != null && <span><i style={{ borderTop: "1px dashed #7fc4c9", height: 0 }} />Real</span>}</div>
    </div>
  );
}
