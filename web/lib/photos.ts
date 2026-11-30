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
    width: 1600,
    height: 900,
    alt: "Neblina de contaminación sobre una carretera y las montañas",
    author: "Делфина",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0",
    source:
      "https://commons.wikimedia.org/wiki/File:Air_pollution_of_the_Tetovo_city_under_Shar_Mountain,_Macedonia.jpg",
    place: "Tetovo, Macedonia del Norte",
  },
  hogar: {
    file: "hogar.jpg",
    width: 1600,
    height: 1067,
    alt: "Cocina de una vivienda andina con fogón de leña y humo",
    author: "TeshTesh",
    license: sa4[0],
    licenseUrl: sa4[1],
    source:
      "https://commons.wikimedia.org/wiki/File:Home_cooking_apparatus,_culture_%26_sights,_Acora,_Peru.jpg",
    place: "Acora, Perú",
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
