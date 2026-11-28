import type { NextConfig } from "next";

// "standalone" solo en Docker: en Windows exige enlaces simbólicos que el sistema suele bloquear.
const config: NextConfig = {
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  devIndicators: false,
};
export default config;
