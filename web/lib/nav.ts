// Estructura del encabezado. Sigue los grupos de la barra lateral anterior
// (Visión general · Análisis · Modelos); "Exposoma" es una página de explicación.
export type NavItem = {
  href: string;
  label: string;
  text: string;
  color: string;
  art: "explorer" | "predict" | "compare" | "explain" | "exposome";
};
export const homeLink = { href: "/", label: "Inicio" } as const;
export const exposomeItem: NavItem = {
  href: "/exposoma",
  label: "Exposoma",
  text: "Las cuatro dimensiones del entorno.",
  color: "#d9732f",
  art: "exposome",
};
export const navGroups: readonly { label: string; items: NavItem[] }[] = [
  {
    label: "Análisis",
    items: [
      {
        href: "/explorador",
        label: "Explorador",
        text: "Mapa, ranking y evolución de cada país.",
        color: "#b24a2a",
        art: "explorer",
      },
      {
        href: "/prediccion",
        label: "Predicción",
        text: "Cambia el entorno y mira la estimación.",
        color: "#38694a",
        art: "predict",
      },
    ],
  },
  {
    label: "Modelos",
    items: [
      {
        href: "/comparacion",
        label: "Comparación",
        text: "Error de cada modelo según la prueba.",
        color: "#5b6b7a",
        art: "compare",
      },
      {
        href: "/explicabilidad",
        label: "Explicabilidad",
        text: "Qué factores pesan más (SHAP).",
        color: "#2f5f8f",
        art: "explain",
      },
    ],
  },
];
