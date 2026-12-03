"""Adquisición e integración de datos: incidencia de TB (OMS) + indicadores del Banco Mundial.

Uso:
    python -m expotb.data                       # descarga la incidencia desde Our World in Data
    python -m expotb.data --tb data/raw/tb.csv  # usa un CSV local (p. ej. el de Kaggle)
"""
import argparse

import pandas as pd

from expotb import config

OWID_URL = "https://ourworldindata.org/grapher/incidence-of-tuberculosis-sdgs.csv"


def load_tb_incidence(path: str | None = None) -> pd.DataFrame:
    """Devuelve columnas iso3, year, incidence. Acepta el formato de OWID (Entity, Code, Year, valor)."""
    df = pd.read_csv(path or OWID_URL, storage_options=None if path else {"User-Agent": "ExpoTB"})
    value_col = [c for c in df.columns if c not in ("Entity", "Code", "Year")][-1]
    df = df.rename(columns={"Code": "iso3", "Year": "year", "Entity": "country", value_col: config.TARGET})
    # los agregados regionales de OWID no tienen código ISO3 de 3 letras
    df = df[df["iso3"].astype(str).str.fullmatch(r"[A-Z]{3}")]
    return df[["iso3", "country", "year", config.TARGET]]


def load_world_bank() -> pd.DataFrame:
    """Descarga los indicadores base y adicionales con wbgapi (solo países, sin agregados)."""
    import wbgapi as wb

    indicators = {**config.WB_INDICATORS, **config.WB_INDICATORS_EXTRA}
    codes = list(indicators.values())
    df = wb.data.DataFrame(codes, economy="all", time=range(config.YEAR_START, config.YEAR_END + 1),
                           skipAggs=True, columns="series").reset_index()
    df = df.rename(columns={"economy": "iso3", "time": "year"})
    df["year"] = df["year"].astype(str).str.replace("YR", "").astype(int)
    return df.rename(columns={v: k for k, v in indicators.items()})


def load_world_bank_new() -> pd.DataFrame:
    """Indicadores del conjunto completo, completados hacia adelante dentro de cada país.

    Se descargan desde FFILL_FROM_YEAR para que el primer año del estudio tenga el último valor conocido.
    Solo se usa información de años anteriores (nunca posteriores), así que no hay fuga temporal.
    """
    import wbgapi as wb

    indicators = config.WB_INDICATORS_NEW
    df = wb.data.DataFrame(list(indicators.values()), economy="all",
                           time=range(config.FFILL_FROM_YEAR, config.YEAR_END + 1),
                           skipAggs=True, columns="series").reset_index()
    df = df.rename(columns={"economy": "iso3", "time": "year"})
    df["year"] = df["year"].astype(str).str.replace("YR", "").astype(int)
    df = df.rename(columns={v: k for k, v in indicators.items()}).sort_values(["iso3", "year"])
    cols = list(indicators)
    df[cols] = df.groupby("iso3")[cols].ffill()
    return df[["iso3", "year"] + cols]


def add_new_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """Agrega (o reemplaza) las columnas del conjunto completo en un dataset ya construido."""
    df = df.drop(columns=[c for c in config.NEW_FEATURES if c in df.columns])
    out = df.merge(load_world_bank_new(), on=["iso3", "year"], how="left")
    return out.sort_values(["iso3", "year"]).reset_index(drop=True)


def load_owid_extra() -> pd.DataFrame:
    """Series adicionales de OWID (p. ej. BCG), unidas por iso3 y año."""
    out = None
    for name, url in config.OWID_EXTRA.items():
        df = pd.read_csv(url, storage_options={"User-Agent": "ExpoTB"})
        value_col = [c for c in df.columns if c not in ("Entity", "Code", "Year")][-1]
        df = df.rename(columns={"Code": "iso3", "Year": "year", value_col: name})[["iso3", "year", name]]
        out = df if out is None else out.merge(df, on=["iso3", "year"], how="outer")
    return out


def load_income() -> pd.DataFrame:
    """Grupo de ingreso del Banco Mundial por país (LIC, LMC, UMC, HIC)."""
    import wbgapi as wb

    eco = wb.economy.DataFrame(skipAggs=True).reset_index()
    return eco.rename(columns={"id": "iso3", "incomeLevel": config.INCOME_COL})[["iso3", config.INCOME_COL]]


def build_dataset(tb_path: str | None = None) -> pd.DataFrame:
    tb = load_tb_incidence(tb_path)
    wb_df = load_world_bank()
    df = tb.merge(wb_df, on=["iso3", "year"], how="inner")
    df = df.merge(load_owid_extra(), on=["iso3", "year"], how="left")
    df = df.merge(load_income(), on="iso3", how="left")
    df = df[df["year"].between(config.YEAR_START, config.YEAR_END)]
    return add_new_indicators(df)


def main():
    parser = argparse.ArgumentParser(description="Construye data/processed/expotb.csv")
    parser.add_argument("--tb", help="CSV local con la incidencia de TB (formato OWID)")
    parser.add_argument("--solo-nuevos", action="store_true",
                        help="agrega los indicadores del conjunto completo al dataset existente sin "
                             "volver a descargar las demás columnas")
    args = parser.parse_args()
    if args.solo_nuevos:
        df = add_new_indicators(pd.read_csv(config.DATASET_PATH))
        df.to_csv(config.DATASET_PATH, index=False)
        print(f"Indicadores nuevos agregados a {config.DATASET_PATH}: {len(df)} registros")
        return
    df = build_dataset(args.tb)
    config.DATA_PROCESSED.mkdir(parents=True, exist_ok=True)
    df.to_csv(config.DATASET_PATH, index=False)
    print(f"Dataset guardado en {config.DATASET_PATH}: {len(df)} registros, {df['iso3'].nunique()} países")


if __name__ == "__main__":
    main()
