# Backup e restauração

## Supabase (Postgres)
- Ative o backup do projeto no painel do Supabase (PITR quando disponível no plano) antes de qualquer migração.
- Antes de aplicar um upgrade, faça um dump: `pg_dump` com a string de conexão do projeto (pooled, usuário `postgres`) e guarde o arquivo fora do repositório, com data e versão do código.
- Restauração: crie um projeto novo ou restaure o dump no projeto existente com `psql`, reaplique apenas os scripts ainda não aplicados e rode `python -m unittest` e os testes de banco.
- Nunca reverta um script SQL destrutivamente sem um backup: prefira restaurar o dump.

## Monitor (SQLite)
- O banco do monitor vive no volume `monitor-data` (`/data/monitor.sqlite3`).
- Backup consistente com o servidor rodando: `python scripts/backup_monitor.py --db /caminho/monitor.sqlite3 --out-dir backups/`. O script usa a API de backup do sqlite3 e verifica o arquivo contando eventos e snapshots.
- Não copie o arquivo `.sqlite3` com `cp` enquanto o servidor escreve: o arquivo pode ficar inconsistente.
- Restauração: pare o backend, substitua o arquivo pelo backup verificado e reinicie. Teste a restauração num ambiente separado antes de confiar nela.
- Retenção: o monitor apaga eventos com mais de 90 dias (`MONITOR_EVENT_RETENTION_DAYS`).

## Compose
- `docker compose down` preserva o volume `monitor-data`. `docker compose down -v` **apaga** o volume e só deve ser usado em CI, com banco descartável.
- Rollback de código: restaure a versão anterior homologada e o backup compatível com ela; não reverta SQL já aplicado sem plano.
