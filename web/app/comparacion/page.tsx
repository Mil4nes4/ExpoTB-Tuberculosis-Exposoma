import { Suspense } from "react";
import { Guide, Heading, Status } from "@/components/common";
import { LaminaPie } from "@/components/lamina";
import { Comparison } from "@/components/comparison";
import { DataLimits } from "@/components/robustness";

export const metadata = { title: "Comparación de modelos" };
export default function Page() {
  return (
    <>
      <Heading
        title="Comparación de modelos"
        description="Métricas con tres protocolos de validación, cada uno responde a una pregunta distinta."
        next={["/explicabilidad", "Interpretar"]}
      />
      <Guide>
        <ol>
          <li>Elegir R², MAE o RMSE para comparar los modelos.</li>
          <li>
            Consultar el protocolo que se ajuste al uso previsto y descargar su
            tabla.
          </li>
        </ol>
        <p>
          <strong>R².</strong> Mide cuánto mejora el modelo frente a predecir la
          media. Puede ser negativo.
        </p>
        <p>
          <strong>MAE y RMSE.</strong> Miden el error en las unidades de la
          incidencia. RMSE da más peso a los errores grandes.
        </p>
      </Guide>
      <DataLimits />
      <Suspense fallback={<Status pending />}>
        <Comparison />
      </Suspense>
      <LaminaPie title="Comparación de modelos" />
    </>
  );
}
