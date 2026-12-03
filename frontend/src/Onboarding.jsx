import React from "react";
export default function Onboarding({
  demo,
  company,
  products,
  consents,
  history,
  reviews,
  navigate,
}) {
  const steps = [
    ["Entrar e selecionar empresa", !demo && !!company, "Configurações"],
    [
      "Cadastrar e indexar um produto disponível",
      products.some(
        (p) => p.stock > 0 && p.embedding_model === "gemini-embedding-001",
      ),
      "Catálogo",
    ],
    [
      "Registrar uma autorização ativa",
      consents.some((c) => c.consent && c.adult_confirmed && !c.revoked_at),
      "Autorizações",
    ],
    [
      "Gerar e revisar uma recomendação",
      history.some((item) =>
        reviews.some((review) => review.recommendation_id === item.id),
      ),
      "Recomendações",
    ],
  ];
  return (
    <section className="panel space-y-3">
      <h2>Comece por aqui</h2>
      {steps.map(([label, done, tab]) => (
        <div key={label} className="flex justify-between items-center gap-2">
          <span>
            {!demo && done ? "✓" : "○"} {label}
          </span>
          <button className="secondary" onClick={() => navigate(tab)}>
            Abrir {tab}
          </button>
        </div>
      ))}
    </section>
  );
}
