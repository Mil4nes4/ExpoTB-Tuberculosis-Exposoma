"use client";

import { modelSets, useModelSet, useRestoreModelSet } from "@/lib/model-set";

// Selector del modelo (exposoma o completo). La elección se comparte entre
// Predicción, Explicabilidad y Comparación, y se recuerda en el navegador.
export function ModelSetPicker({ onChange }: { onChange?: () => void }) {
  useRestoreModelSet();
  const { modelSet, setModelSet } = useModelSet();
  const current = modelSets.find((item) => item.id === modelSet)!;
  return (
    <fieldset className="model-set">
      <legend>Modelo</legend>
      <div className="segments" role="group" aria-label="Modelo">
        {modelSets.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === modelSet}
            onClick={() => {
              if (item.id === modelSet) return;
              setModelSet(item.id);
              onChange?.();
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="model-set-detail">{current.detail}</p>
    </fieldset>
  );
}
