import React from "react";
import { stages, labels } from "./api.js";
import market from "./market-data.json";
import Onboarding from "./Onboarding.jsx";
const money = (value) =>
  Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const accents = ["#a777fa", "#7c83f5", "#48b8df", "#45d0bf", "#db809c"];
function Heading({ title, tag }) {
  return (
    <div className="dashboard-card-heading">
      <h2>{title}</h2>
      <span className="small-tag">{tag}</span>
    </div>
  );
}
export default function Dashboard({
  demo,
  company,
  products,
  leads,
  history,
  consents,
  reviews,
  capabilities,
  navigate,
}) {
  const counts = stages.map((s) => leads.filter((l) => l.stage === s).length),
    converted = counts[3],
    rate = leads.length ? Math.round((100 * converted) / leads.length) : 0;
  const active = consents.filter(
    (c) => c.consent && c.adult_confirmed && !c.revoked_at,
  ).length;
  const pending = history.filter(
    (h) => !reviews.some((r) => r.recommendation_id === h.id),
  ).length;
  return (
    <div className="dashboard-grid">
      <section className="panel dashboard-card">
        <Heading
          title="Pipeline comercial"
          tag={demo ? "FICTÍCIO" : "EMPRESA"}
        />
        <div className="mini-kanban">
          {stages.slice(0, 4).map((stage, i) => (
            <div className="kanban-lane" key={stage}>
              <div className="lane-title">
                {labels[i]} <b>{counts[i]}</b>
              </div>
              <div className="lane-rule" style={{ background: accents[i] }} />
              {leads
                .filter((l) => l.stage === stage)
                .slice(0, 3)
                .map((l) => (
                  <div className="mini-lead" key={l.id}>
                    <span
                      className="lead-avatar"
                      style={{ borderColor: accents[i] }}
                    >
                      {l.id.slice(0, 2).toUpperCase()}
                    </span>
                    <span>Lead {l.id.slice(0, 5)}</span>
                    <small>{l.score}/100 · regra</small>
                  </div>
                ))}
              {!counts[i] && <span className="lane-empty">Sem leads</span>}
            </div>
          ))}
        </div>
        <button className="card-link secondary" onClick={() => navigate("CRM")}>
          Abrir CRM <span aria-hidden="true">↗</span>
        </button>
      </section>
      <section className="panel dashboard-card">
        <Heading title="Desempenho do CRM" tag="ESTÁGIO ATUAL" />
        <div className="dashboard-stats">
          <div>
            <small>Total de leads</small>
            <strong>{leads.length}</strong>
          </div>
          <div>
            <small>Convertidos</small>
            <strong>{converted}</strong>
          </div>
          <div>
            <small>Recomendações</small>
            <strong>{history.length}</strong>
          </div>
        </div>
        <div className="chart-pair">
          <div
            className="conversion-gauge"
            style={{ "--progress": rate + "%" }}
          >
            <div>
              <small>Conversão atual</small>
              <strong>{leads.length ? rate + "%" : "—"}</strong>
              <span>
                {demo ? "Amostra fictícia" : "Da empresa selecionada"}
              </span>
            </div>
          </div>
          <div className="stage-bars">
            {counts.map((count, i) => (
              <div key={stages[i]} className="stage-column">
                <span>{count}</span>
                <div className="bar-track">
                  <i
                    style={{
                      height: (100 * count) / Math.max(1, ...counts) + "%",
                      background: `linear-gradient(0deg,${accents[i]},${accents[(i + 1) % accents.length]})`,
                    }}
                  />
                </div>
                <small>{labels[i]}</small>
              </div>
            ))}
          </div>
        </div>
        <p className="chart-caption">
          Distribuição atual. Sem estimativa de receita ou demanda.
        </p>
      </section>
      <section className="panel dashboard-card">
        <Heading
          title="Catálogo e indexação"
          tag={products.length + " PRODUTOS"}
        />
        <div className="compact-table">
          <div className="compact-row table-labels">
            <span>Produto</span>
            <span>Preço</span>
            <span>Estoque</span>
          </div>
          {products.slice(0, 4).map((p) => (
            <div key={p.id} className="compact-row">
              <span className="truncate">
                {p.name}
                <small>
                  {demo
                    ? p.demo_indexed
                      ? "Simulação pronta"
                      : "Exemplo fictício"
                    : p.embedding_model
                      ? "Indexado"
                      : "Indexar produto"}
                </small>
              </span>
              <span>{money(p.price)}</span>
              <span className="stock-pill">{p.stock}</span>
            </div>
          ))}
          {!products.length && (
            <p className="empty-copy">
              Cadastre seu primeiro produto para começar.
            </p>
          )}
        </div>
        <button
          className="card-link secondary"
          onClick={() => navigate("Catálogo")}
        >
          Gerenciar catálogo <span aria-hidden="true">↗</span>
        </button>
      </section>
      <section className="panel dashboard-card">
        <Heading title="Autorizações e revisão" tag="CONTROLE HUMANO" />
        <div className="review-kpis">
          <div>
            <span className="status-dot teal" />
            <strong>{active}</strong>
            <small>Autorizações ativas</small>
          </div>
          <div>
            <span className="status-dot purple" />
            <strong>{pending}</strong>
            <small>Aguardando revisão</small>
          </div>
          <div>
            <span className="status-dot blue" />
            <strong>{reviews.length}</strong>
            <small>Revisões registradas</small>
          </div>
        </div>
        <div className="review-note">
          <span className="shield-icon" aria-hidden="true">
            ◇
          </span>
          <p>
            Você revisa cada recomendação.
            <small>
              {demo
                ? "Autorizações fictícias para testar o fluxo."
                : "Produtos e autorização são revalidados ao aprovar."}{" "}
              Nenhuma oferta é enviada automaticamente.
            </small>
          </p>
        </div>
        <button
          className="card-link secondary"
          onClick={() => navigate("Recomendações")}
        >
          Revisar recomendações <span aria-hidden="true">↗</span>
        </button>
      </section>
      <section className="panel dashboard-card">
        <Heading title="Pesquisa de mercado" tag="FONTES PÚBLICAS" />
        <div className="market-overview">
          <div>
            <strong>{market.products.length}</strong>
            <span>Referências de moda masculina</span>
            <small>Consulta: 02/12/2026 · Hering, C&A e Renner</small>
          </div>
          <div className="category-bars">
            {[...new Set(market.products.map((p) => p.category))].map(
              (c, i) => (
                <div key={c}>
                  <span>{c}</span>
                  <div>
                    <i
                      style={{
                        width:
                          (100 *
                            market.products.filter((p) => p.category === c)
                              .length) /
                            market.products.length +
                          "%",
                        background: accents[i],
                      }}
                    />
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
        <p className="chart-caption">
          Catálogos públicos consultados; preços sujeitos a alteração. Não são
          leads nem tendências medidas.
        </p>
        <button
          className="card-link secondary"
          onClick={() => navigate("Pesquisa de mercado")}
        >
          Abrir pesquisa <span aria-hidden="true">↗</span>
        </button>
      </section>
      <section className="panel dashboard-card setup-card">
        <Onboarding
          demo={demo}
          company={company}
          products={products}
          consents={consents}
          history={history}
          reviews={reviews}
          navigate={navigate}
        />
      </section>
    </div>
  );
}
