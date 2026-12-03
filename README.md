# SocialMatch AI — V1.1 RC1

[![CI](https://github.com/IvanMattos89/Social-Martech-AI/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/IvanMattos89/Social-Martech-AI/actions/workflows/ci.yml) ![Python](https://img.shields.io/badge/Python-3.12-blue) ![React](https://img.shields.io/badge/React-18-blue) ![Docker](https://img.shields.io/badge/Docker-Compose-blue) ![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green)

Plataforma experimental de recomendação comercial com consentimento e revisão humana. **Não homologada para produção.**

[Manual](docs/MANUAL.md) · [Arquitetura](docs/ARQUITETURA.md) · [Homologação](docs/HOMOLOGACAO.md) · [Implantação](DEPLOY.md)

## Estado da homologação — 03/12/2026

- [Demonstração pública](https://ivanmattos89.github.io/Social-Martech-AI/): [workflow Pages concluído](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47003443500). Demonstração estática, não backend de produção.
- [CI recente](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47210392898): sucesso no commit d03ad9bbf38ba1d77bda3a1981dedb8491f9a081.
- [Homologação externa](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47134998933): quatro cenários sem configuração e nove não implementados na execução registrada. O teste de URL pública foi acrescentado posteriormente e ainda não tem evidência nessa execução.
- Supabase hospedado: smoke SQL repetido com sucesso (duas identidades SQL, anon, writer, score e idempotência), sem equivaler a login real pela API.
- V1.2 em desenvolvimento: Gemini/RAG ponta a ponta, n8n e APIs sociais ainda pendentes de validação. Consulte [testes externos](docs/TESTES_EXTERNOS.md). Não homologado para produção.

## V1.1 RC1 — 02/12/2026

PR #1 integrado em 6dee9af27881750d0d86b307de66759cd59423bb. CI do commit cbc9ebb aprovado em [push](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013563391) e [pull request](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47013569845): Python, JS, banco isolado, Chromium, React e Docker Compose. A validação do merge na main deve ser consultada em Actions. Supabase hospedado e Gemini tiveram smoke tests reportados em MELHORIAS.md; autenticação completa, concorrência, n8n, redes sociais e segurança de produção permanecem pendentes.

Instalação: siga MELHORIAS.md para a migração adicional e SM_WRITE_SECRET. Não reaplique migrações existentes. Pré-lançamento, não homologado para produção.

## Histórico

| Versão | Marco | Código |
|---|---|---|
| 0.1 | Protótipo | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.1) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.1.0) |
| 0.2 | Multirredes | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.2) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.2.0) |
| 0.3 | Gemini e n8n | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.3) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.3.0) |
| 0.4 | Supabase | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.4) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.4.0) |
| 0.5 | RAG e CRM | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.5) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.5.0) |
| 0.6 | React | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.6) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.6.0) |
| 0.7 | Monitoramento | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.7) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.7.0) |
| 0.8 | BI | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.8) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.8.0) |
| 0.9 | Segurança | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v0.9) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v0.9.0) |
| 1.0-rc1 | Docker e CI | [Branch](https://github.com/IvanMattos89/Social-Martech-AI/tree/historico/v1.0-rc1) · [Tag](https://github.com/IvanMattos89/Social-Martech-AI/tree/v1.0.0-rc.1) |

## Monitor social com fontes reais

Abra `/dashboard/?view=monitor`: pesquisa pública de Mastodon por hashtag e Google Notícias RSS, sem token. A consulta inicia automaticamente, separa posts e notícias, mostra links/datas, exporta CSV e atualiza a cada cinco minutos enquanto a tela permanece aberta. Instagram e demais conectores privados continuam exigindo credenciais. Veja as limitações e evidências em [MELHORIAS.md](MELHORIAS.md).

## Painel e conexões atuais

A interface foi ajustada à referência visual e recebeu validação dos campos, demonstração funcional e pesquisa pública de moda masculina. Configurações carrega automaticamente a URL e a chave publishable do backend. O modelo de geração padrão passou a `gemini-3.5-flash-lite`; a chave Gemini fica apenas no `.env` do servidor. Consulte as evidências e os requisitos em [MELHORIAS.md](MELHORIAS.md).

## Atualização de integridade e fluxo 1.1

A instalação atual exige a migração adicional e `SM_WRITE_SECRET`. Consulte [MELHORIAS.md](MELHORIAS.md) antes de iniciar. Inclui revisão humana, proteção de score/resultados, verificação transacional do catálogo, renovação de sessão, histórico de etapas e testes de banco/navegador. As seções abaixo descrevem versões históricas.

## Documentação histórica

### V0.2
Python 3.10+, sem dependências externas. No PowerShell: `Copy-Item .env.example .env`, edite `.env` localmente e execute `python app.py`. Abra http://127.0.0.1:8765. Nunca compartilhe tokens. O servidor é apenas local, não publique sem autenticação e revisão de segurança.

14 conectores HTTP preliminares; Snapchat planejado. Instagram, Facebook, YouTube, Threads e Bluesky têm coleta agregada opcional de uma fonte configurada, limitada a uma página. Demais conectores apenas verificam um endpoint de conta/bot; não monitoram perfis. Credenciais devem ser obtidas nos portais oficiais com escopos apropriados. Versões, permissões e termos precisam ser confirmados antes do uso. Meta versão configurável. A coleta fica desabilitada por padrão. Não use para perfilar menores, identificar pessoas ou enviar publicidade não solicitada. O simulador anterior usa dados fictícios e regras locais; Gemini, n8n, Supabase e OAuth interativo não estão implementados. Não há envio de mensagens.

## Testes
`python -m unittest -v` verifica estados sem credenciais, bloqueio de coleta, extração e agregação com dados fictícios. Testes reais exigem credenciais e acesso externo. Não confundir resposta HTTP bem-sucedida com autorização comercial.

## V0.3 — Gemini e n8n
Configure GEMINI_API_KEY em .env (https://aistudio.google.com/apikey). Modelo padrão gemini-2.5-flash, alterável. Execute python app.py e abra http://127.0.0.1:8765/ai.html. Use dados fictícios. O backend local chama Gemini diretamente; o workflow n8n é uma alternativa independente, não conectado automaticamente ao frontend.

Importe workflow-n8n.json no n8n. Configure credencial Header Auth no Webhook (nome X-SocialMatch-Token, valor secreto próprio) e outra credencial Header Auth nos quatro nós HTTP (nome x-goog-api-key, valor chave Gemini). Use URL de teste e Listen for test event. Envie POST JSON com text, catalog (id, name, available), adult_confirmed e consent. Sem autorização o fluxo encerra com erro; sem produto válido também. Nenhum envio comercial automático. Revise manualmente as ofertas. Não use dados pessoais reais sem validar permissões, finalidade e termos. Desative persistência de execuções e revise segurança antes de produção. O servidor Python é apenas local, sem autenticação multiusuário.

Exemplo de corpo: {"text":"Quero correr","catalog":[{"id":"1","name":"Tênis","available":true}],"adult_confirmed":true,"consent":true}

Testes: python -m unittest -v (12 testes locais, Gemini simulado). Workflow não executado em instância n8n; APIs externas não verificadas ao vivo. Não há RAG vetorial ou Supabase nesta versão.

## V0.4 — Supabase
Crie um projeto de desenvolvimento separado. Execute `sql/setup.sql` uma única vez no SQL Editor (não é uma migração CLI). Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY no .env. Execute python app.py e abra http://127.0.0.1:8765/database.html. Informe a mesma URL e chave publishable na interface. Cadastre usuário, confirme e-mail, entre, crie empresa, produtos e autorização documentada. Use o UUID retornado para análise. O catálogo é carregado do banco pelo backend com JWT do usuário; não usa service_role. A sessão é mantida em memória e sair apenas limpa a sessão local. Cada empresa possui um proprietário; convites e papéis de equipe não implementados. Histórico editável pelo proprietário não constitui trilha de auditoria inviolável. Não use dados pessoais reais antes de validar base legal, evidência e políticas. As declarações de autorização são registros do operador, não verificação independente. Workflow n8n anterior preservado e independente. Rotas antigas são demonstração local; não exponha o servidor na internet. Testes Python simulados: python -m unittest -v. SQL e RLS ainda precisam ser executados em uma instância Supabase e testados com dois usuários distintos. Sem credenciais reais ou implantação nesta entrega.

## V0.5 — RAG e CRM
Execute `sql/setup.sql` apenas em banco novo e depois `sql/upgrade_v05.sql` uma vez (em banco V0.4, somente upgrade). Configure as mesmas credenciais da V0.4. Abra `/database.html`, faça login, cadastre produtos com descrição, copie o ID do produto e clique em Indexar produto. Edições de nome/descrição invalidam o vetor: reindexe. Registre autorização de adulto, informe ID e necessidade comercial sem dados pessoais, selecione intenção explicitamente observada e clique em Analisar com RAG. O CRM lista leads e permite alterar a etapa. A pontuação 25/65/90 é heurística, não probabilidade. Busca exata por cosseno, 768 dimensões, gemini-embedding-001, limiar inicial 0.35 não calibrado. Não há envio automático. O workflow n8n anterior continua independente, sem RAG. Persistência de lead e histórico não é atômica; concorrência e revogação entre chamadas precisam de testes adicionais. SQL e APIs reais não foram executados; testes Python usam mocks. Aplicativo local, não pronto para produção. Referências: https://supabase.com/docs/guides/ai/vector-columns e https://ai.google.dev/gemini-api/docs/embeddings.

# V0.6 — React + Tailwind

Instale Node.js 22 e Python 3.10+. Configure o mesmo Supabase no `.env` do backend e na tela Configurações (URL e chave publishable). Os scripts SQL da V0.4/V0.5 permanecem necessários; não execute novamente se já instalados.

```powershell
cd C:\SocialMatch-AI\socialmatch-v06
python app.py
```
Em outro terminal:
```powershell
cd C:\SocialMatch-AI\socialmatch-v06\frontend
npm install
npm run dev
```
Abra http://127.0.0.1:5173/dashboard/. Para servir pelo Python, execute `npm run build` e abra http://127.0.0.1:8765/dashboard/.

Modo demonstração: catálogo e CRM fictícios em memória; alterações não persistem. Monitor social usa o backend e só coleta quando habilitado. Recomendações reais exigem login, empresa, autorização ativa, produtos indexados e Gemini. Nenhuma mensagem é enviada. Sessão em memória; novo login após expiração. Não exponha o servidor local à internet.

Testes: `python -m unittest -v` na raiz e `npm test` em frontend. 23 testes Python e 6 testes JS passaram. Instalação npm bloqueada por DNS no ambiente de geração; build React, testes de navegador, lockfile e integrações reais não validados. Gere e versione package-lock.json após npm install. O workflow n8n continua independente. O monitor social não é um serviço contínuo; consultas são manuais. A interface antiga permanece disponível.

## V0.7 — Monitoramento
Execute `python server_v07.py` no lugar de app.py. Configure MONITOR_WEBHOOK_SECRET com segredo aleatório de pelo menos 32 caracteres, ALLOW_AGGREGATE_COLLECTION=true somente após autorização e MONITOR_SCHEDULER=true para polling local (900 segundos por padrão). Configure os IDs e tokens das cinco fontes existentes. Não há paginação nem deduplicação de comentários entre snapshots: contagens são amostras, não totais cumulativos. SQLite guarda snapshots agregados por 30 dias e identificadores hash de eventos sem prazo de expiração nesta versão. Logs não incluem texto ou tokens. Falhas de eventos exigem revisão manual, sem retry automático para evitar duplicar efeitos parciais do RAG. Polling faz até três tentativas, inclusive em erros permanentes.

Importe workflow-monitor-v07.json no n8n, substitua URLs por backend HTTPS protegido e configure Header Auth X-Monitor-Secret nos dois HTTP nodes e credencial independente no webhook de entrada. Desative o scheduler local se usar o n8n. O servidor local escuta somente loopback: n8n Cloud exige gateway HTTPS seguro configurado pelo operador. Não exponha o servidor de desenvolvimento diretamente. Webhook é interno, não assinatura nativa Meta/TikTok. Um adaptador confiável deve verificar origem do provedor e vincular a interação ao consentimento real antes de chamar. Envie Authorization: Bearer JWT Supabase do operador e JSON {event_id,company_id,consent_id,text,intent}; IDs UUID. Não envie eventos de menores ou sem autorização. O RAG verifica novamente o consentimento. Nenhum envio comercial automático. O frontend V0.6 permanece; status automatizado disponível via GET /api/monitor/status com segredo, ainda sem integração visual. Testes locais simulados: 29 Python + 6 JS; sem chamadas reais ou execução n8n. 

## V0.8 — Business Intelligence
Execute `sql/upgrade_v08.sql` após setup.sql e upgrade_v05.sql (somente uma vez). Inicie `python server_v08.py` e, em frontend, `npm install` e `npm run dev`. Abra http://127.0.0.1:5173/dashboard/ e entre em Business Intelligence após login e seleção da empresa. Registre receita e custos totais em BRL por dia; o relatório usa UTC e coorte de leads criados no período com estágio atual, não eventos históricos de conversão. ROI = (receita - custo)/custo, indisponível sem custo positivo. Valores manuais não comprovam atribuição causal. CSV contém indicadores agregados. Tendências são as duas últimas amostras bem-sucedidas de cada plataforma, não totais acumulados; acesso exige segredo operacional e login. Não compartilhe o segredo com clientes. Não há edição financeira na nova interface; use SQL/REST autorizado para corrigir registros. A API usa JWT do usuário e RLS, sem service role. Testes: python -m unittest -v; cd frontend; node --test src/api.test.js. 38 Python e 6 JS passaram; SQL real, APIs externas e build React não validados. Não exponha o servidor de desenvolvimento à internet.

## V0.9 — homologação
Execute `sql/upgrade_v09.sql` após os scripts anteriores, em ambiente de teste. Use exclusivamente `python server_v09.py` para esta versão. O servidor restringe IA anônima e coleta sem segredo; páginas HTML legadas não são suportadas para essas operações. No React, informe o segredo operacional no Monitor Social. Consulte AUDITORIA.md para bloqueadores. Não publique antes da homologação. Execute `python -m unittest -v` e `cd frontend; npm install; npm test; npm run build`. A instalação offline falhou neste ambiente. Não houve teste real de RLS, Gemini, APIs ou n8n.

## V1.0 RC1
Use `docker compose up -d --build --wait` após configurar .env. Consulte [DEPLOY.md](DEPLOY.md) para implantação e critérios de aceite. Não aprovado para produção.

## Versionamento

Consulte [CHANGELOG.md](CHANGELOG.md) e [RELEASE_NOTES.md](RELEASE_NOTES.md). Esta versão é uma candidata à homologação, não uma versão aprovada para produção.
