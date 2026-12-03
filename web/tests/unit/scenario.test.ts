import { describe, expect, it } from "vitest";
import { decodeValues, defaults, preload } from "@/lib/scenario";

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
});
