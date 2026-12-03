import type { Metadata } from "next";
import { Explorador } from "@/components/paginas/explorador";

export const metadata: Metadata = { title: "Explorador", description: "Globo, mapa, series, ranking y fichas de 2000 a 2019 para cada país." };

export default function Page() {
  return <Explorador />;
}
