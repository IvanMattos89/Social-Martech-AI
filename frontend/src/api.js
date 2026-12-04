export const stages = [
  "novo",
  "qualificado",
  "em_atendimento",
  "convertido",
  "perdido",
];
export const labels = [
  "Novos",
  "Qualificados",
  "Em atendimento",
  "Convertidos",
  "Perdidos",
];
export function scope(company, id) {
  if (
    !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(
      company,
    ) ||
    (id &&
      !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))
  )
    throw Error("Identificador inválido");
  return "?company_id=eq." + company + (id ? "&id=eq." + id : "");
}
export function metrics(products, leads, history) {
  return {
    products: products.length,
    leads: leads.length,
    history: history.length,
    converted: leads.filter((l) => l.stage === "convertido").length,
  };
}
export function connection(url, key) {
  if (
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    !key ||
    key.startsWith("sb_secret_")
  )
    throw Error("Informe URL e chave publishable");
  if (!key.startsWith("sb_publishable_"))
    throw Error("Use a chave publishable, não uma chave secreta");
  return url;
}
export async function request(url, opts = {}) {
  const r = await fetch(url, opts);
  const text = await r.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw Error("Resposta inválida do servidor");
  }
  if (!r.ok) {
    const message = data?.message || data?.error || "";
    if (r.status === 429)
      throw Error(
        "Limite temporário de consultas. Aguarde um minuto e tente novamente.",
      );
    if (message.includes("Catálogo alterado"))
      throw Error(
        "O produto mudou ou ficou indisponível. Execute uma nova análise.",
      );
    if (message.includes("Consentimento indisponível"))
      throw Error("A autorização foi revogada ou está indisponível.");
    if (r.status === 401) throw Error("Sessão expirada. Entre novamente.");
    if (r.status === 403)
      throw Error(
        "Acesso não permitido. Verifique sua empresa e as permissões.",
      );
    if (r.status === 409)
      throw Error(
        "Registro já existente. Atualize a tela antes de tentar novamente.",
      );
    throw Error(
      "Não foi possível concluir a operação (HTTP " + r.status + ").",
    );
  }
  return data;
}
export function supabase(config, token, path, method = "GET", body) {
  return request(connection(config.url, config.key) + path, {
    method,
    headers: {
      apikey: config.key,
      ...(token ? { Authorization: "Bearer " + token } : {}),
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
export function backend(token, path, body, secret) {
  return request("/api/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { "X-Monitor-Secret": secret } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
}
