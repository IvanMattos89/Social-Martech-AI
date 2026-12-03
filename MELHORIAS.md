# Melhorias para homologação 1.1

## Instalação em ambiente de teste

Esta atualização exige mudança no banco e no backend em conjunto. Faça backup e valide em um projeto de homologação antes da promoção.

1. Em banco novo, execute, nesta ordem: `sql/setup.sql`, `sql/upgrade_v05.sql`, `sql/upgrade_v08.sql`, `sql/upgrade_v09.sql`. Em banco existente, execute apenas os scripts ainda não aplicados.
2. Execute uma vez `supabase/migrations/20261203002012_integrity_and_review.sql`. O arquivo foi criado com a CLI Supabase. O histórico anterior continua nos scripts SQL; não execute `supabase db reset` ou `migration up` supondo que a pasta migrations contém uma instalação completa.
3. Copie `.env.example` para `.env` somente se ainda não tiver um arquivo de configuração. Preencha Supabase e Gemini.
4. Execute `python scripts/configure_writer.py`. O comando preserva uma chave existente válida ou gera `SM_WRITE_SECRET` no `.env`, e cria `private-writer-key.sql` com apenas seu hash SHA-256. Não publique `.env` nem reutilize o segredo do monitor.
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
