"""Configuración central de ExpoTB: rutas, variables y dimensiones del exposoma."""
import os
from pathlib import Path

# Conjuntos de modelos que sirve la API (los dos a la vez):
#   exposoma  16 indicadores del exposoma, en models/ (por defecto)
#   completo  21 indicadores (exposoma + contexto sanitario), en models/completo/
# El entrenamiento trabaja con uno por vez; se elige con la variable de entorno EXPOTB_CONJUNTO,
# p. ej. EXPOTB_CONJUNTO=completo python -m expotb.train
MODEL_SETS = ("exposoma", "completo")
DEFAULT_MODEL_SET = "exposoma"
MODEL_SET = os.getenv("EXPOTB_CONJUNTO", DEFAULT_MODEL_SET)
if MODEL_SET not in MODEL_SETS:
    raise ValueError(f"EXPOTB_CONJUNTO debe ser 'exposoma' o 'completo', no {MODEL_SET!r}")

ROOT = Path(__file__).resolve().parents[2]
DATA_RAW = ROOT / "data" / "raw"
DATA_PROCESSED = ROOT / "data" / "processed"
MODELS_ROOT = ROOT / "models"


def models_dir_for(name: str) -> Path:
    return MODELS_ROOT if name == DEFAULT_MODEL_SET else MODELS_ROOT / name


MODELS_DIR = models_dir_for(MODEL_SET)

DATASET_PATH = DATA_PROCESSED / "expotb.csv"
METRICS_PATH = MODELS_DIR / "metrics.json"
SHAP_GLOBAL_PATH = MODELS_DIR / "shap_global.json"
ROBUSTNESS_PATH = MODELS_DIR / "robustez.json"      # python -m expotb.robustness

RANDOM_STATE = 42
YEAR_START, YEAR_END = 2000, 2019          # se excluye 2020-2022 por la distorsión de la COVID-19
TEMPORAL_SPLIT_YEAR = 2015                # prueba temporal: entrena <=2015, prueba 2016-2019
TARGET = "incidence"                      # casos nuevos por 100 000 habitantes
INCOME_COL = "income"                     # grupo de ingreso del Banco Mundial (LIC, LMC, UMC, HIC), usado para imputar

# Indicadores del Banco Mundial (World Development Indicators)
WB_INDICATORS = {
    "pm25": "EN.ATM.PM25.MC.M3",          # PM2.5 promedio anual (µg/m³)
    "clean_fuel": "EG.CFT.ACCS.ZS",       # acceso a combustibles limpios para cocinar (%)
    "urban_pop": "SP.URB.TOTL.IN.ZS",     # población urbana (%)
    "gdp_pc": "NY.GDP.PCAP.CD",           # PIB per cápita (US$ actuales)
    "hiv": "SH.DYN.AIDS.ZS",              # prevalencia de VIH (% de 15-49 años)
    "undernourishment": "SN.ITK.DEFC.ZS", # prevalencia de desnutrición (%)
}
BASE_FEATURES = list(WB_INDICATORS)        # los 6 indicadores originales (conjunto "base")
# asimetría > 1,5: se les aplica log1p
SKEWED_FEATURES = ["pm25", "gdp_pc", "hiv", "undernourishment", "pop_density", "unemployment", "u5_mortality"]

# Variables adicionales para el conjunto "ampliado" (se comparan en expotb.compare)
WB_INDICATORS_EXTRA = {
    "alcohol": "SH.ALC.PCAP.LI",          # consumo de alcohol per cápita (litros de alcohol puro)
    "sanitation": "SH.STA.BASS.ZS",       # población con servicios básicos de saneamiento (%)
    "health_exp": "SH.XPD.CHEX.GD.ZS",    # gasto corriente en salud (% del PIB)
}
OWID_EXTRA = {                            # series de Our World in Data (CSV)
    "bcg": "https://ourworldindata.org/grapher/bcg-immunization-coverage-for-tb-among-1-year-olds.csv",
}
EXTRA_FEATURES = list(WB_INDICATORS_EXTRA) + list(OWID_EXTRA)

