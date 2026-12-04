import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
const data = {
  status: "ok",
  query: "moda masculina",
  period_days: 30,
  tags: ["menswear"],
  collected_at: "2026-12-03T12:00:00Z",
  cached: false,
  summary: { total: 2, social: 1, news: 1 },
  limitations: "Amostra pública; não são leads.",
  sources: [
    {
      name: "Mastodon #menswear",
      status: "ok",
      returned: 1,
      detail: "Amostra por hashtag.",
    },
    {
      name: "Google Notícias RSS",
      status: "ok",
      returned: 1,
      detail: "Títulos publicados no período.",
    },
  ],
  items: [
    {
      type: "social",
      source: "Mastodon",
      title: "Publicação com #menswear",
      excerpt: "Camisa masculina casual",
      url: "https://mastodon.social/@fixture/1",
      published_at: "2026-12-02T10:00:00Z",
      matched_by: "#menswear",
      likes: 3,
      shares: 0,
      replies: null,
    },
    {
      type: "news",
      source: "Jornal de teste",
      title: "Notícia de moda masculina",
      excerpt: "",
      url: "https://news.google.com/articles/fixture",
      published_at: "2026-12-01T10:00:00Z",
      matched_by: "moda masculina",
      likes: null,
      shares: null,
      replies: null,
    },
  ],
};
async function setup(page, response = data) {
  const calls = [];
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/social/search") {
      calls.push(Object.fromEntries(url.searchParams));
      await route.fulfill({
        json:
          typeof response === "function" ? response(calls.length) : response,
      });
      return;
    }
    await route.fulfill({
      json: url.pathname.endsWith("platforms")
        ? { platforms: ["Instagram"] }
        : url.pathname.endsWith("capabilities")
          ? { monitor: false, collection: false }
          : {},
    });
  });
  await page.goto("/dashboard/");
  await page
    .getByRole("button", { name: "Monitor social", exact: true })
    .click();
  return calls;
}
test("real monitor automatically queries sources, separates types and exports only filtered rows", async ({
  page,
}) => {
  const calls = await setup(page);
  await expect(page.getByText("2 resultados exibidos")).toBeVisible();
  expect(calls[0]).toEqual({
    q: "moda masculina",
    days: "30",
    tags: "modamasculina,menswear",
  });
  await expect(
    page.getByText("Camisa masculina casual", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Curtidas: 3", { exact: false })).toBeVisible();
  await page.getByLabel("Filtrar resultados").selectOption("news");
  await expect(page.getByText("1 resultados exibidos")).toBeVisible();
  await expect(
    page.getByText("Notícia de moda masculina", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Camisa masculina casual", { exact: true }),
  ).toHaveCount(0);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar monitor em CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("monitor-social.csv");
  const exported = await readFile(await file.path(), "utf8");
  expect(exported).toContain("Notícia de moda masculina");
  expect(exported).not.toContain("Camisa masculina casual");
  await expect(
    page.getByRole("link", { name: "Abrir publicação original" }),
  ).toHaveAttribute("href", "https://news.google.com/articles/fixture");
  await page.getByLabel("Tema monitorado").fill("camisetas masculinas");
  await page.getByLabel("Período da pesquisa").selectOption("7");
  await page.getByLabel("Hashtags sociais").fill("camiseta");
  await page
    .getByRole("button", { name: "Buscar dados reais", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Atualizar resultados" }),
  ).toBeEnabled();
  expect(calls.at(-1)).toEqual({
    q: "camisetas masculinas",
    days: "7",
    tags: "camiseta",
  });
  await page.getByRole("button", { name: "Atualizar resultados" }).click();
  await expect(
    page.getByRole("button", { name: "Buscar dados reais", exact: true }),
  ).toBeEnabled();
  expect(calls).toHaveLength(3);
  await page
    .getByLabel("Atualizar a cada 5 minutos enquanto esta tela estiver aberta")
    .check();
  await expect(
    page.getByLabel(
      "Atualizar a cada 5 minutos enquanto esta tela estiver aberta",
    ),
  ).toBeChecked();
});
test("empty, partial and unavailable sources are explicit rather than fictitious data", async ({
  page,
}) => {
  await setup(page, (n) =>
    n === 1
      ? {
          ...data,
          status: "partial",
          sources: [
            {
              name: "Mastodon",
              status: "error",
              returned: 0,
              http_status: 429,
              detail: "Limite temporário.",
            },
          ],
        }
      : n === 2
        ? {
            ...data,
            status: "ok",
            items: [],
            summary: { total: 0, social: 0, news: 0 },
          }
        : {
            ...data,
            status: "unavailable",
            items: [],
            summary: { total: 0, social: 0, news: 0 },
            sources: [
              {
                name: "Fonte",
                status: "error",
                returned: 0,
                detail: "Fonte indisponível.",
              },
            ],
          },
  );
  await expect(
    page.getByText("Algumas fontes falharam.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Atualizar resultados" }).click();
  await expect(
    page.getByText("Nenhum resultado nesta amostra e período.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Exportar monitor em CSV" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Atualizar resultados" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Nenhuma fonte respondeu",
  );
});
test("query validation avoids requests for blank themes and loading locks duplicate submits", async ({
  page,
}) => {
  const calls = await setup(page);
  await expect(page.getByText("2 resultados exibidos")).toBeVisible();
  await page.getByLabel("Tema monitorado").fill("  ");
  await page
    .getByRole("button", { name: "Buscar dados reais", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("2 a 120");
  expect(calls).toHaveLength(1);
  await page.getByLabel("Tema monitorado").fill("moda masculina");
  await page.getByLabel("Hashtags sociais").fill("aa,bb,cc,dd");
  await page
    .getByRole("button", { name: "Buscar dados reais", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("até 3 hashtags");
  expect(calls).toHaveLength(1);
});

test("periodic refresh uses last submitted query and stops after leaving monitor", async ({
  page,
}) => {
  await page.clock.install();
  const calls = await setup(page);
  await expect(page.getByText("2 resultados exibidos")).toBeVisible();
  await page.clock.fastForward(300001);
  await expect.poll(() => calls.length).toBe(2);
  await expect(
    page.getByRole("button", { name: "Atualizar resultados" }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Catálogo", exact: true }).click();
  await page.clock.fastForward(600001);
  expect(calls).toHaveLength(2);
});
