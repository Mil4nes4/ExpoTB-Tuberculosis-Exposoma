// Definiciones breves de los términos técnicos que aparecen en el sitio.
export const glossary = {
  exposoma: {
    term: "Exposoma",
    text: "Conjunto de exposiciones del entorno que una población acumula a lo largo de la vida: el aire, el hogar, las condiciones sociales y la salud.",
  },
  pm25: {
    term: "PM2.5",
    text: "Partículas finas de 2,5 micras o menos, unas 30 veces más delgadas que un cabello. Llegan hasta los pulmones. La guía anual de la OMS es 5 µg/m³.",
  },
  incidencia: {
    term: "Incidencia",
    text: "Casos nuevos de tuberculosis estimados en un año por cada 100 000 habitantes. No es lo mismo que los casos notificados.",
  },
  r2: {
    term: "R²",
    text: "Qué parte de la variación entre países explica el modelo: 1 es perfecto y 0 equivale a predecir siempre el promedio.",
  },
  mae: {
    term: "MAE",
    text: "Error absoluto medio: cuántos casos por 100 000 habitantes se equivoca el modelo, en promedio, hacia arriba o hacia abajo.",
  },
  intervalo: {
    term: "Rango plausible",
    text: "Intervalo donde se espera la cifra real con un 80 % de probabilidad. Se calibró con los errores en países que el modelo no vio.",
  },
  ensamble: {
    term: "Ensamble",
    text: "Promedio de tres modelos (Random Forest, XGBoost y SVR). Suele ser más estable que cada modelo por separado.",
  },
  shap: {
    term: "SHAP",
    text: "Método que reparte una estimación entre los indicadores: muestra cuánto empuja cada uno hacia arriba o hacia abajo respecto del promedio del modelo.",
  },
} as const;
export type GlossaryKey = keyof typeof glossary;
