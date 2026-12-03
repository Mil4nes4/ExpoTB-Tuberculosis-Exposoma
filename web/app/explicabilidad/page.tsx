import type { Metadata } from "next";
import { Explicabilidad } from "@/components/paginas/explicabilidad";

export const metadata: Metadata = { title: "Explicabilidad", description: "Valores SHAP globales, cambios entre años e interacciones entre indicadores." };

export default function Page() {
  return <Explicabilidad />;
}
