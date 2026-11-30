import type { DatasetRow } from "./api";

export const incomeOrder = ["HIC", "UMC", "LMC", "LIC"] as const;
export const incomeNames: Record<(typeof incomeOrder)[number], string> = {
  HIC: "Ingreso alto",
  UMC: "Ingreso medio alto",
  LMC: "Ingreso medio bajo",
  LIC: "Ingreso bajo",
};
export const incomeColors: Record<(typeof incomeOrder)[number], string> = {
  HIC: "#4f8a63",
  UMC: "#d9a441",
  LMC: "#e0792f",
  LIC: "#a8412a",
};
// Escala de la incidencia: de crema a marrón oscuro
export const incidenceColors = [
  "#f5e8cf",
  "#efc27d",
  "#e08a4a",
  "#b9532b",
  "#6e2a17",
] as const;
export const incidenceCuts = [25, 75, 150, 300] as const;

export function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2
    ? (sorted[mid] ?? null)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}
export function pearson(a: number[], b: number[]) {
  const n = a.length;
  if (n < 3) return null;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0;
  let saa = 0;
  let sbb = 0;
  a.forEach((v, i) => {
    const w = b[i] ?? 0;
    sab += (v - ma) * (w - mb);
    saa += (v - ma) ** 2;
    sbb += (w - mb) ** 2;
  });
  return saa && sbb ? sab / Math.sqrt(saa * sbb) : null;
}
export function latestYear(rows: DatasetRow[]) {
  return rows.reduce((max, row) => Math.max(max, row.year), 0);
}
/** Filas del último año con incidencia conocida, de mayor a menor. */
export function ranking(rows: DatasetRow[]) {
  const year = latestYear(rows);
  return rows
    .filter((row) => row.year === year && row.incidence != null)
    .sort((a, b) => (b.incidence ?? 0) - (a.incidence ?? 0));
}
/** Mediana de la incidencia por grupo de ingreso y año. */
export function medianByIncome(rows: DatasetRow[]) {
  const years = [...new Set(rows.map((row) => row.year))].sort((a, b) => a - b);
  const series = incomeOrder.map((group) => ({
    group,
    values: years.map((year) =>
      median(
        rows
          .filter(
            (row) =>
              row.year === year &&
              row.income === group &&
              row.incidence != null,
          )
          .map((row) => row.incidence as number),
      ),
    ),
  }));
  return { years, series };
}
