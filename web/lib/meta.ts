// Metadatos de los 21 indicadores, dimensiones, modelos y formato de cifras.
// Las cifras siempre llegan de la API; aquí solo hay etiquetas, unidades y rangos de los controles.

export type Clave =
  | "pm25"
  | "pop_density"
  | "clean_fuel"
  | "sanitation"
  | "water"
  | "urban_pop"
  | "gdp_pc"
  | "health_exp"
  | "unemployment"
  | "pop_65"
  | "hiv"
  | "undernourishment"
  | "alcohol"
  | "bcg"
  | "smoking"
  | "diabetes"
  | "u5_mortality"
  | "life_exp"
  | "physicians"
  | "oop_exp"
  | "tb_success";

export type VarMeta = {
  label: string;
  largo: string;
  u: string;
  min: number;
  max: number;
  paso: number;
  log?: boolean;
  ayuda: string;
};

export const VARS: Record<Clave, VarMeta> = {
  pm25: { label: "PM2.5", largo: "Partículas PM2.5 (µg/m³)", u: "µg/m³", min: 0, max: 120, paso: 1, ayuda: "Concentración media anual de partículas finas en el aire exterior." },
  pop_density: { label: "Densidad", largo: "Densidad de población (hab./km²)", u: "hab./km²", min: 0, max: 2000, paso: 5, log: true, ayuda: "Habitantes por kilómetro cuadrado de superficie terrestre." },
  clean_fuel: { label: "Combustibles limpios", largo: "Acceso a combustibles limpios (%)", u: "%", min: 0, max: 100, paso: 1, ayuda: "Habitantes que cocinan con gas, electricidad u otras tecnologías limpias." },
  sanitation: { label: "Saneamiento", largo: "Saneamiento básico (%)", u: "%", min: 0, max: 100, paso: 1, ayuda: "Habitantes que usan al menos un servicio básico de saneamiento." },
  water: { label: "Agua potable", largo: "Agua potable básica (%)", u: "%", min: 0, max: 100, paso: 1, ayuda: "Habitantes con acceso al menos a agua potable básica." },
  urban_pop: { label: "Población urbana", largo: "Población urbana (%)", u: "%", min: 0, max: 100, paso: 1, ayuda: "Habitantes que viven en zonas urbanas según la definición de cada país." },
  gdp_pc: { label: "PIB per cápita", largo: "PIB per cápita (US$)", u: "US$", min: 100, max: 120000, paso: 100, log: true, ayuda: "Producto interno bruto por habitante, en dólares corrientes." },
  health_exp: { label: "Gasto en salud", largo: "Gasto en salud (% del PIB)", u: "% del PIB", min: 0, max: 25, paso: 0.1, ayuda: "Gasto corriente en salud, público y privado, como parte del PIB." },
  unemployment: { label: "Desempleo", largo: "Desempleo (%)", u: "%", min: 0, max: 40, paso: 0.1, ayuda: "Parte de la fuerza laboral sin empleo (estimación de la OIT)." },
  pop_65: { label: "Mayores de 65", largo: "Población de 65 años o más (%)", u: "%", min: 0, max: 40, paso: 0.1, ayuda: "Habitantes de 65 años o más." },
  hiv: { label: "VIH", largo: "Prevalencia de VIH (%)", u: "%", min: 0, max: 30, paso: 0.1, ayuda: "Personas de 15 a 49 años que viven con VIH." },
  undernourishment: { label: "Desnutrición", largo: "Prevalencia de desnutrición (%)", u: "%", min: 0, max: 70, paso: 0.5, ayuda: "Habitantes cuya ingesta habitual de alimentos no cubre la energía mínima." },
  alcohol: { label: "Alcohol", largo: "Consumo de alcohol (L por persona)", u: "L", min: 0, max: 20, paso: 0.1, ayuda: "Litros de alcohol puro al año por persona de 15 años o más." },
  bcg: { label: "BCG", largo: "Cobertura de BCG (%)", u: "%", min: 0, max: 100, paso: 1, ayuda: "Niños de un año vacunados con BCG, la vacuna contra la tuberculosis." },
  smoking: { label: "Tabaco", largo: "Consumo de tabaco (%)", u: "%", min: 0, max: 70, paso: 0.5, ayuda: "Adultos que consumen tabaco. Se mide cada varios años." },
  diabetes: { label: "Diabetes", largo: "Prevalencia de diabetes (%)", u: "%", min: 0, max: 30, paso: 0.1, ayuda: "Personas de 20 a 79 años con diabetes. Se mide cada varios años." },
  u5_mortality: { label: "Mortalidad infantil", largo: "Mortalidad de menores de 5 años (por 1000)", u: "‰", min: 0, max: 300, paso: 1, ayuda: "Muertes de menores de 5 años por cada 1000 nacidos vivos." },
  life_exp: { label: "Esperanza de vida", largo: "Esperanza de vida (años)", u: "años", min: 40, max: 90, paso: 0.5, ayuda: "Años que viviría un recién nacido con la mortalidad actual." },
  physicians: { label: "Médicos", largo: "Médicos por 1000 habitantes", u: "por 1000", min: 0, max: 10, paso: 0.05, ayuda: "Médicos por cada 1000 habitantes." },
  oop_exp: { label: "Gasto de bolsillo", largo: "Gasto de bolsillo (% del gasto en salud)", u: "%", min: 0, max: 90, paso: 1, ayuda: "Parte del gasto en salud que pagan directamente los hogares." },
  tb_success: { label: "Éxito del tratamiento", largo: "Éxito del tratamiento de TB (%)", u: "%", min: 0, max: 100, paso: 1, ayuda: "Casos nuevos de TB tratados con éxito." },
};
export const TODAS = Object.keys(VARS) as Clave[];
export const esClave = (k: string): k is Clave => k in VARS;

