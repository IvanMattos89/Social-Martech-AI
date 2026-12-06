# Revisão e correções — 02/12/2026

Revisão local do backend HTTP, monitor SQLite, relatórios, frontend React e configuração de build/CI. Não constitui auditoria exaustiva nem homologação de produção.

## Problemas corrigidos

- Conexões SQLite não eram fechadas: o contexto nativo apenas confirma ou desfaz a transação. Isso mantinha recursos abertos e provocava 11 erros na suíte no Windows. Monitor.connect agora fecha a conexão em finally e preserva commit/rollback, inclusive nos relatórios que usam essa conexão.
- Comparação do segredo do monitor podia lançar TypeError com caracteres não ASCII. A comparação constante agora recebe bytes UTF-8.
- Vite 6.4.1 e PostCSS 8.5.6 tinham alertas de segurança no npm audit. Atualizados para 6.4.6 e 8.5.34, respectivamente, sem troca de versão principal.
- Dependências transitivas não tinham lockfile. package-lock.json foi gerado e Docker/CI passaram a usar npm ci para instalação reproduzível.

## Validação

- Python 3.14 no Windows: 50 testes passaram (47 existentes e três novos para fechamento, rollback e segredo Unicode).
- Node: seis testes JavaScript passaram.
- Compilação React/Vite de produção validada localmente.
- npm audit após as atualizações: nenhuma vulnerabilidade conhecida reportada.
- Nenhuma credencial real ou serviço remoto foi usado nos testes.

## Pendências de homologação

Docker indisponível neste ambiente: imagens e Compose não executados. SQL/RLS com dois usuários, Gemini, APIs sociais e n8n continuam sem testes reais. Os bloqueadores de produção de AUDITORIA.md continuam aplicáveis, incluindo autoria das recomendações, retenção dos identificadores de eventos e revisão dos fluxos de consentimento. Nenhuma migração ou alteração em banco remoto foi feita.

As evidências históricas de versões anteriores no README e DEPLOY permanecem como registro; este documento registra a validação desta revisão.

## Validação da candidata 1.1

Após as melhorias descritas em MELHORIAS.md: 61 testes Python, dez testes JavaScript, 11 testes PostgreSQL/pgvector isolados e um fluxo completo em Chromium passaram. Build React passou e npm audit não apontou vulnerabilidades conhecidas. Banco usa autenticação simulada; navegador usa respostas HTTP simuladas. SQL de produção, APIs reais e Docker continuam sem homologação. As evidências de 50 testes acima referem-se à revisão anterior.

## CI remoto da implementação 1.1

O [run 47004319863](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47004319863), commit `12d9795`, passou em todas as etapas: testes Python/JS/banco/Chromium, build React, build de imagens e smoke tests Docker Compose. Supera a pendência de execução de containers registrada acima; integrações reais, concorrência e homologação externa continuam pendentes.

## Revisão de campos, referência visual e APIs reais

62 testes Python, 15 JavaScript e 11 cenários de navegador passaram, além dos 11 testes de banco isolado já validados. O build React passou. Gemini foi testado ao vivo com catálogo fictício e embeddings de 768 dimensões. Supabase de homologação dedicado foi criado e configurado com autorização; API de autenticação e smoke SQL com duas identidades e anon foram verificados sem preservar os dados fictícios. O guia lateral usa respostas locais. Consulte MELHORIAS.md para separar essas evidências dos testes simulados e conhecer os limites restantes.

## Monitor público

71 testes Python e 17 cenários de navegador passaram na integração das fontes públicas (contagem da época; a base do PR #5 tem 84 testes Python). Endpoint HTTP local testado com coleta real: 72 links únicos (42 sociais e 30 notícias), com deduplicação, datas e links; cache confirmado na segunda consulta. O navegador confirmou o filtro social com 42 itens. A coleta não depende de chaves e não cria leads. Limites, fontes e credenciais ainda necessárias estão em MELHORIAS.md.
