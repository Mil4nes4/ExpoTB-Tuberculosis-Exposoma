import type { Metadata } from "next";
import { Modelos } from "@/components/paginas/modelos";

export const metadata: Metadata = { title: "Modelos", description: "Siete modelos comparados con tres protocolos de validación y pruebas de robustez." };

export default function Page() {
  return <Modelos />;
}
