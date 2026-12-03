"use client";
import { useMemo, useRef } from "react";
import { fEspera, fExpoCuatro, fExpoDim, fExpoLinea, geoDim, type DimInfo } from "@/components/motor/formas";
import { useFormacion } from "@/components/motor/lienzo";
import { obtenerMotor, type OpcMover } from "@/components/motor/motor";
import { Hoja } from "@/components/hoja";
import { Aviso, ESPERA, Pal, Sub } from "@/components/ui";
import { api, useRecurso } from "@/lib/datos";
import { useEstado } from "@/lib/estado";
import { DIMCOL, DIMTXT, fmt, fmtV, VARS, type Clave } from "@/lib/meta";
import { useModelSet } from "@/lib/model-set";

export function Exposoma() {
  const zona = useRef<HTMLDivElement>(null);
  const conj = useModelSet((s) => s.modelSet);
  const ex = useEstado((s) => s.expo);
  const parte = useEstado((s) => s.parte);
  const conjs = useRecurso(() => api.conjuntos(), []);
  const shap = useRecurso(() => api.shapGlobal(conj), [conj]);
  const ds = useRecurso(() => api.dataset(), []);
  const info = conjs.datos?.find((c) => c.id === conj);
  const dims: DimInfo[] = useMemo(() => (info ? Object.entries(info.dimensiones).map(([id, keys]) => ({ id, keys, color: DIMCOL[id] ?? "#888" })) : []), [info]);
  const dimActual = ex.dim !== "todas" ? dims.find((d) => d.id === ex.dim) : undefined;
  const dimDe = (k: Clave) => dims.find((d) => d.keys.includes(k));
  const sh = shap.datos;
  const totF = sh ? Object.values(sh.features).reduce((a, b) => a + b, 0) : 1;
  const totD = sh ? dims.reduce((a, d) => a + (sh.dimensions[d.id] ?? 0), 0) : 1;
  const ultimo = ds.datos ? ds.datos.anios.length - 1 : 0;
  const med2019 = useMemo(() => (ds.datos ? Object.fromEntries(Object.entries(ds.datos.medVarAnio).map(([k, v]) => [k, v[v.length - 1]])) : {}), [ds.datos]);
  const prox = useRef<OpcMover | null>(null);
  // si el indicador elegido no está en el modelo actual (p. ej., al volver al de exposoma), se vuelve a las dimensiones
  const indValido = ex.ind && info?.indicadores.includes(ex.ind) ? ex.ind : null;
  const dimValida = ex.dim === "todas" || dims.some((d) => d.id === ex.dim) ? ex.dim : "todas";
  const listo = !!(sh && dims.length && (!indValido || ds.datos));

  useFormacion(
    (m) => {
      const z = m.zona(zona.current);
      if (!listo) return fEspera(m, z, shap.error || conjs.error ? "La API no respondió. Vuelve a intentarlo en un momento." : ESPERA);
      if (indValido && ds.datos) {
        const p = ds.datos.porIso[ex.pais] ?? ds.datos.porIso.PER!;
        return fExpoLinea(m, z, { k: indValido, nombre: p.n, serie: p.a[indValido], med: ds.datos.medVarAnio[indValido], anios: ds.datos.anios, color: dimDe(indValido)?.color ?? "#e08a4a" });
      }
      const d = dims.find((x) => x.id === dimValida);
      if (d) return fExpoDim(m, z, d, sh!.features, totF, med2019, elegirInd);
      return fExpoCuatro(m, z, dims, sh!.dimensions, elegirDim);
    },
    [listo, conj, dimValida, indValido, ex.pais, dims.length],
    (primera) => {
      const o = prox.current; prox.current = null;
      return primera ? { modo: "arco", dur: 1800 } : o ?? { dur: 1300 };
    },
  );

  function elegirDim(d: string) {
    const z = obtenerMotor().zona(zona.current);
    prox.current = { modo: "hub", dur: 1500, hub: () => ({ x: z.x + z.w / 2, y: z.y + z.h / 2, r: 60 }) };
    parte("expo", { dim: d, ind: null });
  }
  function elegirInd(k: Clave) {
    const z = obtenerMotor().zona(zona.current), d = dimDe(k);
    const c = d && sh ? geoDim(z, d, sh.features).find((s) => s.k === k) : undefined;
    const hub = c ? { x: c.ox, y: c.oy, r: c.rad * 0.5 } : { x: z.x + z.w / 2, y: z.y + z.h / 2, r: 40 };
    prox.current = { modo: "hub", dur: 2100, hub: () => hub, retardo: (_i, p, t) => ((t.x - z.x) / z.w) * 420 + p.rnd * 80 };
    parte("expo", { ind: k, dim: d?.id ?? ex.dim });
  }

  let cuerpo: React.ReactNode;
  if (!sh || !dims.length) cuerpo = <Aviso error={shap.error || conjs.error} texto={ESPERA} />;
  else if (indValido) {
    const k = indValido, d = dimDe(k), p = ds.datos?.porIso[ex.pais];
    const a = p?.a[k] ?? [], i0 = a.findIndex((v) => v != null), i1 = a.length - 1 - [...a].reverse().findIndex((v) => v != null);
    cuerpo = (
      <>
        <button type="button" className="btn sec chico" onClick={() => { prox.current = { modo: "arco", dur: 1500 }; parte("expo", { ind: null }); }}>← {d?.id}</button>
        <h3>{VARS[k].largo}</h3>
        <p>{VARS[k].ayuda}</p>
        <label className="ctl" htmlFor="expo-pais">País</label>
        <select id="expo-pais" value={ex.pais} onChange={(e) => { prox.current = { modo: "directo", dur: 1100, retardo: (_i, pp, t) => ((t.x - 400) / 1200) * 300 + pp.rnd * 120 }; parte("expo", { pais: e.target.value }); }}>
          {ds.datos?.orden.map((q) => <option key={q.i} value={q.i}>{q.n}</option>)}
        </select>
        {!ds.datos ? <Aviso error={ds.error} texto="Cargando la serie 2000–2019…" /> : (
          <div className="faceta">
            {i0 >= 0 && ds.datos ? (
              <>
                <div className="fila"><span>{ds.datos.anios[i0]}</span><span>{fmtV(k, a[i0])}</span></div>
                <div className="fila"><span>{ds.datos.anios[i1]}</span><span>{fmtV(k, a[i1])}</span></div>
              </>
            ) : <p className="mini">Sin datos para este país: la línea no se dibuja.</p>}
            <div className="fila"><span>Mediana mundial {ds.datos.anios[ultimo]}</span><span>{fmtV(k, med2019[k])}</span></div>
            <div className="fila"><span>Peso en el modelo (SHAP)</span><span>{fmt(((sh.features[k] ?? 0) / totF) * 100, 1)} %</span></div>
          </div>
        )}
        <p className="mini">Los puntos se juntan donde estaba el círculo del indicador y se reparten hasta dibujar la serie del país (color) y la mediana mundial (gris). Pasa el cursor por el gráfico para leer cada año.</p>
      </>
    );
  } else if (dimActual) {
    cuerpo = (
      <>
        <h3 style={{ color: dimActual.color }}>{dimActual.id}</h3>
        <p>{DIMTXT[dimActual.id]}</p>
        <ul className="inds">
          {dimActual.keys.map((k) => (
            <li key={k}><button type="button" onClick={() => elegirInd(k)}><div className="cab"><b>{VARS[k].label}</b><span>{fmt(((sh.features[k] ?? 0) / totF) * 100, 1)} %</span></div><small>{VARS[k].ayuda}</small></button></li>
          ))}
        </ul>
        <p className="mini">Toca un indicador (en la lista o en su círculo) para ver cómo cambió de 2000 a 2019.</p>
      </>
    );
  } else {
    const mxD = Math.max(...dims.map((x) => sh.dimensions[x.id] ?? 0));
    cuerpo = (
      <>
        <p>
          El exposoma reúne lo que rodea a una persona a lo largo de la vida, fuera de sus genes. ExpoTB lo resume en {conjs.datos?.find((c) => c.id === "exposoma")?.indicadores.length ?? 16} indicadores agrupados en cuatro dimensiones.
          {conj === "completo" ? " El modelo completo suma 5 de contexto sanitario, que no son exposoma." : ""} El tamaño de cada círculo es su importancia en el modelo (SHAP medio).
        </p>
        <ul className="inds">
          {dims.map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => elegirDim(d.id)}>
                <div className="cab"><b style={{ color: d.color }}><span className="pv" style={{ "--c": d.color } as React.CSSProperties} />{d.id}</b><span>{fmt(((sh.dimensions[d.id] ?? 0) / totD) * 100)} %</span></div>
                <small>{d.keys.map((k) => VARS[k].label).join(" · ")}</small>
                <div className="barra"><b style={{ width: `${((sh.dimensions[d.id] ?? 0) / mxD) * 100}%`, background: d.color }} /></div>
              </button>
            </li>
          ))}
        </ul>
        <p className="nota ambar">Los indicadores no cubren todo el exposoma, y las asociaciones entre países no demuestran causalidad.</p>
      </>
    );
  }
  return (
    <section className="vista" id="v-exposoma">
      <h1 className="sr">Exposoma</h1>
      <Hoja />
      <div className="izq hp">
        <div className="eti">Guía del exposoma</div>
        <h2><Pal texto="El entorno que también enferma" /></h2>
        {dims.length > 0 && (
          <Sub
            etiqueta="Dimensiones"
            apretado={dims.length > 4}
            valor={dimValida}
            cambiar={elegirDim}
            op={[["todas", dims.length === 4 ? "Las cuatro" : "Las cinco"], ...dims.map((d) => [d.id, d.id === "Contexto sanitario" ? "Contexto" : d.id] as [string, string])]}
          />
        )}
        <div className="cuerpo">{cuerpo}</div>
      </div>
      <div className="zona" id="z-expo" ref={zona} />
    </section>
  );
}
