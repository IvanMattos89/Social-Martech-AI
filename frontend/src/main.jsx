import React, { useState as S, useEffect as E, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  stages,
  labels,
  scope,
  metrics,
  supabase,
  backend,
  request,
} from "./api.js";
import "./style.css";
import BI from "./BI.jsx";
import { demoProducts } from "./demoCatalog.js";

import { Session } from "./session.js";
import Recommendations from "./Recommendations.jsx";
import Dashboard from "./Dashboard.jsx";
import AssistantRail from "./AssistantRail.jsx";
import MarketResearch from "./MarketResearch.jsx";
import SocialMonitor from "./SocialMonitor.jsx";
import InstagramConnect from "./InstagramConnect.jsx";
import {
  productInput,
  companyInput,
  loginInput,
  consentInput,
  localAnalysis,
  checkLocalReview,
} from "./forms.js";

const tabs = [
  "Visão geral",
  "Monitor social",
  "CRM",
  "Catálogo",
  "Autorizações",
  "Recomendações",
  "Configurações",
  "Business Intelligence",
  "Pesquisa de mercado",
];
const money = (n) =>
  Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const demoLeads = [
  { id: "l1", score: 90, stage: "novo" },
  { id: "l2", score: 65, stage: "qualificado" },
  { id: "l3", score: 90, stage: "convertido" },
];

