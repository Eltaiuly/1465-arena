-- 1465 ARENA: обращения в поддержку
begin;
create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null default auth.uid(),
  name text not null check (char_length(name) between 2 and 60),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 120),
  topic text not null check (topic in ('account','team','tournament','bug','other')),
  message text not null check (char_length(message) between 10 and 2000),
  is_resolved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.support_messages enable row level security;
revoke all on public.support_messages from anon, authenticated;
grant insert (name, email, topic, message) on public.support_messages to anon, authenticated;
grant select, delete on public.support_messages to authenticated;
grant update (is_resolved) on public.support_messages to authenticated;
create policy support_insert on public.support_messages for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
create policy support_admin_select on public.support_messages for select to authenticated using (public.is_admin());
create policy support_admin_update on public.support_messages for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy support_admin_delete on public.support_messages for delete to authenticated using (public.is_admin());
commit;
