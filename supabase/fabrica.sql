-- Horizontal Fábrica · etapa 1: ordens de produção ligadas ao Radar, etapas/local, equipe de produção e lançamentos.
-- Mesmo projeto e mesmo login do Radar Horizontal. Acesso: admin ou módulo "fabrica" (hz_tem_modulo).

-- Equipe de produção (costureiras, cortador, estampador, facções). Não precisa ter login.
create table if not exists public.hz_fab_pessoas (
  id bigserial primary key,
  nome text not null check (length(trim(nome)) between 2 and 80),
  funcao text not null default 'costura' check (funcao in ('corte','estampa','costura','acabamento','faccao','outros')),
  vinculo text not null default 'interna' check (vinculo in ('interna','faccao','autonoma')),
  telefone text,
  meta_dia int check (meta_dia is null or meta_dia between 0 and 100000),
  valor_peca numeric(10,2) check (valor_peca is null or valor_peca >= 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Ordem de produção (OP): nasce sozinha quando o pedido é fechado no Radar
create table if not exists public.hz_ops (
  id bigserial primary key,
  numero text unique,
  lead_id bigint unique references public.hz_leads(id) on delete set null,
  cliente text not null,
  vendedor uuid,
  itens jsonb not null default '[]'::jsonb,        -- [{descricao, quantidade}]
  grade jsonb,                                       -- [{descricao, tamanhos:{P:10,…}, obs}]
  total_pecas int not null default 0,
  entrega_prevista date,
  arte_url text,
  etapa text not null default 'fila' check (etapa in ('fila','corte','estampa','costura','acabamento','pronto','entregue','cancelada')),
  local text,                                        -- onde está: setor, facção, mesa…
  prioridade smallint not null default 0,
  obs text,
  etapa_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists hz_ops_etapa on public.hz_ops (etapa, entrega_prevista);

-- Histórico da OP (mudança de etapa/local, observações)
create table if not exists public.hz_op_eventos (
  id bigserial primary key,
  op_id bigint not null references public.hz_ops(id) on delete cascade,
  etapa text, local text, nota text,
  quem uuid default auth.uid(),
  em timestamptz not null default now()
);
create index if not exists hz_op_eventos_op on public.hz_op_eventos (op_id, em);

-- Lançamentos de produção: quem fez quantas peças, em qual setor, de qual OP
create table if not exists public.hz_producao (
  id bigserial primary key,
  op_id bigint references public.hz_ops(id) on delete cascade,
  pessoa_id bigint references public.hz_fab_pessoas(id) on delete restrict,
  setor text not null check (setor in ('corte','estampa','costura','acabamento','faccao')),
  quantidade int not null check (quantidade between 1 and 100000),
  dia date not null default (now() at time zone 'America/Maceio')::date,
  nota text,
  quem uuid default auth.uid(),
  em timestamptz not null default now()
);
create index if not exists hz_producao_dia on public.hz_producao (dia, pessoa_id);
create index if not exists hz_producao_op on public.hz_producao (op_id, setor);

-- Número da OP e carimbos
create sequence if not exists public.hz_op_seq;
create or replace function public.hz_op_carimbo() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' and new.numero is null then
    new.numero := 'OP-' || to_char(now() at time zone 'America/Maceio', 'YYYY') || '-' || lpad(nextval('public.hz_op_seq')::text, 4, '0');
  end if;
  if tg_op = 'UPDATE' and (new.etapa is distinct from old.etapa) then new.etapa_em := now(); end if;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists hz_op_carimbo on public.hz_ops;
create trigger hz_op_carimbo before insert or update on public.hz_ops for each row execute function public.hz_op_carimbo();

-- Histórico automático quando muda etapa ou local
create or replace function public.hz_op_historico() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into hz_op_eventos(op_id, etapa, local, nota) values (new.id, new.etapa, new.local, 'OP aberta');
  elsif new.etapa is distinct from old.etapa or new.local is distinct from old.local then
    insert into hz_op_eventos(op_id, etapa, local) values (new.id, new.etapa, new.local);
  end if;
  return new;
end $$;
drop trigger if exists hz_op_historico on public.hz_ops;
create trigger hz_op_historico after insert or update on public.hz_ops for each row execute function public.hz_op_historico();

-- Monta/atualiza a OP a partir do cliente do Radar (itens, grade, entrega, última arte aprovada)
create or replace function public.hz_op_do_lead(p_lead bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare l hz_leads; v_id bigint; v_arte text; v_total int;
begin
  select * into l from hz_leads where id = p_lead;
  if not found then return null; end if;
  select coalesce(m.dados->>'caminho', m.dados->>'url') into v_arte from hz_mensagens m
   where m.lead_id = l.id and m.tipo = 'arte' and coalesce((m.dados->>'aprovada')::boolean, false) order by m.id desc limit 1;
  select coalesce(sum(nullif(x->>'quantidade', '')::int), 0) into v_total from jsonb_array_elements(coalesce(l.itens, '[]'::jsonb)) x;
  insert into hz_ops (lead_id, cliente, vendedor, itens, grade, total_pecas, entrega_prevista, arte_url)
  values (l.id, l.nome, l.owner, coalesce(l.itens, '[]'::jsonb), l.grade, coalesce(nullif(v_total, 0), l.quantidade, 0), l.entrega_prevista, v_arte)
  on conflict (lead_id) do update set cliente = excluded.cliente, itens = excluded.itens, grade = excluded.grade,
     total_pecas = excluded.total_pecas, entrega_prevista = coalesce(excluded.entrega_prevista, hz_ops.entrega_prevista),
     arte_url = coalesce(excluded.arte_url, hz_ops.arte_url)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.hz_op_do_lead(bigint) from public, anon;

-- Gatilho no Radar: pedido "Fechado" abre a OP; entrega prevista/grade alteradas depois atualizam a OP
create or replace function public.hz_lead_para_op() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'fechado' and (old.status is distinct from 'fechado'
      or (exists (select 1 from hz_ops where lead_id = new.id) and (new.entrega_prevista is distinct from old.entrega_prevista or new.grade is distinct from old.grade or new.itens is distinct from old.itens))) then
    perform public.hz_op_do_lead(new.id);
  end if;
  if new.status = 'entregue' and old.status is distinct from 'entregue' then
    update hz_ops set etapa = 'entregue' where lead_id = new.id and etapa <> 'entregue';
  end if;
  return new;
end $$;
revoke execute on function public.hz_lead_para_op() from public, anon, authenticated;
drop trigger if exists hz_lead_para_op on public.hz_leads;
create trigger hz_lead_para_op after update on public.hz_leads for each row execute function public.hz_lead_para_op();

-- Abrir OP na mão (pedido que não passou pelo Radar) ou a partir de um cliente já fechado
create or replace function public.hz_op_abrir_do_lead(p_lead bigint) returns bigint
language plpgsql security definer set search_path = public as $$
begin
  if not public.hz_tem_modulo('fabrica') then raise exception 'sem acesso à fábrica'; end if;
  return public.hz_op_do_lead(p_lead);
end $$;
revoke execute on function public.hz_op_abrir_do_lead(bigint) from public, anon;
grant execute on function public.hz_op_abrir_do_lead(bigint) to authenticated;

-- RLS: fábrica (admin ou módulo) vê e mexe em tudo; o vendedor só VÊ as OPs dos clientes dele (para acompanhar no CRM)
alter table public.hz_fab_pessoas enable row level security;
alter table public.hz_ops enable row level security;
alter table public.hz_op_eventos enable row level security;
alter table public.hz_producao enable row level security;
drop policy if exists hz_fab_pessoas_all on public.hz_fab_pessoas;
create policy hz_fab_pessoas_all on public.hz_fab_pessoas for all to authenticated using (public.hz_tem_modulo('fabrica')) with check (public.hz_tem_modulo('fabrica'));
drop policy if exists hz_ops_fab on public.hz_ops;
create policy hz_ops_fab on public.hz_ops for all to authenticated using (public.hz_tem_modulo('fabrica')) with check (public.hz_tem_modulo('fabrica'));
drop policy if exists hz_ops_vend on public.hz_ops;
create policy hz_ops_vend on public.hz_ops for select to authenticated using (vendedor = auth.uid() and public.hz_is_ativo());
drop policy if exists hz_op_eventos_fab on public.hz_op_eventos;
create policy hz_op_eventos_fab on public.hz_op_eventos for all to authenticated using (public.hz_tem_modulo('fabrica')) with check (public.hz_tem_modulo('fabrica'));
drop policy if exists hz_producao_fab on public.hz_producao;
create policy hz_producao_fab on public.hz_producao for all to authenticated using (public.hz_tem_modulo('fabrica')) with check (public.hz_tem_modulo('fabrica'));
revoke all on public.hz_fab_pessoas, public.hz_ops, public.hz_op_eventos, public.hz_producao from anon;
grant select, insert, update, delete on public.hz_fab_pessoas, public.hz_ops, public.hz_op_eventos, public.hz_producao to authenticated;
grant usage on sequence public.hz_fab_pessoas_id_seq, public.hz_ops_id_seq, public.hz_op_eventos_id_seq, public.hz_producao_id_seq, public.hz_op_seq to authenticated;

-- Pedidos que já estão fechados viram OP agora
select public.hz_op_do_lead(id) from public.hz_leads where status = 'fechado';
