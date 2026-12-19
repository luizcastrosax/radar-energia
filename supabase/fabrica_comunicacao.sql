-- Radar ↔ Fábrica: pedidos do comercial para a fábrica, conversa do cliente visível na fábrica (sem preços),
-- aviso de produção para o cliente e avisos no celular quando o pedido fica pronto.

create table if not exists public.hz_fab_solicitacoes (
  id bigserial primary key,
  lead_id bigint not null references public.hz_leads(id) on delete cascade,
  op_id bigint references public.hz_ops(id) on delete set null,
  cliente text,
  vendedor_nome text,
  tipo text not null check (tipo in ('mockup','ajuste_arte','producao')),
  texto text not null check (length(trim(texto)) between 2 and 2000),
  arte_path text,
  status text not null default 'aberta' check (status in ('aberta','andamento','concluida','cancelada')),
  resposta text,
  design_id bigint references public.hz_designs(id) on delete set null,
  criado_por uuid default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists hz_fab_solic_status on public.hz_fab_solicitacoes (status, criado_em desc);
create index if not exists hz_fab_solic_lead on public.hz_fab_solicitacoes (lead_id);
alter table public.hz_fab_solicitacoes enable row level security;
drop policy if exists hz_fab_solic_sel on public.hz_fab_solicitacoes;
create policy hz_fab_solic_sel on public.hz_fab_solicitacoes for select to authenticated
  using (public.hz_tem_modulo('fabrica') or criado_por = auth.uid() or exists (select 1 from hz_leads l where l.id = lead_id and l.owner = auth.uid()));
drop policy if exists hz_fab_solic_upd on public.hz_fab_solicitacoes;
create policy hz_fab_solic_upd on public.hz_fab_solicitacoes for update to authenticated using (public.hz_tem_modulo('fabrica')) with check (public.hz_tem_modulo('fabrica'));
revoke all on public.hz_fab_solicitacoes from anon;
grant select, update on public.hz_fab_solicitacoes to authenticated;

-- Vendedor (dono do cliente) ou admin pede algo à fábrica a partir da conversa/CRM
create or replace function public.hz_fab_solicitar(p_lead bigint, p_tipo text, p_texto text, p_arte_path text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint; l hz_leads;
begin
  select * into l from hz_leads where id = p_lead;
  if not found or not public.hz_is_ativo() or not (l.owner = auth.uid() or public.hz_is_admin()) then raise exception 'cliente não encontrado'; end if;
  if p_arte_path is not null and p_arte_path !~ '^[A-Za-z0-9/_.-]{5,200}$' then raise exception 'arte inválida'; end if;
  insert into hz_fab_solicitacoes (lead_id, op_id, cliente, vendedor_nome, tipo, texto, arte_path)
  values (l.id, (select id from hz_ops where lead_id = l.id), l.nome, (select nome from hz_perfis where id = auth.uid()), p_tipo, trim(p_texto), p_arte_path) returning id into v_id;
  perform public.hz_notificar(jsonb_build_object('tipo', 'solicitacao', 'id', v_id));
  return v_id;
end $$;
revoke execute on function public.hz_fab_solicitar(bigint, text, text, text) from public, anon;
grant execute on function public.hz_fab_solicitar(bigint, text, text, text) to authenticated;

-- A fábrica lê a conversa do cliente (pedido, artes, áudios transcritos, grade) — orçamento e Pix sem valores
create or replace function public.hz_fab_conversa(p_lead bigint) returns json
language sql stable security definer set search_path = public as $$
  select case when not public.hz_tem_modulo('fabrica') then null else coalesce((
    select json_agg(json_build_object('id', m.id, 'autor', m.autor, 'tipo', m.tipo,
      'texto', case m.tipo when 'orcamento' then '🧾 Orçamento enviado ao cliente' when 'pix' then '💠 Pix da entrada enviado ao cliente' else m.texto end,
      'dados', case m.tipo when 'arte' then m.dados when 'audio' then m.dados else '{}'::jsonb end,
      'quem', case when m.autor = 'cliente' then null else split_part(coalesce(p.nome, 'Equipe'), ' ', 1) end, 'em', m.criado_em) order by m.id)
    from (select * from hz_mensagens where lead_id = p_lead order by id desc limit 200) m left join hz_perfis p on p.id = m.perfil), '[]'::json) end;
$$;
revoke execute on function public.hz_fab_conversa(bigint) from public, anon;
grant execute on function public.hz_fab_conversa(bigint) to authenticated;

-- A fábrica manda um aviso de produção na conversa do cliente (ex.: "seu pedido entrou na costura")
create or replace function public.hz_fab_avisar_cliente(p_lead bigint, p_texto text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not public.hz_tem_modulo('fabrica') then raise exception 'sem acesso à fábrica'; end if;
  if length(trim(coalesce(p_texto, ''))) < 2 then raise exception 'escreva o aviso'; end if;
  if not exists (select 1 from hz_leads where id = p_lead and status <> 'perdido') then raise exception 'cliente não encontrado'; end if;
  insert into hz_mensagens (lead_id, autor, perfil, tipo, texto) values (p_lead, 'vendedor', auth.uid(), 'texto', left(trim(p_texto), 2000)) returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.hz_fab_avisar_cliente(bigint, text) from public, anon;
grant execute on function public.hz_fab_avisar_cliente(bigint, text) to authenticated;

-- Mockup enviado ao cliente conclui o pedido de mockup/ajuste daquele cliente
create or replace function public.hz_design_enviar(p_lead bigint, p_caminho text, p_url text, p_nome text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  if not public.hz_tem_modulo('fabrica') then raise exception 'sem acesso à fábrica'; end if;
  if not exists (select 1 from hz_leads where id = p_lead and status <> 'perdido') then raise exception 'cliente não encontrado'; end if;
  if p_caminho is null or p_caminho !~ '^design/' or p_url !~ '^https://' then raise exception 'imagem inválida'; end if;
  insert into hz_mensagens (lead_id, autor, perfil, tipo, texto, dados)
  values (p_lead, 'vendedor', auth.uid(), 'arte', '🎨 Arte para aprovação: ' || left(coalesce(nullif(trim(p_nome), ''), 'Mockup'), 120),
          jsonb_build_object('nome', left(coalesce(nullif(trim(p_nome), ''), 'Mockup'), 120), 'url', p_url, 'caminho', p_caminho, 'mockup', true))
  returning id into v_id;
  update hz_fab_solicitacoes set status = 'concluida', resposta = coalesce(resposta, 'Mockup enviado ao cliente para aprovação'), atualizado_em = now()
   where lead_id = p_lead and tipo in ('mockup', 'ajuste_arte') and status in ('aberta', 'andamento');
  return v_id;
end $$;
revoke execute on function public.hz_design_enviar(bigint, text, text, text) from public, anon;
grant execute on function public.hz_design_enviar(bigint, text, text, text) to authenticated;

-- Pedido pronto na fábrica: aviso no celular do vendedor e dos admins
create or replace function public.hz_op_aviso() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.etapa = 'pronto' and old.etapa is distinct from 'pronto' then
    perform public.hz_notificar(jsonb_build_object('tipo', 'op', 'id', new.id));
  end if;
  return new;
end $$;
revoke execute on function public.hz_op_aviso() from public, anon, authenticated;
drop trigger if exists hz_op_aviso on public.hz_ops;
create trigger hz_op_aviso after update on public.hz_ops for each row execute function public.hz_op_aviso();

-- (migration fabrica_revoga_internas) funções internas não ficam expostas na API; search_path fixo
revoke execute on function public.hz_op_do_lead(bigint) from authenticated;
revoke execute on function public.hz_op_historico() from public, anon, authenticated;
revoke execute on function public.hz_op_carimbo() from public, anon, authenticated;
alter function public.hz_op_carimbo() set search_path = public;
alter function public.hz_etapa_ordem(text) set search_path = public;
alter function public.hz_etapa_avanca(text, text) set search_path = public;
alter function public.hz_etapa_no_lead() set search_path = public;
alter function public.hz_eh_celular(text) set search_path = public;
