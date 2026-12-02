// Navegación y símbolos de app/Inicio.py y app/ui.py.
export const routes = [
  {
    href: "/",
    title: "Inicio",
    short: "Inicio",
    icon: "home",
    moduleIcon: "home",
    group: "Visión general",
  },
  {
    href: "/explorador",
    title: "Explorador del exposoma",
    short: "Explorar",
    icon: "public",
    moduleIcon: "travel_explore",
    group: "Análisis",
  },
  {
    href: "/prediccion",
    title: "Predicción y escenarios",
    short: "Estimar",
    icon: "query_stats",
    moduleIcon: "query_stats",
    group: "Análisis",
  },
  {
    href: "/comparacion",
    title: "Comparación de modelos",
    short: "Comparar",
    icon: "leaderboard",
    moduleIcon: "leaderboard",
    group: "Modelos",
  },
  {
    href: "/explicabilidad",
    title: "Explicabilidad (SHAP)",
    short: "Interpretar",
    icon: "psychology",
    moduleIcon: "psychology",
    group: "Modelos",
  },
] as const;

export const tabIcons: Record<string, string> = {
  mapa: "map",
  evolucion: "show_chart",
  datos: "table",
  general: "compare_arrows",
  aleatorio: "science",
  por_pais: "science",
  temporal: "science",
  errores: "rule",
  global: "public",
  pais: "flag",
  escenario: "person_search",
};
