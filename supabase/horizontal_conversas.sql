-- Radar Horizontal · Conversas com o cliente dentro do app + avisos no celular (Web Push)
-- O cliente conversa por uma página do app (?chat=<token do lead>), sem login. Tudo fica em hz_mensagens.
-- Vendedor vê as conversas dos clientes dele; o admin vê todas, com o nome de quem atendeu.
-- Cada mensagem nova, cliente novo no CRM e orçamento enviado chamam a função push-hz (aviso no celular).

create table if not exists public.hz_mensagens (
  id bigserial primary key,
  lead_id bigint not null references public.hz_leads(id) on delete cascade,
  autor text not null check (autor in ('vendedor', 'cliente', 'sistema')),
  perfil uuid default auth.uid() references auth.users(id) on delete set null,  -- quem da equipe escreveu
  tipo text not null default 'texto' check (tipo in ('texto', 'orcamento', 'pix', 'grade', 'arte')),
  texto text not null check (length(texto) between 1 and 4000),
  dados jsonb,                 -- orçamento (itens, total…), Pix (valor, copia e cola), link da grade ou arte (url, aprovada)
  lida_vendedor boolean not null default false,   -- mensagem do cliente já vista pelo vendedor
  lida_cliente boolean not null default false,    -- mensagem da equipe já vista pelo cliente
  criado_em timestamptz not null default now()
);
create index if not exists hz_mensagens_lead on public.hz_mensagens (lead_id, id);
create index if not exists hz_mensagens_naolidas on public.hz_mensagens (lead_id) where autor = 'cliente' and not lida_vendedor;

alter table public.hz_mensagens enable row level security;
drop policy if exists hz_msg_sel on public.hz_mensagens;
drop policy if exists hz_msg_ins on public.hz_mensagens;
drop policy if exists hz_msg_upd on public.hz_mensagens;
create policy hz_msg_sel on public.hz_mensagens for select using (
  public.hz_is_admin() or exists (select 1 from hz_leads l where l.id = lead_id and l.owner = auth.uid()));
create policy hz_msg_ins on public.hz_mensagens for insert with check (
  autor in ('vendedor', 'sistema') and perfil = auth.uid() and public.hz_is_ativo()
  and (public.hz_is_admin() or exists (select 1 from hz_leads l where l.id = lead_id and l.owner = auth.uid())));
create policy hz_msg_upd on public.hz_mensagens for update using (
  public.hz_is_admin() or exists (select 1 from hz_leads l where l.id = lead_id and l.owner = auth.uid()));
revoke update on public.hz_mensagens from authenticated;
grant select, insert on public.hz_mensagens to authenticated;
grant update (lida_vendedor) on public.hz_mensagens to authenticated;
grant usage, select on sequence public.hz_mensagens_id_seq to authenticated;

-- ---------- Página do cliente (pública, pelo token do lead) ----------
create or replace function public.hz_chat_abrir(p_token uuid) returns json
language plpgsql security definer set search_path = public as $$
declare l hz_leads; vend text; msgs json;
begin
  select * into l from hz_leads where token = p_token and status <> 'perdido';
  if not found then return null; end if;
  select split_part(nome, ' ', 1) into vend from hz_perfis where id = l.owner;
  update hz_mensagens set lida_cliente = true where lead_id = l.id and autor <> 'cliente' and not lida_cliente;
  select coalesce(json_agg(json_build_object('id', m.id, 'autor', m.autor, 'tipo', m.tipo, 'texto', m.texto, 'dados', m.dados,
           'quem', case when m.autor = 'cliente' then null else split_part(coalesce(p.nome, 'Horizontal'), ' ', 1) end, 'em', m.criado_em) order by m.id), '[]'::json)
    into msgs
    from (select * from hz_mensagens where lead_id = l.id order by id desc limit 300) m left join hz_perfis p on p.id = m.perfil;
  return json_build_object('cliente', l.nome, 'contato', l.contato, 'vendedor', coalesce(vend, 'Equipe Horizontal'), 'mensagens', msgs);
end $$;

create or replace function public.hz_chat_enviar(p_token uuid, p_texto text) returns boolean
language plpgsql security definer set search_path = public as $$
declare l hz_leads; t text := trim(coalesce(p_texto, ''));
begin
  if t = '' then raise exception 'mensagem vazia'; end if;
  if length(t) > 2000 then raise exception 'mensagem longa demais (máx. 2.000 caracteres)'; end if;
  select * into l from hz_leads where token = p_token and status <> 'perdido';
  if not found then raise exception 'conversa não encontrada'; end if;
  if (select count(*) from hz_mensagens where lead_id = l.id and autor = 'cliente' and criado_em > now() - interval '10 minutes') >= 20 then
    raise exception 'muitas mensagens seguidas; aguarde alguns minutos';
  end if;
  insert into hz_mensagens(lead_id, autor, perfil, texto) values (l.id, 'cliente', null, t);
  update hz_leads set updated_at = now() where id = l.id;
  return true;
