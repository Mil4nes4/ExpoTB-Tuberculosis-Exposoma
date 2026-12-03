import { extraNames } from "./country-names";
import mundo from "@/public/world-countries.json";

const M = mundo as Record<string, { name: string }>;
/** Nombre en español de un país por su código ISO3 (la API los entrega en inglés). */
export const nombreEs = (iso3: string, respaldo: string) => M[iso3]?.name ?? extraNames[iso3] ?? respaldo;
