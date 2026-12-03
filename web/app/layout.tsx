import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import { Cabecera } from "@/components/cabecera";
import { Lienzo } from "@/components/motor/lienzo";
import "./estilo.css";

const sans = Manrope({ subsets: ["latin"], weight: ["200", "300", "400", "500", "600"], variable: "--font-manrope", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

const description =
  "Aprendizaje automático para estimar la incidencia de tuberculosis a partir del exposoma: aire, hogar, condiciones sociales y salud.";
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://expo-tb-tuberculosis-exposoma.vercel.app"),
  title: { default: "ExpoTB · Tuberculosis y exposoma", template: "%s · ExpoTB" },
  description,
  openGraph: { type: "website", locale: "es_PE", siteName: "ExpoTB", title: "ExpoTB: el entorno detrás de la tuberculosis", description },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#0b0d0f", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <Lienzo />
        <Cabecera />
        <main id="contenido">{children}</main>
        <div className="pie">Datos 2000–2019 · OMS y Banco Mundial · no es una herramienta clínica</div>
      </body>
    </html>
  );
}
