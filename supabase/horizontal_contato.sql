-- Filtro da Busca por tipo de contato: 1 = celular (WhatsApp), 2 = só fixo, 3 = só e-mail, 4 = sem contato.
create or replace function public.hz_eh_celular(t text) returns boolean
language sql immutable as $$
  with d as (select regexp_replace(coalesce(t, ''), '\D', '', 'g') as v),
       n as (select case when v like '55%' and length(v) >= 12 then substr(v, 3) else v end as v from d)
  select (length(v) = 11 and substr(v, 3, 1) = '9') or (length(v) = 10 and substr(v, 3, 1) in ('6','7','8','9')) from n;
$$;
alter table public.hz_empresas add column if not exists contato smallint generated always as (
  case when public.hz_eh_celular(telefone1) or public.hz_eh_celular(telefone2) then 1
       when coalesce(telefone1, '') <> '' or coalesce(telefone2, '') <> '' then 2
       when coalesce(email, '') <> '' then 3 else 4 end) stored;
create index if not exists hz_empresas_contato on public.hz_empresas (uf, contato, potencial desc) where not excluida;
