-- Radar Horizontal · orçamento em PDF, vários itens por pedido, grade de tamanhos e Pix da entrada
-- Pode rodar de novo.

-- Pedido público com vários itens: [{produto, descricao, quantidade}]
alter table public.hz_pedidos add column if not exists itens jsonb;

-- CRM: itens com preço, número do orçamento, grade preenchida pelo cliente e link secreto da grade
alter table public.hz_leads add column if not exists itens jsonb;             -- [{descricao, quantidade, valor_unit}]
alter table public.hz_leads add column if not exists orcamento_num text;
alter table public.hz_leads add column if not exists orcamento_em timestamptz;
alter table public.hz_leads add column if not exists entrada numeric;
alter table public.hz_leads add column if not exists grade jsonb;             -- [{descricao, tamanhos:{P:10,M:12…}, obs}]
alter table public.hz_leads add column if not exists grade_em timestamptz;
alter table public.hz_leads add column if not exists token uuid not null default gen_random_uuid();
create unique index if not exists hz_leads_token on public.hz_leads (token);

create sequence if not exists public.hz_orcamento_seq;
create or replace function public.hz_proximo_orcamento() returns text
language sql volatile security definer set search_path = public as $$
  select 'HZ-' || to_char(now() at time zone 'America/Maceio', 'YYYY') || '-' || lpad(nextval('hz_orcamento_seq')::text, 4, '0')
  where public.hz_is_ativo();
$$;

-- ============ CONFIGURAÇÃO DA EMPRESA (dados do PDF e Pix) ============
create table if not exists public.hz_config (
  chave text primary key,
  valor text not null,
  atualizado_em timestamptz not null default now()
);
alter table public.hz_config enable row level security;
drop policy if exists hz_config_sel on public.hz_config;
create policy hz_config_sel on public.hz_config for select using (public.hz_is_ativo());
drop policy if exists hz_config_admin on public.hz_config;
create policy hz_config_admin on public.hz_config for all using (public.hz_is_admin()) with check (public.hz_is_admin());

insert into public.hz_config(chave, valor) values
  ('telefone', '(82) 99625-4745'),
  ('email', 'lojashorizontal@outlook.com'),
  ('instagram', '@horizontalmodapraia'),
  ('cidade', 'Maceió/AL'),
  ('validade_dias', '7'),
  ('entrada_pct', '50'),
  ('condicoes', 'Será dado início à fabricação após o envio das artes com os tamanhos.' || chr(10) || 'Não nos responsabilizamos por eventuais erros na arte após a aprovação do cliente.'),
  ('pix_chave', ''),
  ('pix_nome', ''),
  ('pix_cidade', 'MACEIO')
on conflict (chave) do nothing;

-- ============ GRADE: página pública acessada pelo link secreto do cliente ============
create or replace function public.hz_grade_abrir(p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('cliente', l.nome, 'itens', coalesce(l.itens, '[]'::jsonb), 'grade', l.grade,
                           'vendedor', split_part(p.nome, ' ', 1))
  from hz_leads l join hz_perfis p on p.id = l.owner
  where l.token = p_token and l.status <> 'perdido';
$$;

create or replace function public.hz_grade_salvar(p_token uuid, p_grade jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if jsonb_typeof(p_grade) <> 'array' or jsonb_array_length(p_grade) > 50 or length(p_grade::text) > 20000 then
    raise exception 'grade inválida';
  end if;
  update hz_leads set grade = p_grade, grade_em = now() where token = p_token and status <> 'perdido';
  return found;
end $$;

revoke execute on function public.hz_proximo_orcamento() from public, anon;
grant execute on function public.hz_proximo_orcamento() to authenticated;
grant execute on function public.hz_grade_abrir(uuid) to anon, authenticated;
grant execute on function public.hz_grade_salvar(uuid, jsonb) to anon, authenticated;
