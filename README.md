# ExpoTB

**Modelo de machine learning para predecir la incidencia de tuberculosis a partir de factores del exposoma ambiental y socioeconómico.**

Trabajo grupal del curso de Inteligencia Artificial, Facultad de Ingeniería de Sistemas e Informática, UNMSM.

ExpoTB estima la tasa de incidencia anual de tuberculosis (casos nuevos por 100 000 habitantes) de un país con dos modelos:

- **Exposoma** (por defecto): 16 indicadores del exposoma, organizados en cuatro dimensiones. Es el que responde a la pregunta del trabajo.
- **Completo**: los 16 más 5 indicadores de contexto sanitario. Estima con más precisión, pero esos 5 no son exposoma.

| Dimensión | Indicador | Código Banco Mundial | Conjunto |
|---|---|---|---|
| Externa | PM2.5 (µg/m³) | `EN.ATM.PM25.MC.M3` | base |
| Externa | Densidad de población (hab./km²) | `EN.POP.DNST` | completo |
| Hogar | Acceso a combustibles limpios para cocinar (%) | `EG.CFT.ACCS.ZS` | base |
| Hogar | Población con saneamiento básico (%) | `SH.STA.BASS.ZS` | ampliado |
| Hogar | Acceso a agua potable básica (%) | `SH.H2O.BASW.ZS` | completo |
| Social | Población urbana (%) | `SP.URB.TOTL.IN.ZS` | base |
| Social | PIB per cápita (US$) | `NY.GDP.PCAP.CD` | base |
| Social | Gasto corriente en salud (% del PIB) | `SH.XPD.CHEX.GD.ZS` | ampliado |
| Social | Desempleo (%) | `SL.UEM.TOTL.ZS` | completo |
| Social | Población de 65 años o más (%) | `SP.POP.65UP.TO.ZS` | completo |
| Biológica | Prevalencia de VIH (%) | `SH.DYN.AIDS.ZS` | base |
| Biológica | Prevalencia de desnutrición (%) | `SN.ITK.DEFC.ZS` | base |
| Biológica | Consumo de alcohol (L por persona) | `SH.ALC.PCAP.LI` | ampliado |
| Biológica | Cobertura de BCG (%) | Our World in Data | ampliado |
| Biológica | Consumo de tabaco (%) | `SH.PRV.SMOK` | completo |
| Biológica | Prevalencia de diabetes (%) | `SH.STA.DIAB.ZS` | completo |
| Contexto sanitario | Mortalidad de menores de 5 años (por 1000) | `SH.DYN.MORT` | completo |
| Contexto sanitario | Esperanza de vida (años) | `SP.DYN.LE00.IN` | completo |
| Contexto sanitario | Médicos por 1000 habitantes | `SH.MED.PHYS.ZS` | completo |
| Contexto sanitario | Gasto de bolsillo (% del gasto en salud) | `SH.XPD.OOPC.CH.ZS` | completo |
| Contexto sanitario | Éxito del tratamiento de TB (%) | `SH.TBS.CURE.ZS` | completo |

Los conjuntos que se comparan en `expotb.compare` son:
- **base:** los seis primeros indicadores (PM2.5, combustibles limpios, población urbana, PIB, VIH y desnutrición).
- **ampliado:** suma saneamiento, gasto en salud, alcohol y BCG, que mejoraban el error en los tres protocolos.
- **exposoma:** suma densidad, agua potable, desempleo, población mayor de 65 años, tabaco y diabetes. Es el modelo por defecto de la API y la web.
- **completo:** suma además los cinco de contexto sanitario. Es el segundo modelo que sirven la API y la web.

«Contexto sanitario» no es una dimensión del exposoma: agrupa resultados de salud y del sistema sanitario, en parte afectados por la propia TB y el VIH. Por eso se presenta aparte. Tabaco y diabetes se miden cada varios años, así que, para cada país, se usa el último valor conocido; solo se completa hacia adelante, nunca con años posteriores.

> ⚠️ Prototipo académico. No es una herramienta clínica ni de diagnóstico.

## Arquitectura

Arquitectura por capas con el frontend desacoplado del backend:

```
┌──────────────────────────────────────────────────────────────┐
│ Presentación   Streamlit (multipágina) + Plotly               │
│                Explorador · Predicción · Comparación · SHAP   │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP / JSON
┌───────────────────────────▼──────────────────────────────────┐
│ Servicio       FastAPI + Uvicorn                              │
│                /predict · /predict/intervalo · /explain ...   │
└───────────────────────────┬──────────────────────────────────┘
┌───────────────────────────▼──────────────────────────────────┐
│ Modelos y      scikit-learn, XGBoost, SHAP                    │
│ explicabilidad Ridge, Árbol, RF, XGB, GB, SVR + ensamble      │
└───────────────────────────┬──────────────────────────────────┘
┌───────────────────────────▼──────────────────────────────────┐
│ Datos          OMS (Our World in Data / Kaggle) + Banco       │
│                Mundial (wbgapi) → pandas                      │
└──────────────────────────────────────────────────────────────┘
```

## Estructura del repositorio

