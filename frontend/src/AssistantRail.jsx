import React, { useState } from "react";
export default function AssistantRail({ navigate, capabilities }) {
  const [text, setText] = useState(""),
    [messages, setMessages] = useState([
      {
        role: "assistant",
        text: "Olá! Posso orientar você pelo catálogo, CRM e recomendações. Qual etapa quer explorar?",
      },
    ]);
  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    const query = text.trim();
    const normalized = query
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    let target = null,
      answer;
    if (/monitor|rede.?social|publicac|noticia/.test(normalized)) {
      target='Monitor social';
      answer='O monitor consulta publicações públicas do Mastodon e notícias, com filtros e exportação CSV, sem tokens. Instagram e Facebook ficam nos conectores com credenciais.';
    } else if (/moda|mercado|pesquis/.test(normalized)) {
      target = "Pesquisa de mercado";
      answer =
        "A pesquisa reúne 8 referências públicas de moda masculina, com fontes e ressalvas de preço.";
    } else if (/catalog|produto|estoque/.test(normalized)) {
      target = "Catálogo";
      answer =
        "Cadastre nome, descrição, preço e estoque. Para análise real, indexe o produto com Gemini.";
    } else if (/autoriz|consent/.test(normalized)) {
      target = "Autorizações";
      answer =
        "Registre a referência e a evidência da autorização. Na demonstração, use apenas dados fictícios.";
    } else if (/crm|lead/.test(normalized)) {
      target = "CRM";
      answer =
        "No CRM, você pode acompanhar e alterar as etapas dos leads da empresa selecionada.";
    } else if (/relatorio|receita|custo|bi/.test(normalized)) {
      target = "Business Intelligence";
      answer =
        "Os relatórios reais exigem login, empresa selecionada e registros financeiros no banco.";
    } else if (/api|configur|conect|gemini|supabase/.test(normalized)) {
      target = "Configurações";
      answer =
        "Abra Configurações para verificar o backend e entrar no Supabase. A chave Gemini permanece no servidor.";
    } else if (/analise|recomend/.test(normalized)) {
      target = "Recomendações";
      answer =
        "Na demonstração, descreva o produto e clique em Simular, sem cadastrar autorização. Para Gemini real, entre em Configurações e selecione uma autorização ativa.";
    } else
      answer =
        "Posso orientar sobre catálogo, autorizações, recomendações, CRM, pesquisa de mercado e relatórios. Este guia usa respostas locais.";
    setMessages((old) => [
      ...old.slice(-7),
      { role: "user", text: query },
      { role: "assistant", text: answer, target },
    ]);
    setText("");
  };
  return (
    <aside className="assistant-rail">
      <div className="assistant-hero">
        <p>Assistente do painel</p>
        <span className="assistant-orb" aria-hidden="true">
          <svg viewBox="0 0 60 60">
            <rect x="10" y="18" width="40" height="30" rx="14" />
            <path d="M30 18V10m-20 23H5m45 0h5M23 39h14" />
            <circle cx="23" cy="30" r="2" />
            <circle cx="37" cy="30" r="2" />
          </svg>
        </span>
        <small>Seu guia no SocialMatch</small>
      </div>
      <div className="assistant-tabs">
        <span>Guia rápido</span>
        <small>Respostas locais</small>
      </div>
      <div className="assistant-messages" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={"assistant-message " + m.role}>
            <small>{m.role === "user" ? "Você" : "SocialMatch"}</small>
            <p>{m.text}</p>
            {m.target && (
              <button className="secondary" onClick={() => navigate(m.target)}>
                Abrir {m.target}
              </button>
            )}
          </div>
        ))}
      </div>
      <form className="assistant-input" onSubmit={submit}>
        <input
          aria-label="Pergunta ao guia do painel"
          placeholder="Como posso começar?"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          aria-label="Enviar pergunta ao guia"
          disabled={!text.trim()}
          type="submit"
        >
          ↑
        </button>
      </form>
      <div className="quick-actions">
        <h2>Ações rápidas</h2>
        <div>
          <button onClick={() => navigate("Recomendações")}>
            <span aria-hidden="true">✧</span>Analisar necessidade
          </button>
          <button onClick={() => navigate("Business Intelligence")}>
            <span aria-hidden="true">▤</span>Ver relatórios
          </button>
          <button onClick={() => navigate("Pesquisa de mercado")}>
            <span aria-hidden="true">▥</span>Pesquisar mercado
          </button>
          <button onClick={() => navigate("Catálogo")}>
            <span aria-hidden="true">▧</span>Ver catálogo
          </button>
        </div>
      </div>
      <div className="assistant-system">
        <span className="status-dot teal" />
        <p>
          Configuração do sistema
          <small>
            Gemini {capabilities?.gemini ? "configurado" : "pendente"} · Muse {capabilities?.muse ? "configurado" : "pendente"} · Supabase {capabilities?.database ? "configurado" : "pendente"}
          </small>
        </p>
      </div>
    </aside>
  );
}