export const DIMCOL: Record<string, string> = {
  Externa: "#97a8b8",
  Hogar: "#e0823f",
  Social: "#e2b24f",
  Biológica: "#6fb185",
  "Contexto sanitario": "#9d8bd2",
};
export const DIMTXT: Record<string, string> = {
  Externa: "El aire y el espacio que se comparten fuera de casa: partículas finas y densidad de población.",
  Hogar: "La vivienda por dentro: cocinar con combustibles limpios, saneamiento básico y agua potable.",
  Social: "Ciudad, ingreso, gasto en salud, empleo y edad de la población.",
  Biológica: "El estado del cuerpo: VIH, desnutrición, alcohol, tabaco, diabetes y vacuna BCG.",
  "Contexto sanitario": "Resultados de salud y del sistema sanitario. El modelo completo los usa como contexto, pero no son exposoma.",
};
export const INGRESO: Record<string, string> = {
  HIC: "Ingreso alto",
  UMC: "Ingreso medio alto",
  LMC: "Ingreso medio bajo",
  LIC: "Ingreso bajo",
};
export const MODELOS: Record<string, string> = {
  ridge: "Ridge",
  arbol_decision: "Árbol de decisión",
  random_forest: "Random Forest",
  xgboost: "XGBoost",
  gradient_boosting: "Gradient Boosting",
  svr: "SVR",
  ensamble: "Ensamble",
};
export const MK = Object.keys(MODELOS);
export const TIPO: Record<string, string> = {
  ridge: "Caja blanca",
  arbol_decision: "Caja blanca",
  random_forest: "Caja negra",
  xgboost: "Caja negra",
  gradient_boosting: "Caja negra",
  svr: "Caja negra",
  ensamble: "Ensamble",
};
export const COL_TIPO: Record<string, string> = {
  "Caja blanca": "#9aa6ad",
  "Caja negra": "#e08a4a",
  Ensamble: "#7fc4c9",
};

// Formato: coma decimal; separador de miles solo desde 10 000.
export function fmt(x: number | null | undefined, dec = 0): string {
  if (x == null || !Number.isFinite(x)) return "s/d";
  return Number(x).toLocaleString("es-ES", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
    useGrouping: Math.abs(x) >= 10000,
  });
}
export const decDe = (k: Clave | "inc"): number => {
  if (k === "inc" || k === "gdp_pc") return 0;
  const p = VARS[k].paso;
  return p < 1 ? (p < 0.1 ? 2 : 1) : 0;
};
export function fmtV(k: Clave | "inc", v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return "s/d";
  if (k === "gdp_pc") return "US$ " + fmt(v);
  return fmt(v, decDe(k)) + (k !== "inc" && VARS[k].u === "%" ? " %" : "");
}
export const ESC_INC = ["#f6dfb4", "#efc27d", "#e08a4a", "#c35a2f", "#8a3a1c"];
export const CORTES_INC = [25, 75, 150, 300];
export function colorInc(x: number): string {
  let i = 0;
  while (i < CORTES_INC.length && x >= CORTES_INC[i]!) i++;
  return ESC_INC[i]!;
}
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = {
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
};
export function mediana(a: (number | null | undefined)[]): number | null {
  const s = a.filter((x): x is number => x != null && Number.isFinite(x)).sort((x, y) => x - y);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
