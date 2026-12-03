// Solo para rutas del servidor: origen de la API FastAPI de ExpoTB.
export const origenApi = (
  process.env.EXPOTB_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

export const conjuntoValido = (v: string | null) =>
  v === "completo" ? "completo" : "exposoma";
