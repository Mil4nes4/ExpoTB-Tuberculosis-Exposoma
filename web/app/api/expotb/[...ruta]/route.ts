// Puente de mismo origen hacia la API FastAPI. El navegador no depende de CORS y las
// consultas de solo lectura (métricas, SHAP global, robustez) quedan en la caché del servidor.
import { conjuntoValido, origenApi } from "@/lib/servidor";

export const maxDuration = 60;

const LECTURA = new Set(["health", "conjuntos", "models", "metrics", "explain/global", "robustez"]);
const CALCULO = new Set(["predict", "predict/intervalo", "explain"]);

type Ctx = { params: Promise<{ ruta: string[] }> };

async function reenviar(url: string, init: RequestInit & { next?: { revalidate: number } }) {
  try {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(55_000) });
    const cuerpo = await r.text();
    return new Response(cuerpo, {
      status: r.status,
      headers: {
        "content-type": r.headers.get("content-type") ?? "application/json",
        "cache-control": r.ok && init.method !== "POST" ? "public, max-age=300, s-maxage=3600" : "no-store",
      },
    });
  } catch {
    return Response.json({ detail: "La API de ExpoTB no respondió a tiempo." }, { status: 504 });
  }
}

export async function GET(req: Request, { params }: Ctx) {
  const ruta = (await params).ruta.join("/");
  if (!LECTURA.has(ruta)) return Response.json({ detail: "Ruta no disponible." }, { status: 404 });
  const conjunto = conjuntoValido(new URL(req.url).searchParams.get("conjunto"));
  const q = ruta === "health" || ruta === "conjuntos" ? "" : `?conjunto=${conjunto}`;
  return reenviar(`${origenApi}/${ruta}${q}`, {
    method: "GET",
    next: { revalidate: ruta === "health" ? 0 : 3600 },
  });
}

export async function POST(req: Request, { params }: Ctx) {
  const ruta = (await params).ruta.join("/");
  if (!CALCULO.has(ruta)) return Response.json({ detail: "Ruta no disponible." }, { status: 404 });
  const conjunto = conjuntoValido(new URL(req.url).searchParams.get("conjunto"));
  const cuerpo = await req.text();
  if (cuerpo.length > 4000) return Response.json({ detail: "Solicitud demasiado grande." }, { status: 413 });
  return reenviar(`${origenApi}/${ruta}?conjunto=${conjunto}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: cuerpo,
    cache: "no-store",
  });
}