```
expotb/
├── api/main.py               # API REST (FastAPI)
├── app/
│   ├── Inicio.py             # página principal de Streamlit
│   ├── api_client.py         # conexión interfaz ↔ API
│   └── pages/                # módulos de la interfaz
├── src/expotb/
│   ├── config.py             # rutas, variables y dimensiones
│   ├── data.py               # adquisición e integración de datos
│   ├── pipeline.py           # preprocesamiento y modelos
│   ├── train.py              # optimización de hiperparámetros, tres protocolos, líneas base e intervalo
│   ├── tune.py               # búsqueda aleatoria de hiperparámetros y particiones temporales
│   ├── compare.py            # comparación de conjuntos de variables (base, ampliado y completo)
│   └── explain.py            # valores SHAP
├── data/                     # raw/ y processed/ (no se suben a git)
├── models/                   # modelos .joblib (comprimidos), métricas y SHAP global; se versionan
├── notebooks/                # análisis exploratorio
└── tests/
```

## Instalación

```bash
git clone <url-del-repositorio>
cd expotb
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Uso

```bash
# 1. Construir el dataset (OMS + Banco Mundial, 2000-2019)
python -m expotb.data
#    o con el CSV de Kaggle/OWID descargado manualmente:
python -m expotb.data --tb data/raw/tuberculosis.csv
#    o solo agregar (o actualizar) los once indicadores del conjunto completo al dataset existente:
python -m expotb.data --solo-nuevos

# 2. (Opcional) Entrenar y evaluar los modelos. Los modelos ya vienen en models/ (ver models/LEEME.md);
#    reentrena solo si cambias los datos o las versiones de las librerías (búsqueda aleatoria de hiperparámetros; es lento)
python -m expotb.train --n-iter 15                            # modelo del exposoma (models/)
EXPOTB_CONJUNTO=completo python -m expotb.train --n-iter 15   # modelo completo (models/completo/)
#    sin optimización (unos 5 minutos):
python -m expotb.train --sin-ajuste
#    reutilizando los hiperparámetros de models/metrics.json y reajustando solo algunos modelos:
python -m expotb.train --reusar-params --reajustar ridge,arbol_decision --n-iter 60

# 2b. (Opcional) Comparar los conjuntos de 6, 10, 16 y 21 indicadores
python -m expotb.compare

# 2c. (Opcional) Robustez: validación por país repetida (5 x 5), cobertura del intervalo por grupo,
#     países que concentran la subestimación e interacciones SHAP. Escribe models/robustez.json
#     (endpoint /robustez) sin modificar los modelos servidos. Unos 3 a 10 minutos.
python -m expotb.robustness
EXPOTB_CONJUNTO=completo python -m expotb.robustness

# 3. Levantar la API (documentación en http://localhost:8000/docs)
uvicorn api.main:app --reload

# 4. En otra terminal, levantar la interfaz (http://localhost:8501)
streamlit run app/Inicio.py
```

Si la API corre en otra dirección, define `EXPOTB_API_URL` antes de iniciar Streamlit.

### Asistente en Inicio

Para habilitar **Pregúntale a ExpoTB**, configura `DEEPSEEK_API_KEY` como
variable de entorno del proceso de Streamlit o en `.streamlit/secrets.toml`
y reinícialo. Opcionalmente,
`EXPOTB_CHAT_MODEL` permite cambiar el modelo de conversación (por defecto,
`deepseek-flash`). Mantén la clave fuera del repositorio.

El asistente envía los mensajes de la conversación a DeepSeek y utiliza
la API de ExpoTB para calcular estimaciones históricas y escenarios.

### Pruebas

```bash
pytest
```

## Endpoints de la API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado y modelos cargados de cada conjunto |
| GET | `/conjuntos` | Conjuntos disponibles (exposoma y completo) con sus indicadores y dimensiones |
| GET | `/models` | Lista de modelos (caja blanca, caja negra, ensamble) |
| GET | `/metrics` | Métricas de validación cruzada, prueba, prueba por país y prueba temporal, líneas base, hiperparámetros elegidos e intervalo |
| GET | `/dataset` | Dataset país-año procesado |
| POST | `/predict` | Incidencia estimada por cada modelo |
| POST | `/predict/intervalo` | Estimación del ensamble con rango plausible del 80 % y su cobertura en países no vistos |
| POST | `/explain` | Contribución SHAP por indicador y por dimensión |
| GET | `/explain/global` | Importancia SHAP global |

Ejemplo:

```bash
curl -X POST http://localhost:8000/predict -H "Content-Type: application/json" \
  -d '{"pm25": 30, "clean_fuel": 60, "urban_pop": 50, "gdp_pc": 4000, "hiv": 1.0, "undernourishment": 10, "alcohol": 5, "sanitation": 80, "health_exp": 5, "bcg": 90}'
