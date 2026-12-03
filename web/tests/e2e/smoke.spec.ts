import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { expect, test, type Download, type Page } from "@playwright/test";

// Cada página carga datos reales de la API (a través de las rutas /api del propio sitio),
// no deja la pantalla vacía y no tiene desplazamiento de página. Corre en escritorio y en celular.
const paginas = [
  { path: "/", titulo: "Cada respiración guarda un país", listo: /registros país-año/ },
  { path: "/exposoma", titulo: "Exposoma", listo: /de la importancia|Hogar/ },
  { path: "/explorador", titulo: "Explorador", listo: /Variable del color/ },
  { path: "/prediccion", titulo: "Predicción y escenarios", listo: /Qué pasa si/ },
  { path: "/comparacion", titulo: "Modelos", listo: /Aprender un país/ },
  { path: "/explicabilidad", titulo: "Explicabilidad", listo: /Los tres que más pesan/ },
  { path: "/asistente", titulo: "Asistente", listo: /Pregúntame por la incidencia/ },
];

/** En celular las secciones y el selector de modelo están en el menú de la cabecera. */
async function abrirMenu(page: Page, isMobile: boolean) {
  if (!isMobile) return;
  const boton = page.getByRole("button", { name: "Secciones" });
  if ((await boton.getAttribute("aria-expanded")) !== "true") await boton.click();
}

/** Filas del CSV descargado (sin el BOM), comprobando que empieza con él. */
async function leerCsv(d: Download) {
  const texto = await readFile(await d.path(), "utf8");
  expect(texto.charCodeAt(0)).toBe(0xfeff);
  return texto.slice(1).trim().split(/\r?\n/);
}

for (const { path, titulo, listo } of paginas) {
  test(`${titulo}: carga sin errores y sin desplazamiento`, async ({ page }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await page.goto(path);
    await expect(page.getByRole("heading", { name: titulo, level: 1 })).toBeAttached();
    await expect(page.getByText(listo).first()).toBeVisible({ timeout: 90_000 });
    const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(res.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
    const medida = await page.evaluate(() => ({
      alto: document.documentElement.scrollHeight - innerHeight,
      ancho: document.documentElement.scrollWidth - innerWidth,
    }));
    expect(medida.alto).toBeLessThanOrEqual(1);
    expect(medida.ancho).toBeLessThanOrEqual(1);
    expect(errores).toEqual([]);
  });
}

test("el explorador recuerda la vista en el enlace y solo él carga el globo", async ({ page }) => {
  await page.goto("/");
  expect(await page.evaluate(() => "__globo" in window)).toBe(false);
  await page.goto("/explorador");
  await expect(page.getByText(/Variable del color/)).toBeVisible({ timeout: 90_000 });
  await page.getByRole("tab", { name: "Ranking" }).click();
  await expect(page).toHaveURL(/vista=ranking/);
  await page.reload();
  await expect(page.getByRole("tab", { name: "Ranking" })).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => page.evaluate(() => "__globo" in window), { timeout: 90_000 }).toBe(true);
});

test("el selector de modelo se recuerda entre páginas", async ({ page, isMobile }) => {
  await page.goto("/prediccion");
  await expect(page.getByText(/Qué pasa si/)).toBeVisible({ timeout: 90_000 });
  await abrirMenu(page, isMobile);
  const completo = page.getByRole("tab", { name: /Completo/ });
  await completo.click();
  await expect(completo).toHaveAttribute("aria-selected", "true");
  await abrirMenu(page, isMobile);
  await page.getByRole("link", { name: "Modelos" }).click();
  await expect(page).toHaveURL(/comparacion/);
  await abrirMenu(page, isMobile);
  await expect(page.getByRole("tab", { name: /Completo/ })).toHaveAttribute("aria-selected", "true");
});

test("las pestañas responden al teclado", async ({ page }) => {
  await page.goto("/comparacion");
  const primera = page.getByRole("tab", { name: "Partición aleatoria" });
  await primera.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Países no vistos" })).toHaveAttribute("aria-selected", "true");
});

test("el ranking se descarga en CSV para Excel en español", async ({ page }) => {
  await page.goto("/explorador?vista=ranking");
  const boton = page.getByRole("button", { name: "Descargar CSV" });
  await expect(boton).toBeVisible({ timeout: 90_000 });
  const [d] = await Promise.all([page.waitForEvent("download"), boton.click()]);
  expect(d.suggestedFilename()).toMatch(/^expotb_ranking_incidencia_\d{4}\.csv$/);
  const filas = await leerCsv(d);
  expect(filas[0]).toMatch(/^Puesto;País;ISO3;Grupo de ingreso;.+ · \d{4}$/);
  expect(filas.length).toBeGreaterThan(100);
  const primera = filas[1]!.split(";");
  expect(primera).toHaveLength(5);
  expect(primera[0]).toBe("1");
  expect(primera[4]).toMatch(/^\d+(,\d+)?$/); // coma decimal, sin separador de miles
});

test("las métricas de los modelos se descargan en CSV", async ({ page, isMobile }) => {
  await page.goto("/comparacion");
  if (isMobile) await page.getByRole("tab", { name: "Detalle" }).click();
  const boton = page.getByRole("button", { name: "Descargar CSV" });
  await expect(boton).toBeVisible({ timeout: 90_000 });
  const [d] = await Promise.all([page.waitForEvent("download"), boton.click()]);
  expect(d.suggestedFilename()).toMatch(/^expotb_metricas_.+_aleatorio\.csv$/);
  const filas = await leerCsv(d);
  expect(filas[0]).toBe("Modelo;Tipo;Prueba;R²;MAE;RMSE;R² log;RMSLE");
  expect(filas.length).toBeGreaterThanOrEqual(8);
  expect(filas.every((f, i) => i === 0 || f.split(";")[2] === "Partición aleatoria")).toBe(true);
});
