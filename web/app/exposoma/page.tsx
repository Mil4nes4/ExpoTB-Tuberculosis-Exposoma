import { Guide, Note } from "@/components/common";
import { ExposomeSection } from "@/components/exposome-section";

export const metadata = { title: "Exposoma" };
export default function Page() {
  return (
    <div className="expo-page">
      <header className="page-title">
        <span className="eyebrow">Guía del exposoma</span>
        <h1>El entorno que nos acompaña</h1>
        <p>
          El exposoma reúne las exposiciones y condiciones que vivimos a lo
          largo de la vida. ExpoTB las aproxima con 16 indicadores agrupados en
          cuatro dimensiones. Elige una para ver qué mide, cuánto pesa en el
          modelo y cómo se ve en la realidad.
        </p>
      </header>
      <ExposomeSection />
      <Note warn>
        Los indicadores no cubren todo el exposoma: faltan muchas exposiciones
        por medir. Las asociaciones que muestran los datos entre países no
        demuestran causalidad.
      </Note>
      <Guide title="Glosario">
        <p>
          <strong>Exposoma.</strong> Conjunto de exposiciones a lo largo de la
          vida. Aquí se aproxima con 16 indicadores; el modelo suma cinco de
          contexto sanitario.
        </p>
        <p>
          <strong>Incidencia.</strong> Casos nuevos estimados durante un año por
          cada 100 000 habitantes.
        </p>
        <p>
          <strong>SHAP.</strong> Método que reparte la estimación entre los
          indicadores; aquí se resume como porcentaje del total.
        </p>
      </Guide>
    </div>
  );
}
