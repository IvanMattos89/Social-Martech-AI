begin;
-- Apply only after sql/setup.sql, upgrade_v05.sql, upgrade_v08.sql, upgrade_v09.sql.
create schema if not exists sm_private;
revoke all on schema sm_private from public, anon;
grant usage on schema sm_private to authenticated;
create table if not exists sm_private.backend_keys (
 id boolean primary key default true check(id),
 secret_hash bytea not null check(octet_length(secret_hash)=32)
);
alter table sm_private.backend_keys enable row level security;
revoke all on sm_private.backend_keys from public, anon, authenticated;
-- No default key: installation fails closed until the operator provisions a hash.

do $$ begin
 if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='sm_recommendations' and column_name='request_id') then alter table public.sm_recommendations add column request_id uuid; end if;
end $$;
create unique index if not exists sm_recommendations_request on public.sm_recommendations(company_id,request_id);
revoke insert,update,delete on public.sm_recommendations from public,anon,authenticated;
revoke insert,update,delete on public.sm_leads from public,anon,authenticated;
grant update(stage) on public.sm_leads to authenticated;
drop function if exists public.sm_record_recommendation(uuid,uuid,integer,jsonb);

create or replace function sm_private.record_recommendation(p_company uuid,p_consent uuid,p_request uuid,p_result jsonb,p_write_secret text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid(); previous public.sm_recommendations%rowtype;
 snapshot jsonb; product public.sm_products%rowtype; final_result jsonb; score integer; selected jsonb;
begin
 if actor is null or not exists(select 1 from public.sm_companies where id=p_company and owner_id=actor) then
  raise exception 'Empresa inacessível' using errcode='42501';
 end if;
 if p_write_secret is null or length(p_write_secret)<32 or not exists(
  select 1 from sm_private.backend_keys where secret_hash=pg_catalog.sha256(pg_catalog.convert_to(p_write_secret,'UTF8'))
 ) then raise exception 'Escrita exclusiva do backend' using errcode='42501'; end if;
 -- Consent lock serializes both revocation and retries of the same request.
 perform 1 from public.sm_consents where company_id=p_company and id=p_consent and consent and adult_confirmed and revoked_at is null for update;
 if not found then raise exception 'Consentimento indisponível'; end if;
 if p_request is null then raise exception 'Request ID obrigatório'; end if;
 select * into previous from public.sm_recommendations where company_id=p_company and request_id=p_request;
 if found then
  if previous.consent_id<>p_consent then raise exception 'Request ID de outra autorização'; end if;
  return previous.result;
 end if;
 if p_result->>'status' is distinct from 'pending_human_approval' then raise exception 'Resultado inválido'; end if;
 score := case p_result->>'intent_observed' when 'compra' then 90 when 'pesquisa' then 65 when 'curiosidade' then 25 else null end;
 if score is null then raise exception 'Intenção inválida'; end if;
 selected := p_result->'recommendation'->'product_ids';
 if jsonb_typeof(selected) is distinct from 'array' then raise exception 'Seleção inválida'; end if;
 if jsonb_typeof(p_result->'catalog_snapshot') is distinct from 'array' then raise exception 'Catálogo inválido'; end if;
 if jsonb_array_length(selected) not between 1 and 8 or jsonb_array_length(selected)<>jsonb_array_length(p_result->'catalog_snapshot') then raise exception 'Seleção inválida'; end if;
 if (select count(distinct x) from jsonb_array_elements_text(selected) x)<>jsonb_array_length(selected) then raise exception 'Produtos repetidos'; end if;
 -- Deterministic product order avoids deadlocks between different consents.
 for snapshot in select value from jsonb_array_elements(p_result->'catalog_snapshot') order by value->>'id' loop
  if not selected @> jsonb_build_array(snapshot->>'id') then raise exception 'Produto não selecionado'; end if;
  select * into product from public.sm_products where id=(snapshot->>'id')::uuid and company_id=p_company for update;
  if not found or product.stock<=0 or product.name is distinct from snapshot->>'name'
    or product.description is distinct from snapshot->>'description' or product.price is distinct from (snapshot->>'price')::numeric then
   raise exception 'Catálogo alterado: execute nova análise';
  end if;
 end loop;
 if (select count(distinct value->>'id') from jsonb_array_elements(p_result->'catalog_snapshot'))<>jsonb_array_length(selected) then raise exception 'Snapshot repetido'; end if;
 final_result := p_result || jsonb_build_object('lead_score',score,'request_id',p_request,'provenance',jsonb_build_object('source','socialmatch-backend','version','1.1','actor_id',actor,'recorded_at',now()));
 insert into public.sm_leads(company_id,consent_id,score) values(p_company,p_consent,score)
  on conflict(company_id,consent_id) do update set score=excluded.score;
 insert into public.sm_recommendations(company_id,consent_id,result,request_id) values(p_company,p_consent,final_result,p_request);
 return final_result;
end $$;
revoke all on function sm_private.record_recommendation(uuid,uuid,uuid,jsonb,text) from public,anon;
grant execute on function sm_private.record_recommendation(uuid,uuid,uuid,jsonb,text) to authenticated;
create or replace function public.sm_record_recommendation(p_company uuid,p_consent uuid,p_request uuid,p_result jsonb,p_write_secret text)
returns jsonb language sql security invoker set search_path='' as $$
 select sm_private.record_recommendation(p_company,p_consent,p_request,p_result,p_write_secret)
$$;
revoke all on function public.sm_record_recommendation(uuid,uuid,uuid,jsonb,text) from public,anon;
grant execute on function public.sm_record_recommendation(uuid,uuid,uuid,jsonb,text) to authenticated;

create table if not exists public.sm_reviews(
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.sm_companies on delete cascade,
 recommendation_id uuid not null references public.sm_recommendations on delete cascade,
 decision text not null check(decision in ('approved','rejected')), reviewer_id uuid not null references auth.users,
 created_at timestamptz not null default now(), unique(recommendation_id)
);
alter table public.sm_reviews enable row level security;
revoke all on public.sm_reviews from public,anon,authenticated;
grant select on public.sm_reviews to authenticated;
drop policy if exists owner_read on public.sm_reviews;
create policy owner_read on public.sm_reviews for select to authenticated using(company_id in(select id from public.sm_companies where owner_id=(select auth.uid())));
create index if not exists sm_reviews_company_created on public.sm_reviews(company_id,created_at);
create or replace function sm_private.review_recommendation(p_company uuid,p_recommendation uuid,p_decision text)
returns void language plpgsql security definer set search_path='' as $$
declare rec public.sm_recommendations%rowtype; snapshot jsonb; product public.sm_products%rowtype;
begin
 if auth.uid() is null or not exists(select 1 from public.sm_companies where id=p_company and owner_id=auth.uid()) then raise exception 'Empresa inacessível' using errcode='42501'; end if;
 if p_decision not in ('approved','rejected') or p_decision is null then raise exception 'Decisão inválida'; end if;
 select * into rec from public.sm_recommendations where id=p_recommendation and company_id=p_company;
 if not found or rec.request_id is null then raise exception 'Recomendação indisponível ou legada'; end if;
 -- Same lock order as generation: consent before products.
 perform 1 from public.sm_consents where company_id=p_company and id=rec.consent_id and consent and adult_confirmed and revoked_at is null for update;
 if not found and p_decision='approved' then raise exception 'Consentimento indisponível'; end if;
 if p_decision='approved' then
  for snapshot in select value from jsonb_array_elements(rec.result->'catalog_snapshot') order by value->>'id' loop
   select * into product from public.sm_products where id=(snapshot->>'id')::uuid and company_id=p_company for update;
   if not found or product.stock<=0 or product.name is distinct from snapshot->>'name' or product.description is distinct from snapshot->>'description' or product.price is distinct from (snapshot->>'price')::numeric then raise exception 'Catálogo alterado: execute nova análise'; end if;
  end loop;
 end if;
 insert into public.sm_reviews(company_id,recommendation_id,decision,reviewer_id) values(p_company,p_recommendation,p_decision,auth.uid());
end $$;
revoke all on function sm_private.review_recommendation(uuid,uuid,text) from public,anon;
grant execute on function sm_private.review_recommendation(uuid,uuid,text) to authenticated;
create or replace function public.sm_review_recommendation(p_company uuid,p_recommendation uuid,p_decision text)
returns void language sql security invoker set search_path='' as $$ select sm_private.review_recommendation(p_company,p_recommendation,p_decision) $$;
revoke all on function public.sm_review_recommendation(uuid,uuid,text) from public,anon;
grant execute on function public.sm_review_recommendation(uuid,uuid,text) to authenticated;

create table if not exists public.sm_stage_history(
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.sm_companies on delete cascade,
 lead_id uuid not null references public.sm_leads on delete cascade, old_stage text, new_stage text not null,
 actor_id uuid references auth.users, created_at timestamptz not null default now()
);
alter table public.sm_stage_history enable row level security;
revoke all on public.sm_stage_history from public,anon,authenticated;
grant select on public.sm_stage_history to authenticated;
drop policy if exists owner_read on public.sm_stage_history;
create policy owner_read on public.sm_stage_history for select to authenticated using(company_id in(select id from public.sm_companies where owner_id=(select auth.uid())));
create index if not exists sm_stage_history_company_created on public.sm_stage_history(company_id,created_at);
create or replace function sm_private.record_stage() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.sm_companies where id=new.company_id and owner_id=auth.uid()) then raise exception 'Empresa inacessível' using errcode='42501'; end if;
 if TG_OP='INSERT' then
  insert into public.sm_stage_history(company_id,lead_id,new_stage,actor_id) values(new.company_id,new.id,new.stage,auth.uid());
 elsif new.stage is distinct from old.stage then
  insert into public.sm_stage_history(company_id,lead_id,old_stage,new_stage,actor_id) values(new.company_id,new.id,old.stage,new.stage,auth.uid());
 end if;
 return new;
end $$;
revoke all on function sm_private.record_stage() from public,anon,authenticated;
drop trigger if exists sm_stage_changed on public.sm_leads;
create trigger sm_stage_changed after insert or update on public.sm_leads for each row execute function sm_private.record_stage();
commit;
