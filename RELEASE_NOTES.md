## V1.1 RC1 — 02/12/2026

PR #1 integrado em 6dee9af27881750d0d86b307de66759cd59423bb. CI do commit cbc9ebb aprovado em [push](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013563391) e [pull request](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013569845): Python, JS, banco isolado, Chromium, React e Docker Compose. A validação do merge na main deve ser consultada em Actions. Supabase hospedado e Gemini tiveram smoke tests reportados em MELHORIAS.md; autenticação completa, concorrência, n8n, redes sociais e segurança de produção permanecem pendentes.

Instalação: siga MELHORIAS.md para a migração adicional e SM_WRITE_SECRET. Não reaplique migrações existentes. Pré-lançamento, não homologado para produção.

## Candidata 1.1.0-rc.1

Atualização com mudança incompatível no contrato de escrita do banco. Aplique a migração e provisione o segredo conforme [MELHORIAS.md](MELHORIAS.md). Resultados antigos permanecem legíveis, mas não podem ser aprovados pelo novo fluxo sem nova análise. Ainda não homologada para produção.

# SocialMatch AI V1.0 RC1

Pré-lançamento para homologação. Inclui frontend React, backend Python, RAG, CRM, BI, monitoramento, Docker e CI.

53 testes locais reportados na RC1. Build Docker/React, GitHub Actions, Supabase/RLS, Gemini e n8n reais ainda precisam de validação. Não aprovado para produção comercial. Consulte DEPLOY.md e AUDITORIA.md.
