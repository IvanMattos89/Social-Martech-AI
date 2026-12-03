## V1.1 RC1 — 02/12/2026

PR #1 integrado em 6dee9af27881750d0d86b307de66759cd59423bb. CI do commit cbc9ebb aprovado em [push](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013563391) e [pull request](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013569845): Python, JS, banco isolado, Chromium, React e Docker Compose. A validação do merge na main deve ser consultada em Actions. Supabase hospedado e Gemini tiveram smoke tests reportados em MELHORIAS.md; autenticação completa, concorrência, n8n, redes sociais e segurança de produção permanecem pendentes.

Instalação: siga MELHORIAS.md para a migração adicional e SM_WRITE_SECRET. Não reaplique migrações existentes. Pré-lançamento, não homologado para produção.

## 1.1.0-rc.1 — integridade e fluxo

- Escrita de resultados restrita ao backend, snapshots comerciais e validação transacional.
- Revisão humana imutável, histórico de etapas e métricas de eventos de conversão.
- Renovação de sessão, passos iniciais e status de indexação no catálogo.
- Reprocessamento operacional com idempotência e retenção configurável no monitor.
- Testes PostgreSQL/pgvector isolados e fluxo completo em Chromium, incluídos no CI.
- Migração e segredo de escrita obrigatórios: consulte MELHORIAS.md.

# Histórico de versões

## v1.0.0-rc.1 — 2026-12-02
Docker, Compose, Nginx, CI GitHub Actions, health check e testes HTTP. 53 testes locais reportados; homologação externa pendente.

## v0.9
Revisão de segurança, autenticação, persistência transacional e proteção HTTP.
## v0.8
Business Intelligence, ROI, conversão, tendências e CSV.
## v0.7
Monitoramento periódico, webhooks internos e n8n.
## v0.6
Frontend React/Tailwind e CRM Kanban.
## v0.5
RAG, pgvector e classificação de leads.
## v0.4
Supabase, autenticação e persistência.
## v0.3
Gemini e agentes especializados.
## v0.2
Conectores sociais preliminares.
## v0.1
Protótipo local.

Este histórico descreve entregas de código, não tags ou commits históricos publicados.
