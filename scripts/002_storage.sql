-- 1465 ARENA: хранилище аватаров, логотипов команд и баннеров турниров
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152, array['image/png','image/jpeg','image/webp']),
  ('team-logos', 'team-logos', true, 2097152, array['image/png','image/jpeg','image/webp']),
  ('banners', 'banners', true, 5242880, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "arena_user_upload" on storage.objects for insert to authenticated
  with check (bucket_id in ('avatars','team-logos') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arena_user_modify" on storage.objects for update to authenticated
  using (bucket_id in ('avatars','team-logos') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arena_user_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('avatars','team-logos') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arena_admin_banners" on storage.objects for insert to authenticated
  with check (bucket_id = 'banners' and public.is_admin());
create policy "arena_admin_banners_update" on storage.objects for update to authenticated
  using (bucket_id = 'banners' and public.is_admin());
create policy "arena_admin_banners_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'banners' and public.is_admin());

commit;
