begin;
create table if not exists public.sm_finance_daily (
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.sm_companies on delete cascade,
 day date not null, revenue numeric(14,2) not null check(revenue>=0), cost numeric(14,2) not null check(cost>=0), unique(company_id,day));
alter table public.sm_finance_daily enable row level security;
revoke all on public.sm_finance_daily from public,anon,authenticated;
grant select,insert,update,delete on public.sm_finance_daily to authenticated;
drop policy if exists tenant_access on public.sm_finance_daily;
create policy tenant_access on public.sm_finance_daily for all to authenticated using(company_id in(select id from public.sm_companies where owner_id=(select auth.uid()))) with check(company_id in(select id from public.sm_companies where owner_id=(select auth.uid())));
create index if not exists sm_leads_company_created on public.sm_leads(company_id,created_at);
commit;
