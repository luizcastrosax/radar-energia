-- Radar Horizontal · Catálogo digital (dez/2026)
-- O admin monta o catálogo (hz_config.catalogo, JSON) e sobe as fotos no bucket público hz-catalogo.
-- O cliente abre horizontal/?catalogo=ID_DO_VENDEDOR sem login: a função abaixo entrega só o catálogo
-- e os canais oficiais da marca (nada de custos, clientes ou equipe). Pode rodar de novo.

create or replace function public.hz_catalogo_publico() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'itens',     (select case when valor ~ '^\s*\[' then valor::jsonb end from hz_config where chave = 'catalogo'),
    'intro',     (select valor from hz_config where chave = 'catalogo_intro'),
    'telefone',  (select valor from hz_config where chave = 'telefone'),
    'instagram', (select valor from hz_config where chave = 'instagram'),
    'cidade',    (select valor from hz_config where chave = 'cidade'));
$$;
revoke execute on function public.hz_catalogo_publico() from public;
grant execute on function public.hz_catalogo_publico() to anon, authenticated;

-- Fotos do catálogo: leitura pública (o cliente vê), envio e troca só pelo admin
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hz-catalogo', 'hz-catalogo', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists hz_catalogo_ins on storage.objects;
create policy hz_catalogo_ins on storage.objects for insert to authenticated with check (bucket_id = 'hz-catalogo' and public.hz_is_admin());
drop policy if exists hz_catalogo_upd on storage.objects;
create policy hz_catalogo_upd on storage.objects for update to authenticated using (bucket_id = 'hz-catalogo' and public.hz_is_admin());
drop policy if exists hz_catalogo_del on storage.objects;
create policy hz_catalogo_del on storage.objects for delete to authenticated using (bucket_id = 'hz-catalogo' and public.hz_is_admin());
