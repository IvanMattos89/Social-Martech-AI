begin;
-- Aplicar somente apos a migracao de integridade (usa sm_private).
create schema if not exists sm_private;
-- Indice vetorial para busca por similaridade (HNSW; sem ele a busca e varredura completa).
create index if not exists sm_products_embedding_hnsw on public.sm_products using hnsw (embedding extensions.vector_cosine_ops);
-- Sal no segredo de escrita: chaves antigas (sem sal) continuam validas; novas
-- instalacoes usam hash com sal gerado por scripts/configure_writer.py.
alter table sm_private.backend_keys add column if not exists secret_salt text;
create or replace function sm_private.backend_key_matches(p_write_secret text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(
  select 1 from sm_private.backend_keys
  where (secret_salt is null and secret_hash=pg_catalog.sha256(pg_catalog.convert_to(p_write_secret,'UTF8')))
     or (secret_salt is not null and secret_hash=pg_catalog.sha256(pg_catalog.convert_to(secret_salt || p_write_secret,'UTF8')))
 );
$$;
revoke all on function sm_private.backend_key_matches(text) from public,anon,authenticated;
create or replace function sm_private.record_recommendation(p_company uuid,p_consent uuid,p_request uuid,p_result jsonb,p_write_secret text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid(); previous public.sm_recommendations%rowtype;
 snapshot jsonb; product public.sm_products%rowtype; final_result jsonb; score integer; selected jsonb;
begin
 if actor is null or not exists(select 1 from public.sm_companies where id=p_company and owner_id=actor) then
  raise exception 'Empresa inacessível' using errcode='42501';
 end if;
 if p_write_secret is null or length(p_write_secret)<32 or not sm_private.backend_key_matches(p_write_secret) then raise exception 'Escrita exclusiva do backend' using errcode='42501'; end if;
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
commit;
