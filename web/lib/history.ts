import type { DatasetRow } from "./api";

export function countries(rows: DatasetRow[]) {
  return [
    ...new Map(rows.map((row) => [row.iso3, row.country])).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], "es"));
}
export function years(rows: DatasetRow[]) {
  return [...new Set(rows.map((row) => row.year))].sort((a, b) => a - b);
}
