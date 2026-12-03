"use client";
import { useEffect, useRef, useState } from "react";
import { Hoja } from "@/components/hoja";
import { fEspera, fPolvo, fShap, type FilaShap } from "@/components/motor/formas";
import { useFormacion } from "@/components/motor/lienzo";
import { escalaUI, type OpcMover } from "@/components/motor/motor";
import { Aviso, Contar, ESPERA, Pal, Sub } from "@/components/ui";
import { api, entradaDe, useRecurso, type Robustez } from "@/lib/datos";
import { useEstado, type Estado } from "@/lib/estado";
import { clamp, decDe, DIMCOL, esClave, fmt, VARS, type Clave } from "@/lib/meta";
import { useModelSet } from "@/lib/model-set";
import { leerParam, ponerParams, useMovil } from "@/lib/usos";

type SubE = Estado["expl"]["sub"];

export function Explicabilidad() {
  const conj = useModelSet((s) => s.modelSet);
  const ex = useEstado((s) => s.expl);
  const parte = useEstado((s) => s.parte);
  const conjs = useRecurso(() => api.conjuntos(), []);
  const shap = useRecurso(() => api.shapGlobal(conj), [conj]);
  const info = conjs.datos?.find((c) => c.id === conj);
  const zona = useRef<HTMLDivElement>(null);
  const prox = useRef<OpcMover | null>(null);

  useEffect(() => {
    const v = leerParam("vista");
    if (v === "global" || v === "anios" || v === "inter") parte("expl", { sub: v });
  }, [parte]);
  const cambiarSub = (v: SubE) => { parte("expl", { sub: v }); ponerParams({ vista: v === "global" ? null : v }); };

  const dims = info ? Object.entries(info.dimensiones).map(([id, keys]) => ({ id, keys, color: DIMCOL[id] ?? "#888" })) : [];
  const sh = shap.datos;
  const filas: FilaShap[] = !sh || !info ? [] : ex.g === "dim"
    ? dims.map((d) => ({ id: d.id, et: d.id, v: sh.dimensions[d.id] ?? 0, col: d.color }))
    : info.indicadores.map((k) => { const d = dims.find((x) => x.keys.includes(k)); return { id: k, et: VARS[k].label, v: sh.features[k] ?? 0, col: d?.color ?? "#888", dim: d?.id }; }).sort((a, b) => b.v - a.v);

  useFormacion(
    (m) => {
      if (ex.sub !== "global") return fPolvo(m);
      const z = m.zona(zona.current);
      if (!filas.length) return fEspera(m, z, shap.error ? "La API no respondió. Vuelve a intentarlo en un momento." : ESPERA);
      return fShap(m, z, filas);
    },
    [filas.length, conj, ex.sub, ex.g],
    (primera) => { const o = prox.current; prox.current = null; return primera ? { modo: "arco", dur: 1800 } : o ?? { dur: 1300 }; },
  );
  const tot = sh ? Object.values(sh.features).reduce((a, b) => a + b, 0) : 1;
  const top = sh ? Object.entries(sh.features).sort((a, b) => b[1] - a[1]).slice(0, 3) : [];
  // celular: en «Entre años» e «Interacciones» los dos paneles van en pestañas
  const [pm, setPm] = useState<"a" | "b">("a");
  useEffect(() => setPm("a"), [ex.sub]);
  const global = ex.sub === "global";

  return (
    <section className={`vista${global ? "" : " fija"}`} id="v-explicabilidad">
      {global ? <Hoja /> : <Hoja fija etiqueta="Paneles de explicabilidad" valor={pm} cambiar={setPm} op={ex.sub === "anios" ? [["a", "Comparación"], ["b", "Qué cambió"]] : [["a", "Placa"], ["b", "Pares"]]} />}
      <h1 className="sr">Explicabilidad</h1>
      <div className="cab-sec">
        <div><div className="eti">Explicabilidad · SHAP</div><h2><Pal texto="Qué empuja la estimación" /></h2></div>
        <Sub etiqueta="Vistas de explicabilidad" valor={ex.sub} cambiar={cambiarSub} op={[["global", "Importancia global"], ["anios", "Entre años"], ["inter", "Interacciones"]]} />
      </div>
      {ex.sub === "global" && (
        <div className="ex2">
          <div className="izq2 hp">
            <Sub sec etiqueta="Agrupación" valor={ex.g} cambiar={(g) => { prox.current = { modo: "hub", dur: 1400 }; parte("expl", { g }); }} op={[["ind", "Indicadores"], ["dim", "Dimensiones"]]} />
            {!sh ? <Aviso error={shap.error} texto={ESPERA} /> : (
              <>
                <p>Cuánto mueve cada {ex.g === "dim" ? "dimensión" : "indicador"}, en promedio, la estimación del modelo (valor SHAP medio absoluto, calculado con XGBoost sobre {conj === "completo" ? `los ${info?.indicadores.length ?? 21} indicadores` : `los ${info?.indicadores.length ?? 16} indicadores del exposoma`}).</p>
                <div className="faceta"><div className="mini">Los tres que más pesan</div>
                  {top.map(([k, v], j) => <div className="fila" key={k}><span>{j + 1}. {esClave(k) ? VARS[k].label : k}</span><span>{fmt((v / tot) * 100, 1)} %</span></div>)}</div>
                <p className="mini">En «Dimensiones», las barras de cada indicador se funden en la de su dimensión.</p>
                <p className="nota">Importancia real del modelo, servida por /explain/global. No indica dirección ni causalidad: un indicador puede pesar mucho porque acompaña a otros.</p>
              </>
            )}
          </div>
          <div className="zona" id="z-shap" ref={zona} />
        </div>
      )}
      {ex.sub === "anios" && <EntreAnios claves={info?.indicadores ?? []} dims={dims} pm={pm} />}
      {ex.sub === "inter" && <Interacciones claves={info?.indicadores ?? []} pm={pm} />}
    </section>
  );
}

