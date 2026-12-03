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