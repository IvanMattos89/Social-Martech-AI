export function productInput(form) {
  const row = {
    name: form.name.trim(),
    description: form.description.trim(),
    price: Number(form.price),
    stock: Number(form.stock),
  };
  if (
    !row.name ||
    row.name.length > 200 ||
    row.description.length > 4000 ||
    String(form.price).trim() === "" ||
    String(form.stock).trim() === "" ||
    !Number.isFinite(row.price) ||
    row.price < 0 ||
    !Number.isInteger(row.stock) ||
    row.stock < 0
  )
    throw Error(
      "Preencha nome (até 200 caracteres), preço válido e estoque inteiro não negativo.",
    );
  return row;
}
export function companyInput(value) {
  const name = value.trim();
  if (!name || name.length > 120)
    throw Error("Informe o nome da empresa, com até 120 caracteres.");
  return name;
}
export function loginInput(email, password, signup) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    throw Error("Informe um e-mail válido.");
  if (!password || (signup && password.length < 6))
    throw Error(
      "Informe a senha" + (signup ? " com pelo menos 6 caracteres." : "."),
    );
  return { email: email.trim(), password };
}
export function consentInput(subject, evidence, adult, consent) {
  if (!subject.trim() || !evidence.trim() || !adult || !consent)
    throw Error(
      "Preencha referência e evidência e confirme maioridade e autorização.",
    );
  return {
    subject_ref: subject.trim(),
    evidence: evidence.trim(),
    adult_confirmed: true,
    consent: true,
  };
}
export function dateRange(start, end) {
  const date = (v) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    !Number.isNaN(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v;
  if (
    !date(start) ||
    !date(end) ||
    end < start ||
    (Date.parse(end) - Date.parse(start)) / 86400000 > 365
  )
    throw Error(
      "Escolha um período válido, de até 365 dias, com início anterior ou igual ao fim.",
    );
}
export function financeInput(day, revenue, cost) {
  dateRange(day, day);
  if (
    !String(revenue).trim() ||
    !String(cost).trim() ||
    ![+revenue, +cost].every((v) => Number.isFinite(v) && v >= 0)
  )
    throw Error("Informe receita e custo não negativos.");
  return { day, revenue, cost };
}
export function localAnalysis(text, intent, products) {
  const tokens = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 3);
  const found = products.filter(
    (p) =>
      p.stock > 0 &&
      tokens.some((t) =>
        (p.name + " " + p.description)
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .includes(t),
      ),
  );
  if (!found.length)
    return {
      status: "no_match",
      simulation: true,
      message:
        "Nenhum produto fictício corresponde ao texto. Cadastre um produto relacionado no Catálogo.",
    };
  return {
    status: "pending_human_approval",
    simulation: true,
    intent_observed: intent,
    lead_score: { compra: 90, pesquisa: 65, curiosidade: 25 }[intent],
    generation_model: "Regras locais; Gemini não foi chamado",
    provenance: { source: "simulação local" },
    catalog_snapshot: found.map((p) => ({ ...p })),
    offer: {
      message:
        "SIMULAÇÃO: " +
        found
          .map(
            (p) =>
              p.name + " — R$ " + Number(p.price).toFixed(2).replace(".", ","),
          )
          .join("; "),
    },
  };
}
export function checkLocalReview(item, products, consents) {
  if (
    !(item.result.simulation && !item.consent_id) &&
    !consents.some(
      (c) =>
        c.id === item.consent_id &&
        c.consent &&
        c.adult_confirmed &&
        !c.revoked_at,
    )
  )
    throw Error("A autorização foi revogada.");
  if (
    item.result.catalog_snapshot.some(
      (old) =>
        !products.some(
          (p) =>
            p.id === old.id &&
            p.stock > 0 &&
            p.name === old.name &&
            p.description === old.description &&
            +p.price === +old.price,
        ),
    )
  )
    throw Error("O catálogo mudou. Execute uma nova simulação.");
}
