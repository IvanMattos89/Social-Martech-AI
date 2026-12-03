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

import { Session } from "./session.js";
import Recommendations from "./Recommendations.jsx";
import Onboarding from "./Onboarding.jsx";

const tabs = [
  "Visão geral",
  "Monitor social",
  "CRM",
  "Catálogo",
  "Autorizações",
  "Recomendações",
  "Configurações",
  "Business Intelligence",
];
const money = (n) =>
  Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const demoProducts = [
  {
    id: "p1",
    name: "Tênis de corrida",
    price: 299,
    stock: 20,
    description: "Calçado esportivo",
  },
  {
    id: "p2",
    name: "Curso de IA",
    price: 197,
    stock: 50,
    description: "Curso online",
  },
];
const demoLeads = [
  { id: "l1", score: 90, stage: "novo" },
  { id: "l2", score: 65, stage: "qualificado" },
  { id: "l3", score: 90, stage: "convertido" },
];

function App() {
  const [tab, T] = S(tabs[0]),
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
    [intent, IN] = S("pesquisa"),
    [result, R] = S(null);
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
      { email, password },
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
  E(() => () => session.current?.clear(), []);
  const m = metrics(products, leads, history);
  const save = async () => {
    const row = {
      ...form,
      price: Number(form.price),
      stock: Number(form.stock),
    };
    if (
      !row.name.trim() ||
      !Number.isFinite(row.price) ||
      form.price === "" ||
      form.stock === "" ||
      row.price < 0 ||
      !Number.isInteger(row.stock) ||
      row.stock < 0
    )
      throw Error("Dados do produto inválidos");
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
    <div className="min-h-screen lg:flex">
      <aside className="lg:w-64 bg-slate-900 border-r border-slate-800 p-5">
        <div className="text-2xl font-bold text-teal-300">
          SocialMatch<span className="text-white"> AI</span>
        </div>
        <p className="muted mt-1 mb-8">INTELIGÊNCIA COMERCIAL · V1.1</p>
        <nav className="flex flex-wrap lg:flex-col gap-2">
          {tabs.map((t) => (
            <button
              key={t}
              disabled={busy}
              onClick={() => T(t)}
              className={tab === t ? "" : "secondary text-left"}
            >
              {t}
            </button>
          ))}
        </nav>
      </aside>
      <main className="flex-1 min-w-0 p-4 md:p-8 space-y-5">
        <header className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <p className="muted">Workspace / {tab}</p>
            <h1 className="text-3xl font-bold">{tab}</h1>
          </div>
          <div className="flex gap-2 items-center">
            <span className="text-teal-300 text-sm">
              {demo ? "DEMONSTRAÇÃO" : "CONECTADO"}
            </span>
            {!demo && (
              <select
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
        {notice && (
          <p role="alert" className="panel text-amber-300">
            {notice}
          </p>
        )}
        <fieldset disabled={busy} className="space-y-5 min-w-0">
          {tab === tabs[7] && (
            <BI
              key={company + demo}
              demo={demo}
              company={company}
              token={token}
              config={config}
              getToken={currentToken}
            />
          )}
          {tab === tabs[0] && (
            <>
              <Onboarding
                demo={demo}
                company={company}
                products={products}
                consents={consents}
                history={history}
                reviews={reviews}
                navigate={T}
              />
              <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {Object.entries({
                  Produtos: m.products,
                  Leads: m.leads,
                  Recomendações: m.history,
                  Conversões: m.converted,
                }).map(([k, v]) => (
                  <div className="panel" key={k}>
                    <p className="muted">{k}</p>
                    <p className="text-4xl font-bold mt-3">{v}</p>
                  </div>
                ))}
              </div>
              <div className="panel space-y-4">
                <h2>Funil comercial</h2>
                {stages.map((s, i) => {
                  const n = leads.filter((l) => l.stage === s).length;
                  return (
                    <div key={s}>
                      <div className="flex justify-between text-sm">
                        <span>{labels[i]}</span>
                        <span>{n}</span>
                      </div>
                      <div className="bg-slate-800 rounded h-3 mt-2">
                        <div
                          className="bg-teal-400 rounded h-3"
                          style={{
                            width: (100 * n) / Math.max(1, leads.length) + "%",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {tab === tabs[1] && (
            <>
              <label>
                Segredo operacional
                <input
                  type="password"
                  value={monitorSecret}
                  onChange={(e) => MS(e.target.value)}
                />
              </label>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                {platforms.map((p) => (
                  <div className="panel space-y-3" key={p}>
                    <h2>{p}</h2>
                    <p className="muted">
                      {social[p]?.detail || "Não verificado"}
                    </p>
                    <div className="flex gap-2">
                      <button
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
                    if (leads.some((l) => l.id === id)) act(() => move(id, s));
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
                      required={k !== "description"}
                      type={["price", "stock"].includes(k) ? "number" : "text"}
                      min="0"
                      step={k === "price" ? "0.01" : "1"}
                      value={form[k]}
                      onChange={(e) => F({ ...form, [k]: e.target.value })}
                    />
                  </label>
                ))}
                <button>{edit ? "Salvar edição" : "Cadastrar produto"}</button>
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
                        ? "Produto de demonstração"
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
                        disabled={demo}
                        onClick={() =>
                          act(async () => {
                            await send("index-product", {
                              company_id: company,
                              product_id: p.id,
                            });
                            N("Produto indexado");
                            await load();
                          })
                        }
                      >
                        Indexar RAG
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
                disabled={demo}
                onClick={() =>
                  act(async () => {
                    if (
                      !subject.trim() ||
                      !evidence.trim() ||
                      !adult ||
                      !consent
                    )
                      throw Error("Confirme os requisitos");
                    await api("/rest/v1/sm_consents", "POST", {
                      company_id: company,
                      subject_ref: subject,
                      evidence,
                      adult_confirmed: adult,
                      consent,
                    });
                    await load();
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
                Registrar
              </button>
              {consents.map((c) => (
                <div
                  key={c.id}
                  className="flex justify-between border-t border-slate-700 pt-3"
                >
                  <span>
                    {c.subject_ref} · {c.revoked_at ? "Revogada" : "Registrada"}
                  </span>
                  <button
                    disabled={!!c.revoked_at}
                    onClick={() =>
                      act(async () => {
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
                <h2>Análise semântica</h2>
                <select value={cid} onChange={(e) => ID(e.target.value)}>
                  <option value="">Selecione autorização ativa</option>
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
                  placeholder="Necessidade expressa, sem dados pessoais"
                  maxLength={2000}
                  value={text}
                  onChange={(e) => TX(e.target.value)}
                />
                <select value={intent} onChange={(e) => IN(e.target.value)}>
                  {["curiosidade", "pesquisa", "compra"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  disabled={demo || !cid || !text.trim()}
                  onClick={() =>
                    act(async () => {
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
                  Analisar com Gemini
                </button>
                {result && (
                  <pre className="whitespace-pre-wrap break-all text-sm">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                )}
              </div>
              <Recommendations
                history={history}
                reviews={reviews}
                onReview={(id, decision) =>
                  act(async () => {
                    await api("/rest/v1/rpc/sm_review_recommendation", "POST", {
                      p_company: company,
                      p_recommendation: id,
                      p_decision: decision,
                    });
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
                          { name: org },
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
          {demo
            ? "Dados fictícios; nenhuma oferta enviada."
            : "Dados da empresa selecionada; nenhuma oferta enviada automaticamente."}
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
