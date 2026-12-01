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

export const metadata: Metadata = {
  title: { default: "ExpoTB", template: "%s | ExpoTB" },
  description:
    "Aprendizaje automático para estimar la incidencia de tuberculosis.",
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
