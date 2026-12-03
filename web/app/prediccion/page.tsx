import type { Metadata } from "next";
import { Prediccion } from "@/components/paginas/prediccion";

export const metadata: Metadata = { title: "Predicción", description: "Ajusta los indicadores de un país y observa cómo cambia la incidencia estimada por la API." };

export default function Page() {
  return <Prediccion />;
}
