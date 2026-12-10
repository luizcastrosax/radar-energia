-- Radar Horizontal · Peças salvas na aba Custos (ficha de custo de cada produto)
-- dados = ficha completa da calculadora (tecido, aviamentos, personalização, mão de obra, embalagem,
-- transporte, impostos, margens por faixa de quantidade). custo/venda = valores na quantidade de referência.
-- historico = últimas atualizações [{em, por, custo, venda, motivo}] para ver quando o preço mudou.
create table if not exists public.hz_pecas (
  id bigserial primary key,
  nome text not null check (length(trim(nome)) between 1 and 120),
  dados jsonb not null,
  custo numeric(12,2),
  venda numeric(12,2),
  historico jsonb not null default '[]'::jsonb,
  tabela jsonb,  -- preço sugerido por faixa [{faixa, de, venda}] — o que o vendedor pode ver (sem custos)
  criado_por uuid default auth.uid() references auth.users(id) on delete set null,
  atualizado_por uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create unique index if not exists hz_pecas_nome_uq on public.hz_pecas (lower(trim(nome)));

alter table public.hz_pecas enable row level security;
drop policy if exists hz_pecas_sel on public.hz_pecas;
drop policy if exists hz_pecas_ins on public.hz_pecas;
drop policy if exists hz_pecas_upd on public.hz_pecas;
drop policy if exists hz_pecas_del on public.hz_pecas;
create policy hz_pecas_sel on public.hz_pecas for select using (public.hz_tem_modulo('custos'));
create policy hz_pecas_ins on public.hz_pecas for insert with check (public.hz_tem_modulo('custos'));
create policy hz_pecas_upd on public.hz_pecas for update using (public.hz_tem_modulo('custos')) with check (public.hz_tem_modulo('custos'));
create policy hz_pecas_del on public.hz_pecas for delete using (public.hz_is_admin());

-- quem atualizou e quando, sempre preenchido pelo banco
create or replace function public.hz_pecas_carimbo() returns trigger
language plpgsql set search_path = public as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  if tg_op = 'UPDATE' then new.criado_por := old.criado_por; new.criado_em := old.criado_em; end if;
  return new;
end $$;
drop trigger if exists hz_pecas_carimbo on public.hz_pecas;
create trigger hz_pecas_carimbo before insert or update on public.hz_pecas
  for each row execute function public.hz_pecas_carimbo();

grant select, insert, update, delete on public.hz_pecas to authenticated;
grant usage, select on sequence public.hz_pecas_id_seq to authenticated;

-- Vendedor vê só o nome e o preço sugerido por faixa (nunca a ficha de custos).
create or replace function public.hz_precos_sugeridos()
returns table(id bigint, nome text, tabela jsonb, atualizado_em timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.nome, p.tabela, p.atualizado_em from hz_pecas p
  where public.hz_tem_modulo('orcamentos') or public.hz_tem_modulo('crm')
  order by p.nome;
$$;
revoke execute on function public.hz_precos_sugeridos() from public, anon;
grant execute on function public.hz_precos_sugeridos() to authenticated;
