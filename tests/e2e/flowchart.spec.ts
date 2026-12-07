import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Fluxograma (FLOW-002 → FLOW-004): três matrizes na URL; tocar numa disciplina
 * marca como cursada (verde) e destaca o que liberou (azul); tocar numa trancada
 * a deixa vermelha e pinta de amarelo o que falta; teclado equivalente; detalhes
 * pelo botão "i"; lista equivalente; progresso salvo no navegador; celular com
 * as fases empilhadas.
 */
const REGION = /Grafo curricular/;
const BAR = "#fluxograma [data-feedback]";

async function open(page: Page, url = "/pt/curso#fluxograma") {
  await page.goto(url, { waitUntil: "load" });
  const region = page.getByRole("region", { name: REGION });
  await region.scrollIntoViewIfNeeded();
  return region;
}

test.describe("fluxograma", () => {
  test("tocar marca como cursada, mostra o que liberou e desfaz", async ({ page }) => {
    const region = await open(page);
    const calc1 = region.getByRole("button", { name: /^EMB5001 / });
    await expect(calc1).toHaveAttribute("aria-label", /Pode cursar/);
    await expect(region.getByRole("button", { name: /^EMB5029 / })).toHaveAttribute("aria-label", /Falta pré-requisito/);

    await calc1.click();
    await expect(calc1).toHaveAttribute("aria-pressed", "true");
    await expect(calc1).toHaveAttribute("aria-label", /Cursada/);
    await expect(page.locator(BAR)).toContainText("Liberou:");
    await expect(region.getByRole("button", { name: /^EMB5029 / })).toHaveAttribute("aria-label", /Liberada agora/);
    expect(await region.locator("svg path").count()).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Desfazer" }).click();
    await expect(calc1).toHaveAttribute("aria-pressed", "false");
  });

  test("tocar numa trancada mostra em vermelho e amarelo o que falta; marcar com pré-requisitos resolve", async ({ page }) => {
    const region = await open(page);
    const dyn = region.getByRole("button", { name: /^EMB5544 / });
    await dyn.click();
    await expect(dyn).toHaveAttribute("aria-label", /Ainda não dá/);
    await expect(region.getByRole("button", { name: /^EMB5535 / })).toHaveAttribute("aria-label", /Pré-requisito que falta/);
    await expect(region.getByRole("button", { name: /^EMB5001 / })).toHaveAttribute("aria-label", /Pré-requisito que falta/);
    await expect(page.locator(BAR)).toContainText("Ainda não dá para cursar EMB5544");

    await page.getByRole("button", { name: "Marcar com os pré-requisitos" }).click();
    await expect(dyn).toHaveAttribute("aria-pressed", "true");
    await expect(region.getByRole("button", { name: /^EMB5001 / })).toHaveAttribute("aria-pressed", "true");
  });

  test("progresso fica salvo no navegador e o botão (i) abre os detalhes", async ({ page }) => {
    const region = await open(page);
    await region.getByRole("button", { name: /^EMB5001 / }).click();
    await page.reload({ waitUntil: "load" });
    await expect(page.getByRole("region", { name: REGION }).getByRole("button", { name: /^EMB5001 / })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("button", { name: /Detalhes de EMB5535/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(/Via Permanente/);
    await expect(dialog).toContainText(/ementa oficial/i);
    await expect(dialog).toContainText("Dependentes");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("teclado: setas navegam, Enter marca, Shift+Enter detalha, Escape limpa", async ({ page }) => {
    const region = await open(page);
    const first = region.getByRole("button", { name: /^EMB5001 / });
    await first.focus();
    await page.keyboard.press("ArrowDown");
    const second = region.getByRole("button", { name: /^EMB5005 / });
    await expect(second).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Shift+Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await second.focus();
    await page.keyboard.press("Escape");
    await expect(page.locator(BAR)).toContainText("Toque numa disciplina");
  });

  test("URL abre a matriz 2012 com aviso de pré-requisitos legados e coluna de optativas", async ({ page }) => {
    await page.goto("/pt/curso?matriz=2012&disciplina=EMB5512#fluxograma", { waitUntil: "load" });
    await expect(page.getByRole("radio", { name: "Grade 2012" })).toBeChecked();
    await expect(page.getByRole("note")).toContainText("2012");
    const region = page.getByRole("region", { name: REGION });
    await expect(region.getByRole("heading", { name: "Optativas" })).toBeAttached();
    await expect(region.getByRole("button", { name: /^EMB5107 / })).toBeAttached();
  });

  test("lista equivalente marca e mostra pré-requisitos em texto", async ({ page }) => {
    await page.goto("/pt/curso?vista=lista#fluxograma", { waitUntil: "load" });
    await expect(page.getByRole("radio", { name: "Lista" })).toBeChecked();
    await expect(page.getByRole("region", { name: REGION })).toHaveCount(0);
    await expect(page.getByText("Pré-requisitos: EMB5011, EMB5012")).toBeAttached();
    const toggle = page.getByRole("button", { name: /^EMB5001 .*Pode cursar/ });
    await toggle.click();
    await expect(page.getByRole("button", { name: /^EMB5001 .*Cursada/ })).toHaveAttribute("aria-pressed", "true");
  });

  test("busca leva à disciplina; ajustar à largura reduz o zoom", async ({ page }) => {
    await open(page);
    await page.getByRole("searchbox", { name: "Buscar disciplina" }).fill("locomotivas");
    await page.getByRole("button", { name: /EMB5542/ }).first().click();
    await expect(page.getByRole("region", { name: REGION }).getByRole("button", { name: /^EMB5542 / })).toBeFocused();
    await expect(page).toHaveURL(/disciplina=EMB5542/);
    await page.getByRole("button", { name: "Ajustar à largura" }).click();
    const zoom = await page.getByRole("region", { name: REGION }).locator("> div").evaluate((el) => getComputedStyle(el).zoom);
    expect(Number(zoom)).toBeLessThan(1);
  });

  test("axe: página do curso com o fluxograma sem violações sérias/críticas", async ({ page }) => {
    const region = await open(page);
    await region.getByRole("button", { name: /^EMB5544 / }).click();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
  });
});

test.describe("celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("fases empilhadas em duas colunas, sem rolagem lateral; toque marca", async ({ page }) => {
    const region = await open(page);
    const a = await region.getByRole("button", { name: /^EMB5001 / }).boundingBox();
    const b = await region.getByRole("button", { name: /^EMB5005 / }).boundingBox();
    expect(a && b && Math.abs(a.y - b.y) < 4).toBe(true); // lado a lado
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await region.getByRole("button", { name: /^EMB5001 / }).tap();
    await expect(region.getByRole("button", { name: /^EMB5001 / })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(BAR)).toBeInViewport();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("cores e linhas continuam visíveis", async ({ page }) => {
    const region = await open(page);
    await region.getByRole("button", { name: /^EMB5544 / }).click();
    await expect(region.getByRole("button", { name: /^EMB5544 / })).toHaveCSS("opacity", "1");
    expect(await region.locator("svg path").count()).toBeGreaterThan(3);
  });
});
