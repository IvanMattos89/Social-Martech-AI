import React, { useState as S } from "react";
import { backend, supabase, request } from "./api.js";
import { dateRange, financeInput } from "./forms.js";
import { download } from "./download.js";
export default function BI({
  demo,
  company,
  token,
  config,
  getToken,
  navigate,
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [start, A] = S(today.slice(0, 8) + "01"),
    [end, B] = S(today),
    [day, D] = S(today),
    [revenue, R] = S(""),
    [cost, C] = S(""),
    [report, Q] = S(null),
    [error, E] = S(""),
    [secret, K] = S(""),
    [trends, T] = S([]),
    [busy, Busy] = S(false);
  const run = async (fn) => {
    if (busy) return;
    Busy(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E(e.message);
    } finally {
      Busy(false);
    }
  };
  const auth = () => (getToken ? getToken() : Promise.resolve(token));
  const getReport = async () => {
    dateRange(start, end);
    Q(await backend(await auth(), "bi", { company_id: company, start, end }));
  };
  const load = () => run(getReport);
  const save = () =>
    run(async () => {
      const row = financeInput(day, revenue, cost);
      await supabase(
        config,
        await auth(),
        "/rest/v1/sm_finance_daily",
        "POST",
        { company_id: company, ...row },
      );
      R("");
      C("");
      await getReport();
    });
  const exportFile = () => {
    download("socialmatch-bi.csv", report.csv, "text/csv;charset=utf-8");
  };
  if (demo || !company)
    return (
      <div className="panel">
        Entre e selecione uma empresa para consultar indicadores reais.
        <p>
          Os indicadores financeiros precisam de registros no banco; a
          demonstração não inventa faturamento.
        </p>
        {navigate && (
          <button onClick={() => navigate("Configurações")}>
            Configurar acesso real
          </button>
        )}
      </div>
    );
  return (
    <fieldset disabled={busy} className="space-y-4 min-w-0">
      <div className="panel flex flex-wrap gap-3">
        <label>
          De{" "}
          <input
            type="date"
            value={start}
            onChange={(e) => {
              A(e.target.value);
              Q(null);
            }}
          />
        </label>
        <label>
          Até{" "}
          <input
            type="date"
            value={end}
            onChange={(e) => {
              B(e.target.value);
              Q(null);
            }}
          />
        </label>
        <button onClick={load}>Gerar relatório</button>
        {report && <button onClick={exportFile}>Exportar CSV</button>}
      </div>
      {error && <p role="alert">{error}</p>}
      {report && (
        <>
          <p className="muted">{report.basis}</p>
          <div className="grid md:grid-cols-3 gap-3">
            {Object.entries(report.metrics)
              .filter(([k]) => k !== "stages")
              .map(([k, v]) => (
                <div className="panel" key={k}>
                  <p className="muted">
                    {
                      {
                        leads: "Leads",
                        converted: "Convertidos",
                        conversion_rate: "Conversão (%)",
                        recommendations: "Recomendações",
                        finance_entries: "Dias registrados",
                        conversion_events:
                          "Mudanças para convertido no período",
                        leads_converted_in_period:
                          "Leads com conversão registrada no período",
                        revenue: "Receita (R$)",
                        cost: "Custos (R$)",
                        roi: "ROI (%)",
                      }[k]
                    }
                  </p>
                  <h2 className="text-2xl">{v ?? "Sem dados"}</h2>
                </div>
              ))}
          </div>
          <div className="panel space-y-3">
            <h2>Funil por estágio atual</h2>
            {Object.entries(report.metrics.stages).map(([k, v]) => (
              <div key={k}>
                {k}: {v}
                <div
                  className="bg-teal-400 h-2 rounded"
                  style={{
                    width: (100 * v) / Math.max(1, report.metrics.leads) + "%",
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}
      <div className="panel space-y-3">
        <h2>Registro financeiro diário (BRL)</h2>
        <p className="muted">
          Informe receita e custo total atribuídos à operação. Um registro por
          dia; duplicatas são rejeitadas.
        </p>
        <label>
          Data do registro
          <input type="date" value={day} onChange={(e) => D(e.target.value)} />
        </label>
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="Receita"
          aria-label="Receita"
          value={revenue}
          onChange={(e) => R(e.target.value)}
        />
        <input
          type="number"
          min="0"
          step="0.01"
          placeholder="Custo"
          aria-label="Custo"
          value={cost}
          onChange={(e) => C(e.target.value)}
        />
        <button onClick={save}>Registrar</button>
      </div>
      <div className="panel space-y-3">
        <h2>Tendências sociais — acesso operacional</h2>
        <p className="muted">
          Amostras da instalação, não métricas de mercado nem da empresa.
        </p>
        <input
          type="password"
          placeholder="Segredo do monitor"
          value={secret}
          onChange={(e) => K(e.target.value)}
        />
        <button
          onClick={() =>
            run(async () => {
              if (secret.length < 32)
                throw Error(
                  "Informe o segredo operacional com pelo menos 32 caracteres.",
                );
              T(
                (
                  await request("/api/bi-trends", {
                    method: "POST",
                    headers: {
                      Authorization: "Bearer " + (await auth()),
                      "X-Monitor-Secret": secret,
                      "Content-Type": "application/json",
                    },
                    body: "{}",
                  })
                ).samples,
              );
              K("");
            })
          }
        >
          Consultar amostras
        </button>
        {trends.map((x) => (
          <div key={x.platform}>
            {x.platform}: {x.count} itens · variação{" "}
            {x.delta ?? "sem comparação"} ·{" "}
            {new Date(x.timestamp * 1000).toLocaleString()}
            <p>
              {Object.entries(x.topics)
                .map(([k, v]) => k + ": " + v)
                .join(" · ")}
            </p>
          </div>
        ))}
      </div>
    </fieldset>
  );
}