end $$;
-- cliente aprova a arte pela página
create or replace function public.hz_chat_aprovar_arte(p_token uuid, p_msg bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare l hz_leads; m hz_mensagens;
begin
  select * into l from hz_leads where token = p_token and status <> 'perdido';
  if not found then raise exception 'conversa não encontrada'; end if;
  select * into m from hz_mensagens where id = p_msg and lead_id = l.id and tipo = 'arte' for update;
  if not found then raise exception 'arte não encontrada'; end if;
  if coalesce((m.dados->>'aprovada')::boolean, false) then return true; end if;
  update hz_mensagens set dados = coalesce(dados, '{}'::jsonb) || jsonb_build_object('aprovada', true, 'aprovada_em', now()) where id = m.id;
  insert into hz_mensagens(lead_id, autor, perfil, texto, dados)
    values (l.id, 'cliente', null, '✅ Arte aprovada: ' || coalesce(m.dados->>'nome', 'arte'), jsonb_build_object('aprovou', m.id));
  return true;
end $$;
revoke execute on function public.hz_chat_aprovar_arte(uuid, bigint) from public;
grant execute on function public.hz_chat_aprovar_arte(uuid, bigint) to anon, authenticated;

revoke execute on function public.hz_chat_abrir(uuid) from public;
revoke execute on function public.hz_chat_enviar(uuid, text) from public;
grant execute on function public.hz_chat_abrir(uuid) to anon, authenticated;
grant execute on function public.hz_chat_enviar(uuid, text) to anon, authenticated;

-- ---------- Inscrições de aviso no celular (Web Push) ----------
create table if not exists public.hz_push (
  endpoint text primary key,
  perfil uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  aparelho text,
  criado_em timestamptz not null default now()
);
alter table public.hz_push enable row level security;
drop policy if exists hz_push_own on public.hz_push;
create policy hz_push_own on public.hz_push for all using (perfil = auth.uid()) with check (perfil = auth.uid() and public.hz_is_ativo());
grant select, insert, update, delete on public.hz_push to authenticated;

-- segredo que só o banco e a função push-hz conhecem (gerado aqui, nunca sai do cofre)
insert into config_privada(chave, valor) values ('push_segredo', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (chave) do nothing;

-- quais avisos o admin quer receber (Admin → Avisos)
insert into hz_config(chave, valor) values ('avisos_admin', '{"cliente":true,"vendedor_msg":true,"lead":true,"orcamento":true}')
  on conflict (chave) do nothing;

-- ---------- Gatilhos: chamam a função de aviso (assíncrono, via pg_net) ----------
create or replace function public.hz_notificar(evento jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare seg text;
begin
  select valor into seg from config_privada where chave = 'push_segredo';
  if seg is null then return; end if;
  perform net.http_post(
    url := 'https://ekhfnkwmphktbjqxlfub.supabase.co/functions/v1/push-hz',
    body := evento,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hz-segredo', seg),
    timeout_milliseconds := 10000);
exception when others then null;  -- aviso nunca pode impedir salvar a mensagem
end $$;
revoke execute on function public.hz_notificar(jsonb) from public, anon, authenticated;

create or replace function public.hz_msg_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.hz_notificar(jsonb_build_object('tipo', 'msg', 'id', new.id)); return null; end $$;
drop trigger if exists hz_msg_aviso on public.hz_mensagens;
create trigger hz_msg_aviso after insert on public.hz_mensagens for each row execute function public.hz_msg_aviso();

create or replace function public.hz_lead_aviso() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.hz_notificar(jsonb_build_object('tipo', 'lead', 'id', new.id));
  elsif new.orcamento_em is distinct from old.orcamento_em and new.orcamento_em is not null then
    perform public.hz_notificar(jsonb_build_object('tipo', 'orcamento', 'id', new.id));
  end if;
  return null;
end $$;
drop trigger if exists hz_lead_aviso on public.hz_leads;
create trigger hz_lead_aviso after insert or update of orcamento_em on public.hz_leads for each row execute function public.hz_lead_aviso();

-- A página pública da grade só precisa de descrição e quantidade de cada peça (nunca preço sugerido/interno).
create or replace function public.hz_grade_abrir(p_token uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('cliente', l.nome,
    'itens', coalesce((select jsonb_agg(jsonb_build_object('descricao', coalesce(i->>'descricao', i->>'produto'), 'quantidade', i->'quantidade'))
                       from jsonb_array_elements(coalesce(l.itens, '[]'::jsonb)) i), '[]'::jsonb),
    'grade', l.grade, 'vendedor', split_part(p.nome, ' ', 1))
  from hz_leads l join hz_perfis p on p.id = l.owner
  where l.token = p_token and l.status <> 'perdido';
$$;
