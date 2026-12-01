import type { Metadata } from "next";
import localFont from "next/font/local";
import { Shell } from "@/components/shell";
import "./globals.css";
import "./tema.css";
import "./ilustraciones.css";
import "./pulido.css";

const body = localFont({
  src: [
    { path: "./fonts/atkinson-400.woff2", weight: "400" },
    { path: "./fonts/atkinson-700.woff2", weight: "700" },
  ],
  variable: "--font-atkinson",
  display: "swap",
  fallback: ["Arial"],
});
const title = localFont({
  src: "./fonts/newsreader.woff2",
  weight: "200 800",
  variable: "--font-newsreader",
  display: "swap",
  fallback: ["Georgia"],
});

const description =
  "Aprendizaje automático para estimar la incidencia de tuberculosis a partir del exposoma: aire, hogar, condiciones sociales y salud.";
export const metadata: Metadata = {
  // URL pública para que la imagen de vista previa tenga dirección absoluta.
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      "https://expo-tb-tuberculosis-exposoma.vercel.app",
  ),
  title: { default: "ExpoTB", template: "%s | ExpoTB" },
  description,
  openGraph: {
    type: "website",
    locale: "es_PE",
    siteName: "ExpoTB",
    title: "ExpoTB: el entorno detrás de la tuberculosis",
    description,
  },
  twitter: { card: "summary_large_image" },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={body.variable + " " + title.variable}>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
