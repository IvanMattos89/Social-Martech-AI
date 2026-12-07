# Melhorias para homologação 1.1

## Instalação em ambiente de teste

Esta atualização exige mudança no banco e no backend em conjunto. Faça backup e valide em um projeto de homologação antes da promoção.

1. Em banco novo, execute, nesta ordem: `sql/setup.sql`, `sql/upgrade_v05.sql`, `sql/upgrade_v08.sql`, `sql/upgrade_v09.sql`, `sql/upgrade_v10.sql`, a migração de integridade e `sql/upgrade_v11.sql`. Em banco existente, execute apenas os scripts ainda não aplicados.
2. Execute uma vez `supabase/migrations/20261203002012_integrity_and_review.sql`. O arquivo foi criado com a CLI Supabase. O histórico anterior continua nos scripts SQL; não execute `supabase db reset` ou `migration up` supondo que a pasta migrations contém uma instalação completa.
3. Copie `.env.example` para `.env` somente se ainda não tiver um arquivo de configuração. Preencha Supabase e Gemini. Para usar o Muse como IA de geração, preencha também `AI_PROVIDER=muse` e `MODEL_API_KEY` (veja `docs/MUSE.md`); embeddings continuam no Gemini.
4. Execute `python scripts/configure_writer.py`. O comando preserva uma chave existente válida ou gera `SM_WRITE_SECRET` no `.env`, e cria `private-writer-key.sql` com apenas seu hash SHA-256 com sal (upgrade_v11; chaves antigas sem sal continuam válidas). Não publique `.env` nem reutilize o segredo do monitor.
5. Execute `private-writer-key.sql` como administrador no SQL Editor do projeto de homologação. O schema `sm_private` deve permanecer fora dos schemas expostos pela Data API. Não conceda acesso à tabela de chaves.
6. Reinicie o backend com o mesmo `SM_WRITE_SECRET`. Para Docker, use `docker compose up -d --build --wait`. Para desenvolvimento, use `python server_v09.py` e, em frontend, `npm ci; npm run dev`.
7. Entre no painel e siga os passos da Visão geral. URL e chave publishable do frontend precisam apontar para o mesmo projeto do backend.

Sem a migração e o segredo correspondente, a gravação de recomendações fica bloqueada. Uma variável SM_WRITE_SECRET do ambiente/container tem precedência sobre .env: mantenha os valores sincronizados. Para rotação, atualize o hash no banco e a variável do backend durante uma janela de manutenção. Não registre corpos das chamadas RPC em logs, pois a chamada de escrita contém o segredo.

## Integridade dos resultados

- O navegador pode ler os resultados da própria empresa e mudar apenas a etapa do lead. Inserção, alteração de score e exclusão direta de resultados/leads foram revogadas.
- O JWT do usuário continua obrigatório. O backend usa uma capacidade de escrita adicional de alta entropia, sem service_role. O hash fica em uma tabela privada sem permissões de leitura para clientes.
- A função pública é SECURITY INVOKER; as três funções privilegiadas ficam em sm_private, com search_path fixo, privilégios explícitos e verificação de proprietário por auth.uid(). Não adicione sm_private à Data API.
- A transação bloqueia autorização e produtos, revalida nome, descrição, preço e estoque positivo, calcula score a partir da intenção observada e grava lead, recomendação e origem juntos. Não reserva estoque nem garante disponibilidade futura.
- Request ID único por empresa evita duplicar resultados em reprocessamento. Uma repetição autorizada devolve o resultado original. A exclusão da empresa/autorização continua removendo dados relacionados por cascade.
- A aprovação humana é registrada separadamente e revalida catálogo/autorização. Registros antigos sem snapshot/request ID permanecem legíveis, mas exigem nova análise para aprovação. Nenhuma mensagem é enviada.
- Os fatos da oferta são montados a partir de nomes e preços do catálogo; o modelo recebe descrições e preços para seleção e revisão. A interpretação de interesse e a qualidade do catálogo ainda exigem revisão humana.

