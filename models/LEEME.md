# Modelos entrenados

Esta carpeta contiene los modelos que sirve la API, para que quien clone el repositorio pueda levantarla sin entrenar. Hay dos conjuntos:

| Carpeta | Conjunto | Indicadores | Uso |
|---|---|---|---|
| `models/` | exposoma | 16 (solo exposoma) | modelo por defecto de la API y la web |
| `models/completo/` | completo | 21 (exposoma + contexto sanitario) | `?conjunto=completo` |

Cada carpeta tiene:

- `*.joblib`: un modelo por archivo (Ridge, Árbol, Random Forest, XGBoost, Gradient Boosting, SVR y el ensamble), guardados con compresión `xz`.
- `metrics.json`: métricas por protocolo, hiperparámetros elegidos, líneas base e intervalo.
- `shap_global.json`: importancia SHAP global.
- `robustez.json`: validación por país repetida, cobertura del intervalo por grupo e interacciones (`python -m expotb.robustness`).

`comparacion.json` (solo en `models/`) compara los conjuntos base (6), ampliado (10), exposoma (16) y completo (21) con hiperparámetros por defecto.

Se entrenaron con `python -m expotb.train --n-iter 15` y `EXPOTB_CONJUNTO=completo python -m expotb.train --n-iter 15`.

## Versiones

Los archivos `.joblib` son objetos serializados de scikit-learn y XGBoost y solo se cargan de forma fiable con versiones compatibles. Se generaron con Python 3.12, scikit-learn 1.9.1 y XGBoost 3.4.1. Con otras versiones pueden aparecer avisos o errores al cargarlos; en ese caso, reentrena cada conjunto (unos 20 minutos cada uno) y se reemplazan los archivos.

Solo se deben cargar archivos `.joblib` de una fuente de confianza.

## Al reentrenar

`python -m expotb.train` sobrescribe los archivos del conjunto elegido. Cada versión nueva añade unos 9 MB por conjunto al historial de git; conviene confirmar los modelos solo cuando cambien de verdad.

La API carga los dos conjuntos al iniciar: ocupa unos 410 MB de memoria (unos 355 MB con uno solo).