function EntreAnios({ claves, dims, pm }: { claves: Clave[]; dims: { id: string; keys: Clave[]; color: string }[]; pm: "a" | "b" }) {
  const movil = useMovil();
  const conj = useModelSet((s) => s.modelSet);
  const ex = useEstado((s) => s.expl);
  const parte = useEstado((s) => s.parte);
  const ds = useRecurso(() => api.dataset(), []);
  const D = ds.datos, p = D?.porIso[ex.pais], YI = D ? D.anios.length - 1 : 0, b = ex.b ?? YI;
  const eA = p && claves.length ? entradaDe(p, ex.a, claves) : null, eB = p && claves.length ? entradaDe(p, b, claves) : null;
  const xA = useRecurso(eA ? () => api.explicar(conj, eA) : null, [JSON.stringify(eA), conj]);
  const xB = useRecurso(eB ? () => api.explicar(conj, eB) : null, [JSON.stringify(eB), conj]);
  const placa = useRef<HTMLDivElement>(null);
  const arr = useRef(false);
  const colDe = (k: Clave) => dims.find((d) => d.keys.includes(k))?.color ?? "#888";
  if (!D || !p || !claves.length) return <div className="ex2"><div className="caja-c hp"><Aviso error={ds.error} texto={ESPERA} /></div></div>;
  const cols = movil ? (claves.length > 16 ? 4 : 3) : claves.length > 16 ? 5 : 4;
  const tile = (k: Clave, v: number | null, a?: number | null) => {
    let d: React.ReactNode = <em style={{ color: "#5c666e" }}>valor de {D.anios[ex.a]}</em>;
    if (a !== undefined) {
      if (v == null || a == null) d = <em style={{ color: "#8b949a" }}>sin dato en un año</em>;
      else { const dif = v - a, rel = Math.abs(a) > 1e-9 ? dif / Math.abs(a) : 0; d = Math.abs(rel) < 0.01 ? <em style={{ color: "#8b949a" }}>= sin cambio</em> : <em style={{ color: dif > 0 ? "#f0b88a" : "#8fc9cc" }}>{dif > 0 ? "▲ +" : "▼ −"}{fmt(Math.abs(dif), decDe(k))} desde {D.anios[ex.a]}</em>; }
    }
    return <div className="tile" key={k}><small><i style={{ background: colDe(k) }} />{VARS[k].label}</small><b>{v == null ? "s/d" : fmt(v, decDe(k))}</b>{d}</div>;
  };
  const ponerCorte = (e: React.PointerEvent) => { const r = placa.current!.getBoundingClientRect(); parte("expl", { corte: clamp((e.clientX - r.left) / r.width, 0.02, 0.98) }); };
  const c = ex.corte;
  let cambios: React.ReactNode = <Aviso error={xA.error || xB.error} />;
  if (xA.datos && xB.datos) {
    const A = xA.datos, B = xB.datos, base = A.base_value_log;
    const sA = claves.reduce((s, k) => s + (A.features[k] ?? 0), 0), sB = claves.reduce((s, k) => s + (B.features[k] ?? 0), 0);
    const filas = claves.map((k) => ({ k, v: (B.features[k] ?? 0) - (A.features[k] ?? 0) })).sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
    const iA = Math.expm1(base + sA), iB = Math.expm1(base + sB);
    let acc = base + sA; const picos = [iA, iB]; for (const f of filas) { acc += f.v; picos.push(Math.expm1(acc)); }
    const mx = Math.max(...picos) * 1.08, pc = (v: number) => (v / mx) * 100;
    acc = base + sA;
    cambios = (
      <>
        <div className="r tot"><span>Con datos de {D.anios[ex.a]}</span><span className="b"><i style={{ left: 0, width: `${pc(iA)}%`, background: "#c5c7c2" }} /></span><span>{fmt(iA)}</span></div>
        {filas.map((f) => { const i0 = Math.expm1(acc), i1 = Math.expm1(acc + f.v); acc += f.v; const d = i1 - i0; return (
          <div className="r" key={f.k}><span>{VARS[f.k].label}</span><span className="b"><i style={{ left: `${pc(Math.min(i0, i1))}%`, width: `${Math.max(0.4, Math.abs(pc(i1) - pc(i0)))}%`, background: d > 0.05 ? "#d9603b" : d < -0.05 ? "#5aa6a0" : "#5c666e" }} /></span><span>{d >= 0 ? "+" : "−"}{fmt(Math.abs(d), 1)}</span></div>); })}
        <div className="r tot"><span>Con datos de {D.anios[b]}</span><span className="b"><i style={{ left: 0, width: `${pc(iB)}%`, background: "#e08a4a" }} /></span><span>{fmt(iB)}</span></div>
      </>
    );
  }
  const sA = p.s[ex.a], sB = p.s[b];
  return (
    <div className="ex2">
      <div className="micro">
        <div className="caja-c hp" data-om={pm !== "a" || undefined}>
          <div className="cab-c"><span className="eti">Microscopio de comparación · arrastra el corte</span></div>
          <div className="fila2" style={{ marginTop: 6 }}>
            <div><label className="ctl" htmlFor="ea-pais">País</label><select id="ea-pais" value={ex.pais} onChange={(e) => parte("expl", { pais: e.target.value })}>{D.orden.map((q) => <option key={q.i} value={q.i}>{q.n}</option>)}</select></div>
            <div style={{ flex: "0 0 96px" }}><label className="ctl" htmlFor="ea-a">Año A</label><select id="ea-a" value={ex.a} onChange={(e) => parte("expl", { a: +e.target.value })}>{D.anios.map((a, j) => <option key={a} value={j}>{a}</option>)}</select></div>
            <div style={{ flex: "0 0 96px" }}><label className="ctl" htmlFor="ea-b">Año B</label><select id="ea-b" value={b} onChange={(e) => parte("expl", { b: +e.target.value })}>{D.anios.map((a, j) => <option key={a} value={j}>{a}</option>)}</select></div>
          </div>
          <div className="placa cruz-area" ref={placa}
            onPointerDown={(e) => { arr.current = true; placa.current!.setPointerCapture(e.pointerId); ponerCorte(e); }}
            onPointerUp={() => (arr.current = false)} onPointerMove={(e) => arr.current && ponerCorte(e)}>
            <div className="lado a" style={{ gridTemplateColumns: `repeat(${cols},1fr)`, clipPath: `inset(0 ${(1 - c) * 100}% 0 0)` }}>{claves.map((k) => tile(k, p.a[k][ex.a] ?? null))}</div>
            <div className="lado b" style={{ gridTemplateColumns: `repeat(${cols},1fr)`, clipPath: `inset(0 0 0 ${c * 100}%)` }}>{claves.map((k) => tile(k, p.a[k][b] ?? null, p.a[k][ex.a] ?? null))}</div>
            <div className="corte" style={{ left: `${c * 100}%` }} />
            <span className="rotA">{p.n} · {D.anios[ex.a]}</span><span className="rotB">{p.n} · {D.anios[b]}</span>
          </div>
          <p className="mini" style={{ marginTop: 8 }}>Incidencia real: <b>{fmt(sA)}</b> en {D.anios[ex.a]} → <b>{fmt(sB)}</b> en {D.anios[b]}{sA != null && sB != null ? ` (${sB - sA >= 0 ? "+" : "−"}${fmt(Math.abs(sB - sA))})` : ""}. «s/d»: sin dato; la API lo imputa con la mediana del grupo de ingreso.</p>
        </div>
        <div className="caja-c hp" data-om={pm !== "b" || undefined}>
          <div className="eti">Qué cambió entre {D.anios[ex.a]} y {D.anios[b]} · SHAP de XGBoost</div>
          <div className="desliza cambios">{cambios}</div>
          <p className="nota">Rojo: el cambio del indicador empuja la estimación hacia arriba; verde azulado: hacia abajo. Cada paso es la diferencia entre el valor SHAP del indicador en {D.anios[b]} y en {D.anios[ex.a]} (dos consultas a /explain). Los extremos son la estimación de XGBoost con los datos de cada año.</p>
        </div>
      </div>
    </div>
  );
}

