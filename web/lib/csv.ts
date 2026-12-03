// Exportación de tablas a CSV pensado para Excel en español: UTF-8 con BOM, separador «;» y
// coma decimal. Las celdas de texto que empiezan como fórmula se neutralizan con un apóstrofo.
export type Celda = string | number | boolean | null | undefined;
export type Fila = Record<string, Celda>;

export const SEP = ";";
export const BOM = "﻿";

/** Número sin separador de miles, con coma decimal y a lo sumo `dec` decimales (sin ceros sobrantes). */
export function numeroCsv(v: number, dec = 6): string {
  if (!Number.isFinite(v)) return "";
  const r = Number(v.toFixed(dec));
  return (Object.is(r, -0) ? 0 : r).toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: dec }).replace(".", ",");
}

function celda(v: Celda): string {
  let t: string;
  if (v == null) t = "";
  else if (typeof v === "number") t = numeroCsv(v);
  else if (typeof v === "boolean") t = v ? "sí" : "no";
  else {
    t = v;
    // evita que Excel interprete el texto como fórmula (salvo números con signo, p. ej. «+12,5 %»)
    if (/^\s*[=+@-]/.test(t) && !/^[+\-−]?\d+(?:[.,]\d+)?\s*%?$/.test(t.trim())) t = "'" + t;
  }
  return /[";\r\n]/.test(t) ? '"' + t.replaceAll('"', '""') + '"' : t;
}

/** Texto CSV (sin BOM) con una fila de encabezados y una fila por objeto. */
export function serializarCsv(columnas: string[], filas: Fila[]): string {
  return [columnas.map(celda).join(SEP), ...filas.map((f) => columnas.map((c) => celda(f[c])).join(SEP))].join("\r\n") + "\r\n";
}

/** Nombre de archivo seguro: minúsculas, sin tildes ni espacios. */
export function nombreCsv(...partes: (string | number | null | undefined)[]): string {
  const base = partes
    .filter((p) => p != null && p !== "")
    .map((p) => String(p).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""))
    .filter(Boolean)
    .join("_");
  return (base || "expotb") + ".csv";
}

/** Descarga el CSV en el navegador. */
export function descargarCsv(nombre: string, columnas: string[], filas: Fila[]) {
  const blob = new Blob([BOM + serializarCsv(columnas, filas)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
