begin;
-- Uma autorização é trilha de auditoria: revogar, nunca excluir.
-- Excluir direto um consentimento apagaria recomendações e leads em cascata.
-- A exclusão de empresa continua funcionando: cascata de FK não passa por RLS.
revoke delete on public.sm_consents from authenticated;
drop policy if exists tenant_access on public.sm_consents;
drop policy if exists tenant_select on public.sm_consents;
drop policy if exists tenant_insert on public.sm_consents;
drop policy if exists tenant_update on public.sm_consents;
create policy tenant_select on public.sm_consents for select to authenticated using (company_id in (select id from public.sm_companies where owner_id=(select auth.uid())));
create policy tenant_insert on public.sm_consents for insert to authenticated with check (company_id in (select id from public.sm_companies where owner_id=(select auth.uid())));
create policy tenant_update on public.sm_consents for update to authenticated using (company_id in (select id from public.sm_companies where owner_id=(select auth.uid()))) with check (company_id in (select id from public.sm_companies where owner_id=(select auth.uid())));
commit;
