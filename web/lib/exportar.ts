// Tablas que se descargan en CSV desde el Explorador, Modelos y Predicción. Cada función devuelve
// el nombre del archivo, las columnas y las filas con los mismos datos que muestra la pantalla.
import { nombreCsv, type Fila } from "./csv";
import { valor, type Dataset, type Explicacion, type Intervalo, type Metricas, type Pais, type Puntajes } from "./datos";
import { listaRanking, listaSerie, percentil, varMeta, type VarExp } from "./explorador";
import { INGRESO, MK, MODELOS, TIPO, VARS, type Clave } from "./meta";

export type Tabla = { nombre: string; columnas: string[]; filas: Fila[] };

const unidad = (k: VarExp) => (k === "inc" ? "casos por 100 000 hab." : VARS[k].u);
const etiqueta = (k: VarExp) => (k === "inc" ? "incidencia" : k);
const exacto = (p: Pais, k: VarExp, yi: number) => (k === "inc" ? p.s[yi] : p.a[k][yi]) ?? null;
const grupo = (p: Pais) => INGRESO[p.g ?? ""] ?? "";

/** Mapa (globo 2D o 3D): el valor de cada país en el año elegido. */
export function tablaMapa(D: Dataset, k: VarExp, yi: number): Tabla {
  const anio = D.anios[yi]!, col = `${varMeta(k).largo} · ${anio}`;
  const columnas = ["País", "ISO3", "Región", "Grupo de ingreso", col, "Año del dato"];
  const filas = D.orden.map((p) => {
    const v = valor(D, p, k, yi), s = k === "inc" ? p.s : p.a[k];
    // año del que sale el valor (el mismo, o el más cercano con dato, como al colorear el mapa)
    let anioDato: number | null = null;
    if (v != null) { const js = s.map((x, j) => (x === v ? j : -1)).filter((j) => j >= 0); const j = js.sort((x, y) => Math.abs(x - yi) - Math.abs(y - yi) || x - y)[0]; anioDato = j == null ? null : D.anios[j]!; }
    return { País: p.n, ISO3: p.i, Región: p.r ?? "", "Grupo de ingreso": grupo(p), [col]: v, "Año del dato": anioDato };
  });
  return { nombre: nombreCsv("expotb", "mapa", etiqueta(k), anio), columnas, filas };
}

/** Serie 2000–2019 del país elegido, sus países de referencia y la mediana mundial (solo datos reportados). */
export function tablaSerie(D: Dataset, k: VarExp, pais: string, comp: string[]): Tabla {
  const l = listaSerie(D, pais, comp), med = k === "inc" ? D.medAnio : D.medVarAnio[k];
  const columnas = ["Año", ...l.map((p) => p.n), "Mediana mundial"];
  const filas = D.anios.map((a, yi) => ({ Año: a, ...Object.fromEntries(l.map((p) => [p.n, exacto(p, k, yi)])), "Mediana mundial": med[yi] ?? null }));
  return { nombre: nombreCsv("expotb", "serie", etiqueta(k), l[0]?.i, `${D.anios[0]}-${D.anios[D.anios.length - 1]}`), columnas, filas };
}

/** Ranking del año: todos los países del grupo con dato, en el orden elegido. */
export function tablaRanking(D: Dataset, k: VarExp, yi: number, grupoIngreso: string, orden: "mayor" | "menor"): Tabla {
  const anio = D.anios[yi]!, col = `${varMeta(k).largo} · ${anio}`;
  const columnas = ["Puesto", "País", "ISO3", "Grupo de ingreso", col];
  const filas = listaRanking(D, k, yi, grupoIngreso, orden).map((x, i) => ({ Puesto: i + 1, País: x.p.n, ISO3: x.p.i, "Grupo de ingreso": grupo(x.p), [col]: x.v }));
  return { nombre: nombreCsv("expotb", "ranking", etiqueta(k), anio, grupoIngreso === "todos" ? null : grupoIngreso, orden === "menor" ? "menor" : null), columnas, filas };
}

