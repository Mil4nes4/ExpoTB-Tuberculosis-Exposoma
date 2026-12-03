import { z } from "zod";
import { create } from "zustand";

// Las cuatro primeras son las dimensiones del exposoma (la portada y /exposoma
// recorren solo esas). «Contexto sanitario» va al final: el modelo la usa, pero
// agrupa resultados de salud y del sistema sanitario, no exposoma.
export const dimensions = [
  {
    name: "Externa",
    color: "#7A8A99",
    keys: ["pm25", "pop_density"],
    description: "PM2.5 y densidad de población",
  },
  {
    name: "Hogar",
    color: "#D9732F",
    keys: ["clean_fuel", "sanitation", "water"],
    description:
      "Combustibles limpios para cocinar, saneamiento básico y agua potable",
  },
  {
    name: "Social",
    color: "#D9A441",
    keys: ["urban_pop", "gdp_pc", "health_exp", "unemployment", "pop_65"],
    description:
      "Población urbana, PIB per cápita, gasto en salud, desempleo y población mayor",
  },
  {
    name: "Biológica",
    color: "#4F8A63",
    keys: ["hiv", "undernourishment", "alcohol", "bcg", "smoking", "diabetes"],
    description:
      "VIH, desnutrición, alcohol, cobertura de BCG, tabaco y diabetes",
  },
  {
    name: "Contexto sanitario",
    color: "#7B6AA6",
    keys: ["u5_mortality", "life_exp", "physicians", "oop_exp", "tb_success"],
    description:
      "Mortalidad infantil, esperanza de vida, médicos, gasto de bolsillo y éxito del tratamiento de TB (no es exposoma)",
  },
] as const;
export const exposomeDimensions = dimensions.slice(0, 4);
export const features = {
  pm25: { label: "PM2.5 (µg/m³)", min: 0, max: 120, initial: 25 },
  clean_fuel: {
    label: "Acceso a combustibles limpios (%)",
    min: 0,
    max: 100,
    initial: 70,
  },
  urban_pop: { label: "Población urbana (%)", min: 0, max: 100, initial: 55 },
  gdp_pc: {
    label: "PIB per cápita (US$)",
    min: 100,
    max: 120000,
    initial: 6000,
  },
  hiv: { label: "Prevalencia de VIH (%)", min: 0, max: 30, initial: 0.5 },
  undernourishment: {
    label: "Prevalencia de desnutrición (%)",
    min: 0,
    max: 70,
    initial: 8,
  },
  alcohol: {
    label: "Consumo de alcohol (L por persona)",
    min: 0,
    max: 20,
    initial: 5,
  },
  sanitation: {
    label: "Saneamiento básico (%)",
    min: 0,
    max: 100,
    initial: 85,
  },
  health_exp: {
    label: "Gasto en salud (% del PIB)",
    min: 0,
    max: 25,
    initial: 5.5,
  },
  bcg: { label: "Cobertura de BCG (%)", min: 0, max: 100, initial: 95 },
  pop_density: {
    label: "Densidad de población (hab./km²)",
    min: 0,
    max: 2000,
    initial: 75,
  },
  water: { label: "Agua potable básica (%)", min: 0, max: 100, initial: 93 },
  unemployment: { label: "Desempleo (%)", min: 0, max: 40, initial: 6.5 },
  pop_65: {
    label: "Población de 65 años o más (%)",
    min: 0,
    max: 40,
    initial: 6,
  },
  smoking: { label: "Consumo de tabaco (%)", min: 0, max: 70, initial: 25 },
  diabetes: {
    label: "Prevalencia de diabetes (%)",
    min: 0,
    max: 30,
    initial: 7.5,
  },
  u5_mortality: {
    label: "Mortalidad de menores de 5 años (por 1000)",
    min: 0,
    max: 300,
    initial: 25,
  },
  life_exp: {
    label: "Esperanza de vida (años)",
    min: 40,
    max: 90,
    initial: 72,
  },
  physicians: {
    label: "Médicos por 1000 habitantes",
    min: 0,
    max: 10,
    initial: 1.9,
  },
  oop_exp: {
    label: "Gasto de bolsillo (% del gasto en salud)",
    min: 0,
    max: 90,
    initial: 33,
  },
  tb_success: {
    label: "Éxito del tratamiento de TB (%)",
    min: 0,
    max: 100,
    initial: 82,
  },
} as const;
export type Feature = keyof typeof features;
export const featureKeys = Object.keys(features) as Feature[];
// Misma validación para los 21 indicadores, derivada de sus rangos.
export const valuesSchema = z.object(
  Object.fromEntries(
    featureKeys.map((key) => [
      key,
      z.number().min(features[key].min).max(features[key].max),
    ]),
  ) as Record<Feature, z.ZodNumber>,
);
export type Values = z.infer<typeof valuesSchema>;
type Reference = {
  values: Values;
  estimate: number;
  interval?: { inferior: number; superior: number };
  label: string;
};
export type Scenario = {
  country: string;
  year: number | null;
  values: Values;
  defined: boolean;
  reference?: Reference;
};
export const defaults = valuesSchema.parse(
  Object.fromEntries(featureKeys.map((key) => [key, features[key].initial])),
);

export function preload(row?: Partial<Record<Feature, number | null>>): Values {
  return valuesSchema.parse(
    Object.fromEntries(
      featureKeys.map((key) => {
        const { min, max, initial } = features[key];
        return [key, Math.min(max, Math.max(min, row?.[key] ?? initial))];
      }),
    ),
  );
}
export function decodeValues(raw: string | null) {
  if (!raw) return undefined;
  try {
    return valuesSchema.parse(JSON.parse(raw));
  } catch {
    return undefined;
  }
}
export const useScenario = create<
  Scenario & { update: (value: Partial<Scenario>) => void }
>((set) => ({
  country: "",
  year: null,
  values: defaults,
  defined: false,
  update: (value) => set(value),
}));
// Formato de números de todo el sitio (el mismo del informe): coma decimal y
// espacio fino como separador de miles a partir de 10 000 (6761,5; 100 000).
const formatters = new Map<string, Intl.NumberFormat>();
function formatter(options: Intl.NumberFormatOptions) {
  const key = JSON.stringify(options);
  let item = formatters.get(key);
  if (!item) {
    item = new Intl.NumberFormat("es-ES", options);
    formatters.set(key, item);
  }
  return item;
}
const spaced = (format: Intl.NumberFormat, value: number) =>
  format
    .formatToParts(value)
    .map((part) => (part.type === "group" ? " " : part.value))
    .join("");
export const number = (
  value: number | null | undefined,
  maximumFractionDigits = 1,
  minimumFractionDigits = 0,
) =>
  value == null || !Number.isFinite(value)
    ? "—"
    : spaced(
        formatter({
          maximumFractionDigits,
          minimumFractionDigits: Math.min(
            minimumFractionDigits,
            maximumFractionDigits,
          ),
        }),
        value,
      );
export const percentage = (value: number, signed = false) =>
  spaced(
    formatter({
      style: "percent",
      maximumFractionDigits: 0,
      signDisplay: signed ? "exceptZero" : "auto",
    }),
    value,
  );