## Interface e indicadores

Visão geral orienta empresa, catálogo, autorização e revisão. O catálogo mostra se precisa de indexação. Histórico mostra oferta, produtos, regra de score e origem. Sessão permanece em memória com renovação e limpeza após falha/saída; um refresh tardio não reabre sessão encerrada. Resultados atrasados de carregamento são descartados após limpeza de contexto.

Mudanças de etapa geram histórico a partir desta instalação; não há reconstrução de conversões antigas. BI distingue estágio atual da coorte, número de eventos de conversão e leads distintos convertidos no período. Esses números não comprovam causalidade ou faturamento atribuído.

## Monitor e reprocessamento

Reenvios normais do mesmo evento continuam sendo duplicados. Após revisão operacional, reenvie o mesmo corpo a `/api/monitor/event` com `retry_reviewed: true`, o segredo operacional e JWT válido. Apenas falha anterior ou processamento parado há mais de 15 minutos pode ser retomado; texto e intenção precisam corresponder ao hash original. A escrita SQL usa o event_id como request ID e impede duplicação mesmo se a confirmação da primeira gravação se perder. Eventos legados sem hash não são retomados automaticamente.

SQLite retém identificadores e hashes de conteúdo por 90 dias por padrão (`MONITOR_EVENT_RETENTION_DAYS`, entre 7 e 3650). A limpeza ocorre na inicialização, em eventos e durante coleta. Após a janela, o identificador pode ser aceito novamente pelo monitor; a unicidade da recomendação no banco continua valendo enquanto o registro existir. Não há texto bruto persistido no monitor. Hash não equivale a anonimização garantida. Snapshots agregados continuam com retenção de 30 dias.

O webhook continua interno. Verificação de assinatura nativa do provedor exige um adaptador confiável e permanece pendente.

## Testes e limites

Validação local concluída: 61 testes Python, dez JavaScript, 11 de banco isolado e um fluxo em Chromium passaram; build React concluído; npm audit sem vulnerabilidades conhecidas.


