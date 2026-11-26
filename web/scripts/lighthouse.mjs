import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
const cli = resolve("node_modules/lighthouse/cli/index.js");
const directory = resolve(".lighthouse");
mkdirSync(directory, { recursive: true });
const base = "http://localhost:3000";
const pages = [
  ["inicio", "/"],
  ["explorador", "/explorador?pais=PER&anio=2019"],
  ["prediccion", "/prediccion?pais=PER&anio=2019"],
  ["comparacion", "/comparacion"],
  ["explicabilidad", "/explicabilidad"],
];
for (const [name, route] of pages) {
  const output = resolve(directory, name + ".json");
  const result = spawnSync(
    process.execPath,
    [
      cli,
      base + route,
      "--quiet",
      "--only-categories=performance,accessibility",
      "--output=json",
      "--output-path=" + output,
      "--chrome-flags=--headless",
    ],
    { stdio: "inherit" },
  );
  if (result.status !== 0) {
    process.exitCode = 1;
    continue;
  }
  const { categories } = JSON.parse(readFileSync(output, "utf8"));
  const performance = Math.round(categories.performance.score * 100);
  const accessibility = Math.round(categories.accessibility.score * 100);
  console.log(
    `${name}  rendimiento ${performance}  accesibilidad ${accessibility}`,
  );
  if (performance < 90 || accessibility < 90) process.exitCode = 1;
}
