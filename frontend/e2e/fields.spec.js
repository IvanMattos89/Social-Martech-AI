import { test, expect } from "@playwright/test";
const company = "11111111-1111-4111-8111-111111111111";
const second = "99999999-9999-4999-8999-999999999999";

test("guide, quick actions and global module search navigate without pretending to call Gemini", async ({
  page,
}) => {
  await offline(page);
  await expect(
    page.getByRole("button", { name: "Enviar pergunta ao guia" }),
  ).toBeDisabled();
  await page
    .getByLabel("Pergunta ao guia do painel")
    .fill("Como cadastrar produto?");
  await page.getByRole("button", { name: "Enviar pergunta ao guia" }).click();
  await expect(
    page.getByText("Cadastre nome, descrição, preço e estoque.", {
      exact: false,
    }),
  ).toBeVisible();
  await page
    .locator(".assistant-message")
    .getByRole("button", { name: "Abrir Catálogo" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Catálogo", exact: true, level: 1 }),
  ).toBeVisible();
  for (const [button, heading] of [
    ["Ver relatórios", "Business Intelligence"],
    ["Pesquisar mercado", "Pesquisa de mercado"],
    ["Ver catálogo", "Catálogo"],
    ["Analisar necessidade", "Recomendações"],
  ]) {
    await page.getByRole("button", { name: button, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: heading, exact: true, level: 1 }),
    ).toBeVisible();
  }
  await page.getByLabel("Buscar módulo do painel").fill("CRM");
  await page
    .getByRole("button", { name: "Buscar módulo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "CRM", exact: true, level: 1 }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Abrir visão geral" }).click();
  await expect(
    page.getByRole("heading", { name: "Pipeline comercial" }),
  ).toBeVisible();
});

test("desktop and mobile layout keep content inside the viewport", async ({
  page,
}) => {
  await offline(page);
  for (const width of [390, 800, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await expect(
      page.getByRole("heading", { name: "Pipeline comercial" }),
    ).toBeVisible();
    await nav(page, "Catálogo");
    await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await nav(page, "Visão geral");
  }
});

async function offline(page) {
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (route.request().method() !== "GET")
      throw Error("Demo attempted real API: " + path);
    await route.fulfill({
      json: path.endsWith("platforms")
        ? { platforms: ["Instagram", "Snapchat"] }
        : path.endsWith("capabilities")
          ? {
              gemini: false,
              database: false,
              writer: false,
              monitor: false,
              collection: false,
            }
          : {},
    });
  });
  await page.goto("/dashboard/");
}
async function nav(page, name) {
  await page.getByRole("button", { name, exact: true }).click();
}
async function demoConsent(page) {
  await nav(page, "Autorizações");
  await page.getByPlaceholder("Referência pseudônima").fill("Pessoa fictícia");
  await page.getByPlaceholder("Referência da evidência").fill("Teste fictício");
  await page.getByLabel("Maioridade confirmada").check();
  await page.getByLabel("Autorização comercial").check();
  await page
    .getByRole("button", { name: "Registrar autorização fictícia" })
    .click();
}
async function connected(page) {
  const calls = [];
  const state = {
    sm_companies: [
      { id: company, name: "Empresa A" },
      { id: second, name: "Empresa B" },
    ],
    sm_products: [],
    sm_consents: [],
    sm_leads: [],
    sm_recommendations: [],
    sm_reviews: [],
    sm_finance_daily: [],
  };
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    calls.push(path);
    let data = {};
    if (path.endsWith("platforms")) data = { platforms: ["Instagram"] };
    if (path.endsWith("capabilities"))
      data = {
        gemini: true,
        database: true,
        writer: true,
        monitor: true,
        collection: true,
      };
    if (path.endsWith("check"))
      data = { status: "ok", detail: "API de teste respondeu" };
    if (path.endsWith("aggregate"))
      data = {
        status: "ok",
        detail: "Coleta de teste concluída",
        topics: { Moda: 2 },
      };
    if (path.endsWith("bi"))
      data = {
        basis: "Dados fictícios do teste",
        metrics: {
          leads: 0,
          converted: 0,
          recommendations: 0,
          finance_entries: state.sm_finance_daily.length,
          stages: {},
          roi: 50,
        },
        csv: "indicador;valor\nroi;50",
      };
    if (path.endsWith("bi-trends"))
      data = {
        samples: [
          {
            platform: "Instagram",
            timestamp: 1,
            count: 2,
            delta: 1,
            topics: { Moda: 2 },
          },
        ],
      };
    await route.fulfill({ json: data });
  });
  await page.route("https://example.supabase.co/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      body = req.postDataJSON();
    calls.push(url.pathname);
    let data;
    if (url.pathname.includes("/auth/"))
      data = url.pathname.endsWith("signup")
        ? {}
        : {
            access_token: "fake-token",
            refresh_token: "fake-refresh",
            expires_in: 3600,
          };
    else {
      const table = url.pathname.split("/").pop(),
        rows = state[table];
      if (!rows) throw Error("Unexpected table " + table);
      if (req.method() === "POST") {
        if (
          table === "sm_finance_daily" &&
          rows.some((r) => r.day === body.day)
        ) {
          await route.fulfill({ status: 409, json: { message: "duplicate" } });
          return;
        }
        const row = { id: crypto.randomUUID(), ...body };
        rows.push(row);
        data = [row];
      } else if (req.method() === "PATCH") {
        const id = url.searchParams.get("id")?.replace("eq.", "");
        const row = rows.find((r) => r.id === id);
        Object.assign(row, body);
        data = [row];
      } else if (req.method() === "DELETE") {
        const id = url.searchParams.get("id")?.replace("eq.", "");
        state[table] = rows.filter((r) => r.id !== id);
        data = [];
      } else {
        const id = url.searchParams.get("company_id")?.replace("eq.", "");
        data = id ? rows.filter((r) => r.company_id === id) : rows;
      }
    }
    await route.fulfill({ json: data });
  });
  await page.goto("/dashboard/");
  await nav(page, "Configurações");
  await page
    .getByLabel("URL", { exact: true })
    .fill("https://example.supabase.co");
  await page.getByLabel("Chave publishable").fill("sb_publishable_fake");
  await page.getByLabel("E-mail").fill("test@example.com");
  await page.getByLabel("Senha").fill("fake-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByText("CONECTADO", { exact: true })).toBeVisible();
  return { state, calls };
}

