import React, { useEffect, useRef, useState } from "react";
import { request } from "./api.js";
import { csv, download } from "./download.js";
const stamp = (value) => new Date(value).toLocaleString("pt-BR");
export default function SocialMonitor() {
  const [query, Q] = useState("moda masculina"),
    [days, D] = useState("30"),
    [tags, T] = useState("modamasculina,menswear");
  const [data, Data] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [filter, F] = useState("all"),
    [auto, A] = useState(true);
  const sequence = useRef(0),
    controller = useRef(null),
    last = useRef({
      query: "moda masculina",
      days: "30",
      tags: "modamasculina,menswear",
    });
  const search = async (values) => {
    const topic = values.query.trim();
    if (topic.length < 2 || topic.length > 120) {
      E("Informe um tema com 2 a 120 caracteres.");
      return;
    }
    const hashtags = values.tags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);
    if (
      hashtags.length > 3 ||
      hashtags.some((t) => !/^[\p{L}\p{N}_]{2,40}$/u.test(t))
    ) {
      E(
        "Informe até 3 hashtags, com 2 a 40 letras ou números, separadas por vírgula.",
      );
      return;
    }
    const version = ++sequence.current;
    controller.current?.abort();
    controller.current = new AbortController();
    B(true);
    E("");
    Data(null);
    try {
      const params = new URLSearchParams({
        q: topic,
        days: values.days,
        tags: values.tags,
      });
      const result = await request("/api/social/search?" + params, {
        signal: controller.current.signal,
      });
      if (!Array.isArray(result?.items) || !Array.isArray(result?.sources))
        throw Error(
          "O servidor não retornou uma pesquisa válida. Atualize o painel ou tente novamente.",
        );
      if (version !== sequence.current) return;
      Data(result);
      last.current = { ...values, query: topic };
    } catch (ex) {
      if (version === sequence.current && ex.name !== "AbortError")
        E(ex.message);
    } finally {
      if (version === sequence.current) B(false);
    }
  };
  useEffect(() => {
    search(last.current);
    return () => {
      ++sequence.current;
      controller.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => search(last.current), 300000);
    return () => clearInterval(timer);
  }, [auto]);
  const items = (data?.items || []).filter(
    (item) => filter === "all" || item.type === filter,
  );
  const exportRows = () =>
    download(
      "monitor-social.csv",
      csv([
        [
          "tema",
          "tipo",
          "fonte",
          "titulo",
          "trecho",
          "publicado_em",
          "consultado_em",
          "criterio",
          "curtidas",
          "compartilhamentos",
          "respostas",
          "link",
        ],
        ...items.map((i) => [
          data.query,
          i.type,
          i.source,
          i.title,
          i.excerpt,
          i.published_at,
          data.collected_at,
          i.matched_by,
          i.likes,
          i.shares,
          i.replies,
          i.url,
        ]),
      ]),
      "text/csv;charset=utf-8",
    );
  return (
    <div className="space-y-4">
      <section className="panel space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>Monitoramento com dados reais</h2>
          <span className="small-tag">FONTES PÚBLICAS · SEM TOKEN</span>
        </div>
        <p className="muted">
          Publicações públicas do Mastodon por hashtag e notícias do Google
          Notícias via RSS. A busca funciona também no modo demonstração; os
          resultados abaixo vêm das fontes, não do catálogo fictício.
        </p>
        <p className="muted">
          Notícias priorizam a busca em português para o Brasil. A amostra do
          Mastodon é global e pode conter outros idiomas.
        </p>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            search({ query, days, tags });
          }}
        >
          <fieldset disabled={busy} className="grid md:grid-cols-3 gap-3">
            <label>
              Tema monitorado
              <input
                value={query}
                maxLength={120}
                required
                minLength={2}
                onChange={(e) => Q(e.target.value)}
                placeholder="Ex.: moda masculina"
              />
            </label>
            <label>
              Período da pesquisa
              <select value={days} onChange={(e) => D(e.target.value)}>
                <option value="7">Últimos 7 dias</option>
                <option value="30">Últimos 30 dias</option>
                <option value="90">Últimos 90 dias</option>
              </select>
            </label>
            <label>
              Hashtags sociais
              <input
                value={tags}
                maxLength={124}
                onChange={(e) => T(e.target.value)}
                placeholder="modamasculina,menswear"
              />
            </label>
          </fieldset>
          <p className="muted">
            O tema pesquisa notícias. As hashtags pesquisam publicações sociais;
            use até três, separadas por vírgula. Os filtros são independentes.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={busy}>
              {busy ? "Consultando fontes…" : "Buscar dados reais"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy || !data}
              onClick={() => search(last.current)}
            >
              Atualizar resultados
            </button>
            <label className="flex items-center gap-2">
              <input
                className="w-auto"
                type="checkbox"
                checked={auto}
                onChange={(e) => A(e.target.checked)}
              />
              Atualizar a cada 5 minutos enquanto esta tela estiver aberta
            </label>
          </div>
        </form>
        {busy && (
          <p role="status">
            Buscando notícias e publicações públicas. Isso pode levar alguns
            segundos.
          </p>
        )}
        {error && (
          <p role="alert" className="text-amber-300">
            {error}
          </p>
        )}
        {data && (
          <p className="muted">
            Consulta: {stamp(data.collected_at)} ·{" "}
            {data.cached
              ? "Resultado do cache de até 5 minutos"
              : "Nova consulta às fontes"}{" "}
            · Tema: {data.query}
          </p>
        )}
      </section>
      {data && (
        <>
          <div className="grid sm:grid-cols-3 gap-3">
            {[
              ["Resultados únicos", data.summary.total],
              ["Publicações sociais", data.summary.social],
              ["Notícias", data.summary.news],
            ].map(([label, value]) => (
              <div className="panel" key={label}>
                <p className="muted">{label}</p>
                <strong className="text-3xl">{value}</strong>
                <p className="muted">Nesta amostra</p>
              </div>
            ))}
          </div>
          <div className="grid md:grid-cols-3 gap-3">
            {data.sources.map((source) => (
              <div className="panel space-y-2" key={source.name}>
                <h2>{source.name}</h2>
                <p
                  className={
                    source.status === "ok" ? "text-teal-300" : "text-amber-300"
                  }
                >
                  {source.status === "ok"
                    ? "Consulta concluída · " +
                      source.returned +
                      " itens antes da deduplicação"
                    : "Fonte indisponível" +
                      (source.http_status
                        ? " · HTTP " + source.http_status
                        : "")}
                </p>
                <p className="muted">{source.detail}</p>
              </div>
            ))}
          </div>
          {data.status === "unavailable" && (
            <p role="alert" className="panel text-amber-300">
              Nenhuma fonte respondeu nesta tentativa. Tente novamente em alguns
              minutos. Nenhum resultado foi inventado.
            </p>
          )}
          {data.status === "partial" && (
            <p role="status" className="panel">
              Algumas fontes falharam. Os resultados das fontes disponíveis são
              mostrados abaixo.
            </p>
          )}
          <section className="panel space-y-3">
            <p className="muted">{data.limitations}</p>
            <div className="flex flex-wrap justify-between items-center gap-3">
              <label>
                Filtrar resultados
                <select value={filter} onChange={(e) => F(e.target.value)}>
                  <option value="all">Todos</option>
                  <option value="social">Somente publicações sociais</option>
                  <option value="news">Somente notícias</option>
                </select>
              </label>
              <button
                className="secondary"
                disabled={!items.length}
                onClick={exportRows}
              >
                Exportar monitor em CSV
              </button>
            </div>
            <p role="status">{items.length} resultados exibidos</p>
          </section>
          {!items.length && data.status !== "unavailable" && (
            <p className="panel">
              Nenhum resultado nesta amostra e período. Amplie o período ou
              ajuste tema e hashtags. Isso não significa ausência de publicações
              em toda a rede.
            </p>
          )}
          <div className="grid md:grid-cols-2 gap-3">
            {items.map((item) => (
              <article className="panel space-y-3" key={item.url}>
                <p className="muted">
                  {item.type === "social" ? "PUBLICAÇÃO SOCIAL" : "NOTÍCIA"} ·{" "}
                  {item.source}
                </p>
                <h2>{item.title}</h2>
                {item.excerpt && <p>{item.excerpt}</p>}
                <p className="muted">
                  Publicado: {stamp(item.published_at)} · Critério:{" "}
                  {item.matched_by}
                </p>
                {item.type === "social" && (
                  <p className="muted">
                    Curtidas: {item.likes ?? "não informado"} ·
                    Compartilhamentos: {item.shares ?? "não informado"} ·
                    Respostas: {item.replies ?? "não informado"}
                    <br />
                    Contagens informadas pela instância; não são alcance nem
                    conversões.
                  </p>
                )}
                <a
                  className="text-teal-300 underline"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir publicação original
                </a>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