/** Tabla de la vista Comparar: incidencia e indicadores del modelo en el último año. */
export function tablaComparar(D: Dataset, comp: string[], claves: readonly Clave[], yi: number): Tabla {
  const l = comp.map((i) => D.porIso[i]).filter((p): p is Pais => !!p), anio = D.anios[yi]!;
  const columnas = ["Indicador", "Unidad", ...l.map((p) => p.n)];
  const fila = (k: VarExp) => ({ Indicador: varMeta(k).largo, Unidad: unidad(k), ...Object.fromEntries(l.map((p) => [p.n, k === "inc" ? valor(D, p, "inc", yi) : exacto(p, k, yi)])) });
  return { nombre: nombreCsv("expotb", "comparar", l.map((p) => p.i).join("-"), anio), columnas, filas: [fila("inc"), ...claves.map(fila)] };
}

/** Ficha del país: resumen e indicadores del modelo con su percentil mundial. */
export function tablaFicha(D: Dataset, p: Pais, yi: number, dims: [string, Clave[]][], est: Intervalo | null): Tabla {
  const anio = D.anios[yi]!, columnas = ["Sección", "Indicador", "Unidad", "Valor", "Percentil mundial", "Nota"];
  const inc = valor(D, p, "inc", yi), s0 = p.s.find((x) => x != null);
  const filas: Fila[] = [
    { Sección: "Resumen", Indicador: `Incidencia de TB (OMS) ${anio}`, Unidad: unidad("inc"), Valor: inc },
    { Sección: "Resumen", Indicador: `Cambio desde ${D.anios[0]}`, Unidad: "%", Valor: s0 && inc != null ? ((inc - s0) / s0) * 100 : null },
  ];
  if (est) {
    filas.push({ Sección: "Resumen", Indicador: "Estimación del ensamble", Unidad: unidad("inc"), Valor: est.ensamble });
    filas.push({ Sección: "Resumen", Indicador: `Intervalo del ${Math.round(est.nivel * 100)} %: inferior`, Unidad: unidad("inc"), Valor: est.inferior });
    filas.push({ Sección: "Resumen", Indicador: `Intervalo del ${Math.round(est.nivel * 100)} %: superior`, Unidad: unidad("inc"), Valor: est.superior });
  }
  for (const [d, ks] of dims) for (const k of ks) {
    const v = valor(D, p, k, yi), pc = percentil(D, k, p), falta = p.a[k][yi] == null;
    filas.push({ Sección: d, Indicador: VARS[k].largo, Unidad: VARS[k].u, Valor: v, "Percentil mundial": pc == null ? null : pc * 100, Nota: falta ? (v == null ? "sin dato" : "último dato disponible") : "" });
  }
  return { nombre: nombreCsv("expotb", "ficha", p.n, anio), columnas, filas };
}

export type Prot = "aleatorio" | "por_pais" | "temporal";
const PROT_N: Record<Prot, string> = { aleatorio: "Partición aleatoria", por_pais: "Países no vistos", temporal: "Temporal" };
const puntajes = (mt: Metricas, k: string, p: Prot): Puntajes | undefined => { const m = mt.modelos[k]; return m && (p === "aleatorio" ? m.prueba : p === "por_pais" ? m.por_pais.prueba : m.temporal); };

/** Métricas de los siete modelos con la forma de separar los datos elegida (más la línea base). */
export function tablaMetricas(mt: Metricas, prot: Prot, conj: string): Tabla {
  const columnas = ["Modelo", "Tipo", "Prueba", "R²", "MAE", "RMSE", "R² log", "RMSLE"];
  const fila = (n: string, t: string, q: Puntajes | undefined): Fila => ({ Modelo: n, Tipo: t, Prueba: PROT_N[prot], "R²": q?.r2, MAE: q?.mae, RMSE: q?.rmse, "R² log": q?.r2_log, RMSLE: q?.rmsle });
  const filas = MK.filter((k) => mt.modelos[k]).map((k) => fila(MODELOS[k]!, TIPO[k]!, puntajes(mt, k, prot)));
  const lb = mt.linea_base?.mediana_global?.[prot];
  if (lb) filas.push(fila("Línea base (mediana global)", "Referencia", lb));
  return { nombre: nombreCsv("expotb", "metricas", conj, prot), columnas, filas };
}