test("all navigation screens open and unconfigured APIs explain their requirements", async ({
  page,
}) => {
  await offline(page);
  for (const name of [
    "Visão geral",
    "Monitor social",
    "CRM",
    "Catálogo",
    "Autorizações",
    "Recomendações",
    "Configurações",
    "Business Intelligence",
    "Pesquisa de mercado",
  ]) {
    await nav(page, name);
    await expect(
      page.getByRole("heading", { name, exact: true, level: 1 }),
    ).toBeVisible();
  }
  await nav(page, "Monitor social");
  await page
    .getByText(
      "Conectores com credenciais (Instagram, Facebook e outras redes)",
      { exact: true },
    )
    .click();
  await page.getByLabel("Segredo operacional").fill("x".repeat(32));
  await expect(
    page.getByRole("button", { name: "Testar API" }).first(),
  ).toBeDisabled();
  await expect(
    page.getByText("Segredo do monitor ainda não configurado no servidor."),
  ).toBeVisible();
  await nav(page, "Business Intelligence");
  await page.getByRole("button", { name: "Configurar acesso real" }).click();
  await expect(
    page.getByRole("heading", { name: "Conexões do backend" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sair", exact: true }),
  ).toBeDisabled();
});
test("catalog checks all input fields, editing, clear, index simulation and delete cancellation", async ({
  page,
}) => {
  await offline(page);
  await nav(page, "Catálogo");
  const name = page.getByLabel("Nome", { exact: true }),
    price = page.getByLabel("Preço", { exact: true }),
    stock = page.getByLabel("Estoque", { exact: true });
  await page.getByRole("button", { name: "Cadastrar produto" }).click();
  expect(await name.evaluate((e) => e.validity.valueMissing)).toBe(true);
  await name.fill("   ");
  await price.fill("10");
  await stock.fill("1");
  await page.getByRole("button", { name: "Cadastrar produto" }).click();
  await expect(page.getByRole("alert")).toContainText("Preencha nome");
  await name.fill("Camisa teste");
  await page.getByLabel("Descrição", { exact: true }).fill("Algodão fictício");
  await price.fill("-1");
  expect(await price.evaluate((e) => e.validity.rangeUnderflow)).toBe(true);
  await price.fill("99.90");
  await stock.fill("1.5");
  expect(await stock.evaluate((e) => e.validity.stepMismatch)).toBe(true);
  await stock.fill("2");
  await page.getByRole("button", { name: "Cadastrar produto" }).click();
  const card = page.locator("article").filter({
    has: page.getByRole("heading", { name: "Camisa teste", exact: true }),
  });
  await card.getByRole("button", { name: "Editar", exact: true }).click();
  await price.fill("89.90");
  await page.getByRole("button", { name: "Salvar edição" }).click();
  await expect(card).toContainText("89,90");
  await card.getByRole("button", { name: "Simular indexação" }).click();
  await expect(card).toContainText("Pronto para simulação local");
  await card.getByRole("button", { name: "Editar", exact: true }).click();
  await page.getByRole("button", { name: "Limpar", exact: true }).click();
  await expect(name).toHaveValue("");
  page.once("dialog", (d) => d.dismiss());
  await card.getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(card).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await card.getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(card).toHaveCount(0);
});
test("demo consent, intent, text, analysis, review, details and revocation work without real API", async ({
  page,
}) => {
  await offline(page);
  await nav(page, "Recomendações");
  await expect(
    page.getByRole("button", { name: "Simular recomendação (sem Gemini)" }),
  ).toBeDisabled();
  await nav(page, "Autorizações");
  await page
    .getByRole("button", { name: "Registrar autorização fictícia" })
    .click();
  await expect(page.getByRole("alert")).toContainText("confirme maioridade");
  await demoConsent(page);
  await nav(page, "Recomendações");
  await page.getByLabel("Intenção observada").selectOption("compra");
  await page
    .getByLabel("Necessidade expressa")
    .fill("Quero camiseta masculina");
  await page
    .getByRole("button", { name: "Simular recomendação (sem Gemini)" })
    .click();
  await expect(
    page.getByText("SIMULAÇÃO:", { exact: false }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Aprovar recomendação" }).click();
  await expect(page.getByRole("alert")).toContainText("Revisão fictícia");
  await page.getByText("Detalhes da análise", { exact: true }).click();
  await expect(
    page
      .locator("details")
      .filter({ has: page.getByText("Detalhes da análise", { exact: true }) }),
  ).toHaveAttribute("open", "");
  await page.getByLabel("Necessidade expressa").fill("Roupa feminina");
  await page
    .getByRole("button", { name: "Simular recomendação (sem Gemini)" })
    .click();
  await expect(page.locator("pre").first()).toContainText("no_match");
  await nav(page, "Autorizações");
  await page.getByRole("button", { name: "Revogar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Revogar", exact: true }),
  ).toBeDisabled();
  await nav(page, "Recomendações");
  await expect(page.getByLabel("Autorização para análise")).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "Simular recomendação (sem Gemini)" }),
  ).toBeEnabled();
  await nav(page, "CRM");
  await page.getByLabel("Etapa do lead").first().selectOption("perdido");
});
test("research filters, source links and CSV download expose real references separately", async ({
  page,
}) => {
  await offline(page);
  await nav(page, "Pesquisa de mercado");
  await expect(page.getByText("8 produtos encontrados")).toBeVisible();
  await page.getByLabel("Categoria pesquisada").selectOption("Camisas");
  await page.getByLabel("Loja pesquisada").selectOption("C&A");
  await expect(page.getByText("2 produtos encontrados")).toBeVisible();
  await page.getByLabel("Buscar produto").fill("manga longa");
  await expect(page.getByText("1 produtos encontrados")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Consultar fonte oficial" }),
  ).toHaveAttribute("href", /cea\.com\.br/);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar pesquisa em CSV" }).click();
  expect((await download).suggestedFilename()).toBe(
    "moda-masculina-2026-12-02.csv",
  );
  await page.getByLabel("Buscar produto").fill("zzzzz");
  await expect(page.getByText("0 produtos encontrados")).toBeVisible();
});
test("settings validates email, password, URL and key before requests and signup handles confirmation", async ({
  page,
}) => {
  await offline(page);
  await nav(page, "Configurações");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("e-mail válido");
  await page.getByLabel("E-mail").fill("test@example.com");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Informe a senha");
  await page.getByLabel("Senha").fill("abcdef");
  await page.getByLabel("URL", { exact: true }).fill("https://evil.example");
  await page.getByLabel("Chave publishable").fill("sb_publishable_fake");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("URL e chave");
  await page
    .getByLabel("URL", { exact: true })
    .fill("https://example.supabase.co");
  await page.getByLabel("Chave publishable").fill("sb_secret_bad");
  await page.getByRole("button", { name: "Cadastrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("URL e chave");
  await page.getByLabel("Chave publishable").fill("sb_publishable_fake");
  await page.route("https://example.supabase.co/auth/v1/signup", (r) =>
    r.fulfill({ json: {} }),
  );
  await page.getByRole("button", { name: "Cadastrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Confirme o e-mail");
});
test("connected monitor tests and collection render statuses and aggregates", async ({
  page,
}) => {
  const { calls } = await connected(page);
  await nav(page, "Monitor social");
  await page
    .getByText(
      "Conectores com credenciais (Instagram, Facebook e outras redes)",
      { exact: true },
    )
    .click();
  await expect(page.getByRole("button", { name: "Testar API" })).toBeDisabled();
  await page.getByLabel("Segredo operacional").fill("x".repeat(32));
  await page.getByRole("button", { name: "Testar API" }).click();
  await expect(page.getByText("API de teste respondeu")).toBeVisible();
  await page.getByRole("button", { name: "Coletar", exact: true }).click();
  await expect(page.getByText("Moda: 2")).toBeVisible();
  expect(calls).toContain("/api/check");
  expect(calls).toContain("/api/aggregate");
});
test("company selection and validation prevent empty companies and context data leaks", async ({
  page,
}) => {
  const { state } = await connected(page);
  await page.getByPlaceholder("Nome da empresa").fill("   ");
  await page.getByRole("button", { name: "Criar empresa" }).click();
  await expect(page.getByRole("alert")).toContainText("nome da empresa");
  expect(state.sm_companies).toHaveLength(2);
  await page.getByPlaceholder("Nome da empresa").fill("Empresa C");
  await page.getByRole("button", { name: "Criar empresa" }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Empresa criada e selecionada",
  );
  await page.getByLabel("Empresa selecionada").selectOption(second);
  await nav(page, "Catálogo");
  await expect(page.locator("article")).toHaveCount(0);
});
test("BI validates date fields and financial inputs, records, exports, handles duplicates and trends", async ({
  page,
}) => {
  const { state, calls } = await connected(page);
  await nav(page, "Business Intelligence");
  await page.getByLabel("De", { exact: true }).fill("2026-12-20");
  await page.getByLabel("Até", { exact: true }).fill("2026-12-01");
  await page.getByRole("button", { name: "Gerar relatório" }).click();
  await expect(page.getByRole("alert")).toContainText("período válido");
  expect(calls.filter((c) => c === "/api/bi")).toHaveLength(0);
  await page.getByLabel("De", { exact: true }).fill("2026-12-01");
  await page.getByLabel("Até", { exact: true }).fill("2026-12-02");
  await page.getByRole("button", { name: "Gerar relatório" }).click();
  await expect(
    page.getByRole("button", { name: "Exportar CSV" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Registrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("receita e custo");
  await page.getByLabel("Data do registro").fill("2026-12-01");
  await page.getByLabel("Receita", { exact: true }).fill("-1");
  await page.getByLabel("Custo", { exact: true }).fill("10");
  await page.getByRole("button", { name: "Registrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("não negativos");
  await page.getByLabel("Receita", { exact: true }).fill("100");
  await page.getByRole("button", { name: "Registrar", exact: true }).click();
  await expect(page.getByLabel("Receita", { exact: true })).toHaveValue("");
  expect(state.sm_finance_daily).toHaveLength(1);
  await page.getByLabel("Receita", { exact: true }).fill("100");
  await page.getByLabel("Custo", { exact: true }).fill("10");
  await page.getByRole("button", { name: "Registrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Registro já existente");
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar CSV" }).click();
  expect((await downloaded).suggestedFilename()).toBe("socialmatch-bi.csv");
  await page.getByRole("button", { name: "Consultar amostras" }).click();
  await expect(page.getByRole("alert")).toContainText("32 caracteres");
  await page.getByPlaceholder("Segredo do monitor").fill("x".repeat(32));
  await page.getByRole("button", { name: "Consultar amostras" }).click();
  await expect(
    page.getByText("Instagram: 2 itens", { exact: false }),
  ).toBeVisible();
});

test("product-only demo reproduces roupa masculina screenshot without fictitious consent or lead", async ({
  page,
}) => {
  await offline(page);
  await nav(page, "Recomendações");
  await page.getByLabel("Necessidade expressa").fill("roupa masculina");
  const button = page.getByRole("button", {
    name: "Simular recomendação (sem Gemini)",
  });
  await expect(button).toBeEnabled();
  await button.click();
  await expect(
    page.getByText("Simulação concluída. Revise os produtos abaixo."),
  ).toBeVisible();
  await expect(
    page.getByText("SIMULAÇÃO:", { exact: false }).first(),
  ).toContainText("Camiseta masculina");
  await expect(page.locator(".insight-bar")).toContainText("3 leads");
  await page.getByRole("button", { name: "Aprovar recomendação" }).click();
  await expect(page.getByRole("alert")).toContainText("Revisão fictícia");
  await page
    .getByRole("button", { name: "Entrar para usar Gemini real" })
    .click();
  await expect(page.getByLabel("E-mail")).toBeVisible();
});
test("real Gemini still requires an active consent", async ({ page }) => {
  await connected(page);
  await nav(page, "Recomendações");
  await page.getByLabel("Necessidade expressa").fill("roupa masculina");
  await expect(
    page.getByRole("button", { name: "Analisar com Gemini", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText("Cadastre e selecione uma autorização", { exact: false }),
  ).toBeVisible();
});
