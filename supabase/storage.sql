-- =========================================================
-- Gabriel & Naomy — espaço das fotos (Supabase Storage)
-- Cole tudo no SQL Editor do Supabase e clique em "Run".
-- Pode rodar de novo sem problema.
-- =========================================================

-- Bucket PRIVADO: nenhuma foto tem link público.
-- Limite de 10 MB por arquivo (o site já reduz as fotos antes de enviar).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 10485760, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Só quem fez login pode ver, enviar, trocar e apagar fotos deste bucket.
drop policy if exists "casal ve fotos"       on storage.objects;
drop policy if exists "casal envia fotos"    on storage.objects;
drop policy if exists "casal atualiza fotos" on storage.objects;
drop policy if exists "casal apaga fotos"    on storage.objects;

create policy "casal ve fotos"       on storage.objects for select to authenticated using (bucket_id = 'fotos');
create policy "casal envia fotos"    on storage.objects for insert to authenticated with check (bucket_id = 'fotos');
create policy "casal atualiza fotos" on storage.objects for update to authenticated using (bucket_id = 'fotos') with check (bucket_id = 'fotos');
create policy "casal apaga fotos"    on storage.objects for delete to authenticated using (bucket_id = 'fotos');
