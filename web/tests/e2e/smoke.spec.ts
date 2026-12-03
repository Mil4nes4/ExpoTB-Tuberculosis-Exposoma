import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Cada página carga datos reales de la API (a través de las rutas /api del propio sitio),
// no deja la pantalla vacía y no tiene desplazamiento de página.
const paginas = [
  { path: "/", titulo: "Cada respiración guarda un país", listo: /registros país-año/ },
  { path: "/exposoma", titulo: "Exposoma", listo: /de la importancia|Hogar/ },
  { path: "/explorador", titulo: "Explorador", listo: /Variable del color/ },
  { path: "/prediccion", titulo: "Predicción y escenarios", listo: /Qué estima cada modelo/ },
  { path: "/comparacion", titulo: "Modelos", listo: /Aprender un país/ },
  { path: "/explicabilidad", titulo: "Explicabilidad", listo: /Los tres que más pesan/ },
  { path: "/asistente", titulo: "Asistente", listo: /Pregúntame por la incidencia/ },
];

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, "La interfaz de pantalla completa está pensada para escritorio");
});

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

test("el selector de modelo se recuerda entre páginas", async ({ page }) => {
  await page.goto("/prediccion");
  await expect(page.getByText(/Qué estima cada modelo/)).toBeVisible({ timeout: 90_000 });
  const completo = page.getByRole("tab", { name: /Completo/ });
  await completo.click();
  await expect(completo).toHaveAttribute("aria-selected", "true");
  await page.getByRole("link", { name: "Modelos" }).click();
  await expect(page.getByRole("tab", { name: /Completo/ })).toHaveAttribute("aria-selected", "true");
});

test("las pestañas responden al teclado", async ({ page }) => {
  await page.goto("/comparacion");
  const primera = page.getByRole("tab", { name: "Partición aleatoria" });
  await primera.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Países no vistos" })).toHaveAttribute("aria-selected", "true");
});
