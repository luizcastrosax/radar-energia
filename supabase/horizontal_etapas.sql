-- CRM: o cliente anda sozinho pelas etapas conforme o que acontece no app (nunca volta etapa;
-- Fechado e Perdido continuam manuais). Novo → Contatado → Orçamento enviado → Negociando.
create or replace function public.hz_etapa_ordem(s text) returns int language sql immutable as $$
  select case s when 'novo' then 1 when 'contatado' then 2 when 'orcamento' then 3 when 'negociando' then 4 when 'fechado' then 5 when 'perdido' then 6 else 0 end;
$$;
create or replace function public.hz_etapa_avanca(atual text, alvo text) returns text language sql immutable as $$
  select case when atual in ('fechado', 'perdido') or public.hz_etapa_ordem(alvo) <= public.hz_etapa_ordem(atual) then atual else alvo end;
$$;

-- Mensagens da conversa: vendedor escreveu/enviou tabela → Contatado; orçamento → Orçamento enviado;
-- Pix da entrada ou arte aprovada → Negociando; cliente respondeu depois do orçamento → Negociando (antes: Contatado).
create or replace function public.hz_etapa_por_mensagem() returns trigger
language plpgsql security definer set search_path = public as $$
declare alvo text;
begin
  alvo := case
    when new.tipo = 'orcamento' then 'orcamento'
    when new.tipo = 'pix' then 'negociando'
    when new.tipo = 'arte' and coalesce((new.dados->>'aprovada')::boolean, false) then 'negociando'
    when new.autor = 'cliente' then (select case when l.orcamento_num is not null then 'negociando' else 'contatado' end from hz_leads l where l.id = new.lead_id)
    when new.autor = 'vendedor' then 'contatado'
    else null end;
  if alvo is not null then
    update hz_leads set status = public.hz_etapa_avanca(status, alvo) where id = new.lead_id and status is distinct from public.hz_etapa_avanca(status, alvo);
  end if;
  return new;
end $$;
drop trigger if exists hz_msg_etapa on public.hz_mensagens;
create trigger hz_msg_etapa after insert on public.hz_mensagens for each row execute function public.hz_etapa_por_mensagem();

-- Arte aprovada pelo cliente (update na mensagem) → Negociando
create or replace function public.hz_etapa_por_arte() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tipo = 'arte' and coalesce((new.dados->>'aprovada')::boolean, false) and not coalesce((old.dados->>'aprovada')::boolean, false) then
    update hz_leads set status = public.hz_etapa_avanca(status, 'negociando') where id = new.lead_id;
  end if;
  return new;
end $$;
drop trigger if exists hz_msg_arte_etapa on public.hz_mensagens;
create trigger hz_msg_arte_etapa after update of dados on public.hz_mensagens for each row execute function public.hz_etapa_por_arte();

-- No próprio cliente: orçamento gerado, grade preenchida, Pix da entrada
create or replace function public.hz_etapa_no_lead() returns trigger
language plpgsql as $$
begin
  if new.orcamento_num is not null and old.orcamento_num is null then new.status := public.hz_etapa_avanca(new.status, 'orcamento'); end if;
  if (new.grade_em is not null and old.grade_em is null) or (new.entrada is not null and old.entrada is null) then new.status := public.hz_etapa_avanca(new.status, 'negociando'); end if;
  if new.status is distinct from old.status then new.etapa_em := now(); end if;
  return new;
end $$;
alter table public.hz_leads add column if not exists etapa_em timestamptz;
update public.hz_leads set etapa_em = coalesce(updated_at, created_at) where etapa_em is null;
alter table public.hz_leads alter column etapa_em set default now();
drop trigger if exists hz_lead_etapa on public.hz_leads;
create trigger hz_lead_etapa before update on public.hz_leads for each row execute function public.hz_etapa_no_lead();

-- Ligação registrada na busca: falou com alguém → Contatado (e "ligar de novo" vira o retorno do CRM)
create or replace function public.hz_etapa_por_ligacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.resultado not in ('nao_atendeu', 'numero_errado') then
    update hz_leads set status = public.hz_etapa_avanca(status, 'contatado'),
           proximo_contato = case when new.resultado = 'retornar' and new.retornar_em is not null then new.retornar_em else proximo_contato end
     where cnpj = new.cnpj and status not in ('fechado', 'perdido');
  end if;
  return new;
end $$;
drop trigger if exists hz_lig_etapa on public.hz_ligacoes;
create trigger hz_lig_etapa after insert on public.hz_ligacoes for each row execute function public.hz_etapa_por_ligacao();

revoke execute on function public.hz_etapa_por_mensagem(), public.hz_etapa_por_arte(), public.hz_etapa_no_lead(), public.hz_etapa_por_ligacao() from public, anon, authenticated;

-- Acerto dos clientes que já estão no CRM, pelo que já aconteceu com cada um
update public.hz_leads l set status = public.hz_etapa_avanca(l.status, 'contatado')
 where exists (select 1 from hz_mensagens m where m.lead_id = l.id and m.autor in ('vendedor', 'cliente'))
    or exists (select 1 from hz_ligacoes g where g.cnpj = l.cnpj and g.resultado not in ('nao_atendeu', 'numero_errado'));
update public.hz_leads l set status = public.hz_etapa_avanca(l.status, 'orcamento') where l.orcamento_num is not null;
update public.hz_leads l set status = public.hz_etapa_avanca(l.status, 'negociando')
 where l.grade_em is not null or l.entrada is not null
    or exists (select 1 from hz_mensagens m where m.lead_id = l.id and (m.tipo = 'pix' or (m.tipo = 'arte' and coalesce((m.dados->>'aprovada')::boolean, false))
               or (m.autor = 'cliente' and l.orcamento_em is not null and m.criado_em > l.orcamento_em)));

-- ===== Entrega prevista e pós-venda (aplicado como horizontal_entrega_posvenda) =====
alter table public.hz_leads drop constraint if exists hz_leads_status_check;
alter table public.hz_leads add constraint hz_leads_status_check check (status in ('novo','contatado','orcamento','negociando','fechado','entregue','perdido'));
alter table public.hz_leads add column if not exists entrega_prevista date;
alter table public.hz_leads add column if not exists entregue_em timestamptz;
alter table public.hz_leads add column if not exists pos_venda_em date;
alter table public.hz_leads add column if not exists pos_venda_ok timestamptz;
alter table public.hz_leads add column if not exists pos_venda_nota text;
-- hz_etapa_ordem: ... fechado 5, entregue 6, perdido 7; hz_etapa_avanca não mexe em fechado/entregue/perdido;
-- hz_etapa_no_lead: ao virar 'entregue' grava entregue_em e pós-venda em +7 dias; ligação não mexe em fechado/entregue.
-- hz_resumo_admin: 'fechados' conta fechado + entregue.
