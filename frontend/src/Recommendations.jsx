import React from "react";

export default function Recommendations({ history, reviews, onReview }) {
  return (
    <section className="panel space-y-4">
      <h2>Histórico e revisão humana</h2>
      <p className="muted">
        Aprovar registra sua revisão e revalida os produtos. Nenhuma mensagem é
        enviada e o estoque não é reservado.
      </p>
      {!history.length && <p>Nenhuma recomendação registrada.</p>}
      {history.map((item) => {
        const result = item.result || {};
        const review = reviews.find((r) => r.recommendation_id === item.id);
        return (
          <article
            key={item.id}
            className="border-t border-slate-700 py-3 space-y-2"
          >
            <p>
              {new Date(item.created_at).toLocaleString("pt-BR")} ·{" "}
              {review
                ? review.decision === "approved"
                  ? "Aprovada"
                  : "Rejeitada"
                : "Aguardando revisão"}
            </p>
            <p>{result.offer?.message}</p>
            <p className="muted">
              Intenção observada: {result.intent_observed || "Não registrada"} ·
              Pontuação por regra: {result.lead_score ?? "Não registrada"}
            </p>
            {(result.catalog_snapshot || []).map((p) => (
              <div key={p.id} className="flex gap-3 items-center">
                {typeof p.image_url === "string" && /^https:\/\//i.test(p.image_url) && <img src={p.image_url} alt={p.name} loading="lazy" referrerPolicy="no-referrer" className="w-20 h-20 object-contain" onError={e=>{e.currentTarget.hidden=true;}} />}
                <p>{p.name} · R$ {p.price} · {p.description}</p>
              </div>
            ))}
            <p className="muted">
              Origem: {result.provenance?.source || "Registro legado"} · Modelo:{" "}
              {result.generation_model || "Não registrado"}
            </p>
            {!review && item.request_id && (
              <div className="flex gap-2">
                <button onClick={() => onReview(item.id, "approved")}>
                  Aprovar recomendação
                </button>
                <button
                  className="secondary"
                  onClick={() => onReview(item.id, "rejected")}
                >
                  Rejeitar recomendação
                </button>
              </div>
            )}
            <details>
              <summary>Detalhes da análise</summary>
              <pre className="whitespace-pre-wrap break-all text-sm">
                {JSON.stringify(result, null, 2)}
              </pre>
            </details>
          </article>
        );
      })}
    </section>
  );
}
