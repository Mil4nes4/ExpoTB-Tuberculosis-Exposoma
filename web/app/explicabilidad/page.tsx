import { Suspense } from "react";
import { Guide, Heading, Status } from "@/components/common";
import { LaminaPie } from "@/components/lamina";
import { Explain } from "@/components/explain";
import { Term } from "@/components/term";

export const metadata = { title: "Explicabilidad (SHAP)" };
export default function Page() {
  return (
    <>
      <Heading
        title="Explicabilidad (SHAP)"
        description="Qué indicadores y qué dimensiones del exposoma empujan la estimación hacia arriba o hacia abajo."
      />
      <Guide>
        <ol>
          <li>
            Consultar la importancia global para comparar indicadores y
            dimensiones.
          </li>
          <li>
            Abrir Escenario actual después de ajustar los indicadores en
            Predicción y escenarios.
          </li>
        </ol>
        <p>
          <strong>SHAP.</strong> Método que atribuye a cada indicador una parte
          de la diferencia entre la estimación y el valor base.
        </p>
        <p>
          <strong>Valor absoluto medio.</strong> Magnitud promedio de la
          contribución, sin distinguir su dirección.
        </p>
      </Guide>
      <p className="muted">
        Valores <Term id="shap">SHAP</Term> calculados sobre XGBoost, en escala
        log(1 + incidencia).
      </p>
      <Suspense fallback={<Status pending />}>
        <Explain />
      </Suspense>
      <LaminaPie title="Explicabilidad (SHAP)" />
    </>
  );
}
