// Consultas que hace el asistente a la API de ExpoTB. Usan lo mismo que la página Predicción:
// el origen de las rutas /api del servidor, el conjunto de modelos elegido, solo los indicadores
// de ese conjunto (los vacíos se envían como null para que la API los impute) y /predict/intervalo
// para la cifra grande y su rango. Se reintenta mientras la API de Render despierta.
import type { ModelSet } from "./model-set";

export type Fila = { iso3: string; country: string; year: number; incidence: number | null; income: string | null } & Record<string, unknown>;
export type Entrada = Record<string, number | string | null>;
type Conjunto = { id: string; indicadores: string[] };
type Puntajes = { r2: number; mae: number; r2_log?: number };

export class ErrorAsistente extends Error {}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function clienteAsistente(origen: string, opciones: { intentos?: number; pausa?: number } = {}) {
  const base = origen.replace(/\/$/, "");
  const intentos = opciones.intentos ?? 4, pausa = opciones.pausa ?? 1500;

  async function pedir<T>(ruta: string, cuerpo?: unknown): Promise<T> {
    let ultimo = "La API de ExpoTB no está disponible. Inténtalo de nuevo en un momento.";
    for (let n = 0; n < intentos; n++) {
      try {
        const r = await globalThis.fetch(`${base}/${ruta}`, cuerpo === undefined ? undefined : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(cuerpo),
        });
        if (r.ok) return (await r.json()) as T;
        const det = (await r.json().catch(() => null)) as { detail?: unknown } | null;
        // los errores de la solicitud no se arreglan reintentando; los 5xx sí (Render despertando)
        if (r.status < 500) throw new ErrorAsistente(typeof det?.detail === "string" ? det.detail : `La API rechazó la consulta (código ${r.status}).`);
        if (typeof det?.detail === "string") ultimo = det.detail;
      } catch (e) {
        if (e instanceof ErrorAsistente) throw e;
      }
      if (n < intentos - 1) await espera(pausa * (n + 1));
    }
    throw new ErrorAsistente(ultimo);
  }

  let filas: Promise<Fila[]> | undefined;
  let conjuntos: Promise<Conjunto[]> | undefined;
  const memo = <T,>(p: Promise<T>, borrar: () => void) => (p.catch(borrar), p);

  return {
    dataset: () => (filas ??= memo(pedir<Fila[]>("dataset"), () => (filas = undefined))),
    async indicadores(conjunto: ModelSet) {
      const l = await (conjuntos ??= memo(pedir<Conjunto[]>("conjuntos"), () => (conjuntos = undefined)));
      const c = l.find((x) => x.id === conjunto);
      if (!c) throw new ErrorAsistente("Ese conjunto de modelos no está disponible en la API.");
      return c.indicadores;
    },
    /** Fila que se envía a la API, igual que en Predicción: ingreso y los indicadores del conjunto. */
    async entrada(fila: Fila, conjunto: ModelSet, cambios: Record<string, number> = {}): Promise<Entrada> {
      const claves = await this.indicadores(conjunto);
      const e: Entrada = { income: fila.income ?? null };
      for (const k of claves) e[k] = typeof fila[k] === "number" ? (fila[k] as number) : null;
      for (const [k, v] of Object.entries(cambios)) if (claves.includes(k)) e[k] = v;
      return e;
    },
    /** Estimación del ensamble con su rango probable y la de cada modelo (las mismas que muestra Predicción). */
    async estimar(entrada: Entrada, conjunto: ModelSet) {
      const [int, modelos] = await Promise.all([
        pedir<{ ensamble: number; inferior: number; superior: number; nivel: number; cobertura_por_pais?: number | null }>(`predict/intervalo?conjunto=${conjunto}`, entrada),
        pedir<Record<string, number>>(`predict?conjunto=${conjunto}`, entrada),
      ]);
      if (!Number.isFinite(int.ensamble)) throw new ErrorAsistente("El ensamble no devolvió una estimación válida.");
      return { ensamble: int.ensamble, inferior: int.inferior, superior: int.superior, nivel: int.nivel, cobertura_por_pais: int.cobertura_por_pais ?? null, modelos };
    },
    /** Qué tan confiable es la estimación: métricas del ensamble con las tres formas de separar los datos. */
    async confiabilidad(conjunto: ModelSet) {
      const m = await pedir<{
        n_registros: number; n_paises: number;
        modelos: Record<string, { prueba: Puntajes; temporal: Puntajes; por_pais: { prueba: Puntajes } }>;
        intervalo?: { nivel: number; cobertura_por_pais?: number | null };
      }>(`metrics?conjunto=${conjunto}`);
      const e = m.modelos.ensamble;
      if (!e) throw new ErrorAsistente("La API no publicó las métricas del ensamble.");
      const r = (p: Puntajes) => ({ r2: p.r2, r2_log: p.r2_log ?? null, mae: p.mae });
      return {
        conjunto,
        registros: m.n_registros,
        paises: m.n_paises,
        particion_aleatoria: r(e.prueba),
        paises_no_vistos: r(e.por_pais.prueba),
        temporal: r(e.temporal),
        rango: m.intervalo ? { nivel: m.intervalo.nivel, cobertura_en_paises_no_vistos: m.intervalo.cobertura_por_pais ?? null } : null,
        nota: "Con la partición aleatoria el modelo ya vio otros años del mismo país; con países no vistos el error es mucho mayor. MAE en casos por 100 000 habitantes.",
      };
    },
  };
}
export type ClienteAsistente = ReturnType<typeof clienteAsistente>;