# Indicadores del conjunto "completo" (Banco Mundial). Para cada país se completa hacia adelante con el
# último valor conocido (solo años anteriores), porque tabaquismo y diabetes se miden cada varios años.
WB_INDICATORS_NEW = {
    # exposoma
    "pop_density": "EN.POP.DNST",         # densidad de población (hab./km²)
    "water": "SH.H2O.BASW.ZS",            # acceso a agua potable básica (%)
    "unemployment": "SL.UEM.TOTL.ZS",     # desempleo (% de la fuerza laboral, estimación OIT)
    "pop_65": "SP.POP.65UP.TO.ZS",        # población de 65 años o más (%)
    "smoking": "SH.PRV.SMOK",             # prevalencia de consumo de tabaco (% de adultos)
    "diabetes": "SH.STA.DIAB.ZS",         # prevalencia de diabetes (% de 20 a 79 años)
    # contexto sanitario (no es exposoma: resultados de salud y del sistema sanitario)
    "u5_mortality": "SH.DYN.MORT",        # mortalidad de menores de 5 años (por 1000 nacidos vivos)
    "life_exp": "SP.DYN.LE00.IN",         # esperanza de vida al nacer (años)
    "physicians": "SH.MED.PHYS.ZS",       # médicos por 1000 habitantes
    "oop_exp": "SH.XPD.OOPC.CH.ZS",       # gasto de bolsillo (% del gasto corriente en salud)
    "tb_success": "SH.TBS.CURE.ZS",       # éxito del tratamiento de TB (% de casos nuevos)
}
NEW_FEATURES = list(WB_INDICATORS_NEW)
FFILL_FROM_YEAR = 1995                    # años previos que se descargan para completar hacia adelante

HEALTH_CONTEXT = ["u5_mortality", "life_exp", "physicians", "oop_exp", "tb_success"]   # no es exposoma
AMPLIADO_FEATURES = BASE_FEATURES + EXTRA_FEATURES                  # 10 indicadores (versión anterior)
COMPLETO_FEATURES = AMPLIADO_FEATURES + NEW_FEATURES                # 21 indicadores
EXPOSOMA_FEATURES = [f for f in COMPLETO_FEATURES if f not in HEALTH_CONTEXT]   # 16 indicadores
FEATURE_SETS = {"base": BASE_FEATURES, "ampliado": AMPLIADO_FEATURES,
                "exposoma": EXPOSOMA_FEATURES, "completo": COMPLETO_FEATURES}
FEATURES = FEATURE_SETS[MODEL_SET]          # conjunto que usan el modelo, la API y la interfaz

FEATURE_LABELS = {
    "pm25": "PM2.5 (µg/m³)",
    "clean_fuel": "Acceso a combustibles limpios (%)",
    "urban_pop": "Población urbana (%)",
    "gdp_pc": "PIB per cápita (US$)",
    "hiv": "Prevalencia de VIH (%)",
    "undernourishment": "Prevalencia de desnutrición (%)",
    "alcohol": "Consumo de alcohol (L/persona)",
    "sanitation": "Saneamiento básico (%)",
    "health_exp": "Gasto en salud (% del PIB)",
    "bcg": "Cobertura BCG (%)",
    "pop_density": "Densidad de población (hab./km²)",
    "water": "Agua potable básica (%)",
    "unemployment": "Desempleo (%)",
    "pop_65": "Población de 65 años o más (%)",
    "smoking": "Consumo de tabaco (%)",
    "diabetes": "Prevalencia de diabetes (%)",
    "u5_mortality": "Mortalidad de menores de 5 años (por 1000)",
    "life_exp": "Esperanza de vida (años)",
    "physicians": "Médicos por 1000 habitantes",
    "oop_exp": "Gasto de bolsillo (% del gasto en salud)",
    "tb_success": "Éxito del tratamiento de TB (%)",
}

DIMENSIONS_BASE = {                        # dimensiones del conjunto base (6 indicadores)
    "Externa": ["pm25"],
    "Hogar": ["clean_fuel"],
    "Social": ["urban_pop", "gdp_pc"],
    "Biológica": ["hiv", "undernourishment"],
}

