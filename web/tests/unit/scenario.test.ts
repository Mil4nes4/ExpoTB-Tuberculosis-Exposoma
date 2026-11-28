import { describe, expect, it } from "vitest";
import { decodeValues, defaults, preload } from "@/lib/scenario";
import { serializeCsv } from "@/lib/csv";

describe("escenarios", () => {
  it("precarga límites y valores por defecto para los faltantes", () => {
    expect(preload({ pm25: 130, hiv: null, gdp_pc: 90 })).toEqual({
      ...defaults,
      pm25: 120,
      gdp_pc: 100,
    });
  });
  it("valida el escenario de una URL", () => {
    expect(decodeValues(JSON.stringify(defaults))).toEqual(defaults);
    expect(decodeValues('{"gdp_pc":999999}')).toBeUndefined();
    expect(decodeValues("{")).toBeUndefined();
  });
  it("escapa comas y comillas de las descargas", () => {
    expect(
      serializeCsv(["País", "Valor"], [{ País: 'A, "B"', Valor: 5 }]),
    ).toBe('País,Valor\r\n"A, ""B""",5\r\n');
  });
});
