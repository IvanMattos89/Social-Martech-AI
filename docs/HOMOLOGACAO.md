## Auditoria complementar — 03/12/2026 UTC

Consultas reais ao catálogo PostgreSQL: nove funções sm_* / sm_private verificadas. Três SECURITY DEFINER no schema privado, search_path vazio, anon sem EXECUTE. RPCs públicas de recomendação, revisão e busca sem EXECUTE para anon. Três funções auxiliares de trigger ainda têm EXECUTE para anon; revisar privilégio mínimo, sem afirmar exploração.

Advisor health: nenhum alerta. Advisor performance: três FKs sem índice de cobertura (sm_reviews.reviewer_id, sm_stage_history.actor_id, sm_stage_history.lead_id); sete índices sem uso observado, não remover sem carga representativa. [Referência](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys).

Não houve alteração de schema nesta rodada. Login GoTrue, concorrência, Gemini/RAG ponta a ponta, n8n, redes sociais, backup/restauração, carga e pentest permanecem sem aprovação. Backend localhost e credenciais externas não acessíveis nesta sessão. Não promover para produção.

## Evidências verificadas em 03/12/2026 (UTC)

- CI main no commit c0428b277a3d6d6af45cff607de5ed500c398bf8: [47024065985](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47024065985), job validate concluído com sucesso; Python, JS, PGlite, Chromium, React, Docker Compose e smoke HTTP.
- Supabase SocialMatch Homologação: nove tabelas com RLS habilitado, nenhuma com SELECT para anon. INSERT direto de leads, recomendações, revisões e histórico negado a authenticated.
- Reexecução de tests/database/hosted-smoke.sql no banco hospedado: passed (duas identidades SQL, anon, writer, score, idempotência); fixtures revertidas.
- Advisor de segurança: um INFO rls_enabled_no_policy em sm_private.backend_keys, ausência de política intencional. Não conceder acesso. [Referência](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).
- Não executados nesta rodada: login GoTrue completo, concorrência real, Gemini ponta a ponta, n8n, APIs sociais, backup/restauração, carga, pentest e revisão jurídica. Smoke Gemini anterior documentado em MELHORIAS.md não equivale a homologação completa.
- Nenhuma alteração permanente no banco; produção não aprovada.

## V1.1 RC1 — 02/12/2026

PR #1 integrado em 6dee9af27881750d0d86b307de66759cd59423bb. CI do commit cbc9ebb aprovado em [push](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013563391) e [pull request](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013569845): Python, JS, banco isolado, Chromium, React e Docker Compose. A validação do merge na main deve ser consultada em Actions. Supabase hospedado e Gemini tiveram smoke tests reportados em MELHORIAS.md; autenticação completa, concorrência, n8n, redes sociais e segurança de produção permanecem pendentes.

Instalação: siga MELHORIAS.md para a migração adicional e SM_WRITE_SECRET. Não reaplique migrações existentes. Pré-lançamento, não homologado para produção.

# Plano de homologação
Status: não aprovado para produção. Evidências históricas locais: 47 testes Python e 6 JS na RC1; não equivalem a validação de integrações.
| Teste | Critério | Estado |
|---|---|---|
| CI | testes, build e smoke Compose verdes no commit avaliado | consultar Actions |
| Supabase | dois usuários e anon; impedir acesso cruzado em CRUD e RPC | pendente |
| Consentimento | revogação concorrente bloqueia persistência; rollback atômico | pendente |
| Gemini/RAG | resposta válida, timeout, erro, estoque e relevância | pendente |
| n8n | gateway HTTPS, autenticação, replay, erro e revisão | pendente |
| APIs sociais | escopos oficiais, autorização e coleta limitada | pendente |
| Segurança | autoria de recomendações, XSS legado, rate limit, dependências, pentest | pendente |
| LGPD | evidência, retenção, exclusão, exportação e revisão jurídica | pendente |
| Operação | backup/restauração, observabilidade, carga e rollback | pendente |
Use ambiente isolado, dados fictícios, contas de teste e segredos fora do Git. Registre data, commit, cenário, esperado, observado e evidência redigida. Não promova enquanto houver bloqueadores. Consulte AUDITORIA.md e DEPLOY.md.