create table public.aurix_members (
 owner uuid not null references public.aurix_workspaces(owner) on delete cascade,
 member uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('Editor','Viewer')),
 primary key(owner,member), check(owner<>member)
);
create index aurix_members_user on public.aurix_members(member,owner);
alter table public.aurix_members enable row level security;
revoke all on public.aurix_members from public,anon,authenticated;
grant select,insert,delete on public.aurix_members to authenticated;
grant update(role) on public.aurix_members to authenticated;
create policy manage_own_team on public.aurix_members for all to authenticated
 using(owner=(select auth.uid())) with check(owner=(select auth.uid()));
create policy read_membership on public.aurix_members for select to authenticated
 using(member=(select auth.uid()));
create policy team_read on public.aurix_workspaces for select to authenticated
 using(owner in (select m.owner from public.aurix_members m where m.member=(select auth.uid())));
create policy team_write on public.aurix_workspaces for update to authenticated
 using(owner in (select m.owner from public.aurix_members m where m.member=(select auth.uid()) and m.role='Editor'))
 with check(owner in (select m.owner from public.aurix_members m where m.member=(select auth.uid()) and m.role='Editor'));
revoke update on public.aurix_workspaces from authenticated;
grant update(data,version) on public.aurix_workspaces to authenticated;
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='aurix_workspaces') then
 alter publication supabase_realtime add table public.aurix_workspaces;
 end if;
end $$;