/** Escenario de Predicción: indicadores, estimación con su rango, estimación de cada modelo y aportes SHAP. */
export function tablaEscenario(o: {
  pais: Pais; anio: number; conj: string; claves: readonly Clave[]; dims: { id: string; keys: Clave[] }[];
  valores: Partial<Record<Clave, number | null>>; originales: Partial<Record<Clave, number | null>>; cambiados: Clave[];
  intervalo: Intervalo | null; real: number | null; modelos: Record<string, number> | null; shap: Explicacion | null;
}): Tabla {
  const columnas = ["Sección", "Concepto", "Valor", "Unidad", "Detalle"];
  const u = unidad("inc");
  const filas: Fila[] = [
    { Sección: "Escenario", Concepto: "País de partida", Valor: o.pais.n, Detalle: o.pais.i },
    { Sección: "Escenario", Concepto: "Año", Valor: o.anio },
    { Sección: "Escenario", Concepto: "Modelo", Valor: o.conj === "completo" ? "Completo (21 indicadores)" : "Exposoma (16 indicadores)" },
  ];
  for (const d of o.dims) for (const k of d.keys) {
    if (!o.claves.includes(k)) continue;
    const v = o.valores[k] ?? null, cambio = o.cambiados.includes(k);
    filas.push({ Sección: `Indicadores · ${d.id}`, Concepto: VARS[k].largo, Valor: v, Unidad: VARS[k].u, Detalle: cambio ? `cambiado (valor del país: ${o.originales[k] ?? "sin dato"})` : v == null ? "sin dato: la API lo imputa con la mediana del grupo de ingreso" : "" });
  }
  if (o.intervalo) {
    const r = o.intervalo, nv = Math.round(r.nivel * 100);
    filas.push({ Sección: "Estimación", Concepto: "Incidencia estimada (ensamble)", Valor: r.ensamble, Unidad: u });
    filas.push({ Sección: "Estimación", Concepto: `Rango probable ${nv} %: inferior`, Valor: r.inferior, Unidad: u });
    filas.push({ Sección: "Estimación", Concepto: `Rango probable ${nv} %: superior`, Valor: r.superior, Unidad: u });
  }
  filas.push({ Sección: "Estimación", Concepto: "Valor real (estimación OMS)", Valor: o.real, Unidad: u, Detalle: o.real == null ? "sin dato" : "" });
  if (o.modelos) for (const k of MK) if (o.modelos[k] != null) filas.push({ Sección: "Estimación de cada modelo", Concepto: MODELOS[k], Valor: o.modelos[k], Unidad: u, Detalle: TIPO[k] });
  if (o.shap) {
    const e = o.shap;
    filas.push({ Sección: "Aportes SHAP (XGBoost)", Concepto: "Valor base del modelo", Valor: e.base_value_log, Unidad: "log(1 + incidencia)" });
    for (const d of o.dims) filas.push({ Sección: "Aportes SHAP (XGBoost) · dimensión", Concepto: d.id, Valor: e.dimensions[d.id] ?? null, Unidad: "log(1 + incidencia)" });
    for (const k of [...o.claves].sort((a, b) => Math.abs(e.features[b] ?? 0) - Math.abs(e.features[a] ?? 0))) filas.push({ Sección: "Aportes SHAP (XGBoost) · indicador", Concepto: VARS[k].largo, Valor: e.features[k] ?? null, Unidad: "log(1 + incidencia)" });
    const tot = e.base_value_log + o.claves.reduce((s, k) => s + (e.features[k] ?? 0), 0);
    filas.push({ Sección: "Aportes SHAP (XGBoost)", Concepto: "Estimación XGBoost", Valor: Math.expm1(tot), Unidad: u, Detalle: "valor base + aportes, en escala original" });
  }
  return { nombre: nombreCsv("expotb", "escenario", o.pais.n, o.anio, o.conj, o.cambiados.length ? "modificado" : null), columnas, filas };
}
