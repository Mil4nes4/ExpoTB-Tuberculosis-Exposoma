import { Suspense } from "react";
import { Guide, Heading, Status } from "@/components/common";
import { LaminaPie } from "@/components/lamina";
import { Explorer } from "@/components/explorer";

export const metadata = { title: "Explorador del exposoma" };
export default function Page() {
  return (
    <>
      <Heading
        title="Explorador del exposoma"
        description="Mapa mundial, ranking y evolución de cada indicador por país."
        next={["/prediccion", "Estimar"]}
      />
      <Guide>
        <ol>
          <li>Elegir una dimensión y una variable.</li>
          <li>
            Ajustar el año o la zona y seleccionar un país para abrir su ficha.
          </li>
          <li>
            Usar Evolución para comparar series o Datos para descargar el
            conjunto completo.
          </li>
        </ol>
      </Guide>
      <Suspense fallback={<Status pending />}>
        <Explorer />
      </Suspense>
      <LaminaPie title="Explorador del exposoma" />
    </>
  );
}