function App() {
  const [tab, T] = S(() =>
      new URLSearchParams(window.location.search).get("view") === "monitor"
        ? tabs[1]
        : tabs[0],
    ),
    [demo, D] = S(true),
    [config, C] = S({ url: "", key: "" }),
    [token, K] = S(""),
    [email, EM] = S(""),
    [password, PW] = S(""),
    [companies, CO] = S([]),
    [company, CI] = S(""),
    [org, O] = S(""),
    [products, PR] = S(demoProducts),
    [leads, L] = S(demoLeads),
    [history, H] = S([]),
    [consents, CS] = S([]),
    [reviews, RV] = S([]),
    [platforms, PL] = S([]),
    [social, SO] = S({}),
    [monitorSecret, MS] = S(""),
    [notice, N] = S(""),
    [busy, B] = S(false),
    [form, F] = S({ name: "", description: "", price: "", stock: "" }),
    [edit, ED] = S(""),
    [subject, SU] = S(""),
    [evidence, EV] = S(""),
    [adult, AD] = S(false),
    [consent, AC] = S(false),
    [cid, ID] = S(""),
    [text, TX] = S(""),
    [intent, IN] = S("auto"),
    [result, R] = S(null);
  const [capabilities, CAP] = S(null);
  const [globalSearch, setGlobalSearch] = S("");
  const session = useRef(null);
  const dataGeneration = useRef(0);
  const currentToken = async () =>
    session.current ? session.current.token() : token;
  const api = async (path, m, b, t) =>
    supabase(config, t === undefined ? await currentToken() : t, path, m, b);
  const send = async (path, body, secret) =>
    backend(await currentToken(), path, body, secret);
  const act = async (fn) => {
    B(true);
    N("");
    try {
      await fn();
    } catch (e) {
      N(e.message);
    } finally {
      B(false);
    }
  };
  const load = async (c = company, t) => {
    if (!c || (!t && !token)) return;
    const generation = dataGeneration.current;
    const a = await Promise.all(
      [
        "sm_products",
        "sm_leads",
        "sm_recommendations",
        "sm_consents",
        "sm_reviews",
      ].map(async (x) =>
        api(
          "/rest/v1/" +
            x +
            scope(c) +
            (x === "sm_products"
              ? "&select=id,company_id,name,description,price,stock,embedding_model"
              : ""),
          "GET",
          undefined,
          t || (await currentToken()),
        ),
      ),
    );
    if (generation !== dataGeneration.current) return;
    PR(a[0]);
    L(a[1]);
    H(a[2]);
    CS(a[3]);
    RV(a[4]);
  };
  const clear = () => {
    dataGeneration.current++;
    PR([]);
    L([]);
    H([]);
    CS([]);
    RV([]);
    R(null);
    ID("");
    ED("");
    F({ name: "", description: "", price: "", stock: "" });
    SU("");
    EV("");
    AD(false);
    AC(false);
    TX("");
    SO({});
    MS("");
  };
  const login = async (signup) => {
    const x = await api(
      "/auth/v1/" + (signup ? "signup" : "token?grant_type=password"),
      "POST",
      loginInput(email, password, signup),
      "",
    );
    PW("");
    if (!x.access_token) {
      N("Confirme o e-mail e entre.");
      return;
    }
    session.current?.clear();
    session.current = new Session(
      (r) =>
        supabase(
          config,
          "",
          "/auth/v1/token?grant_type=refresh_token",
          "POST",
          { refresh_token: r },
        ),
      K,
      () => {
        K("");
        CI("");
        CO([]);
        clear();
        D(true);
        N("Sessão expirada. Entre novamente.");
      },
    );
    session.current.set(x);
    D(false);
    clear();
    const rows = await api(
      "/rest/v1/sm_companies",
      "GET",
      undefined,
      x.access_token,
    );
    CO(rows);
    CI(rows[0]?.id || "");
    await load(rows[0]?.id, x.access_token);
  };
  const switchCompany = async (c) => {
    clear();
    CI(c);
    await load(c);
  };
  const move = async (id, stage) => {
    if (demo) {
      L((old) => old.map((x) => (x.id === id ? { ...x, stage } : x)));
      return;
    }
    await api("/rest/v1/sm_leads" + scope(company, id), "PATCH", { stage });
    await load();
  };
  E(() => {
    request("/api/platforms")
      .then((x) => PL(x.platforms))
      .catch(() => N("Backend indisponível"));
  }, []);
  E(() => {
    request("/api/capabilities")
      .then(CAP)
      .catch(() => {});
    request("/api/client-config")
      .then((value) => {
        if (value.url && value.key)
          C((old) => (old.url || old.key ? old : value));
      })
      .catch(() => {});
  }, []);
  E(() => () => session.current?.clear(), []);
  const m = metrics(products, leads, history);
  const publicView = tab === tabs[1] || tab === tabs[8];
  const save = async () => {
    const row = productInput(form);
    if (demo) {
      PR((old) =>
        edit
          ? old.map((x) => (x.id === edit ? { ...row, id: edit } : x))
          : [...old, { ...row, id: crypto.randomUUID() }],
      );
    } else {
      await api(
        "/rest/v1/sm_products" + (edit ? scope(company, edit) : ""),
        edit ? "PATCH" : "POST",
        { ...row, company_id: company },
      );
      await load();
    }
    ED("");
    F({ name: "", description: "", price: "", stock: "" });
  };
  return (
    <div className="app-shell">
      <header className="suite-header">
        <button
          className="suite-brand"
          aria-label="Abrir visão geral"
          onClick={() => T(tabs[0])}
        >
          <span className="suite-mark" aria-hidden="true">
            S
          </span>
          <span>
            SocialMatch <b>AI</b>
            <small>BUSINESS SUITE</small>
          </span>
        </button>
        <nav className="suite-nav" aria-label="Módulos do aplicativo">
          {tabs.map((t) => (
            <button
              key={t}
              disabled={busy}
              onClick={() => T(t)}
              className={tab === t ? "nav-active" : ""}
            >
              {t}
            </button>
          ))}
        </nav>
        <form
          className="suite-search"
          onSubmit={(e) => {
            e.preventDefault();
            if (!globalSearch.trim()) return;
            const normalize = (v) =>
              v
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .toLowerCase();
            const match = tabs.find((t) =>
              normalize(t).includes(normalize(globalSearch)),
            );
            T(match || tabs[8]);
            setGlobalSearch("");
          }}
        >
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Buscar módulo do painel"
            placeholder="Buscar módulo..."
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
          />
          <button aria-label="Buscar módulo" type="submit">
            ↵
          </button>
        </form>
        <span className="suite-avatar" aria-label="Workspace SocialMatch">
          SM
        </span>
      </header>
      <div className="insight-bar">
        <span aria-hidden="true">✧</span>
        <p>
          <b>SocialMatch Insights:</b>{" "}
          {publicView ? (
            tab === tabs[1] ? (
              "Pesquisa pública ao vivo · Mastodon e notícias"
            ) : (
              "Referências públicas de produtos"
            )
          ) : (
            <>
              {demo ? "Ambiente de demonstração" : "Empresa conectada"} ·{" "}
              <strong>{m.products}</strong> produtos ·{" "}
              <strong>{m.leads}</strong> leads · <strong>{m.history}</strong>{" "}
              recomendações
            </>
          )}
        </p>
        <span className="insight-state">
          {capabilities?.gemini ? "Gemini configurado" : "Configuração inicial"}
        </span>
      </div>
      <div className="workspace-grid">
        <main className="workspace-main">
          <header className="workspace-title">
            <div>
              <p className="muted">Workspace / {tab}</p>
              <h1 className="workspace-heading">{tab}</h1>
            </div>
            <div className="flex gap-2 items-center">
              <span className="text-teal-300 text-sm">
                {publicView
                  ? tab === tabs[1]
                    ? "FONTES PÚBLICAS REAIS"
                    : "REFERÊNCIAS PÚBLICAS"
                  : demo
                    ? "DEMONSTRAÇÃO"
                    : "CONECTADO"}
              </span>
              {!demo && (
                <select
                  aria-label="Empresa selecionada"
                  value={company}
                  disabled={busy}
                  onChange={(e) => act(() => switchCompany(e.target.value))}
                >
                  <option value="">Empresa</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </header>
          {!demo && !company && (
            <p role="status" className="panel">
              Crie ou selecione uma empresa em Configurações para usar o
              catálogo, autorizações e análise.
            </p>
          )}
          {notice && (
            <p role="alert" className="panel text-amber-300">
              {notice}
            </p>
          )}
          {demo && (
            <div className="environment-note">
              <p>
                {publicView
                  ? tab === tabs[1]
                    ? "Esta tela consulta publicações reais e notícias, sem login ou token. CRM e catálogo continuam em demonstração até você entrar."
                    : "Esta tela reúne referências públicas de produtos, separadas do estoque e do CRM fictícios."
                  : "Modo demonstração: alterações e testes usam dados fictícios em memória e são apagados ao recarregar. Gemini não é chamado."}
              </p>
              <button className="secondary" onClick={() => T(tabs[8])}>
                Ver pesquisa real de moda masculina
              </button>
            </div>
          )}
          <fieldset disabled={busy} className="space-y-5 min-w-0">
            {tab === tabs[8] && <MarketResearch />}
            {tab === tabs[7] && (
              <BI
                key={company + demo}
                demo={demo}
                company={company}
                token={token}
                config={config}
                getToken={currentToken}
                navigate={T}
              />
            )}
            {tab === tabs[0] && (
              <Dashboard
                demo={demo}
                company={company}
                products={products}
                leads={leads}
                history={history}
                consents={consents}
                reviews={reviews}
                capabilities={capabilities}
                navigate={T}
              />
            )}
            {tab === tabs[1] && (
              <>
                <section className="panel space-y-3">
                  <h2>Oportunidades comerciais</h2>
                  <p>{demo ? "Demonstração fictícia" : "Recomendações da empresa selecionada"} · {history.length} registros · {leads.length} leads</p>
                  {history.slice(-10).reverse().map((h) => (
                    <article key={h.id}>
                      <p>Intenção: {h.result?.intent_observed || "Não informada"}</p>
                      <p>{h.result?.offer?.message || "Sem oferta registrada"}</p>
                    </article>
                  ))}
                  <button onClick={() => T(tabs[5])}>Analisar interação autorizada</button>
                </section>
                <SocialMonitor />
                <details className="panel space-y-3">
                  <summary>
                    Conectores com credenciais (Instagram, Facebook e outras
                    redes)
                  </summary>
                  <p className="panel">
                    Estes conectores precisam de credenciais no backend e
                    segredo operacional. A pesquisa pública acima não depende
                    dessas chaves. Testar um endpoint de conta não equivale a
                    monitorar perfis ou buscar publicações em toda a rede.
                  </p>
                  {capabilities?.monitor === false && (
                    <p role="status">
                      Segredo do monitor ainda não configurado no servidor.
                    </p>
                  )}
                  {/* O segredo fica só em memória nesta sessão para testar
                    vários conectores com uma única digitação; clear() o
                    apaga ao sair/reiniciar. Não limpar após cada chamada. */}
                  <label>
                    Segredo operacional
                    <input
                      type="password"
                      value={monitorSecret}
                      onChange={(e) => MS(e.target.value)}
                    />
                  </label>
                  <InstagramConnect secret={monitorSecret} />
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {platforms.map((p) => (
                      <div className="panel space-y-3" key={p}>
                        <h2>{p}</h2>
                        <p className="muted">
                          {social[p]?.detail || "Não verificado"}
                        </p>
                        <div className="flex gap-2">
                          <button
                            disabled={
                              monitorSecret.length < 32 ||
                              capabilities?.monitor === false
                            }
                            onClick={() =>
                              act(async () => {
                                const x = await send(
                                  "check",
                                  { platform: p },
                                  monitorSecret,
                                );
                                SO((old) => ({ ...old, [p]: x }));
                              })
                            }
                          >
                            Testar API
                          </button>
                          <button
                            className="secondary"
                            disabled={
                              monitorSecret.length < 32 ||
                              capabilities?.monitor === false ||
                              capabilities?.collection === false
                            }
                            onClick={() =>
                              act(async () => {
                                const x = await send(
                                  "aggregate",
                                  { platform: p },
                                  monitorSecret,
                                );
                                SO((old) => ({ ...old, [p]: x }));
                              })
                            }
                          >
                            Coletar
                          </button>
                        </div>
                        {social[p]?.topics &&
                          Object.entries(social[p].topics).map(([k, v]) => (
                            <p key={k} className="muted">
                              {k}: {v}
                            </p>
                          ))}
                      </div>
                    ))}
                  </div>
                </details>
              </>
            )}
            {tab === tabs[2] && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
                {stages.map((s, i) => (
                  <section
                    key={s}
                    className="panel min-h-48"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = e.dataTransfer.getData("text/plain");
                      if (leads.some((l) => l.id === id))
                        act(() => move(id, s));
                    }}
                  >
                    <h2 className="text-sm mb-4">{labels[i]}</h2>
                    {leads
                      .filter((l) => l.stage === s)
                      .map((l) => (
                        <article
                          key={l.id}
                          draggable
                          onDragStart={(e) =>
                            e.dataTransfer.setData("text/plain", l.id)
                          }
                          className="bg-slate-800 rounded-xl p-3 mb-3 space-y-2"
                        >
                          <p className="text-sm">Lead {l.id.slice(0, 8)}</p>
                          <p className="text-teal-300 font-bold">
                            {l.score}/100 · regra heurística
                          </p>
                          <select
                            aria-label="Etapa do lead"
                            value={l.stage}
                            onChange={(e) =>
                              act(() => move(l.id, e.target.value))
                            }
                          >
                            {stages.map((x, j) => (
                              <option key={x} value={x}>
                                {labels[j]}
                              </option>
                            ))}
                          </select>
                        </article>
                      ))}
                  </section>
                ))}
              </div>
            )}
            {tab === tabs[3] && (
              <>
                <form
                  className="panel grid md:grid-cols-2 gap-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    act(save);
                  }}
                >
                  {Object.keys(form).map((k) => (
                    <label key={k}>
                      {
                        {
                          name: "Nome",
                          description: "Descrição",
                          price: "Preço",
                          stock: "Estoque",
                        }[k]
                      }
                      <input
                        maxLength={
                          k === "name"
                            ? 200
                            : k === "description"
                              ? 4000
                              : undefined
                        }
                        required={k !== "description"}
                        type={
                          ["price", "stock"].includes(k) ? "number" : "text"
                        }
                        min="0"
                        step={k === "price" ? "0.01" : "1"}
                        value={form[k]}
                        onChange={(e) => F({ ...form, [k]: e.target.value })}
                      />
                    </label>
                  ))}
                  <button disabled={!demo && !company}>
                    {edit ? "Salvar edição" : "Cadastrar produto"}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      ED("");
                      F({ name: "", description: "", price: "", stock: "" });
                    }}
                  >
                    Limpar
                  </button>
                </form>
                <div className="grid md:grid-cols-2 gap-3">
                  {products.map((p) => (
                    <article className="panel space-y-3" key={p.id}>
                      <h2>{p.name}</h2>
                      <p className="muted">{p.description}</p>
                      <p>
                        {demo
                          ? p.demo_indexed
                            ? "Pronto para simulação local"
                            : "Produto de demonstração"
                          : p.embedding_model === "gemini-embedding-001"
                            ? "Indexado para busca"
                            : "Precisa de indexação"}
                      </p>
                      <p>
                        {money(p.price)} · {p.stock} unidades
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            ED(p.id);
                            F({
                              name: p.name,
                              description: p.description || "",
                              price: p.price,
                              stock: p.stock,
                            });
                          }}
                        >
                          Editar
                        </button>
                        <button
                          className="secondary"
                          onClick={() =>
                            act(async () => {
                              if (!confirm("Excluir produto?")) return;
                              if (demo)
                                PR((old) => old.filter((x) => x.id !== p.id));
                              else {
                                await api(
                                  "/rest/v1/sm_products" + scope(company, p.id),
                                  "DELETE",
                                );
                                await load();
                              }
                            })
                          }
                        >
                          Excluir
                        </button>
                        <button
                          disabled={
                            !demo &&
                            (!company ||
                              capabilities?.gemini === false ||
                              capabilities?.database === false)
                          }
                          onClick={() =>
                            act(async () => {
                              if (demo) {
                                PR((old) =>
                                  old.map((x) =>
                                    x.id === p.id
                                      ? { ...x, demo_indexed: true }
                                      : x,
                                  ),
                                );
                                N(
                                  "Indexação simulada localmente; Gemini não foi chamado.",
                                );
                                return;
                              }
                              await send("index-product", {
                                company_id: company,
                                product_id: p.id,
                              });
                              N("Produto indexado");
                              await load();
                            })
                          }
                        >
                          {demo ? "Simular indexação" : "Indexar RAG"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
            {tab === tabs[4] && (
              <div className="panel space-y-3">
                <h2>Registrar autorização</h2>
                {demo && (
                  <p>
                    Teste com referências fictícias. Este registro não comprova
                    autorização real.
                  </p>
                )}
                <input
                  placeholder="Referência pseudônima"
                  value={subject}
                  onChange={(e) => SU(e.target.value)}
                />
                <input
                  placeholder="Referência da evidência"
                  value={evidence}
                  onChange={(e) => EV(e.target.value)}
                />
                <label className="flex gap-2">
                  <input
                    className="w-auto"
                    type="checkbox"
                    checked={adult}
                    onChange={(e) => AD(e.target.checked)}
                  />
                  Maioridade confirmada
                </label>
                <label className="flex gap-2">
                  <input
                    className="w-auto"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => AC(e.target.checked)}
                  />
                  Autorização comercial
                </label>
                <button
                  disabled={!demo && !company}
                  onClick={() =>
                    act(async () => {
                      const row = consentInput(
                        subject,
                        evidence,
                        adult,
                        consent,
                      );
                      if (demo) {
                        const id = crypto.randomUUID();
                        CS((old) => [...old, { ...row, id, simulation: true }]);
                        ID(id);
                      } else {
                        await api("/rest/v1/sm_consents", "POST", {
                          company_id: company,
                          ...row,
                        });
                        await load();
                      }
                      SU("");
                      EV("");
                      AD(false);
                      AC(false);
                      N(
                        "Autorização registrada. Abra Recomendações para analisar a necessidade.",
                      );
                    })
                  }
                >
                  {demo ? "Registrar autorização fictícia" : "Registrar"}
                </button>
                {consents.map((c) => (
                  <div
                    key={c.id}
                    className="flex justify-between border-t border-slate-700 pt-3"
                  >
                    <span>
                      {c.subject_ref} ·{" "}
                      {c.revoked_at ? "Revogada" : "Registrada"}
                    </span>
                    <button
                      disabled={!!c.revoked_at}
                      onClick={() =>
                        act(async () => {
                          if (demo) {
                            CS((old) =>
                              old.map((x) =>
                                x.id === c.id
                                  ? {
                                      ...x,
                                      consent: false,
                                      revoked_at: new Date().toISOString(),
                                    }
                                  : x,
                              ),
                            );
                            if (cid === c.id) ID("");
                            return;
                          }
                          await api(
                            "/rest/v1/sm_consents" + scope(company, c.id),
                            "PATCH",
                            {
                              consent: false,
                              revoked_at: new Date().toISOString(),
                            },
                          );
                          await load();
                        })
                      }
                    >
                      Revogar
                    </button>
                  </div>
                ))}
              </div>
            )}
            {tab === tabs[5] && (
              <>
                <div className="panel space-y-3">
                  <h2>
                    {demo ? "Simulação de recomendação" : "Análise semântica"}
                  </h2>
                  {demo ? (
                    <>
                      <p>
                        Teste por palavras do catálogo fictício, sem Gemini.
                        Para pesquisa real de produtos, abra Pesquisa de
                        mercado.
                      </p>
                      <p>
                        Para testar produtos, basta escrever a necessidade e
                        clicar em Simular. Não é necessário cadastrar uma pessoa
                        ou autorização fictícia.
                      </p>
                      <button
                        className="secondary"
                        onClick={() => T("Configurações")}
                      >
                        Entrar para usar Gemini real
                      </button>
                    </>
                  ) : (
                    <p>
                      Gemini exige backend configurado, produto indexado e
                      autorização ativa.
                    </p>
                  )}
                  {!demo && !cid && (
                    <p role="status">
                      Cadastre e selecione uma autorização{" "}
                      {demo ? "fictícia" : "ativa"} em Autorizações para
                      habilitar a análise.
                    </p>
                  )}
                  {!demo &&
                    (capabilities?.gemini === false ||
                      capabilities?.database === false ||
                      capabilities?.writer === false) && (
                      <p role="status">
                        Análise real indisponível: configure Gemini, Supabase e
                        o segredo de escrita no backend.
                      </p>
                    )}
                  <select
                    aria-label="Autorização para análise"
                    value={cid}
                    onChange={(e) => ID(e.target.value)}
                  >
                    <option value="">
                      {demo
                        ? "Teste de produtos sem vincular pessoa"
                        : "Selecione autorização ativa"}
                    </option>
                    {consents
                      .filter(
                        (c) => c.consent && c.adult_confirmed && !c.revoked_at,
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.subject_ref}
                        </option>
                      ))}
                  </select>
                  <textarea
                    aria-label="Necessidade expressa"
                    placeholder="Necessidade expressa, sem dados pessoais"
                    maxLength={2000}
                    value={text}
                    onChange={(e) => TX(e.target.value)}
                  />
                  <select
                    aria-label="Intenção observada"
                    value={intent}
                    onChange={(e) => IN(e.target.value)}
                  >
                    {(["curiosidade", "pesquisa", "compra", "auto"]).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <button
                    disabled={
                      (!demo && !cid) ||
                      !text.trim() ||
                      (!demo &&
                        (!company ||
                          capabilities?.gemini === false ||
                          capabilities?.database === false ||
                          capabilities?.writer === false))
                    }
                    onClick={() =>
                      act(async () => {
                        if (demo) {
                          if (
                            cid &&
                            !consents.some(
                              (c) =>
                                c.id === cid &&
                                c.consent &&
                                c.adult_confirmed &&
                                !c.revoked_at,
                            )
                          )
                            throw Error(
                              "Selecione uma autorização fictícia ativa.",
                            );
                          const r = localAnalysis(text, intent, products);
                          R(r);
                          if (r.status === "pending_human_approval") {
                            const id = crypto.randomUUID();
                            H((old) => [
                              ...old,
                              {
                                id,
                                consent_id: cid || null,
                                created_at: new Date().toISOString(),
                                request_id: id,
                                result: r,
                              },
                            ]);
                            if (cid)
                              L((old) =>
                                old.some((x) => x.consent_id === cid)
                                  ? old.map((x) =>
                                      x.consent_id === cid
                                        ? { ...x, score: r.lead_score }
                                        : x,
                                    )
                                  : [
                                      ...old,
                                      {
                                        id: crypto.randomUUID(),
                                        consent_id: cid,
                                        stage: "novo",
                                        score: r.lead_score,
                                      },
                                    ],
                              );
                          }
                          return;
                        }
                        R(
                          await send("rag", {
                            company_id: company,
                            consent_id: cid,
                            text,
                            intent,
                            request_id: crypto.randomUUID(),
                          }),
                        );
                        await load();
                      })
                    }
                  >
                    {demo
                      ? "Simular recomendação (sem Gemini)"
                      : "Analisar com Gemini"}
                  </button>
                  {result && (
                    <div className="space-y-3" role="status">
                      <p>
                        {result.status === "pending_human_approval"
                          ? demo
                            ? "Simulação concluída. Revise os produtos abaixo."
                            : "Análise com Gemini concluída. Revise os produtos abaixo."
                          : result.status === "no_match"
                            ? result.message ||
                              "Nenhum produto compatível encontrado no catálogo."
                            : result.status === "blocked"
                              ? "Autorização indisponível. Selecione uma autorização ativa."
                              : result.status === "rejected"
                                ? "A revisão automática não aprovou a recomendação. Revise a necessidade e o catálogo."
                                : "Operação concluída."}
                      </p>
                      {result.offer?.message && <p>{result.offer.message}</p>}
                      <details>
                        <summary>Detalhes técnicos do resultado</summary>
                        <pre className="whitespace-pre-wrap break-all text-sm">
                          {JSON.stringify(result, null, 2)}
                        </pre>
                      </details>
                    </div>
                  )}
                </div>
                <Recommendations
                  history={history}
                  reviews={reviews}
                  onReview={(id, decision) =>
                    act(async () => {
                      if (demo) {
                        if (decision === "approved")
                          checkLocalReview(
                            history.find((x) => x.id === id),
                            products,
                            consents,
                          );
                        RV((old) => [
                          ...old,
                          {
                            id: crypto.randomUUID(),
                            recommendation_id: id,
                            decision,
                            simulation: true,
                          },
                        ]);
                        N(
                          "Revisão fictícia registrada; nenhuma oferta foi enviada.",
                        );
                        return;
                      }
                      await api(
                        "/rest/v1/rpc/sm_review_recommendation",
                        "POST",
                        {
                          p_company: company,
                          p_recommendation: id,
                          p_decision: decision,
                        },
                      );
                      await load();
                      N(
                        decision === "approved"
                          ? "Revisão registrada. Nenhuma oferta foi enviada."
                          : "Recomendação rejeitada.",
                      );
                    })
                  }
                />
              </>
            )}
            {tab === tabs[6] && (
              <div className="panel space-y-3 max-w-xl">
                <h2>Conexões do backend</h2>
                <p>
                  Credenciais são configuradas no arquivo .env local.
                  “Configurado” indica presença da configuração; a conexão
                  precisa ser testada com o serviço.
                </p>
                {capabilities &&
                  Object.entries({
                    Gemini: capabilities.gemini,
                    Supabase: capabilities.database,
                    "Gravação de resultados": capabilities.writer,
                    "Monitor social": capabilities.monitor,
                  }).map(([name, value]) => (
                    <p key={name}>
                      {name}:{" "}
                      {value
                        ? "Configurado; validar conexão"
                        : "Configuração pendente"}
                    </p>
                  ))}
                <h2>Supabase Auth</h2>
                <label>
                  URL
                  <input
                    value={config.url}
                    onChange={(e) => C({ ...config, url: e.target.value })}
                    disabled={!!token}
                  />
                </label>
                <label>
                  Chave publishable
                  <input
                    value={config.key}
                    onChange={(e) => C({ ...config, key: e.target.value })}
                    disabled={!!token}
                  />
                </label>
                <label>
                  E-mail
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => EM(e.target.value)}
                  />
                </label>
                <label>
                  Senha
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => PW(e.target.value)}
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    disabled={!!token}
                    onClick={() => act(() => login(false))}
                  >
                    Entrar
                  </button>
                  <button
                    disabled={!!token}
                    onClick={() => act(() => login(true))}
                  >
                    Cadastrar
                  </button>
                  <button
                    className="secondary"
                    disabled={!token}
                    onClick={() =>
                      act(async () => {
                        const oldToken = session.current?.value?.access_token;
                        session.current?.clear();
                        session.current = null;
                        try {
                          if (oldToken)
                            await api(
                              "/auth/v1/logout",
                              "POST",
                              undefined,
                              oldToken,
                            );
                        } finally {
                          K("");
                          CO([]);
                          CI("");
                          clear();
                          D(true);
                          PR(demoProducts);
                          L(demoLeads);
                        }
                      })
                    }
                  >
                    Sair
                  </button>
                </div>
                {token && (
                  <>
                    <input
                      placeholder="Nome da empresa"
                      value={org}
                      onChange={(e) => O(e.target.value)}
                    />
                    <button
                      onClick={() =>
                        act(async () => {
                          const created = await api(
                            "/rest/v1/sm_companies",
                            "POST",
                            { name: companyInput(org) },
                          );
                          CO(await api("/rest/v1/sm_companies"));
                          await switchCompany(created[0].id);
                          O("");
                          N(
                            "Empresa criada e selecionada. Cadastre seu primeiro produto.",
                          );
                        })
                      }
                    >
                      Criar empresa
                    </button>
                  </>
                )}
                <p className="muted">
                  Sessão em memória com renovação automática. Configure o mesmo
                  projeto Supabase no backend .env.
                </p>
              </div>
            )}
          </fieldset>
          <footer className="muted">
            SocialMatch AI ·{" "}
            {publicView
              ? "Pesquisa de fontes públicas; nenhum autor é cadastrado como lead."
              : demo
                ? "Dados fictícios; nenhuma oferta enviada."
                : "Dados da empresa selecionada; nenhuma oferta enviada automaticamente."}
          </footer>
        </main>
        <AssistantRail navigate={T} capabilities={capabilities} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
