# Muse como IA do projeto (Meta Model API)

O SocialMatch AI usa dois provedores de geração, selecionados por `AI_PROVIDER`:

| Provedor | Variável | Modelo padrão | Uso |
|---|---|---|---|
| `gemini` (padrão) | `GEMINI_API_KEY` | `gemini-3.5-flash-lite` | Geração e classificação |
| `muse` | `MODEL_API_KEY` | `muse-spark-1.3` | Geração e classificação |

## Como funciona
- `ai.generate(role, data)` escolhe o provedor por `AI_PROVIDER` (`gemini` ou `muse`); valor inválido levanta `ValueError`.
- `ai.muse()` chama a Meta Model API (`https://api.meta.ai/v1/chat/completions`, OpenAI-compatível, auth Bearer `MODEL_API_KEY`), com `temperature: 0` e `response_format: {type: json_object}`. Se a API recusar o modo JSON (HTTP 400), tenta de novo sem ele e extrai o objeto JSON do texto. Resposta inválida levanta `ValueError('Resposta inválida do Muse')`, no mesmo padrão do Gemini.
- `ai.run()` e `rag.classify_intent()` usam `ai.generate()` por padrão, então todo o pipeline (análise, recomendação, revisão, classificação de intenção) passa a usar o provedor configurado.
- `generation_model` registrado na recomendação passa a ser o modelo do provedor ativo (`MUSE_MODEL` ou `GEMINI_MODEL`).

## Limitação: embeddings continuam no Gemini
A Model API do Muse não oferece endpoint de embeddings. A busca RAG (`rag.embed`, modelo `gemini-embedding-001`) continua exigindo `GEMINI_API_KEY`, mesmo com `AI_PROVIDER=muse`. Sem ela, a análise RAG falha com erro claro (`Configure Gemini`).

## Configuração
No `.env`:
```
AI_PROVIDER=muse
MODEL_API_KEY=<chave da Model API, gerada no dashboard da Meta>
MUSE_MODEL=muse-spark-1.3
GEMINI_API_KEY=<ainda necessária para embeddings>
```
O endpoint `/api/capabilities` expõe `muse` (chave configurada) e `ai_provider` (provedor ativo). O fluxo de homologação aceita as três variáveis e `scripts/homologation.py` tem o probe `muse_generation` (requer `HOMOLOG_MUSE_KEY`).

## Custos e chaves
A Model API é pay-as-you-go; a chave é pessoal e nunca vai para o repositório. Não há envio automático de mensagens: a IA só classifica e prepara ofertas para revisão humana, como antes.
