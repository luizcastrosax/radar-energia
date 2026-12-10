-- Radar Horizontal · camisaria e fardamento (mesmo projeto Supabase do Radar Energia, tabelas hz_*)
-- O plano gratuito só permite 2 projetos; por isso a Horizontal mora aqui, isolada por prefixo e regras próprias.
-- Pode rodar de novo: só acrescenta o que falta.

-- ============ PERFIS (equipe da Horizontal, separada dos licenciados de energia) ============
create table if not exists public.hz_perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text,
  whatsapp text,
  papel text not null default 'pendente' check (papel in ('pendente','vendedor','admin','bloqueado')),
  created_at timestamptz not null default now()
);
alter table public.hz_perfis enable row level security;

create or replace function public.hz_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from hz_perfis where id = auth.uid() and papel = 'admin');
$$;
create or replace function public.hz_is_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from hz_perfis where id = auth.uid() and papel in ('vendedor','admin'));
$$;

-- Chamado pelo app logo depois do login: cria o perfil da Horizontal se ainda não existir.
-- O primeiro perfil vira admin; os seguintes ficam pendentes.
create or replace function public.hz_entrar() returns public.hz_perfis
language plpgsql security definer set search_path = public as $$
declare u auth.users; p hz_perfis;
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  select * into p from hz_perfis where id = auth.uid();
  if found then return p; end if;
  select * into u from auth.users where id = auth.uid();
  insert into hz_perfis(id, nome, email, whatsapp, papel)
  values (u.id, coalesce(u.raw_user_meta_data->>'nome',''), u.email, u.raw_user_meta_data->>'whatsapp',
          case when exists(select 1 from hz_perfis) then 'pendente' else 'admin' end)
  on conflict (id) do nothing;
  select * into p from hz_perfis where id = auth.uid();
  return p;
end $$;

drop policy if exists hz_perfis_sel on public.hz_perfis;
create policy hz_perfis_sel on public.hz_perfis for select using (id = auth.uid() or public.hz_is_admin());
drop policy if exists hz_perfis_upd_admin on public.hz_perfis;
create policy hz_perfis_upd_admin on public.hz_perfis for update using (public.hz_is_admin()) with check (public.hz_is_admin());
drop policy if exists hz_perfis_upd_self on public.hz_perfis;
create policy hz_perfis_upd_self on public.hz_perfis for update using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.hz_protege_papel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.papel is distinct from old.papel and not public.hz_is_admin() then new.papel := old.papel; end if;
  return new;
end $$;
drop trigger if exists hz_protege_papel on public.hz_perfis;
create trigger hz_protege_papel before update on public.hz_perfis for each row execute function public.hz_protege_papel();

-- Quem se cadastra pelo app da Horizontal não ganha perfil no Radar Energia
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  if coalesce(new.raw_user_meta_data->>'app','') = 'horizontal' then return new; end if;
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

-- ============ EMPRESAS (dados abertos do CNPJ · CNAEs que compram camisa e fardamento) ============
create table if not exists public.hz_empresas (
  cnpj text primary key,
  razao_social text,
  nome_fantasia text,
  matriz boolean,
  cnae text,
  segmento text,
  porte text,
  natureza text,
  publico boolean not null default false,   -- órgão público (compra por licitação)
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
  potencial integer,                         -- peças/ano ESTIMADAS por segmento e porte
  faixa smallint,                            -- 1..5
  excluida boolean not null default false,
  base_ref text,
  atualizado_em timestamptz not null default now()
);
create index if not exists hz_empresas_busca on public.hz_empresas (uf, municipio, segmento, faixa) where not excluida;
create index if not exists hz_empresas_seg on public.hz_empresas (uf, segmento, potencial desc) where not excluida;
create index if not exists hz_empresas_base on public.hz_empresas (base_ref);
alter table public.hz_empresas enable row level security;
drop policy if exists hz_empresas_sel on public.hz_empresas;
create policy hz_empresas_sel on public.hz_empresas for select using (public.hz_is_ativo() and not excluida);

create or replace function public.hz_resumo_municipios(p_uf text)
returns table(municipio text, total bigint)
language sql stable security invoker set search_path = public as $$
  select municipio, count(*) from hz_empresas where uf = p_uf and not excluida group by municipio order by count(*) desc;
$$;

