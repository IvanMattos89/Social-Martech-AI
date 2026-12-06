-- Exportação LGPD de um titular: execute como administrador do banco.
-- Uso: psql -v company_id='<uuid>' -v subject_ref='<ref>' -f sql/lgpd_export_subject.sql
-- Não executa nenhuma exclusão; apenas lista os registros do titular.
select 'consentimento' as origem, id::text, company_id::text, subject_ref, adult_confirmed, consent, evidence, created_at, revoked_at
from public.sm_consents where company_id = :'company_id'::uuid and subject_ref = :'subject_ref'
union all
select 'recomendacao', r.id::text, r.company_id::text, c.subject_ref, null, null, null, r.created_at, null
from public.sm_recommendations r join public.sm_consents c on c.company_id = r.company_id and c.id = r.consent_id
where r.company_id = :'company_id'::uuid and c.subject_ref = :'subject_ref'
union all
select 'lead', l.id::text, l.company_id::text, c.subject_ref, null, null, null, l.created_at, null
from public.sm_leads l join public.sm_consents c on c.company_id = l.company_id and c.id = l.consent_id
where l.company_id = :'company_id'::uuid and c.subject_ref = :'subject_ref'
union all
select 'revisao', v.id::text, v.company_id::text, c.subject_ref, null, null, v.decision, v.created_at, null
from public.sm_reviews v join public.sm_recommendations r on r.id = v.recommendation_id
join public.sm_consents c on c.company_id = r.company_id and c.id = r.consent_id
where v.company_id = :'company_id'::uuid and c.subject_ref = :'subject_ref';
