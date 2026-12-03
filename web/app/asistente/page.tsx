import type { Metadata } from "next";
import { Asistente } from "@/components/paginas/asistente";

export const metadata: Metadata = { title: "Asistente", description: "Asistente conversacional que consulta la API de ExpoTB." };

export default function Page() {
  return <Asistente />;
}