create or replace function public.hz_resumo_segmentos(p_uf text, p_municipio text default null)
returns table(segmento text, total bigint)
language sql stable security invoker set search_path = public as $$
  select segmento, count(*) from hz_empresas
  where uf = p_uf and not excluida and (p_municipio is null or municipio = p_municipio)
  group by segmento order by count(*) desc;
$$;

-- ============ CRM ============
create table if not exists public.hz_leads (
  id bigserial primary key,
  owner uuid not null references public.hz_perfis(id) on delete cascade,
  cnpj text,
  pedido_id bigint,
  licitacao_id text,
  nome text not null,
  contato text,
  telefone text,
  email text,
  segmento text,
  municipio text,
  uf text,
  status text not null default 'novo'
    check (status in ('novo','contatado','orcamento','negociando','fechado','perdido')),
  potencial integer,
  produto text,
  quantidade integer,
  valor_pedido numeric,
  data_evento date,
  notas text,
  proximo_contato date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists hz_leads_cnpj_unico on public.hz_leads (cnpj) where cnpj is not null and status <> 'perdido';
create index if not exists hz_leads_owner on public.hz_leads (owner, status);
alter table public.hz_leads enable row level security;
drop policy if exists hz_leads_sel on public.hz_leads;
create policy hz_leads_sel on public.hz_leads for select using (owner = auth.uid() or public.hz_is_admin());
drop policy if exists hz_leads_ins on public.hz_leads;
create policy hz_leads_ins on public.hz_leads for insert with check (owner = auth.uid() and public.hz_is_ativo());
drop policy if exists hz_leads_upd on public.hz_leads;
create policy hz_leads_upd on public.hz_leads for update
  using (owner = auth.uid() or public.hz_is_admin()) with check (owner = auth.uid() or public.hz_is_admin());
drop policy if exists hz_leads_del on public.hz_leads;
create policy hz_leads_del on public.hz_leads for delete using (owner = auth.uid() or public.hz_is_admin());
drop trigger if exists hz_leads_touch on public.hz_leads;
create trigger hz_leads_touch before update on public.hz_leads for each row execute function public.touch_updated();

create or replace function public.hz_cnpjs_em_atendimento(p_cnpjs text[])
returns table(cnpj text, meu boolean)
language sql stable security definer set search_path = public as $$
  select l.cnpj, l.owner = auth.uid() from hz_leads l
  where public.hz_is_ativo() and l.cnpj = any(p_cnpjs) and l.status <> 'perdido';
$$;

-- ============ PEDIDOS DE ORÇAMENTO (link público do vendedor, com consentimento) ============
create table if not exists public.hz_pedidos (
  id bigserial primary key,
  ref uuid references public.hz_perfis(id) on delete set null,
  tipo text not null check (tipo in ('Igreja','Escola','Evento ou corrida','Empresa','Órgão público','Outro')),
  instituicao text not null,
  contato_nome text,
  whatsapp text not null,
  email text,
  cidade text,
  uf text,
  produto text,
  quantidade integer check (quantidade is null or quantidade between 1 and 1000000),
  data_entrega date,
  detalhes text,
  arte_path text,
  consentimento boolean not null check (consentimento = true),
  consentimento_texto text not null,
  consentimento_em timestamptz not null default now(),
  status text not null default 'nova' check (status in ('nova','em_atendimento','convertida','descartada')),
  created_at timestamptz not null default now()
);
alter table public.hz_pedidos enable row level security;
drop policy if exists hz_ped_ins on public.hz_pedidos;
create policy hz_ped_ins on public.hz_pedidos for insert to anon, authenticated
  with check (consentimento = true and status = 'nova'
              and (ref is null or exists(select 1 from hz_perfis p where p.id = ref and p.papel in ('vendedor','admin'))));
drop policy if exists hz_ped_sel on public.hz_pedidos;
create policy hz_ped_sel on public.hz_pedidos for select using (ref = auth.uid() or public.hz_is_admin());
drop policy if exists hz_ped_upd on public.hz_pedidos;
create policy hz_ped_upd on public.hz_pedidos for update
  using (ref = auth.uid() or public.hz_is_admin()) with check (ref = auth.uid() or public.hz_is_admin());
drop policy if exists hz_ped_del on public.hz_pedidos;
create policy hz_ped_del on public.hz_pedidos for delete using (public.hz_is_admin());

create or replace function public.hz_nome_vendedor(p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select split_part(nome, ' ', 1) from hz_perfis where id = p_id and papel in ('vendedor','admin');
$$;

-- Bucket privado das artes/logos enviadas no pedido (10 MB, imagem ou PDF)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hz-artes','hz-artes', false, 10485760,
        array['image/jpeg','image/png','image/webp','image/heic','image/svg+xml','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists hz_artes_ins on storage.objects;
create policy hz_artes_ins on storage.objects for insert to anon, authenticated with check (bucket_id = 'hz-artes');
drop policy if exists hz_artes_sel on storage.objects;
create policy hz_artes_sel on storage.objects for select to authenticated
  using (bucket_id = 'hz-artes' and (public.hz_is_admin() or (storage.foldername(name))[1] = auth.uid()::text));
drop policy if exists hz_artes_del on storage.objects;
create policy hz_artes_del on storage.objects for delete to authenticated using (bucket_id = 'hz-artes' and public.hz_is_admin());

-- ============ LICITAÇÕES ABERTAS (PNCP · camisa, fardamento, uniforme, abadá…) ============
create table if not exists public.hz_licitacoes (
  id text primary key,                 -- numeroControlePNCP
  uf text,
  municipio text,
  orgao text,
  cnpj_orgao text,
  unidade text,
  objeto text,
  modalidade text,
  situacao text,
  valor_estimado numeric,
  abertura timestamptz,
  encerramento timestamptz,
  publicada timestamptz,
  link_origem text,
  link_pncp text,
  termos text[],
  status text not null default 'nova' check (status in ('nova','analisando','participando','descartada')),
  responsavel uuid references public.hz_perfis(id) on delete set null,
  notas text,
  visto_em timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists hz_lic_enc on public.hz_licitacoes (encerramento desc);
alter table public.hz_licitacoes enable row level security;
drop policy if exists hz_lic_sel on public.hz_licitacoes;
create policy hz_lic_sel on public.hz_licitacoes for select using (public.hz_is_ativo());
drop policy if exists hz_lic_upd on public.hz_licitacoes;
create policy hz_lic_upd on public.hz_licitacoes for update using (public.hz_is_ativo()) with check (public.hz_is_ativo());
drop trigger if exists hz_lic_touch on public.hz_licitacoes;
create trigger hz_lic_touch before update on public.hz_licitacoes for each row execute function public.touch_updated();
-- Vendedor só mexe em status, responsável e notas (o resto vem do robô)
revoke update on public.hz_licitacoes from anon, authenticated;
grant update (status, responsavel, notas) on public.hz_licitacoes to authenticated;

-- ============ ATUALIZAÇÕES (Receita e PNCP) ============
create table if not exists public.hz_importacoes (
  id bigserial primary key,
  fonte text not null default 'receita',
  base_ref text,
  total integer,
  importados integer default 0,
  removidos integer default 0,
  status text default 'rodando',
  detalhe text,
  iniciado_em timestamptz default now(),
  concluido_em timestamptz
);
alter table public.hz_importacoes enable row level security;
drop policy if exists hz_imp_sel on public.hz_importacoes;
create policy hz_imp_sel on public.hz_importacoes for select using (public.hz_is_admin());

-- ============ LGPD: um pedido de exclusão vale para os dois radares ============
create or replace function public.aplica_optout() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text := regexp_replace(upper(coalesce(new.cnpj,'')), '[^0-9A-Z]', '', 'g');
        t text := regexp_replace(coalesce(new.telefone,''), '\D', '', 'g');
begin
  if c <> '' then
    update empresas set excluida = true where cnpj = c;
    update hz_empresas set excluida = true where cnpj = c;
  end if;
  if length(t) >= 10 then
    update empresas set excluida = true where telefone1 = t or telefone2 = t;
    update hz_empresas set excluida = true where telefone1 = t or telefone2 = t;
  end if;
  if coalesce(new.email,'') <> '' then
    update empresas set excluida = true where lower(email) = lower(trim(new.email));
    update hz_empresas set excluida = true where lower(email) = lower(trim(new.email));
  end if;
  return new;
end $$;

create or replace function public.hz_reaplicar_optout() returns void
language sql security definer set search_path = public as $$
  update hz_empresas e set excluida = true from optout o
  where not e.excluida and (
    (o.cnpj is not null and e.cnpj = regexp_replace(upper(o.cnpj), '[^0-9A-Z]', '', 'g'))
    or (length(regexp_replace(coalesce(o.telefone,''), '\D', '', 'g')) >= 10
        and regexp_replace(o.telefone, '\D', '', 'g') in (e.telefone1, e.telefone2))
    or (coalesce(o.email,'') <> '' and lower(e.email) = lower(trim(o.email))));
$$;

-- O admin da Horizontal também vê os pedidos de exclusão
drop policy if exists optout_sel on public.optout;
create policy optout_sel on public.optout for select using (public.is_admin() or public.hz_is_admin());

create or replace function public.hz_resumo_admin() returns json
language sql stable security definer set search_path = public as $$
  select case when not public.hz_is_admin() then null else json_build_object(
    'empresas', (select count(*) from hz_empresas where not excluida),
    'al', (select count(*) from hz_empresas where uf='AL' and not excluida),
    'pe', (select count(*) from hz_empresas where uf='PE' and not excluida),
    'excluidas', (select count(*) from hz_empresas where excluida),
    'leads', (select count(*) from hz_leads),
    'fechados', (select count(*) from hz_leads where status='fechado'),
    'pedidos', (select count(*) from hz_pedidos),
    'licitacoes', (select count(*) from hz_licitacoes where encerramento >= now()),
    'base', (select max(base_ref) from hz_empresas)
  ) end;
$$;

-- ============ SEGURANÇA ============
revoke execute on function public.hz_reaplicar_optout() from public, anon, authenticated;
revoke execute on function public.hz_protege_papel() from public, anon, authenticated;
revoke execute on function public.hz_is_admin() from public, anon;
revoke execute on function public.hz_is_ativo() from public, anon;
revoke execute on function public.hz_entrar() from public, anon;
revoke execute on function public.hz_cnpjs_em_atendimento(text[]) from public, anon;
revoke execute on function public.hz_resumo_admin() from public, anon;
grant execute on function public.hz_is_admin() to authenticated;
grant execute on function public.hz_is_ativo() to authenticated;
grant execute on function public.hz_entrar() to authenticated;
grant execute on function public.hz_cnpjs_em_atendimento(text[]) to authenticated;
grant execute on function public.hz_resumo_admin() to authenticated;
grant execute on function public.hz_nome_vendedor(uuid) to anon, authenticated;
revoke execute on function public.hz_resumo_municipios(text) from public, anon;
revoke execute on function public.hz_resumo_segmentos(text, text) from public, anon;
grant execute on function public.hz_resumo_municipios(text) to authenticated;
grant execute on function public.hz_resumo_segmentos(text, text) to authenticated;

-- Luiz (admin do Radar Energia) já entra como admin da Horizontal
insert into public.hz_perfis(id, nome, email, whatsapp, papel)
select id, nome, email, whatsapp, 'admin' from public.profiles where papel = 'admin'
on conflict (id) do nothing;

-- ============ AGENDA: licitações do PNCP ============
-- A função trabalha em fatias de ~100 s e guarda onde parou em hz_estado; o agendamento chama a cada 8 min
-- das 07h às 07h59 e das 13h às 13h59 em Maceió, o que completa a varredura de AL e PE duas vezes por dia.
create table if not exists public.hz_estado (chave text primary key, valor jsonb not null, atualizado_em timestamptz not null default now());
alter table public.hz_estado enable row level security;
revoke all on public.hz_estado from anon, authenticated;
create extension if not exists pg_net;
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname in ('hz-licitacoes','hz-licitacoes-al','hz-licitacoes-pe');
select cron.schedule('hz-licitacoes', '*/8 10,16 * * *', $$
  select net.http_get(url := 'https://ekhfnkwmphktbjqxlfub.supabase.co/functions/v1/licitacoes-hz',
    headers := jsonb_build_object('Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVraGZua3dtcGhrdGJqcXhsZnViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4NTg4NTEsImV4cCI6MjExMjQzNDg1MX0.zegYl_2xc4TmDM4bhKcYf90r9C4hgmn7aCVxUbD6QNc'),
    timeout_milliseconds := 150000);
$$);
