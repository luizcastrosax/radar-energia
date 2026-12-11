-- Radar Energia · banco, regras de acesso (RLS) e LGPD
-- Pode rodar de novo: só acrescenta o que falta.

-- ============ PERFIS ============
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text,
  whatsapp text,
  papel text not null default 'pendente' check (papel in ('pendente','licenciado','admin','bloqueado')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and papel = 'admin');
$$;

create or replace function public.is_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and papel in ('licenciado','admin'));
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  select not exists(select 1 from profiles) into primeiro;
  insert into profiles(id, nome, email, whatsapp, papel)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nome',''),
          new.email,
          new.raw_user_meta_data->>'whatsapp',
          case when primeiro then 'admin' else 'pendente' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists profiles_sel on public.profiles;
create policy profiles_sel on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_upd_admin on public.profiles;
create policy profiles_upd_admin on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists profiles_upd_self on public.profiles;
create policy profiles_upd_self on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- O próprio usuário não pode mudar o próprio papel
create or replace function public.protege_papel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.papel is distinct from old.papel and not public.is_admin() then
    new.papel := old.papel;
  end if;
  return new;
end $$;
drop trigger if exists protege_papel on public.profiles;
create trigger protege_papel before update on public.profiles
  for each row execute function public.protege_papel();

-- ============ EMPRESAS (dados abertos do CNPJ · Receita Federal) ============
create table if not exists public.empresas (
  cnpj text primary key,               -- texto: CNPJ alfanumérico a partir de jul/2026
  razao_social text,
  nome_fantasia text,
  matriz boolean,
  cnae text,
  segmento text,
  porte text,                          -- ME, EPP, Demais, N/I
  natureza text,
  uf char(2) not null,
  municipio text,
  bairro text,
  logradouro text,
  numero text,
  complemento text,
  cep text,
  telefone1 text,
  telefone2 text,
  email text,
  data_inicio date,
  consumo_estimado integer,            -- R$/mês ESTIMADO por segmento e porte
  faixa smallint,                      -- 1..6 (ver app)
  excluida boolean not null default false,  -- pedido de exclusão (LGPD)
  base_ref text,                       -- mês da base da Receita
  atualizado_em timestamptz not null default now()
);
create index if not exists empresas_busca on public.empresas (uf, municipio, segmento, faixa) where not excluida;
create index if not exists empresas_uf_faixa on public.empresas (uf, faixa) where not excluida;
create index if not exists empresas_base on public.empresas (base_ref);
alter table public.empresas enable row level security;

drop policy if exists empresas_sel on public.empresas;
create policy empresas_sel on public.empresas for select
  using (public.is_ativo() and not excluida);

-- Contagem por município (para o filtro de cidades)
create or replace function public.resumo_municipios(p_uf text)
returns table(municipio text, total bigint)
language sql stable security invoker set search_path = public as $$
  select municipio, count(*) from empresas
  where uf = p_uf and not excluida group by municipio order by count(*) desc;
$$;

