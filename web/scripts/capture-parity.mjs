import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const kind = process.argv[2];
if (!["streamlit", "web"].includes(kind))
  throw new Error("Indica streamlit o web.");
const reference = kind === "streamlit";
const output = resolve(
  process.argv[3] ??
    "../../figuras/" + (reference ? "referencia_streamlit" : "paridad_web"),
);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  reducedMotion: "reduce",
  ignoreHTTPSErrors: true,
});
const origin = reference ? "http://localhost:8501" : "http://localhost:3000";
const cases = [
  ["inicio", "Inicio", "/"],
  [
    "explorador-mapa",
    "Explorador del exposoma",
    "/explorador",
    "Mapa y ranking",
  ],
  ["explorador-evolucion", null, null, "Evolución"],
  ["explorador-datos", null, null, "Datos"],
  ["prediccion", "Predicción y escenarios", "/prediccion?pais=PER&anio=2019"],
  [
    "comparacion-general",
    "Comparación de modelos",
    "/comparacion",
    "Visión general",
  ],
  ["comparacion-aleatorio", null, null, "Aleatorio"],
  ["comparacion-pais", null, null, "Por país"],
  ["comparacion-temporal", null, null, "Temporal"],
  ["comparacion-errores", null, null, "Líneas base y errores"],
  [
    "shap-global",
    "Explicabilidad (SHAP)",
    "/explicabilidad",
    "Importancia global",
  ],
  ["shap-escenario", null, null, "Escenario actual"],
];
let scenario = null;
try {
  await page.goto(origin);
  for (const [id, link, path, tab] of cases) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    if (link && reference && id !== "inicio")
      await page
        .getByTestId("stSidebarNav")
        .getByText(link, { exact: true })
        .click();
    if (path && !reference) {
      if (id === "shap-global" && scenario)
        await page.goto(
          origin +
            path +
            "?pais=PER&anio=2019&escenario=" +
            encodeURIComponent(JSON.stringify(scenario)),
        );
      else await page.goto(origin + path);
    }
    await page.getByRole("heading", { level: 1 }).waitFor({ timeout: 30000 });
    if (id === "prediccion" && reference) {
      const list = page.getByTestId("stSidebar").getByRole("combobox").first();
      await list.fill("Peru");
      await page.getByRole("option", { name: "Peru", exact: true }).click();
      await page
        .getByText("Incidencia real (Peru, 2019)", { exact: true })
        .waitFor();
    }
    if (id === "prediccion" && !reference) {
      await page
        .getByText("Incidencia real (Peru, 2019)", { exact: true })
        .waitFor();
      scenario = Object.fromEntries(
        await page
          .locator("[role=slider][aria-labelledby]")
          .evaluateAll((sliders) =>
            sliders.map((slider) => [
              slider.getAttribute("aria-labelledby"),
              Number(slider.getAttribute("aria-valuenow")),
            ]),
          ),
      );
    }
    if (tab)
      await page.getByRole("tab", { name: tab, exact: !reference }).click();
    if (
      process.env.EXPOTB_CAPTURE_CASE &&
      process.env.EXPOTB_CAPTURE_CASE !== id
    )
      continue;
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForTimeout(
      id === "prediccion" || id.startsWith("shap") ? 1800 : 1050,
    );
    await page.evaluate(() => {
      document.activeElement?.blur();
      window.scrollTo(0, 0);
      document.querySelector('[data-testid="stMain"]')?.scrollTo(0, 0);
    });
    const height = await page.evaluate(
      (reference) =>
        reference
          ? document.querySelector('[data-testid="stMain"]').scrollHeight
          : document.documentElement.scrollHeight,
      reference,
    );
    await page.setViewportSize({ width: 1440, height: Math.max(height, 1000) });
    await page.waitForTimeout(1800);
    await page.screenshot({
      path: resolve(output, id + (reference ? "" : "-web") + ".png"),
      fullPage: true,
      animations: "disabled",
    });
    console.log(id);
  }
} finally {
  await browser.close();
}
