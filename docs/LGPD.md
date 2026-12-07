# LGPD — base legal, evidência, retenção, exclusão e exportação

## O que o sistema já faz
- Nenhuma análise sem autorização registrada (`adult_confirmed` e `consent`), com evidência textual obrigatória em `sm_consents`.
- A revogação (`consent=false`) marca `revoked_at` e bloqueia novas análises; a revogação não pode ser desfeita (`sm_guard_consent`).
- A exclusão direta de um consentimento por usuário autenticado é revogada desde `sql/upgrade_v10.sql`: a trilha de auditoria não pode ser apagada pelo aplicativo.
- O monitor guarda apenas hashes de identificadores de eventos, sem texto bruto, e apaga eventos com mais de 90 dias.
- Nenhuma mensagem comercial é enviada automaticamente; toda oferta passa por revisão humana.

## Exportação de um titular
Execute como administrador do banco, com o `company_id` e o `subject_ref` do titular:
`psql -v company_id='<uuid>' -v subject_ref='<ref>' -f sql/lgpd_export_subject.sql`
O script lista consentimentos, recomendações, leads e revisões do titular, sem excluir nada.

## Exclusão de um titular
1. Exporte primeiro com o script acima e confirme o titular.
2. Execute como administrador: `psql -v company_id='<uuid>' -v subject_ref='<ref>' -f sql/lgpd_delete_subject.sql`
3. Rode o script de exportação de novo: ele deve retornar zero linhas.
A exclusão apaga o consentimento e, em cascata, recomendações, leads e revisões do titular. Produtos e empresa não são apagados.

## Pendências
- Não há ainda endpoint HTTP de exportação/exclusão para o titular; o procedimento é operacional, via SQL, com acesso de administrador.
- Base legal, contratos com operadores (Supabase, Gemini, Meta) e revisão humana documentada precisam de aprovação formal antes de produção.
