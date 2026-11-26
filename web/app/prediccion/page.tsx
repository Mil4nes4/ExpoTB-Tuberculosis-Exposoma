import { Suspense } from "react";
import { Heading, Guide, Status } from "@/components/common";
import { Prediction } from "@/components/prediction";

export const metadata = { title: "Predicción y escenarios" };
export default function Page() {
  return (
    <>
      <Heading
        title="Predicción y escenarios"
        description="Ajusta los indicadores del exposoma y observa la incidencia estimada por cada modelo."
        next={["/comparacion", "Comparar"]}
      />
      <Guide>
        <ol>
          <li>Precargar un país y un año o ajustar los seis indicadores.</li>
          <li>
            Fijar una referencia antes de cambiar los valores para comparar
            escenarios.
          </li>
          <li>Consultar la estimación por modelo y descargar la tabla.</li>
        </ol>
        <p>
          <strong>Ensamble.</strong> Modelo que combina las predicciones de
          varios modelos.
        </p>
      </Guide>
      <Suspense fallback={<Status pending />}>
        <Prediction />
      </Suspense>
    </>
  );
}
