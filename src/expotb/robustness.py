"""Análisis de robustez del modelo servido (no reentrena ni modifica los modelos de la API).

Calcula y guarda en models/robustez.json:
1. Validación agrupada por país repetida (5 semillas x 5 pliegues por ISO3): todos los países
   pasan por prueba; complementa la partición única por país de metrics.json.
2. Variante con pesos por nivel de incidencia (1 / 2 / 3), para documentar si ponderar los
   registros de carga alta reduce la subestimación.
3. Cobertura del intervalo del 80 % por grupo de ingreso y nivel de incidencia.
4. Países que concentran la subestimación en registros de incidencia >= 200 dentro de la
   partición por país del protocolo principal.
5. Interacciones SHAP entre pares de indicadores del XGBoost servido.

Uso:  python -m expotb.robustness      (unos 10 minutos)

Advertencia: se usan los hiperparámetros del protocolo por país de metrics.json, elegidos con el
80 % de los países, que se solapan con los pliegues de prueba de la validación repetida; las cifras
absolutas pueden ser algo optimistas. Las diferencias entre variantes sí son comparables.
"""
import json
import time

import joblib
import numpy as np
import pandas as pd
import shap
from sklearn.model_selection import GroupShuffleSplit

from expotb import config
from expotb.pipeline import build_models, clean, inner_pipeline
from expotb.train import input_columns

ROBUSTNESS_PATH = config.ROBUSTNESS_PATH
SEEDS = (0, 1, 2, 3, 4)
FOLDS = 5
MEMBERS = ("random_forest", "xgboost", "svr")
HIGH, LOW = 200, 50
INCOME_GROUPS = ("LIC", "LMC", "UMC", "HIC")
INTERACTION_SAMPLE = 1200


def group_folds(groups, seed, k=FOLDS):
    """Reparte los países al azar (según la semilla) en k pliegues."""
    unique = np.array(sorted(pd.unique(groups)))
    np.random.default_rng(seed).shuffle(unique)
    fold_of = {g: i % k for i, g in enumerate(unique)}
    fold = np.array([fold_of[g] for g in groups])
    return [(np.where(fold != i)[0], np.where(fold == i)[0]) for i in range(k)]


def summarize(y, pred) -> dict:
    y = np.asarray(y, float)
    pred = np.clip(np.asarray(pred, float), 0, None)
    lt, lp = np.log1p(y), np.log1p(pred)
    high, low = y >= HIGH, y < LOW
    return {
        "r2": 1 - np.sum((y - pred) ** 2) / np.sum((y - y.mean()) ** 2),
        "r2_log": 1 - np.sum((lt - lp) ** 2) / np.sum((lt - lt.mean()) ** 2),
        "mae": np.mean(np.abs(y - pred)),
        "rmsle": np.sqrt(np.mean((lt - lp) ** 2)),
        "sesgo_alto": np.mean(pred[high] - y[high]),
        "sesgo_bajo": np.mean(pred[low] - y[low]),
    }


def mean_sd(rows: list[dict]) -> dict:
    keys = rows[0].keys()
    return {k: {"media": float(np.mean([r[k] for r in rows])), "de": float(np.std([r[k] for r in rows]))}
            for k in keys}


def repeated_by_country(df, params, weights=None):
    """Predicciones fuera de pliegue (log1p) de RF, XGBoost, SVR y su promedio, por semilla."""
    X = df[input_columns(df)]
    y_log = np.log1p(df[config.TARGET].to_numpy(float))
    groups = df["iso3"].to_numpy()
    per_seed, fold_r2 = [], []
    for seed in SEEDS:
        oof = {m: np.full(len(df), np.nan) for m in (*MEMBERS, "ensamble")}
        for tr, te in group_folds(groups, seed):
            for name in MEMBERS:
                pipe = inner_pipeline(name, params=params)
                fit = {"model__sample_weight": weights[tr]} if weights is not None else {}
                pipe.fit(X.iloc[tr], y_log[tr], **fit)
                oof[name][te] = pipe.predict(X.iloc[te])
            oof["ensamble"][te] = np.mean([oof[m][te] for m in MEMBERS], axis=0)
            fold_r2.append(summarize(df[config.TARGET].to_numpy()[te], np.expm1(oof["ensamble"][te]))["r2"])
        per_seed.append(oof)
    return per_seed, fold_r2


def interval_coverage_by_group(df, per_seed, level=0.8) -> dict:
    """Cobertura del intervalo de cuantiles de residuos (como en la API), por grupo y nivel."""
    y = df[config.TARGET].to_numpy(float)
    income = df[config.INCOME_COL].to_numpy()
    groups = df["iso3"].to_numpy()
    lo, hi = (1 - level) / 2, 1 - (1 - level) / 2
    covered = []
    for seed, oof in zip(SEEDS, per_seed):
        resid = np.log1p(y) - oof["ensamble"]
        inside = np.zeros(len(df), bool)
        for tr, te in group_folds(groups, seed):
            q_lo, q_hi = np.quantile(resid[tr], [lo, hi])
            inside[te] = (resid[te] >= q_lo) & (resid[te] <= q_hi)
        covered.append(inside)
    covered = np.mean(covered, axis=0)
    out = {"nivel": level, "global": float(covered.mean()), "por_ingreso": {}, "por_incidencia": {}}
    for g in INCOME_GROUPS:
        out["por_ingreso"][g] = float(covered[income == g].mean())
    for label, mask in ((f"< {LOW}", y < LOW), (f"{LOW} a < {HIGH}", (y >= LOW) & (y < HIGH)),
                        (f">= {HIGH}", y >= HIGH)):
        out["por_incidencia"][label] = float(covered[mask].mean())
    return out


