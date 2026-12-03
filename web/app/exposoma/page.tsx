import type { Metadata } from "next";
import { Exposoma } from "@/components/paginas/exposoma";

export const metadata: Metadata = { title: "Exposoma", description: "Las cinco dimensiones del exposoma y cuánto pesa cada indicador en la estimación del modelo." };

export default function Page() {
  return <Exposoma />;
}
