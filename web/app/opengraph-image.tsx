import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Imagen de vista previa al compartir el enlace (WhatsApp, redes, correo).
// Se genera al compilar con la foto de la portada.
export const alt =
  "ExpoTB: aire, hogar y ciudad, el entorno detrás de la tuberculosis";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const photo = await readFile(join(process.cwd(), "public/img/portada.jpg"));
  const src = `data:image/jpeg;base64,${photo.toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#fbf3e6",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        width={560}
        height={630}
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          width: 560,
          height: 630,
          objectFit: "cover",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 640,
          width: 140,
          height: 630,
          display: "flex",
          backgroundImage:
            "linear-gradient(90deg, rgba(251,243,230,1), rgba(251,243,230,0))",
        }}
      />
      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 56px 0 72px",
          width: 680,
          height: "100%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 34,
            fontWeight: 700,
            color: "#2b2520",
          }}
        >
          <svg width="48" height="48" viewBox="0 0 64 64">
            <g fill="none" stroke="#d9732f" strokeWidth="3.6">
              <circle cx="32" cy="32" r="21" />
              <ellipse cx="32" cy="32" rx="9.5" ry="21" />
              <path d="M11 32h42M32 11v42" />
            </g>
          </svg>
          ExpoTB
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 30,
            fontSize: 60,
            lineHeight: 1.05,
            fontWeight: 700,
            color: "#2b2520",
            letterSpacing: -1.5,
          }}
        >
          <span>Aire, hogar y ciudad:</span>
          <span style={{ color: "#d9732f" }}>el entorno detrás</span>
          <span>de la tuberculosis.</span>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 30,
            fontSize: 27,
            lineHeight: 1.35,
            color: "#5f564c",
          }}
        >
          Incidencia estimada en 192 países a partir de 21 indicadores del
          exposoma y del contexto sanitario.
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 10,
          display: "flex",
        }}
      >
        <div style={{ flex: 1, background: "#7a8a99" }} />
        <div style={{ flex: 1, background: "#d9732f" }} />
        <div style={{ flex: 1, background: "#d9a441" }} />
        <div style={{ flex: 1, background: "#4f8a63" }} />
      </div>
    </div>,
    size,
  );
}
