begin;
create table public.aurix_workspaces (
 owner uuid primary key references auth.users(id) on delete cascade,
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<1100000),
 version integer not null check(version>0)
);
alter table public.aurix_workspaces enable row level security;
revoke all on public.aurix_workspaces from public,anon,authenticated;
grant select, insert, update on public.aurix_workspaces to authenticated;
create policy own_workspace on public.aurix_workspaces for all to authenticated
 using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
commit;
