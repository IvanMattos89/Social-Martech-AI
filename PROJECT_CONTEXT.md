# Contexto do SocialMatch AI — 04/12/2026

## Referências e escopo

Base oficial: main em `3b6d7e5078e5825a21dadf6d9fd544dd9a7779c2`. Consolidação com `codex/monitor-publico-real` em `752fbd03847571ffac516a7a36f0c8aa1ce655c6`, que também contém o trabalho de `codex/corrigir-validacao-e-recursos`. As branches históricas permanecem preservadas.

A candidata reúne catálogo sintético de 500 produtos, regras locais de demonstração, classificação automática no RAG, oportunidades comerciais, monitor público Mastodon/Google Notícias e conexão Meta experimental. Pesquisa pública não cria leads; OAuth Meta e hashtags dependem das permissões do provedor. Nenhum envio comercial automático.

## Correção da simulação

Produtos fictícios de vestuário masculino receberam metadados explícitos. Consultas genéricas de roupa/vestuário e gênero comercial respeitam esses metadados, orçamento e estoque; não inferem atributos de pessoas. Sem produto compatível, continuam retornando no_match. Preservadas restrições específicas como jeans e algodão.

## Validação local

84 testes Python, 20 JavaScript, 11 PostgreSQL/pgvector isolados e 17 cenários Chromium aprovados. Build React aprovado. Banco isolado e navegador usam identidades/respostas simuladas. Docker indisponível localmente; consultar o CI da candidata para build e smoke tests Compose.

## Homologação real

Procedimento em docs/HOMOLOGACAO_FLUXO.md. Resultados da execução ficam em homologation-flow-results.json, sem credenciais. Login real com fixtures provisionadas não comprova cadastro/confirmação por e-mail. Não confundir o percurso validado com homologação global de produção.

## Pendências

Concorrência real, backup/restauração, carga, n8n, permissões sociais, privacidade e aprovação formal de produção. Imagens no catálogo real, paginação do painel e reaproveitamento de request_id em repetição manual continuam fora desta correção.

## Rollback

Esta candidata não altera schema nem configuração de produção. Para rollback de código após integração, reverta o merge da candidata conservando as branches originais; não reverta migrações SQL. O fixture de homologação deve ser removido por UUID após encerrar sessões.
