export type Cell = string | number | boolean | null | undefined;
export type Row = Record<string, Cell>;

export function serializeCsv(columns: string[], rows: Row[]) {
  const quote = (value: Cell) => {
    let text = String(value ?? "");
    if (
      typeof value === "string" &&
      /^[\s]*[=+@-]/.test(value) &&
      !/^[+-]?\d+(?:[.,]\d+)?\s*%?$/.test(value)
    ) {
      text = "'" + text;
    }
    return /[",\r\n]/.test(text)
      ? '"' + text.replaceAll('"', '""') + '"'
      : text;
  };
  return (
    [
      columns.map(quote).join(","),
      ...rows.map((row) => columns.map((key) => quote(row[key])).join(",")),
    ].join("\r\n") + "\r\n"
  );
}
