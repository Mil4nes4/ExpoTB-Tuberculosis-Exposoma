# Modelos entrenados

Esta carpeta contiene los modelos que sirve la API, para que quien clone el repositorio pueda levantarla sin entrenar:

- `*.joblib`: un modelo por archivo (Ridge, Árbol, Random Forest, XGBoost, Gradient Boosting, SVR y el ensamble), guardados con compresión `xz`.
- `metrics.json`: métricas por protocolo, hiperparámetros elegidos, líneas base e intervalo.
- `comparacion.json`: comparación del conjunto base de 6 indicadores con el de 10.
- `shap_global.json`: importancia SHAP global.

Los modelos son del conjunto de 10 indicadores, entrenados con `python -m expotb.train --n-iter 15`.

## Versiones

Los archivos `.joblib` son objetos serializados de scikit-learn y XGBoost y solo se cargan de forma fiable con versiones compatibles. Se generaron con Python 3.12, scikit-learn 1.9.1 y XGBoost 3.4.1. Con otras versiones pueden aparecer avisos o errores al cargarlos; en ese caso, reentrena con `python -m expotb.train --n-iter 15` (unos 20 minutos) y se reemplazan los archivos.

Solo se deben cargar archivos `.joblib` de una fuente de confianza.

## Al reentrenar

`python -m expotb.train` sobrescribe estos archivos. Cada versión nueva añade unos 9 MB al historial de git; conviene confirmar los modelos solo cuando cambien de verdad.
