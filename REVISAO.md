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
