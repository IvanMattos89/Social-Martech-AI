begin;
-- Serialize consent revocation and recommendation writes; caller remains subject to RLS.
create or replace function public.sm_record_recommendation(p_company uuid,p_consent uuid,p_score integer,p_result jsonb) returns void language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.sm_consents where company_id=p_company and id=p_consent and consent and adult_confirmed and revoked_at is null for update;
 if not found then raise exception 'Consentimento indisponível'; end if;
 insert into public.sm_leads(company_id,consent_id,score) values(p_company,p_consent,p_score) on conflict(company_id,consent_id) do update set score=excluded.score;
 insert into public.sm_recommendations(company_id,consent_id,result) values(p_company,p_consent,p_result);
end $$;
revoke all on function public.sm_record_recommendation(uuid,uuid,integer,jsonb) from public,anon;
grant execute on function public.sm_record_recommendation(uuid,uuid,integer,jsonb) to authenticated;
create or replace function public.sm_guard_consent() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.revoked_at is not null and (new.revoked_at is distinct from old.revoked_at or new.consent) then raise exception 'Autorização revogada'; end if;
 if old.consent and not new.consent then new.revoked_at=coalesce(new.revoked_at,now()); end if;
 if new.revoked_at is not null then new.consent=false; end if;
 return new;
end $$;
drop trigger if exists sm_guard_consent on public.sm_consents;
create trigger sm_guard_consent before update on public.sm_consents for each row execute function public.sm_guard_consent();
create or replace function public.sm_guard_recommendation() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.sm_consents where company_id=new.company_id and id=new.consent_id and consent and adult_confirmed and revoked_at is null for update;
 if not found then raise exception 'Consentimento indisponível'; end if;
 return new;
end $$;
drop trigger if exists sm_guard_recommendation on public.sm_recommendations;
create trigger sm_guard_recommendation before insert or update on public.sm_recommendations for each row execute function public.sm_guard_recommendation();
revoke update on public.sm_recommendations from authenticated;
commit;
