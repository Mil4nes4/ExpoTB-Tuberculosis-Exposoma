// Nombres de país en español. public/world-countries.json cubre la mayoría;
// estos son los que faltan allí (sobre todo islas y microestados).
export const extraNames: Record<string, string> = {
  ABW: "Aruba",
  AND: "Andorra",
  ASM: "Samoa Americana",
  ATG: "Antigua y Barbuda",
  BHR: "Baréin",
  BMU: "Bermudas",
  BRB: "Barbados",
  COM: "Comoras",
  CPV: "Cabo Verde",
  CUW: "Curazao",
  CYM: "Islas Caimán",
  DMA: "Dominica",
  FSM: "Micronesia",
  GRD: "Granada",
  GUM: "Guam",
  HKG: "Hong Kong",
  KIR: "Kiribati",
  KNA: "San Cristóbal y Nieves",
  LCA: "Santa Lucía",
  MAC: "Macao",
  MCO: "Mónaco",
  MDV: "Maldivas",
  MHL: "Islas Marshall",
  MLT: "Malta",
  MNP: "Islas Marianas del Norte",
  MUS: "Mauricio",
  NRU: "Nauru",
  PLW: "Palaos",
  PYF: "Polinesia Francesa",
  SGP: "Singapur",
  SMR: "San Marino",
  STP: "Santo Tomé y Príncipe",
  SXM: "Sint Maarten",
  SYC: "Seychelles",
  TCA: "Islas Turcas y Caicos",
  TON: "Tonga",
  TUV: "Tuvalu",
  VCT: "San Vicente y las Granadinas",
  VGB: "Islas Vírgenes Británicas",
  WSM: "Samoa",
};

let cached: Promise<Record<string, string>> | undefined;
/** Nombres en español por código ISO3. Si el archivo no carga, quedan los de la API. */
export function spanishNames() {
  cached ??= fetch("/world-countries.json")
    .then(async (response) => {
      if (!response.ok) return { ...extraNames };
      const data = (await response.json()) as Record<string, { name: string }>;
      return {
        ...extraNames,
        ...Object.fromEntries(
          Object.entries(data).map(([iso3, item]) => [iso3, item.name]),
        ),
      };
    })
    .catch(() => {
      cached = undefined;
      return { ...extraNames };
    });
  return cached;
}
