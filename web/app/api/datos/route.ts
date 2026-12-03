// Dataset de la API (/dataset) en forma compacta por país: series 2000–2019 de la incidencia
// y de los 21 indicadores, con nombre en español, región y grupo de ingreso.
import { extraNames } from "@/lib/country-names";
import { TODAS } from "@/lib/meta";
import { origenApi } from "@/lib/servidor";
import mundo from "@/public/world-countries.json";

export const maxDuration = 60;

type Fila = Record<string, unknown> & { iso3: string; country: string; year: number; income: string | null; incidence: number | null };
const MUNDO = mundo as Record<string, { name: string; region?: string }>;
const red = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null);

export async function GET() {
  let filas: Fila[];
  try {
    const r = await fetch(`${origenApi}/dataset`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(55_000),
    });
    if (!r.ok) return Response.json({ detail: "La API no entregó el dataset." }, { status: r.status });
    filas = (await r.json()) as Fila[];
  } catch {
    return Response.json({ detail: "La API de ExpoTB no respondió a tiempo." }, { status: 504 });
  }
  const anios = [...new Set(filas.map((f) => f.year))].sort((a, b) => a - b);
  const pos = new Map(anios.map((a, i) => [a, i]));
  const paises = new Map<string, { i: string; n: string; r: string | null; g: string | null; s: (number | null)[]; a: Record<string, (number | null)[]> }>();
  for (const f of filas) {
    let p = paises.get(f.iso3);
    if (!p) {
      p = {
        i: f.iso3,
        n: MUNDO[f.iso3]?.name ?? extraNames[f.iso3] ?? f.country,
        r: MUNDO[f.iso3]?.region ?? null,
        g: null,
        s: anios.map(() => null),
        a: Object.fromEntries(TODAS.map((k) => [k, anios.map(() => null)])),
      };
      paises.set(f.iso3, p);
    }
    const j = pos.get(f.year)!;
    if (f.income) p.g = f.income;
    p.s[j] = red(f.incidence);
    for (const k of TODAS) p.a[k]![j] = red(f[k]);
  }
  return Response.json(
    { anios, paises: [...paises.values()] },
    { headers: { "cache-control": "public, max-age=3600, s-maxage=86400" } },
  );
}
