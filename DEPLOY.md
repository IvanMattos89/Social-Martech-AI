## Atualização para a candidata 1.1

Consulte [MELHORIAS.md](MELHORIAS.md) para a migração obrigatória, provisionamento do segredo de escrita, validação e limitações atuais. O procedimento RC1 abaixo é histórico e não inclui o novo provisionamento. Não faça rollback apenas do código após aplicar a migração: versões anteriores de escrita são incompatíveis.

## Estado atual — 06/12/2026 (branch melhorias/avaliacao-completa, sobre o PR #5)

Verificado localmente nesta branch, antes de publicar: **101 testes Python, 21 JavaScript e 15 de banco isolado (PGlite), todos passando; 17 de ponta a ponta; build React aprovado.** O PR #5, base desta branch, tem CI verde no commit `04e10fc`. Esta branch ainda não tem execução de CI própria. O `frontend/package-lock.json` existe e o `frontend/Dockerfile` já usa `npm ci`, não `npm install`. Não há arquivos `test-results.txt`, `test-frontend.txt` ou `validation-rc.txt` no repositório; a evidência são as saídas dos testes locais e o CI do PR #5. Aplique também `sql/upgrade_v10.sql` após os scripts anteriores e, depois da migração de integridade, `sql/upgrade_v11.sql` (índice HNSW e segredo de escrita com sal). Todos os scripts são idempotentes e podem ser reaplicados; o CI aplica cada um duas vezes num Postgres com pgvector.

# V1.0 RC1 — implantação e homologação

Status: candidato à homologação, não aprovado para produção. Docker não está instalado no ambiente de criação. Build React, imagens, Compose e GitHub Actions não foram executados. 47 testes Python (incluindo quatro HTTP locais) e seis JavaScript passaram. Serviços externos não foram chamados.

## Windows / PowerShell
Instale Docker Desktop com Compose v2 e extraia o ZIP. No diretório raiz:

```powershell
Copy-Item .env.example .env
notepad .env
docker compose config -q
docker compose up -d --build --wait
docker compose ps
Invoke-RestMethod http://localhost:8080/healthz
Start-Process http://localhost:8080/dashboard/
```

Configure SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (somente publishable), GEMINI_API_KEY e um segredo MONITOR_WEBHOOK_SECRET aleatório de pelo menos 32 caracteres. Nunca publique .env. PUBLIC_ORIGIN deve corresponder exatamente à origem do navegador. Coleta e agendamento desabilitados por padrão. Use apenas um agendador. A chave Gemini permanece no backend. A interface solicita URL e chave pública do Supabase.

Em projeto Supabase de homologação, execute setup.sql, upgrade_v05.sql, upgrade_v08.sql, upgrade_v09.sql, upgrade_v10.sql, a migração de integridade e upgrade_v11.sql, em ordem, ou somente os upgrades ainda não aplicados. Faça backup antes. Não execute sobre produção sem ensaio. Nenhuma migração automática é feita pelo Compose.

## CI/CD
O workflow .github/workflows/ci.yml executa testes, build e smoke tests Compose em push, PR e execução manual. Não publica imagens nem faz deploy automático: falta destino e autorização. Para promoção, exija CI verde, revisão humana, lockfile npm revisado, auditoria de dependências e imagens por digest. O `frontend/Dockerfile` usa `npm ci` com o `package-lock.json` versionado; a resolução transitiva do frontend é reproduzível. Actions e imagens usam tags, não hashes imutáveis.

## Operação
Gateway Nginx escuta apenas no loopback do host; backend não tem porta publicada. Para acesso externo, configure proxy HTTPS autenticado e firewall, ajuste PUBLIC_ORIGIN, limites e confiança de IP no gateway. Não exponha diretamente o servidor Python. /healthz verifica apenas processo HTTP, não dependências. O limite Nginx é por IP observado; atrás de proxy pode agrupar usuários. O volume monitor-data guarda SQLite; não use down -v em ambiente com dados. Faça backup consistente com SQLite backup API e teste restauração; configure backup Supabase separadamente. Logs: docker compose logs --tail=100 backend frontend. Rollback: restaure versão anterior homologada e backup compatível; não reverta SQL destrutivamente sem plano.

## Checklist de aceite (todos pendentes salvo testes locais)
- [x] Testes unitários e HTTP locais, sem serviços externos.
- [ ] Build React, lockfile, auditoria de dependências e imagens.
- [ ] Compose build, healthcheck, smoke tests e CI remoto.
- [ ] SQL real e RLS com dois usuários e tentativas cruzadas de leitura/escrita/RPC.
- [ ] Autenticação, expiração, revogação, Gemini e pgvector reais.
- [ ] n8n Cloud com gateway HTTPS e credenciais; webhook nativo assinado e teste de replay.
- [ ] Permissões oficiais de APIs sociais e coleta autorizada.
- [ ] Revisar manipulação direta de recomendações/pontuação, retenção SQLite, estoque após análise e páginas legadas (não expostas pelo RC).
- [ ] LGPD: base legal, evidência, retenção, exclusão, exportação, contratos e revisão humana.
- [ ] Backup/restauração, carga, observabilidade, pentest e aprovação formal.

## Evidências
Os arquivos `test-results.txt`, `test-frontend.txt` e `validation-rc.txt` citados em versões anteriores não estão no repositório e não devem ser usados como evidência. Use as saídas de `python -m unittest -v`, `npm test` no frontend e em `tests/database`, `npm run build` e a execução de CI do PR/branch. Os testes HTTP usam servidor real local, não containers.