```

Solo los seis indicadores base son obligatorios. Los demás (`alcohol`, `sanitation`, `health_exp`, `bcg`, `pop_density`, `water`, `unemployment`, `pop_65`, `smoking`, `diabetes`, `u5_mortality`, `life_exp`, `physicians`, `oop_exp` y `tb_success`) son opcionales: si se omiten, se imputan con la mediana del grupo de ingreso.

Todos los endpoints de modelos (`/models`, `/metrics`, `/predict`, `/predict/intervalo`, `/explain`, `/explain/global` y `/robustez`) aceptan el parámetro `?conjunto=exposoma` (por defecto) o `?conjunto=completo`. Con el modelo del exposoma se ignoran los indicadores de contexto sanitario.

El campo opcional `income` (`LIC`, `LMC`, `UMC` o `HIC`) indica el grupo de ingreso del país y se usa para imputar indicadores faltantes; si se omite, se usa la mediana global.

## Metodología

- Preprocesamiento: se eliminan los registros sin incidencia o con más de 2 indicadores base faltantes (los demás se imputan). Luego se aplica, dentro de un pipeline y solo con datos de entrenamiento (sin fuga de información), la imputación por la mediana del grupo de ingreso del Banco Mundial (los faltantes de VIH y desnutrición se concentran en países de ingreso alto, donde la mediana global los sobrestima) y la estandarización. La incidencia se transforma con `log1p` y se devuelve a su escala con `expm1`. Además, PM2.5, PIB per cápita, VIH, desnutrición, densidad de población, desempleo y mortalidad de menores de 5 años (asimetría mayor a 1,5) se transforman con `log1p` antes de estandarizar (`LogSkew`); no tiene parámetros que aprender, así que no hay fuga de información.
- Hiperparámetros: búsqueda aleatoria (`RandomizedSearchCV`) por modelo, con RMSE sobre `log1p(incidencia)` como criterio y solo con los datos de entrenamiento de cada protocolo (validación cruzada K=5 aleatoria, `GroupKFold` por país y ventanas temporales crecientes). Los modelos servidos usan los hiperparámetros del protocolo por país. Cada conjunto (exposoma y completo) tiene su propia optimización. Los valores elegidos quedan en `models/metrics.json`. Como se optimiza en escala logarítmica, Ridge y el Árbol muestran un R² bajo en escala original aunque su R² logarítmico es razonable.
- Líneas base: mediana global y mediana por grupo de ingreso, evaluadas con los tres protocolos, para medir cuánto aporta el exposoma. También se reportan errores por nivel de incidencia y por grupo de ingreso.
- Intervalo: cuantiles del 80 % de los residuales logarítmicos del ensamble fuera de muestra por país. La cobertura real en países no vistos queda por debajo del 80 % nominal (75,1 % en el modelo del exposoma y 73,8 % en el completo) y se reporta tal cual.
- Modelos de caja blanca: Ridge y Árbol de Decisión. Modelos de caja negra: Random Forest, XGBoost, Gradient Boosting y SVR. Ensamble por votación de RF, XGBoost y SVR.
- Evaluación con tres protocolos. Aleatorio: validación cruzada K=5 sobre el 80 % y prueba sobre el 20 %. Por país: la partición separa países completos y la validación cruzada usa `GroupKFold` por código ISO3, de modo que mide la generalización a países no vistos. Temporal: entrenamiento 2000-2015 y prueba 2016-2019. El holdout temporal se repite en tres orígenes (entrena hasta 2007, 2011 y 2015 y prueba los 4 años siguientes). Métricas: MAE, RMSE y R², más RMSLE y R² en escala logarítmica, que no están dominadas por los países de incidencia muy alta.
- Explicabilidad: SHAP (TreeExplainer) por indicador, por dimensión del exposoma y para el contexto sanitario.
- Comparación (`expotb.compare`): se evalúan con los mismos registros y modelos, bajo los tres protocolos:
  - conjunto base con imputación por grupo de ingreso;
  - conjunto base con mediana global;
  - conjunto ampliado de diez indicadores (añade consumo de alcohol, saneamiento básico, gasto en salud y cobertura BCG);
  - conjunto del exposoma de 16 indicadores (modelo por defecto de la API y la web);
  - conjunto completo de 21 indicadores (segundo modelo servido).
- Reproducibilidad: `random_state = 42`.

## Futuras implementaciones

- [ ] **Migrar la interfaz de Streamlit a React** (por ejemplo, con Next.js) para tener una interfaz más personalizable y de nivel producción. Se reutiliza la misma API FastAPI.
- [ ] Contenerizar la API y la interfaz con Docker y `docker-compose`.
- [ ] Registrar los experimentos y versionar los modelos con MLflow.
- [ ] Probar búsqueda bayesiana de hiperparámetros (la búsqueda aleatoria ya está implementada).
- [ ] Añadir rezagos temporales y datos subnacionales.
- [ ] Desplegar en la nube (Streamlit Community Cloud / Hugging Face Spaces / Render).
- [ ] Agente que consuma la API para responder consultas en lenguaje natural (ejercicio de API).

## Fuentes de datos

- World Health Organization, *Global Tuberculosis Report*, vía Our World in Data: https://ourworldindata.org/grapher/incidence-of-tuberculosis-sdgs (Kaggle: https://www.kaggle.com/datasets/imtkaggleteam/tuberculosis)
- World Bank, *World Development Indicators*: https://databank.worldbank.org/source/world-development-indicators
