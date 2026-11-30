// Fotografías de Wikimedia Commons. Detalle y cambios en public/img/CREDITOS.md.
export type Photo = {
  file: string;
  width: number;
  height: number;
  alt: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  place?: string;
};
const cc2 = [
  "CC BY 2.0",
  "https://creativecommons.org/licenses/by/2.0",
] as const;
const sa4 = [
  "CC BY-SA 4.0",
  "https://creativecommons.org/licenses/by-sa/4.0",
] as const;
export const photos = {
  portada: {
    file: "portada.jpg",
    width: 1600,
    height: 900,
    alt: "Campos de cultivo y una casa en el Valle Sagrado, Cusco",
    author: "McKay Savage",
    license: cc2[0],
    licenseUrl: cc2[1],
    source:
      "https://commons.wikimedia.org/wiki/File:Peru_-_Cusco_Sacred_Valley_%26_Incan_Ruins_149_-_rich,_patchwork_fields_(6997271776).jpg",
  },
  aire: {
    file: "aire.jpg",
    width: 955,
    height: 800,
    alt: "Imagen de satélite de una tormenta de polvo sobre la costa del Perú, con nubes y montañas",
    author: "NASA Earth Observatory",
    license: "Dominio público",
    licenseUrl:
      "https://commons.wikimedia.org/wiki/File:Dust_Engulfs_Coastal_Peru_(154637_-_dust_amo_20250731_lrg).jpg",
    source:
      "https://commons.wikimedia.org/wiki/File:Dust_Engulfs_Coastal_Peru_(154637_-_dust_amo_20250731_lrg).jpg",
    place: "costa del Perú, 31 de julio de 2025",
  },
  hogar: {
    file: "hogar.jpg",
    width: 1280,
    height: 960,
    alt: "Cocina de totora con ollas negras sobre un fogón en una isla flotante del lago Titicaca",
    author: "Pethrus",
    license: sa4[0],
    licenseUrl: sa4[1],
    source:
      "https://commons.wikimedia.org/wiki/File:Uros_kitchen,_lake_Titicaca,_Peru.jpg",
    place: "islas Uros, lago Titicaca, Perú",
  },
  barrio: {
    file: "barrio.jpg",
    width: 1600,
    height: 1067,
    alt: "Barrio de viviendas de colores sobre un cerro de Lima",
    author: "McKay Savage",
    license: cc2[0],
    licenseUrl: cc2[1],
    source:
      "https://commons.wikimedia.org/wiki/File:Peru_-_Lima_087_-_colourful_neighbourhoods_climb_the_hill.jpg",
    place: "Lima, Perú",
  },
  salud: {
    file: "salud.jpg",
    width: 1450,
    height: 870,
    alt: "Fachada del Centro de Salud Chacra Colorada con un cartel por el Día Mundial contra la Tuberculosis",
    author: "Cecilia Carrión Ramos",
    license: sa4[0],
    licenseUrl: sa4[1],
    source:
      "https://commons.wikimedia.org/wiki/File:Centro_de_Salud_-_Chacra_Colorada.jpg",
    place: "Lima, Perú",
  },
  cusco: {
    file: "cusco.jpg",
    width: 1500,
    height: 1125,
    alt: "Vista de Cusco con sus jardines, casas y cerros",
    author: "David Berkowitz",
    license: cc2[0],
    licenseUrl: cc2[1],
    source:
      "https://commons.wikimedia.org/wiki/File:Cusco_and_Sacred_Valley_-_Peru.jpg",
    place: "Cusco, Perú",
  },
} satisfies Record<string, Photo>;
export type PhotoKey = keyof typeof photos;
