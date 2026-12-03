"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { MaterialIcon } from "./material-icon";
import { number } from "@/lib/scenario";
import { serializeCsv, type Row } from "@/lib/csv";

export function DataTable({
  rows,
  columns,
  filename,
  label = "Descargar tabla (CSV)",
  compact = false,
  downloadOnly = false,
  headers,
}: {
  rows: Row[];
  columns: string[];
  filename?: string;
  label?: string;
  compact?: boolean;
  downloadOnly?: boolean;
  /** Nombres legibles de las columnas en pantalla; el CSV conserva las claves. */
  headers?: Record<string, string>;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filter, setFilter] = useState("");
  const defs = useMemo<ColumnDef<Row>[]>(
    () =>
      columns.map((key) => ({
        id: key,
        header: headers?.[key] ?? key,
        accessorFn: (row) => row[key],
        cell: ({ getValue }) => {
          const value = getValue();
          return typeof value === "number"
            ? key === "year"
              ? String(value)
              : number(value, 3)
            : String(value ?? "—");
        },
      })),
    [columns, headers],
  );
  const table = useReactTable({
    data: rows,
    columns: defs,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    initialState: { pagination: { pageSize: 12 } },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  function download() {
    const csv = serializeCsv(
      columns,
      table.getSortedRowModel().rows.map((row) => row.original),
    );
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = filename ?? "expotb.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="table-panel">
      {!downloadOnly &&
        (compact ? (
          <details className="table-filter">
            <summary aria-label="Filtrar tabla">
              <MaterialIcon name="search" size={16} />
              Filtrar
            </summary>
            <label className="field">
              Filtrar tabla
              <input
                type="search"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              />
            </label>
          </details>
        ) : (
          <label className="field">
            Filtrar tabla
            <input
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          </label>
        ))}
      {!downloadOnly && (
        <>
          <div
            className="table-scroll"
            role="region"
            aria-label="Tabla desplazable"
            tabIndex={0}
          >
            <table
              aria-label={
                filename?.replace(".csv", "").replaceAll("_", " ") ??
                "Resultados"
              }
            >
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={
                            sorted === "asc"
                              ? "ascending"
                              : sorted === "desc"
                                ? "descending"
                                : "none"
                          }
                        >
                          <button
                            type="button"
                            title={
                              headers?.[header.id]
                                ? `Columna «${header.id}» en el CSV`
                                : undefined
                            }
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {sorted && (
                              <span aria-hidden>
                                {sorted === "asc" ? " ↑" : " ↓"}
                              </span>
                            )}
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        data-numeric={typeof cell.getValue() === "number"}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!table.getRowModel().rows.length && (
            <p role="status">Sin resultados para el filtro.</p>
          )}
          {table.getPageCount() > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="button"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                Anterior
              </button>
              <span aria-live="polite">
                Página {table.getState().pagination.pageIndex + 1} de{" "}
                {table.getPageCount()}
              </span>
              <button
                type="button"
                className="button"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      )}
      {filename && (
        <button type="button" className="button download" onClick={download}>
          <MaterialIcon name="download" size={16} />
          {label}
        </button>
      )}
    </div>
  );
}
