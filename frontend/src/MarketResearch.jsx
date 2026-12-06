import React, { useState } from "react";
import data from "./market-data.json";
import { download, csv } from "./download.js";
export default function MarketResearch() {
  const [term, setTerm] = useState(""),
    [category, setCategory] = useState(""),
    [retailer, setRetailer] = useState("");
  const normalize = (value) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const filtered = data.products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!retailer || p.retailer === retailer) &&
      normalize(p.name + " " + p.material).includes(normalize(term)),
  );
  const exportRows = () =>
    download(
      "moda-masculina-2026-12-02.csv",
      csv([
        [
          "loja",
          "categoria",
          "produto",
          "preco_pagina_brl",
          "preco_busca_nao_confirmado_brl",
          "disponibilidade",
          "material",
          "observacoes",
          "fonte",
          "data_consulta",
        ],
        ...filtered.map((p) => [
          p.retailer,
          p.category,
          p.name,
          p.price_brl,
          p.search_price_brl,
          p.availability,
          p.material,
          p.notes,
          p.source,
          data.consulted_on,
        ]),
      ]),
      "text/csv;charset=utf-8",
    );
  return (
    <div className="space-y-4">
      <section className="panel space-y-3">
        <h2>Pesquisa real: {data.topic}</h2>
        <p>
          Consulta em{" "}
          {new Date(data.consulted_on + "T00:00:00").toLocaleDateString(
            "pt-BR",
          )}{" "}
          · {data.products.length} produtos ·{" "}
          {new Set(data.products.map((p) => p.retailer)).size} lojas ·{" "}
          {new Set(data.products.map((p) => p.category)).size} categorias
        </p>
        <p>{data.method}</p>
        <p>
          Referências comerciais públicas. Não são seu estoque, leads ou prova
          de demanda. Nenhum registro foi importado para o CRM.
        </p>
        <div className="flex flex-wrap gap-3">
          <label>
            Buscar produto
            <input value={term} onChange={(e) => setTerm(e.target.value)} />
          </label>
          <label>
            Categoria pesquisada
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Todas</option>
              {[...new Set(data.products.map((p) => p.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Loja pesquisada
            <select
              value={retailer}
              onChange={(e) => setRetailer(e.target.value)}
            >
              <option value="">Todas</option>
              {[...new Set(data.products.map((p) => p.retailer))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <button onClick={exportRows}>Baixar pesquisa em CSV</button>
        <p role="status">{filtered.length} produtos encontrados</p>
      </section>
      <div className="grid md:grid-cols-2 gap-3">
        {filtered.map((p) => (
          <article key={p.id} className="panel space-y-2">
            <p className="muted">
              {p.retailer} · {p.category}
            </p>
            <h2>{p.name}</h2>
            <p>
              {p.price_brl == null
                ? "Preço não confirmado na página"
                : p.price_brl.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })}
            </p>
            <p>{p.material}</p>
            <p>{p.availability}</p>
            <p className="muted">{p.notes}</p>
            <a
              className="text-teal-300 underline"
              href={p.source}
              target="_blank"
              rel="noopener noreferrer"
            >
              Consultar fonte oficial
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
