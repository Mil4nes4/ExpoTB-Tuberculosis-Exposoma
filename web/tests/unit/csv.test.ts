import { describe, expect, it } from "vitest";
import { BOM, nombreCsv, numeroCsv, serializarCsv } from "@/lib/csv";

describe("CSV para Excel en español", () => {
  it("usa «;» como separador, coma decimal y CRLF", () => {
    const txt = serializarCsv(["País", "Incidencia"], [{ País: "Perú", Incidencia: 116.4 }, { País: "India", Incidencia: 193 }]);
    expect(txt).toBe("País;Incidencia\r\nPerú;116,4\r\nIndia;193\r\n");
  });
  it("formatea números sin separador de miles ni ruido de coma flotante", () => {
    expect(numeroCsv(12345.678)).toBe("12345,678");
    expect(numeroCsv(0.1 + 0.2)).toBe("0,3");
    expect(numeroCsv(-0.0000001)).toBe("0");
    expect(numeroCsv(1e-7, 8)).toBe("0,0000001");
    expect(numeroCsv(NaN)).toBe("");
  });
  it("deja vacías las celdas sin dato y traduce los booleanos", () => {
    expect(serializarCsv(["a", "b", "c"], [{ a: null, b: undefined, c: true }])).toBe("a;b;c\r\n;;sí\r\n");
  });
  it("entrecomilla separadores, comillas y saltos de línea", () => {
    expect(serializarCsv(["t"], [{ t: 'Congo; "Rep. Dem."' }, { t: "dos\nlíneas" }])).toBe('t\r\n"Congo; ""Rep. Dem."""\r\n"dos\nlíneas"\r\n');
  });
  it("neutraliza fórmulas pero no los números con signo", () => {
    expect(serializarCsv(["t"], [{ t: "=SUMA(A1)" }, { t: "@x" }, { t: "+12,5 %" }, { t: "−3" }])).toBe("t\r\n'=SUMA(A1)\r\n'@x\r\n+12,5 %\r\n−3\r\n");
  });
  it("arma nombres de archivo descriptivos y seguros", () => {
    expect(nombreCsv("expotb", "ranking", "Incidencia", 2019)).toBe("expotb_ranking_incidencia_2019.csv");
    expect(nombreCsv("expotb", "ficha", "Côte d'Ivoire", null)).toBe("expotb_ficha_cote-d-ivoire.csv");
    expect(BOM).toBe("﻿");
  });
});
