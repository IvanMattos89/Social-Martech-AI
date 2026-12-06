-- Exclusão LGPD de um titular: execute como administrador do banco, APÓS
-- exportar os dados com sql/lgpd_export_subject.sql e confirmar o titular.
-- Uso: psql -v company_id='<uuid>' -v subject_ref='<ref>' -f sql/lgpd_delete_subject.sql
-- A exclusão do consentimento apaga em cascata recomendações, leads e
-- revisões do titular. Não apaga produtos nem a empresa. A revogação
-- (consent=false) é o caminho normal; a exclusão é para pedido do titular.
begin;
delete from public.sm_consents where company_id = :'company_id'::uuid and subject_ref = :'subject_ref';
commit;
-- Confira com o script de exportação: ele deve retornar zero linhas.