# Dimensiones del conjunto de 10 indicadores
DIMENSIONS_AMPLIADO = {
    "Externa": ["pm25"],
    "Hogar": ["clean_fuel", "sanitation"],
    "Social": ["urban_pop", "gdp_pc", "health_exp"],
    "Biológica": ["hiv", "undernourishment", "alcohol", "bcg"],
}

# Dimensiones del conjunto completo (21 indicadores). «Contexto sanitario» no es una dimensión del exposoma:
# agrupa resultados de salud y del sistema sanitario que el modelo usa como contexto.
DIMENSIONS_COMPLETO = {
    "Externa": ["pm25", "pop_density"],
    "Hogar": ["clean_fuel", "sanitation", "water"],
    "Social": ["urban_pop", "gdp_pc", "health_exp", "unemployment", "pop_65"],
    "Biológica": ["hiv", "undernourishment", "alcohol", "bcg", "smoking", "diabetes"],
    "Contexto sanitario": ["u5_mortality", "life_exp", "physicians", "oop_exp", "tb_success"],
}
DIMENSIONS_EXPOSOMA = {k: v for k, v in DIMENSIONS_COMPLETO.items() if k != "Contexto sanitario"}
# dimensiones que usan el SHAP, la API y la interfaz
DIMENSIONS = DIMENSIONS_COMPLETO if MODEL_SET == "completo" else DIMENSIONS_EXPOSOMA
COMPARISON_PATH = MODELS_ROOT / "comparacion.json"   # común a los dos conjuntos


def model_set(name: str) -> dict:
    """Variables, dimensiones y archivos de un conjunto, sin depender de EXPOTB_CONJUNTO (lo usa la API)."""
    folder = models_dir_for(name)
    return {
        "nombre": name,
        "features": FEATURE_SETS[name],
        "dimensions": DIMENSIONS_COMPLETO if name == "completo" else DIMENSIONS_EXPOSOMA,
        "models_dir": folder,
        "metrics_path": folder / "metrics.json",
        "shap_global_path": folder / "shap_global.json",
        "robustness_path": folder / "robustez.json",
    }


# Rangos para los controles de la interfaz (mín, máx, valor por defecto)
FEATURE_RANGES = {
    "pm25": (0.0, 120.0, 25.0),
    "clean_fuel": (0.0, 100.0, 70.0),
    "urban_pop": (0.0, 100.0, 55.0),
    "gdp_pc": (100.0, 120000.0, 6000.0),
    "hiv": (0.0, 30.0, 0.5),
    "undernourishment": (0.0, 70.0, 8.0),
    "alcohol": (0.0, 20.0, 5.0),
    "sanitation": (0.0, 100.0, 85.0),
    "health_exp": (0.0, 25.0, 5.5),
    "bcg": (0.0, 100.0, 95.0),
    "pop_density": (0.0, 2000.0, 75.0),
    "water": (0.0, 100.0, 93.0),
    "unemployment": (0.0, 40.0, 6.5),
    "pop_65": (0.0, 40.0, 6.0),
    "smoking": (0.0, 70.0, 25.0),
    "diabetes": (0.0, 30.0, 7.5),
    "u5_mortality": (0.0, 300.0, 25.0),
    "life_exp": (40.0, 90.0, 72.0),
    "physicians": (0.0, 10.0, 1.9),
    "oop_exp": (0.0, 90.0, 33.0),
    "tb_success": (0.0, 100.0, 82.0),
}

MODEL_LABELS = {
    "ridge": "Ridge",
    "arbol_decision": "Árbol de Decisión",
    "random_forest": "Random Forest",
    "xgboost": "XGBoost",
    "gradient_boosting": "Gradient Boosting",
    "svr": "SVR",
    "ensamble": "Ensamble (RF + XGB + SVR)",
}
MODEL_TYPE = {
    "ridge": "Caja blanca", "arbol_decision": "Caja blanca",
    "random_forest": "Caja negra", "xgboost": "Caja negra",
    "gradient_boosting": "Caja negra", "svr": "Caja negra",
    "ensamble": "Ensamble",
}
EXPLAINER_MODEL = "xgboost"  # modelo de árboles usado para los valores SHAP