-- ============ CRM ============
create table if not exists public.leads (
  id bigserial primary key,
  owner uuid not null references public.profiles(id) on delete cascade,
  cnpj text,
  captacao_id bigint,
  nome text not null,
  contato text,
  telefone text,
  email text,
  segmento text,
  municipio text,
  uf text,
  status text not null default 'novo'
    check (status in ('novo','contatado','proposta','negociando','fechado','perdido')),
  consumo_estimado integer,
  valor_fatura numeric,                -- valor REAL, quando o cliente mostra a fatura
  notas text,
  proximo_contato date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Uma empresa só pode estar em atendimento com um licenciado por vez
create unique index if not exists leads_cnpj_unico on public.leads (cnpj)
  where cnpj is not null and status <> 'perdido';
create index if not exists leads_owner on public.leads (owner, status);
alter table public.leads enable row level security;

drop policy if exists leads_sel on public.leads;
create policy leads_sel on public.leads for select using (owner = auth.uid() or public.is_admin());
drop policy if exists leads_ins on public.leads;
create policy leads_ins on public.leads for insert with check (owner = auth.uid() and public.is_ativo());
drop policy if exists leads_upd on public.leads;
create policy leads_upd on public.leads for update
  using (owner = auth.uid() or public.is_admin()) with check (owner = auth.uid() or public.is_admin());
drop policy if exists leads_del on public.leads;
create policy leads_del on public.leads for delete using (owner = auth.uid() or public.is_admin());

create or replace function public.touch_updated() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists leads_touch on public.leads;
create trigger leads_touch before update on public.leads for each row execute function public.touch_updated();

-- Quais CNPJs da lista já estão com outro licenciado (sem revelar quem)
create or replace function public.cnpjs_em_atendimento(p_cnpjs text[])
returns table(cnpj text, meu boolean)
language sql stable security definer set search_path = public as $$
  select l.cnpj, l.owner = auth.uid() from leads l
  where public.is_ativo() and l.cnpj = any(p_cnpjs) and l.status <> 'perdido';
$$;

-- ============ CAPTAÇÃO COM CONSENTIMENTO (consumo real) ============
create table if not exists public.captacoes (
  id bigserial primary key,
  ref uuid references public.profiles(id) on delete set null,  -- licenciado que enviou o link
  tipo text not null check (tipo in ('PF','PJ')),
  nome text not null,
  whatsapp text not null,
  email text,
  cnpj text,
  cidade text,
  uf text,
  distribuidora text,
  valor_fatura numeric,
  consumo_kwh numeric,
  fatura_path text,
  consentimento boolean not null check (consentimento = true),
  consentimento_texto text not null,
  consentimento_em timestamptz not null default now(),
  status text not null default 'nova' check (status in ('nova','em_atendimento','convertida','descartada')),
  created_at timestamptz not null default now()
);
alter table public.captacoes enable row level security;
drop policy if exists capt_ins on public.captacoes;
create policy capt_ins on public.captacoes for insert to anon, authenticated
  with check (consentimento = true and status = 'nova'
              and (ref is null or exists(select 1 from profiles p where p.id = ref and p.papel in ('licenciado','admin'))));
drop policy if exists capt_sel on public.captacoes;
create policy capt_sel on public.captacoes for select using (ref = auth.uid() or public.is_admin());
drop policy if exists capt_upd on public.captacoes;
create policy capt_upd on public.captacoes for update
  using (ref = auth.uid() or public.is_admin()) with check (ref = auth.uid() or public.is_admin());
drop policy if exists capt_del on public.captacoes;
create policy capt_del on public.captacoes for delete using (public.is_admin());

-- Nome do licenciado no link público (só o primeiro nome)
create or replace function public.nome_licenciado(p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select split_part(nome, ' ', 1) from profiles where id = p_id and papel in ('licenciado','admin');
$$;

-- Bucket privado das faturas (5 MB, imagem ou PDF)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('faturas','faturas', false, 5242880, array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists faturas_ins on storage.objects;
create policy faturas_ins on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'faturas');
drop policy if exists faturas_sel on storage.objects;
create policy faturas_sel on storage.objects for select to authenticated
  using (bucket_id = 'faturas' and (public.is_admin() or (storage.foldername(name))[1] = auth.uid()::text));
drop policy if exists faturas_del on storage.objects;
create policy faturas_del on storage.objects for delete to authenticated
  using (bucket_id = 'faturas' and public.is_admin());

-- ============ PEDIDOS DE EXCLUSÃO (LGPD, art. 18) ============
create table if not exists public.optout (
  id bigserial primary key,
  cnpj text,
  telefone text,
  email text,
  motivo text,
  created_at timestamptz not null default now()
);
alter table public.optout enable row level security;
drop policy if exists optout_ins on public.optout;
create policy optout_ins on public.optout for insert to anon, authenticated
  with check (coalesce(cnpj, telefone, email) is not null);
drop policy if exists optout_sel on public.optout;
create policy optout_sel on public.optout for select using (public.is_admin());

create or replace function public.aplica_optout() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text := regexp_replace(upper(coalesce(new.cnpj,'')), '[^0-9A-Z]', '', 'g');
        t text := regexp_replace(coalesce(new.telefone,''), '\D', '', 'g');
begin
  if c <> '' then update empresas set excluida = true where cnpj = c; end if;
  if length(t) >= 10 then
    update empresas set excluida = true where telefone1 = t or telefone2 = t;
  end if;
  if coalesce(new.email,'') <> '' then
    update empresas set excluida = true where lower(email) = lower(trim(new.email));
  end if;
  return new;
end $$;
drop trigger if exists aplica_optout on public.optout;
create trigger aplica_optout after insert on public.optout for each row execute function public.aplica_optout();

-- ============ IMPORTAÇÕES (painel do admin) ============
create table if not exists public.importacoes (
  id bigserial primary key,
  base_ref text,
  total integer,
  importados integer default 0,
  removidos integer default 0,
  status text default 'rodando',
  iniciado_em timestamptz default now(),
  concluido_em timestamptz
);
alter table public.importacoes enable row level security;
drop policy if exists imp_sel on public.importacoes;
create policy imp_sel on public.importacoes for select using (public.is_admin());

-- Resumo geral para o painel
create or replace function public.resumo_admin() returns json
language sql stable security definer set search_path = public as $$
  select case when not public.is_admin() then null else json_build_object(
    'empresas', (select count(*) from empresas where not excluida),
    'al', (select count(*) from empresas where uf='AL' and not excluida),
    'pe', (select count(*) from empresas where uf='PE' and not excluida),
    'excluidas', (select count(*) from empresas where excluida),
    'leads', (select count(*) from leads),
    'fechados', (select count(*) from leads where status='fechado'),
    'captacoes', (select count(*) from captacoes),
    'base', (select max(base_ref) from empresas)
  ) end;
$$;

-- Reaplica os pedidos de exclusão depois de cada importação (chamado pela função importar)
create or replace function public.reaplicar_optout() returns void
language sql security definer set search_path = public as $$
  update empresas e set excluida = true from optout o
  where not e.excluida and (
    (o.cnpj is not null and e.cnpj = regexp_replace(upper(o.cnpj), '[^0-9A-Z]', '', 'g'))
    or (length(regexp_replace(coalesce(o.telefone,''), '\D', '', 'g')) >= 10
        and regexp_replace(o.telefone, '\D', '', 'g') in (e.telefone1, e.telefone2))
    or (coalesce(o.email,'') <> '' and lower(e.email) = lower(trim(o.email))));
$$;
revoke execute on function public.reaplicar_optout() from public, anon, authenticated;

-- ============ SEGURANÇA ============
revoke execute on function public.aplica_optout() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protege_papel() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_ativo() from public, anon;
revoke execute on function public.cnpjs_em_atendimento(text[]) from public, anon;
revoke execute on function public.resumo_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_ativo() to authenticated;
grant execute on function public.cnpjs_em_atendimento(text[]) to authenticated;
grant execute on function public.resumo_admin() to authenticated;
grant execute on function public.nome_licenciado(uuid) to anon, authenticated;

-- Cofre interno: só a chave de serviço (função importar) lê. A chave privada NÃO fica no repositório.
create table if not exists public.config_privada (chave text primary key, valor text not null);
alter table public.config_privada enable row level security;
revoke all on public.config_privada from anon, authenticated;

-- ============ TIPO DE CONTATO (abas WhatsApp / Ligação / E-mail) ============
-- Celular normalizado para WhatsApp: 55 + DDD + 9 dígitos. Números antigos de 8 dígitos começando com 6-9 ganham o 9.
create or replace function public.celular_br(t text) returns text
language sql immutable parallel safe set search_path = public as $$
  select case
    when n ~ '^[1-9][1-9]9[0-9]{8}$' then '55' || n
    when n ~ '^[1-9][1-9][6-9][0-9]{7}$' then '55' || substr(n,1,2) || '9' || substr(n,3)
    else null end
  from (select case when d ~ '^55[0-9]{10,11}$' then substr(d,3) else d end n
        from (select regexp_replace(coalesce(t,''), '\D', '', 'g') d) a) b;
$$;
alter table public.empresas add column if not exists whatsapp text
  generated always as (coalesce(public.celular_br(telefone1), public.celular_br(telefone2))) stored;
alter table public.empresas add column if not exists tipo_contato smallint
  generated always as (case
    when coalesce(public.celular_br(telefone1), public.celular_br(telefone2)) is not null then 1
    when coalesce(telefone1,'') <> '' or coalesce(telefone2,'') <> '' then 2
    else 3 end) stored;
create index if not exists empresas_contato on public.empresas (uf, tipo_contato, faixa) where not excluida;
create or replace function public.contagem_contato(p_uf text, p_municipio text default null, p_segmento text default null, p_faixa int default null)
returns table(tipo_contato smallint, total bigint)
language sql stable security invoker set search_path = public as $$
  select tipo_contato, count(*) from empresas
  where uf = p_uf and not excluida
    and (p_municipio is null or municipio = p_municipio)
    and (p_segmento is null or segmento = p_segmento)
    and (p_faixa is null or faixa = p_faixa)
  group by 1;
$$;
revoke execute on function public.contagem_contato(text,text,text,int) from public, anon;
grant execute on function public.contagem_contato(text,text,text,int) to authenticated;
