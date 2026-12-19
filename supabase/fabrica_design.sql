-- Horizontal Fábrica · Design com IA: mockups e elementos separados, ligados à OP e ao cliente do Radar.
create table if not exists public.hz_designs (
  id bigserial primary key,
  titulo text not null default 'Design',
  op_id bigint references public.hz_ops(id) on delete set null,
  lead_id bigint references public.hz_leads(id) on delete set null,
  arte_path text,                                   -- arte original (bucket hz-artes)
  mockups jsonb not null default '[]'::jsonb,       -- [{path, peca, cor, posicao, obs, em, enviado_msg}]
  elementos jsonb not null default '[]'::jsonb,     -- [{label, path}]
  criado_por uuid default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists hz_designs_op on public.hz_designs (op_id);
alter table public.hz_designs enable row level security;
drop policy if exists hz_designs_fab on public.hz_designs;
create policy hz_designs_fab on public.hz_designs for all to authenticated using (public.hz_tem_modulo('fabrica')) with check (public.hz_tem_modulo('fabrica'));
revoke all on public.hz_designs from anon;
grant select, insert, update, delete on public.hz_designs to authenticated;
grant usage on sequence public.hz_designs_id_seq to authenticated;

-- A fábrica escolhe o cliente do Radar para quem vai o mockup (só nome e contato; nada de preço ou conversa)
create or replace function public.hz_fab_clientes(p_busca text default null) returns table(id bigint, nome text, contato text, status text)
language sql stable security definer set search_path = public as $$
  select l.id, l.nome, l.contato, l.status from hz_leads l
  where public.hz_tem_modulo('fabrica') and l.status <> 'perdido'
    and (coalesce(trim(p_busca), '') = '' or l.nome ilike '%' || trim(p_busca) || '%' or l.contato ilike '%' || trim(p_busca) || '%')
  order by l.updated_at desc limit 30;
$$;
revoke execute on function public.hz_fab_clientes(text) from public, anon;
grant execute on function public.hz_fab_clientes(text) to authenticated;

-- Envia o mockup para a conversa do cliente como "arte para aprovação" (o cliente aprova pelo link de sempre)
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
  return v_id;
end $$;
revoke execute on function public.hz_design_enviar(bigint, text, text, text) from public, anon;
grant execute on function public.hz_design_enviar(bigint, text, text, text) to authenticated;

-- Arte aprovada pelo cliente: além de mover a etapa no CRM, vira a arte da OP
create or replace function public.hz_etapa_por_arte() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tipo = 'arte' and coalesce((new.dados->>'aprovada')::boolean, false) and not coalesce((old.dados->>'aprovada')::boolean, false) then
    update hz_leads set status = public.hz_etapa_avanca(status, 'negociando') where id = new.lead_id;
    update hz_ops set arte_url = coalesce(new.dados->>'caminho', new.dados->>'url', arte_url) where lead_id = new.lead_id;
  end if;
  return new;
end $$;
revoke execute on function public.hz_etapa_por_arte() from public, anon, authenticated;