function Interacciones({ claves, pm }: { claves: Clave[]; pm: "a" | "b" }) {
  const conj = useModelSet((s) => s.modelSet);
  const ex = useEstado((s) => s.expl);
  const parte = useEstado((s) => s.parte);
  const rob = useRecurso(() => api.robustez(conj), [conj]);
  const it = rob.datos?.interacciones;
  if (!it || !claves.length) return <div className="ex2"><div className="caja-c hp"><Aviso error={rob.error ?? (rob.datos && !it ? "La API no publica interacciones para este modelo." : null)} texto={ESPERA} /></div></div>;
  return <Placa it={it} claves={claves} par={ex.par} elegir={(j) => parte("expl", { par: j })} pm={pm} />;
}

function Placa({ it, claves, par, elegir, pm }: { it: NonNullable<Robustez["interacciones"]>; claves: Clave[]; par: number; elegir: (j: number) => void; pm: "a" | "b" }) {
  const movil = useMovil();
  const n = claves.length, mx = Math.max(...it.pares.map((p) => p.valor));
  const val: Record<string, { a: string; b: string; valor: number; j: number }> = {};
  it.pares.forEach((p, j) => { val[p.a + "|" + p.b] = val[p.b + "|" + p.a] = { ...p, j }; });
  const sel = it.pares[par] ?? it.pares[0]!;
  const lab = (k: string) => (esClave(k) ? VARS[k].label : k);
  // tamaño del pozo según el espacio (en px de la interfaz, que en pantallas anchas va ampliada)
  const zu = typeof window === "undefined" ? 1 : escalaUI(), vw = typeof window === "undefined" ? 1440 : innerWidth / zu, vh = typeof window === "undefined" ? 900 : innerHeight / zu;
  const tam = movil ? Math.max(10, Math.floor((vw - 16 - 40 - 70 - 2 * (n + 1)) / n)) : Math.max(18, Math.min(40, Math.floor((vh - 300) / (n + 1)), Math.floor((vw * 0.52 - 160) / n)));
  const etW = movil ? 70 : 96;
  return (
    <div className="ex2">
      <div className="micro">
        <div className="caja-c hp" data-om={pm !== "a" || undefined}>
          <div className="eti">Placa de pozos · {n} × {n} indicadores · interacción media |SHAP| ({it.modelo === "xgboost" ? "XGBoost" : it.modelo}, {fmt(it.n_muestra)} registros)</div>
          <div className="pozos" style={{ gridTemplateColumns: `${etW}px repeat(${n},${tam}px)`, gridAutoRows: `${tam}px`, gap: movil ? 2 : undefined }}>
            <span />
            {claves.map((k) => <span key={k} className="pozo-et" title={lab(k)}>{lab(k).slice(0, 5)}</span>)}
            {claves.map((ka, i) => [
              <span key={ka + "e"} className="pozo-et" style={{ textAlign: "right", lineHeight: `${tam}px`, paddingRight: 4 }} title={lab(ka)}>{lab(ka).length > (movil ? 10 : 14) ? lab(ka).slice(0, movil ? 9 : 13) + "…" : lab(ka)}</span>,
              ...claves.map((kb, j) => {
                if (i === j) return <span key={ka + kb} className="pozo diag" title={`${lab(ka)}: efecto principal ${fmt(it.efectos_principales[ka], 3)}`} />;
                const v = val[ka + "|" + kb];
                return v ? <button type="button" key={ka + kb} className={`pozo${v.j === par ? " sel" : ""}`} title={`${lab(ka)} × ${lab(kb)}: ${fmt(v.valor, 3)}`} aria-label={`${lab(ka)} por ${lab(kb)}`} onClick={() => elegir(v.j)}><i style={{ height: `${(v.valor / mx) * 100}%` }} /></button>
                  : <span key={ka + kb} className="pozo" style={{ cursor: "default", opacity: 0.5 }} />;
              }),
            ])}
          </div>
        </div>
        <div className="hp col-pares" style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }} data-om={pm !== "b" || undefined}>
          <div className="caja-c"><div className="eti">Influencia que llega en combinación</div><Contar className="gigante" v={it.parte_interacciones * 100} suf=" %" /><div className="barra" style={{ height: 8 }}><i style={{ width: `${it.parte_interacciones * 100}%`, background: "#8d7bd0" }} /></div><p style={{ marginTop: 10 }}>El resto llega por efectos principales (cada indicador por separado).</p></div>
          <div className="caja-c">
            <div className="eti">Pozo {par + 1} de {it.pares.length} · los pares con mayor interacción</div>
            <h3 style={{ fontSize: 25, margin: ".3em 0" }}>{lab(sel.a)} × {lab(sel.b)}</h3>
            <p>Interacción media {fmt(sel.valor, 3)}. El efecto de uno depende del valor del otro: el peso de {lab(sel.b).toLowerCase()} en la estimación cambia según {lab(sel.a).toLowerCase()}.</p>
            <div className="chips">{it.pares.map((p, j) => <button type="button" key={j} className="chip boton" style={j === par ? { borderColor: "#e08a4a" } : undefined} onClick={() => elegir(j)}>{lab(p.a)} × {lab(p.b)}</button>)}</div>
          </div>
          <p className="nota">Solo se publican los {it.pares.length} pares con mayor interacción; los pozos vacíos no tienen dato, no valen cero. Datos de /robustez en la API.</p>
        </div>
      </div>
    </div>
  );
}
