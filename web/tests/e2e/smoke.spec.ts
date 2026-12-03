import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  {
    path: "/",
    heading: "Aire, hogar y ciudad: el entorno detrás de la tuberculosis.",
    ready: "¿Qué tan confiable es la estimación?",
  },
  {
    path: "/explorador?pais=PER&anio=2019",
    heading: "Explorador del exposoma",
    ready: "Ficha del país",
  },
  {
    path: "/prediccion?pais=PER&anio=2019",
    heading: "Predicción y escenarios",
    ready: "Estimación por modelo",
  },
  {
    path: "/comparacion",
    heading: "Comparación de modelos",
    ready: "Visión general",
  },
  {
    path: "/explicabilidad",
    heading: "Explicabilidad (SHAP)",
    ready: "Por indicador",
  },
  {
    path: "/exposoma",
    heading: "El entorno que nos acompaña",
    ready: "Aire exterior",
  },
];
for (const { path, heading, ready } of pages) {
  test(`${heading} responde con datos accesibles`, async ({
    page,
    request,
  }) => {
    const health = await request.get("http://127.0.0.1:8000/health");
    expect(health.ok()).toBeTruthy();
    expect((await health.json()).modelos_cargados).toContain("ensamble");
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: heading, exact: true, level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByText("API conectada", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: ready, exact: true }),
    ).toBeVisible({ timeout: 30_000 });
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      result.violations.filter((item) =>
        ["serious", "critical"].includes(item.impact ?? ""),
      ),
    ).toEqual([]);
    const viewport = await page.evaluate(() => ({
      body: document.documentElement.scrollWidth,
      view: innerWidth,
    }));
    expect(viewport.body).toBeLessThanOrEqual(viewport.view + 1);
  });
}

test("precarga, modifica, compara, descarga y explica un escenario", async ({
  page,
}) => {
  await page.goto("/prediccion?pais=PER&anio=2019");
  // El texto aparece en el medidor y en la lente de personas: basta el primero.
  await expect(
    page.getByText(/Rango plausible \(80\s?%\)/).first(),
  ).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole("button", { name: "Fijar como referencia" }).click();
  // En móvil los deslizadores de cada dimensión empiezan plegados.
  const fold = page.getByRole("button", { name: /^Externa/ });
  if (await fold.isVisible()) await fold.click();
  const slider = page.getByRole("slider", { name: "PM2.5 (µg/m³)" });
  await slider.focus();
  await slider.press("End");
  await expect(page).toHaveURL(/escenario=/);
  await expect(
    page.getByRole("heading", { name: "Referencia frente a escenario actual" }),
  ).toBeVisible();
  await page.getByText("Ver tabla", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar tabla (CSV)" }).click();
  expect((await download).suggestedFilename()).toBe("expotb_estimaciones.csv");
  await page
    .getByRole("link", { name: "Ver por qué el modelo estima esto (SHAP)" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Contribución por dimensión" }),
  ).toBeVisible();
});

test("explorador conserva país, año y pestaña en el enlace", async ({
  page,
}) => {
  await page.goto("/explorador?pais=PER&anio=2019");
  await page.getByRole("tab", { name: "Evolución" }).click();
  await expect(page).toHaveURL(/pestana=evolucion/);
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "País principal" }),
  ).toHaveValue("PER");
  await page.getByRole("tab", { name: "Datos" }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar datos (CSV)" }).click();
  expect((await file).suggestedFilename()).toBe("expotb_dataset.csv");
});

test("evolución añade y quita países para comparar", async ({ page }) => {
  await page.goto("/explorador?pais=PER&pestana=evolucion");
  const chips = page.getByRole("list", { name: "Países en el gráfico" });
  await expect(chips.getByRole("listitem")).toHaveCount(3);
  await page
    .getByRole("combobox", { name: "Comparar con" })
    .selectOption("BRA");
  await expect(chips).toContainText("Brasil");
  await page.getByRole("button", { name: "Quitar India" }).click();
  await expect(chips).not.toContainText("India");
  await expect(chips.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Quitar Perú" })).toHaveCount(
    0,
  );
});

test("las metas rápidas cambian el escenario y fijan una referencia", async ({
  page,
}) => {
  await page.goto("/prediccion?pais=PER&anio=2019");
  await expect(
    page.getByRole("heading", { name: "Estimación por modelo" }),
  ).toBeVisible({
    timeout: 30_000,
  });
  const preset = page.getByRole("button", { name: /Cocina limpia para todos/ });
  await preset.click();
  await expect(preset).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Quitar referencia" }),
  ).toBeVisible({ timeout: 30_000 });
});

