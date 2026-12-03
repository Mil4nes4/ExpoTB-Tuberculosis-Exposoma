import { ImageResponse } from "next/og";

// Imagen de vista previa al compartir el enlace (se genera al compilar).
export const alt = "ExpoTB: el entorno detrás de la tuberculosis";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  // puntos que sugieren los pulmones de la portada
  const puntos: { x: number; y: number; c: string }[] = [];
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const lado = i % 2 ? 1 : -1, a = r() * Math.PI * 2, rr = Math.sqrt(r());
    puntos.push({ x: 930 + lado * 95 + Math.cos(a) * 80 * rr, y: 330 + Math.sin(a) * 170 * rr, c: r() < 0.08 ? "#e08a4a" : "#b4bbc0" });
  }
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0b0d0f", color: "#eae6dd" }}>
      {puntos.map((p, i) => (
        <div key={i} style={{ position: "absolute", left: p.x, top: p.y, width: 3, height: 3, background: p.c, opacity: 0.8 }} />
      ))}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 72px", width: 720 }}>
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 8, fontWeight: 500 }}>EXPO<span style={{ color: "#e08a4a" }}>TB</span></div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 30, fontSize: 64, lineHeight: 1.05, fontWeight: 300, letterSpacing: -1.5 }}>
          <span>Cada respiración</span>
          <span>guarda un país</span>
        </div>
        <div style={{ display: "flex", marginTop: 30, fontSize: 26, lineHeight: 1.4, color: "#a9b0b4" }}>
          Incidencia de tuberculosis estimada a partir de 16 indicadores del exposoma, 2000–2019.
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 8, display: "flex" }}>
        <div style={{ flex: 1, background: "#97a8b8" }} />
        <div style={{ flex: 1, background: "#e0823f" }} />
        <div style={{ flex: 1, background: "#e2b24f" }} />
        <div style={{ flex: 1, background: "#6fb185" }} />
      </div>
    </div>,
    size,
  );
}
