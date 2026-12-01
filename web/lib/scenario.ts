import { z } from "zod";
import { create } from "zustand";

export const dimensions = [
  { name: "Externa", color: "#7A8A99", keys: ["pm25"], description: "PM2.5" },
  {
    name: "Hogar",
    color: "#D9732F",
    keys: ["clean_fuel", "sanitation"],
    description: "Combustibles limpios para cocinar y saneamiento básico",
  },
  {
    name: "Social",
    color: "#D9A441",
    keys: ["urban_pop", "gdp_pc", "health_exp"],
    description: "Población urbana, PIB per cápita y gasto en salud",
  },
  {
    name: "Biológica",
    color: "#4F8A63",
    keys: ["hiv", "undernourishment", "alcohol", "bcg"],
    description: "VIH, desnutrición, consumo de alcohol y cobertura de BCG",
  },
] as const;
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
} as const;
export type Feature = keyof typeof features;
export const featureKeys = Object.keys(features) as Feature[];
export const valuesSchema = z.object({
  pm25: z.number().min(0).max(120),
  clean_fuel: z.number().min(0).max(100),
  urban_pop: z.number().min(0).max(100),
  gdp_pc: z.number().min(100).max(120000),
  hiv: z.number().min(0).max(30),
  undernourishment: z.number().min(0).max(70),
  alcohol: z.number().min(0).max(20),
  sanitation: z.number().min(0).max(100),
  health_exp: z.number().min(0).max(25),
  bcg: z.number().min(0).max(100),
});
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