test("el selector de modelo cambia la estimación y se recuerda entre páginas", async ({
  page,
}) => {
  await page.goto("/prediccion?pais=PER&anio=2019");
  const picker = page.getByRole("group", { name: "Modelo" });
  const exposoma = picker.getByRole("button", { name: /^Exposoma/ });
  const completo = picker.getByRole("button", { name: /^Completo/ });
  await expect(exposoma).toHaveAttribute("aria-pressed", "true");
  // Grupo de deslizadores de la dimensión (en móvil su título va en un botón).
  const sanitario = page.locator("fieldset.scenario-dimension", {
    hasText: "Contexto sanitario",
  });
  await expect(sanitario).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Estimación por modelo" }),
  ).toBeVisible({ timeout: 30_000 });
  const before = await page
    .getByRole("heading", { name: "Incidencia estimada" })
    .locator("..")
    .innerText();
  await completo.click();
  await expect(completo).toHaveAttribute("aria-pressed", "true");
  await expect(sanitario).toHaveCount(1);
  await expect
    .poll(
      async () =>
        page
          .getByRole("heading", { name: "Incidencia estimada" })
          .locator("..")
          .innerText(),
      { timeout: 30_000 },
    )
    .not.toBe(before);
  await page.goto("/comparacion");
  await expect(
    page
      .getByRole("group", { name: "Modelo" })
      .getByRole("button", { name: /^Completo/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { name: "Los dos modelos servidos" }),
  ).toBeVisible({ timeout: 30_000 });
});

test("los términos técnicos muestran su definición", async ({ page }) => {
  await page.goto("/explicabilidad");
  await page.getByRole("button", { name: "SHAP" }).first().focus();
  await expect(page.getByRole("tooltip")).toContainText("Método que reparte");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("recorre cada pestaña contra la API real y verifica axe", async ({
  page,
}) => {
  const routes = [
    ["/explorador", ["Mapa y ranking", "Evolución", "Datos"]],
    [
      "/comparacion",
      [
        "Visión general",
        "Aleatorio",
        "Por país",
        "Temporal",
        "Líneas base y errores",
      ],
    ],
  ] as const;
  const check = async (label: string) => {
    const tab = page.getByRole("tab", { name: label, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    const panel = page.getByRole("tabpanel");
    await expect(panel.locator(".skeleton")).toHaveCount(0);
    await expect(
      page.getByRole("alert").filter({ hasText: /API|formato|error/i }),
    ).toHaveCount(0);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      result.violations.filter((item) =>
        ["serious", "critical"].includes(item.impact ?? ""),
      ),
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(1);
  };
  for (const [route, tabs] of routes) {
    await page.goto(route);
    for (const label of tabs) await check(label);
  }
  await page.goto("/prediccion?pais=PER&anio=2019");
  await page
    .getByRole("link", { name: "Ver por qué el modelo estima esto (SHAP)" })
    .click();
  await check("Importancia global");
  await check("Escenario actual");
  await expect(
    page.getByRole("heading", { name: "Contribución por dimensión" }),
  ).toBeVisible();
});

test("menú, pestañas y controles responden al teclado", async ({ page }) => {
  await page.goto("/comparacion");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Saltar al contenido" }),
  ).toBeFocused();
  const first = page.getByRole("tab", { name: "Visión general", exact: true });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Aleatorio", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("tab", { name: "Aleatorio", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
});

test("el menú del encabezado lleva a cada módulo", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menú", exact: true });
  const mobile = await menu.isVisible();
  if (mobile) await menu.click();
  else await page.getByRole("button", { name: "Modelos" }).hover();
  const target = mobile
    ? page.getByRole("navigation", { name: "Menú principal" })
    : page.getByRole("navigation", { name: "Principal" });
  await target.getByRole("link", { name: /Comparación/ }).click();
  await expect(page).toHaveURL(/\/comparacion$/);
  await expect(
    page.getByRole("heading", { name: "Comparación de modelos", level: 1 }),
  ).toBeVisible();
  if (mobile) {
    await menu.click();
    await expect(
      page.getByRole("button", { name: "Cerrar menú" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeVisible();
  }
});

test("al pasar de Análisis a Modelos se cierra el panel anterior", async ({
  page,
}) => {
  await page.goto("/");
  test.skip(
    await page.getByRole("button", { name: "Menú", exact: true }).isVisible(),
    "El menú ampliado es solo de escritorio",
  );
  const nav = page.getByRole("navigation", { name: "Principal" });
  await nav.getByRole("button", { name: "Análisis" }).click();
  await expect(nav.getByRole("link", { name: /Explorador/ })).toBeVisible();
  await nav.getByRole("button", { name: "Modelos" }).hover();
  await expect(nav.getByRole("link", { name: /Explorador/ })).toBeHidden();
  await expect(nav.getByRole("link", { name: /Comparación/ })).toBeVisible();
});

test("los países se muestran en español y la portada explica qué es", async ({
  page,
}) => {
  await page.goto("/prediccion?pais=PER&anio=2019");
  const country = page.getByRole("combobox", { name: "País", exact: true });
  await expect(country.locator("option", { hasText: "Perú" })).toHaveCount(1, {
    timeout: 30_000,
  });
  await expect(country.locator("option", { hasText: "Peru" })).toHaveCount(0);
  await expect(page.getByText("En palabras simples:")).toBeVisible({
    timeout: 30_000,
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Qué no es" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Para quién" })).toBeVisible();
});
