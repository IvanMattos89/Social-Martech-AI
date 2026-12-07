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
  const normalize = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = normalize(text);
  const stop = new Set("achei interessante essa esse isso quero comprar estou pesquisando para uma umas com mais muito colecao produto produtos gostaria preciso buscar procurando".split(" "));
  const tokens = q.split(/\W+/).filter(t => t.length > 3 && !stop.has(t));
  const words = (v) => new Set(normalize(v).split(/\W+/));
  const groups = [["verao","praia","calor"],["academia","corrida","treino","fitness"],["trabalho","escritorio","social"],["frio","inverno","agasalho"],["viagem","turismo","bagagem"],["jardim","plantas","jardinagem"]];
  const expanded = groups.filter(g => g.some(t => words(q).has(t))).flat();
  const budgetMatch = q.match(/(?:ate|no maximo|limite de)\s*(?:r\$\s*)?(\d+(?:\.\d{3})*(?:,\d{1,2})?)(?![\d.,])/);
  const budget = budgetMatch ? Number(budgetMatch[1].replace(/\./g,"").replace(",",".")) : null;
  const inferred = /\b(nao quero comprar|nao vou comprar|sem interesse)\b/.test(q) ? "curiosidade" : /\b(comprar|adquirir|encomendar)\b/.test(q) ? "compra" : /\b(pesquisando|pesquisar|comparar|procurando|buscando)\b/.test(q) ? "pesquisa" : "curiosidade";
  const chosen = intent === "auto" ? inferred : intent;
  const garment = /\b(roupa|roupas|vestuario)\b/.test(q);
  const masculine = /\b(masculino|masculina|masculinos|masculinas)\b/.test(q);
  const feminine = /\b(feminino|feminina|femininos|femininas)\b/.test(q);
  const specific = ["jeans","chino","linho","algodao","bluetooth","denim","sarja","alfaiataria"].filter(t=>words(q).has(t));
  const types = ["calca","camiseta","camisa","bermuda","fone","vestido","tenis","sapato","mochila"].filter(t=>words(q).has(t));
  const found = products.filter(p => Number.isFinite(+p.price) && +p.price >= 0 && p.stock > 0 && (budget === null || +p.price <= budget)).map(p => {
    const name = words(p.name), all = words(p.name+" "+p.description);
    if (garment && !["roupa","roupas","vestuario"].some(t=>all.has(t))) return {p,score:0,reason:""};
    if (masculine && !["masculino","masculina","masculinos","masculinas"].some(t=>all.has(t))) return {p,score:0,reason:""};
    if (feminine && !["feminino","feminina","femininos","femininas"].some(t=>all.has(t))) return {p,score:0,reason:""};
    if (!specific.every(t=>all.has(t)) || (types.length && !types.some(t=>name.has(t)))) return {p,score:0,reason:""};
    const direct = tokens.filter(t => all.has(t));
    const context = expanded.filter(t => all.has(t));
    return {p, score: direct.reduce((s,t)=>s+(name.has(t)?5:2),0)+context.length, reason: [...new Set([...direct,...context])].join(", ")};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score || a.p.price-b.p.price).slice(0,3);
  if (!found.length) return {status:"no_match",simulation:true,intent_observed:chosen,message:"Nenhum produto fictício compatível com o texto, orçamento e estoque."};
  return {
    status:"pending_human_approval", simulation:true, intent_observed:chosen,
    lead_score:{compra:90,pesquisa:65,curiosidade:25}[chosen],
    generation_model:"Regras locais contextuais; Gemini não foi chamado",
    provenance:{source:"simulação local"}, budget,
    catalog_snapshot:found.map(x=>({...x.p})),
    offer:{message:"SIMULAÇÃO: "+found.map(({p,reason})=>p.name+" — R$ "+Number(p.price).toFixed(2).replace(".",",")+" (associação: "+reason+")").join("; ")}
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