- Python: `python -m unittest -v`.
- Frontend: `cd frontend; npm ci; npm test; npm run build`.
- Banco isolado: `cd tests/database; npm ci; npm test`. PGlite executa PostgreSQL e pgvector com os scripts SQL originais, dois usuários fictícios e papel anon; a autenticação Supabase é simulada no bootstrap. Testa permissões, isolamento, segredo, estoque/preço, revogação, rollback, idempotência, revisão e histórico.
- Navegador: em frontend, `npx playwright install chromium; npm run test:e2e`. Executa Chromium real com respostas HTTP simuladas, sem Gemini/Supabase reais.
- CI inclui testes Python, JS, banco, navegador, build e smoke tests Docker. A execução [47004319863](https://github.com/IvanMattos89/Social-Martech-AI/actions/runs/47004319863), no commit `12d9795`, passou por todas as etapas, incluindo Chromium, build de imagens, healthcheck e smoke tests Compose. Esses testes usam configuração sem credenciais reais e não homologam serviços externos.

O único projeto Supabase conectado foi inspecionado somente para identificar tabelas: não contém o SocialMatch e não foi alterado. Docker indisponível localmente; imagens e Compose foram executados com sucesso no GitHub Actions, com healthcheck e smoke tests HTTP. Ainda faltam testes em Supabase de homologação (Auth/Data API e concorrência em conexões distintas), Gemini, APIs sociais, n8n, recuperação de backup e carga. PGlite não substitui esses ensaios. Exclusão/exportação completas, equipes e revisão jurídica continuam pendentes. Não promover a produção apenas com os testes locais.

## Histórico de publicação

O ZIP recebido é um conjunto de snapshots antigos e não inclui estas correções. Seu script não foi executado. Não substitua silenciosamente snapshots já publicados: mantenha os arquivos históricos, registre hashes e publique esta revisão como uma nova candidata após homologação. Um push atômico por versão não torna a publicação de todo o histórico atômica. A sequência criada pelo script é uma reconstrução posterior, não evidência de datas originais de desenvolvimento.

## Revisão visual, campos e conexões reais — 02/12/2026

O painel segue a composição da referência visual fornecida: navegação superior, cartões em duas colunas, tema azul escuro com acentos roxo/ciano e guia lateral. Os módulos permanecem Dashboard/Visão geral, Monitor social, CRM Kanban, Catálogo, Autorizações, Recomendações Gemini/RAG, Business Intelligence e Pesquisa de mercado. O guia lateral é local e não simula respostas do Gemini.

### Campos e botões

A demonstração permite testar catálogo, indexação simulada, autorização fictícia, recomendação por regras locais, revisão e CRM sem credenciais. Esses registros ficam em memória e nunca são gravados como dados reais. A análise com Gemini continua exigindo sessão, empresa, autorização ativa e produto indexado. Telas informam os requisitos em vez de deixar controles inativos sem explicação.

Os testes de navegador cobrem todas as telas, campos de catálogo e autenticação, criação/seleção de empresa, monitor, autorização/revogação, intenção e necessidade, revisão, relatório/finanças/datas, duplicatas, downloads, filtros, busca de módulos, ações rápidas, guia e resoluções de 390, 800 e 1440 pixels. Os serviços nesses testes usam respostas simuladas. Também houve inspeção do painel real servido em localhost, sem erros JavaScript.

### Conexões reais

Com autorização do usuário, foi criado um projeto Supabase separado de homologação na região de São Paulo; os scripts e a migração de integridade foram aplicados e o segredo de escrita provisionado. O projeto anterior não foi alterado. A API Auth/settings respondeu HTTP 200 e a leitura anônima de produtos foi negada. O smoke SQL em tests/database/hosted-smoke.sql passou no PostgreSQL hospedado: duas identidades SQL, papel anon, isolamento, integridade de score e idempotência. Todos os dados e usuários fictícios dessa transação foram revertidos. Isso não substitui login completo via GoTrue nem testes concorrentes em conexões distintas.

O verificador de segurança do Supabase retornou apenas o aviso informativo de RLS sem política na tabela privada de chaves. A ausência de políticas é intencional para negar leitura aos clientes; não criar uma política de acesso público. Referência: https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy.

A chave Gemini foi configurada pelo usuário no .env local e validada com chamadas reais. O modelo anterior gemini-2.5-flash retornou 404 para conta nova; foi substituído por gemini-3.5-flash-lite, indicado pela resposta da API. O fluxo de análise/seleção/revisão passou com catálogo fictício; gemini-embedding-001 retornou 768 dimensões. Nenhum resultado desse teste foi persistido. Credenciais não foram versionadas. O painel carrega automaticamente apenas a URL e a chave publishable do Supabase; chaves Gemini e de escrita não são expostas.

Para usar dados próprios, entre ou cadastre-se em Configurações, confirme o e-mail se solicitado, crie a empresa, cadastre/indexe o catálogo e registre autorização documentada. Não foram criadas contas reais em nome do usuário. APIs sociais continuam sem tokens; configurar Gemini/Supabase não conecta Instagram, Facebook ou outras redes automaticamente.

### Pesquisa real de moda masculina

Pesquisa de mercado contém oito referências públicas de Hering, C&A e Renner, consultadas em 02/12/2026, com fonte por produto e exportação CSV. É uma amostra manual de catálogos, não medição de demanda. Versões consultadas podem estar em cache. Preços da busca não confirmados na página ficam separados; itens com indisponibilidade indicada são sinalizados. Produtos não foram importados para estoque nem convertidos em leads. Fontes e ressalvas estão em frontend/src/market-data.json.

## Ajuste de acesso à simulação

A simulação de produtos pode ser executada diretamente com o texto da necessidade, sem cadastro fictício de pessoa ou autorização. Sem vínculo selecionado, nenhum lead é criado. A análise real com Gemini continua exigindo login, empresa e autorização ativa. O resultado ganhou resumo legível e detalhes técnicos recolhíveis; há acesso direto a Configurações para entrar no modo real. Foram acrescentados testes de regressão para o cenário “roupa masculina” da captura enviada e para manter o bloqueio da análise real sem autorização.

## Monitor público real — 03/12/2026

O Monitor social agora abre diretamente por `/dashboard/?view=monitor` e consulta fontes públicas reais, inclusive sem login. Isso é separado do CRM e catálogo em demonstração. A primeira busca usa moda masculina, com hashtags modamasculina e menswear; tema, hashtags e período podem ser alterados.

- Mastodon: até 40 publicações públicas por hashtag, em mastodon.social, para no máximo três hashtags. A amostra é federada/global e pode conter vários idiomas. Perfis de autores não são cadastrados; o link original permite verificar a publicação. Itens sensíveis, privados, republicações e datas fora do período são excluídos.
- Google Notícias RSS: até 30 títulos por consulta, priorizando português/Brasil, separados de publicações sociais. O tema textual vale para notícias; hashtags são filtros independentes para Mastodon.
- Cada item tem fonte, data de publicação e link. Contagens de curtidas, compartilhamentos e respostas são as informadas pela instância; campos ausentes ficam sem valor. Não se estima alcance, sentimento, demanda ou intenção de compra.
- Resultados são deduplicados por URL e ordenados por data. Totais são da amostra atual, não um acumulado histórico nem o total da rede. Falhas parciais preservam apenas os resultados reais das demais fontes; ausência de resultados não gera conteúdo fictício.
- Exportação CSV respeita o filtro social/notícias selecionado e inclui origem e data da consulta. A atualização automática roda a cada cinco minutos enquanto a tela permanece aberta. Ao sair do módulo, ela para. Não há serviço público contínuo no servidor quando a interface está fechada.
- Cache apenas em memória por cinco minutos, com até 32 consultas; não há armazenamento de posts no SQLite ou Supabase. No máximo duas buscas simultâneas e 15 consultas por minuto por IP observado. Atrás de proxy, usuários podem compartilhar o mesmo limite. Os provedores podem aplicar limites adicionais.
- Rede de saída limitada a news.google.com e mastodon.social; entrada não controla hosts remotos. Redirecionamentos não são seguidos, respostas têm limite de tamanho e timeout, HTML é convertido em texto e XML com DTD/entidades é rejeitado. Fontes e trechos são tratados como conteúdo não confiável, sem execução de instruções.

Teste real realizado em 03/12/2026: o endpoint local retornou 72 URLs únicas, sendo 42 publicações sociais e 30 notícias; uma segunda consulta usou o cache. Esses números são evidência daquela coleta e podem mudar. Filtro social foi verificado no navegador com 42 resultados. Build React passou; na integração das fontes públicas, 71 testes Python e 17 cenários Chromium passaram (contagem da época; a base do PR #5 tem 84 testes Python). Os testes automatizados usam dados simulados; a consulta descrita foi executada contra os serviços reais.

Instagram, Facebook, YouTube e outros conectores privados permanecem na seção expansível de credenciais. Eles exigem tokens, recursos e permissões do provedor; configurar Gemini/Supabase não os conecta. A busca pública do Bluesky retornou 403 no teste e não foi apresentada como fonte funcional desta entrega. Não houve tentativa de contornar bloqueios.

Documentação de referência do conector público Mastodon: https://docs.joinmastodon.org/methods/timelines/#tag . Acesso público depende das configurações da instância. Mudanças ou indisponibilidade de feeds externos são mostradas como falhas, não substituídas por dados fictícios.