def high_burden_bias(df, params) -> dict:
    """Quién explica la subestimación en registros >= 200 en la partición por país principal."""
    idx = np.arange(len(df))
    tr, te = next(GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=config.RANDOM_STATE)
                  .split(idx, groups=df["iso3"]))
    X = df[input_columns(df)]
    model = build_models(params=params)["ensamble"].fit(X.iloc[tr], df[config.TARGET].iloc[tr])
    test = df.iloc[te].copy()
    test["estimada"] = model.predict(X.iloc[te])
    high = test[test[config.TARGET] >= HIGH]
    total = float((high["estimada"] - high[config.TARGET]).sum())
    rows = []
    for (iso3, country), g in high.groupby(["iso3", "country"]):
        bias = float((g["estimada"] - g[config.TARGET]).sum())
        rows.append({"iso3": iso3, "pais": country, "n": int(len(g)),
                     "observada_media": float(g[config.TARGET].mean()),
                     "estimada_media": float(g["estimada"].mean()),
                     "parte_del_sesgo": bias / total if total else 0.0})
    rows.sort(key=lambda r: -r["parte_del_sesgo"])
    y = test[config.TARGET].to_numpy(float)
    return {"r2_particion": float(summarize(y, test["estimada"])["r2"]),
            "n_registros_alto": int(len(high)),
            "sesgo_medio_alto": float((high["estimada"] - high[config.TARGET]).mean()),
            "paises": rows}


def shap_interactions(df) -> dict:
    """Valores de interacción SHAP del XGBoost servido sobre una muestra de registros."""
    model = joblib.load(config.MODELS_DIR / f"{config.EXPLAINER_MODEL}.joblib")
    pipe = model.regressor_
    sample = df.sample(n=min(INTERACTION_SAMPLE, len(df)), random_state=0)
    Xt = pipe[:-1].transform(sample[input_columns(df)])
    values = shap.TreeExplainer(pipe[-1]).shap_interaction_values(Xt)
    mean_abs = np.abs(values).mean(axis=0)
    feats = config.FEATURES
    main = {f: float(mean_abs[i, i]) for i, f in enumerate(feats)}
    pairs = [{"a": feats[i], "b": feats[j], "valor": float(2 * mean_abs[i, j])}  # (i, j) y (j, i)
             for i in range(len(feats)) for j in range(i + 1, len(feats))]
    pairs.sort(key=lambda p: -p["valor"])
    total_main, total_pairs = sum(main.values()), sum(p["valor"] for p in pairs)
    return {"modelo": config.EXPLAINER_MODEL, "n_muestra": int(len(sample)),
            "parte_interacciones": total_pairs / (total_main + total_pairs),
            "efectos_principales": main, "pares": pairs[:10]}


def main():
    t0 = time.time()
    df = clean(pd.read_csv(config.DATASET_PATH)).reset_index(drop=True)
    metrics = json.loads(config.METRICS_PATH.read_text(encoding="utf-8"))
    params = metrics["optimizacion"]["hiperparametros"]["por_pais"]
    y = df[config.TARGET].to_numpy(float)

    print("Validación por país repetida...", flush=True)
    per_seed, fold_r2 = repeated_by_country(df, params)
    models = {m: mean_sd([summarize(y, np.expm1(o[m])) for o in per_seed]) for m in (*MEMBERS, "ensamble")}

    print("Variante con pesos por nivel de incidencia...", flush=True)
    weights = np.where(y >= HIGH, 3.0, np.where(y >= LOW, 2.0, 1.0))
    weighted, _ = repeated_by_country(df, params, weights=weights)
    weighted_models = {m: mean_sd([summarize(y, np.expm1(o[m])) for o in weighted])
                       for m in ("svr", "ensamble")}

    print("Intervalo, sesgo en carga alta e interacciones...", flush=True)
    result = {
        "protocolo": {
            "semillas": len(SEEDS), "pliegues": FOLDS, "agrupado_por": "iso3",
            "n_registros": int(len(df)), "n_paises": int(df["iso3"].nunique()),
            "hiperparametros": "protocolo por país de metrics.json, sin reajustar",
            "advertencia": ("Los hiperparámetros se eligieron con el 80 % de los países, que se solapan con los "
                            "pliegues de prueba: las cifras absolutas pueden ser algo optimistas."),
        },
        "modelos": models,
        "pliegues_ensamble": {"n": len(fold_r2), "r2_min": float(np.min(fold_r2)),
                              "r2_mediana": float(np.median(fold_r2)), "r2_max": float(np.max(fold_r2))},
        "ponderacion": {"pesos": {f"< {LOW}": 1, f"{LOW} a < {HIGH}": 2, f">= {HIGH}": 3},
                        "modelos": weighted_models},
        "intervalo": interval_coverage_by_group(df, per_seed),
        "sesgo_carga_alta": high_burden_bias(df, params),
        "interacciones": shap_interactions(df),
        "duracion_s": round(time.time() - t0, 1),
    }
    ROBUSTNESS_PATH.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Guardado en {ROBUSTNESS_PATH} ({result['duracion_s']} s)")


if __name__ == "__main__":
    main()
