-- Gestor de Tráfego (pasta trafego/): tabelas gt_*, só o administrador lê e grava. Pode rodar de novo.
create table if not exists public.gt_negocios (
  id bigint generated always as identity primary key,
  nome text not null unique, modelo text not null, oferta text, cidade text, raio int, whatsapp text, destino text,
  ticket numeric check (ticket >= 0), margem numeric check (margem between 0 and 100), fechamento numeric check (fechamento between 0 and 100),
  custo_alvo numeric check (custo_alvo >= 0), ativo boolean not null default true, ordem int not null default 100,
  criado_em timestamptz not null default now());
create table if not exists public.gt_planos (
  id bigint generated always as identity primary key,
  negocio_id bigint not null references public.gt_negocios(id) on delete cascade,
  nome text not null, entrada jsonb not null default '{}', plano jsonb not null default '{}',
  status text not null default 'rascunho' check (status in ('rascunho','aprovado','publicado','arquivado')),
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now());
create table if not exists public.gt_campanhas (
  id bigint generated always as identity primary key,
  negocio_id bigint references public.gt_negocios(id) on delete set null,
  rede text not null check (rede in ('google','meta','youtube','tiktok')), conta text, externo_id text not null,
  nome text not null, status text not null default 'ativa' check (status in ('ativa','pausada','encerrada','em_revisao')),
  verba_dia numeric, inicio date, fim date, unique (rede, externo_id));
create table if not exists public.gt_metricas (
  campanha_id bigint not null references public.gt_campanhas(id) on delete cascade, dia date not null,
  gasto numeric not null default 0, impressoes int not null default 0, cliques int not null default 0, contatos int not null default 0,
  primary key (campanha_id, dia));
create table if not exists public.gt_contatos (
  id bigint generated always as identity primary key,
  captacao_id bigint unique, negocio_id bigint references public.gt_negocios(id) on delete set null,
  campanha_id bigint references public.gt_campanhas(id) on delete set null,
  rede text check (rede in ('google','meta','youtube','tiktok')), canal text not null default 'formulario' check (canal in ('formulario','whatsapp','outro')),
  nome text not null, whatsapp text, email text, cidade text, uf text, detalhes jsonb not null default '{}', notas text,
  etapa text not null default 'novo' check (etapa in ('novo','chamado','conversando','fechado','perdido')),
  valor_venda numeric check (valor_venda >= 0), chegou_em timestamptz not null default now(), atualizado_em timestamptz not null default now());
create index if not exists gt_cont_camp on public.gt_contatos(campanha_id);
create index if not exists gt_cont_neg on public.gt_contatos(negocio_id);
create table if not exists public.gt_config (id int primary key default 1 check (id = 1), dolar numeric not null default 5.66, atualizado_em timestamptz, redes jsonb not null default '{}');
create index if not exists gt_planos_neg on public.gt_planos(negocio_id);
create index if not exists gt_camp_neg on public.gt_campanhas(negocio_id);
do $$ declare t text; begin
  foreach t in array array['gt_negocios','gt_planos','gt_campanhas','gt_metricas','gt_contatos','gt_config'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists gt_admin on public.%I', t);
    execute format('create policy gt_admin on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop; end $$;
insert into public.gt_negocios (nome, modelo, oferta, cidade, raio, whatsapp, destino, ordem) values
 ('iGreen Energia','energia','Análise gratuita do desconto na conta de luz','Brasil',null,'5582996212238','https://luizcastrosax.github.io/radar-energia/divulgacao/?c=energia',1),
 ('iGreen Telecom','telecom','Comparação grátis do plano de celular, mantendo o número','Brasil',null,'5582996212238','https://luizcastrosax.github.io/radar-energia/divulgacao/?c=telecom',2),
 ('iGreen Summit','evento','iGreen Summit Maceió, 10 de janeiro, 14h30','Maceió',40,'5582996212238','https://luizcastrosax.github.io/radar-energia/divulgacao/?c=summit',3),
 ('Horizontal Moda Praia','moda','Moda praia e fitness direto da fábrica','Brasil',null,'5582996254745',null,4),
 ('Horizontal Camisaria','camisaria','Camisas para eventos, igrejas, empresas e corridas, a partir de 15 peças','Alagoas e Pernambuco',null,'5582996254745',null,5),
 ('Radar Imóveis','imoveis','Imóveis em Maceió','Maceió',25,'5582996212238',null,6),
 ('Estacionamento Parada 10','estacionamento','Vaga avulsa e mensalista','Maceió',3,null,null,7),
 ('Taekwondo BlackBelt','academia','Aula experimental de Taekwondo','Maceió',7,null,null,8)
on conflict (nome) do nothing;
insert into public.gt_config (id) values (1) on conflict do nothing;
-- Copia para o Gestor os cadastros das páginas de campanha. Só lê a tabela do Radar Energia, nunca altera.
create or replace function public.gt_absorver() returns int language sql security invoker set search_path = public as $$
  with novos as (
    insert into gt_contatos (captacao_id, negocio_id, campanha_id, rede, canal, nome, whatsapp, email, cidade, uf, detalhes, chegou_em)
    select c.id, n.id, k.id, r.rede, 'formulario', c.nome, c.whatsapp, c.email, c.cidade, c.uf,
      jsonb_strip_nulls(jsonb_build_object('tipo', c.tipo, 'cnpj', c.cnpj, 'distribuidora', c.distribuidora, 'valor_fatura', c.valor_fatura, 'consumo_kwh', c.consumo_kwh, 'enviou_fatura', c.fatura_path is not null, 'termo', c.utm_term, 'anuncio', c.utm_content, 'respostas', nullif(c.detalhe, '{}'::jsonb), 'autorizou_contato', c.consentimento)), c.created_at
    from captacoes c
    cross join lateral (select case lower(coalesce(c.utm_source,'')) when 'google' then 'google' when 'youtube' then 'youtube' when 'tiktok' then 'tiktok' when 'meta' then 'meta' when 'facebook' then 'meta' when 'instagram' then 'meta' end rede) r
    left join gt_negocios n on n.modelo = case split_part(coalesce(c.campanha,''),'-',1) when 'summit' then 'evento' when 'telecom' then 'telecom' else 'energia' end and n.nome like 'iGreen%'
    left join lateral (select x.id from gt_campanhas x where x.negocio_id = n.id and x.rede = r.rede order by x.inicio desc nulls last, x.id desc limit 1) k on true
    where public.is_admin() on conflict (captacao_id) do nothing returning 1)
  select count(*)::int from novos $$;
revoke all on function public.gt_absorver() from public, anon;
grant execute on function public.gt_absorver() to authenticated;
alter table public.gt_negocios add column if not exists marca jsonb not null default '{}';
create table if not exists public.gt_criativos (
  id bigint generated always as identity primary key,
  negocio_id bigint not null references public.gt_negocios(id) on delete cascade,
  plano_id bigint references public.gt_planos(id) on delete set null,
  nome text not null, textos jsonb not null default '{}', arquivos jsonb not null default '[]', youtube text,
  criado_em timestamptz not null default now());
create index if not exists gt_cri_neg on public.gt_criativos(negocio_id);
create index if not exists gt_cri_pla on public.gt_criativos(plano_id);
alter table public.gt_criativos enable row level security;
revoke all on public.gt_criativos from anon, public;
grant select, insert, update, delete on public.gt_criativos to authenticated;
drop policy if exists gt_admin on public.gt_criativos;
create policy gt_admin on public.gt_criativos for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Método completo (26/12/2026): vendas, metas, diagnóstico, tarefas, conteúdo, testes e palavras.
alter table public.gt_contatos drop constraint if exists gt_contatos_etapa_check;
alter table public.gt_contatos add constraint gt_contatos_etapa_check check (etapa in ('novo','chamado','conversando','proposta','fechado','perdido'));
alter table public.gt_contatos add column if not exists proximo_em date, add column if not exists toques int not null default 0, add column if not exists motivo_perda text;
create table if not exists public.gt_vendas (id bigint generated always as identity primary key, contato_id bigint not null references public.gt_contatos(id) on delete cascade, negocio_id bigint references public.gt_negocios(id) on delete set null, campanha_id bigint references public.gt_campanhas(id) on delete set null, valor numeric not null check (valor > 0), dia date not null, obs text, criado_em timestamptz not null default now());
create table if not exists public.gt_metas (negocio_id bigint not null references public.gt_negocios(id) on delete cascade, mes date not null, faturamento numeric not null check (faturamento > 0), primary key (negocio_id, mes));
create table if not exists public.gt_diagnosticos (id bigint generated always as identity primary key, negocio_id bigint not null references public.gt_negocios(id) on delete cascade, respostas jsonb not null, em timestamptz not null default now());
create table if not exists public.gt_tarefas (id bigint generated always as identity primary key, negocio_id bigint references public.gt_negocios(id) on delete cascade, titulo text not null, prazo date, chave text, feita_em timestamptz, criado_em timestamptz not null default now());
create table if not exists public.gt_conteudos (id bigint generated always as identity primary key, negocio_id bigint not null references public.gt_negocios(id) on delete cascade, dia date not null, formato text not null, pilar text not null, tema text not null, roteiro text, status text not null default 'ideia' check (status in ('ideia','pronto','publicado')), criado_em timestamptz not null default now());
create table if not exists public.gt_testes (id bigint generated always as identity primary key, negocio_id bigint not null references public.gt_negocios(id) on delete cascade, nome text not null, a_nome text not null, b_nome text not null, a_vistos int not null default 0 check (a_vistos >= 0), a_acoes int not null default 0 check (a_acoes >= 0), b_vistos int not null default 0 check (b_vistos >= 0), b_acoes int not null default 0 check (b_acoes >= 0), encerrado boolean not null default false, criado_em timestamptz not null default now());
create table if not exists public.gt_palavras (id bigint generated always as identity primary key, negocio_id bigint not null references public.gt_negocios(id) on delete cascade, termo text not null, buscas int, lance_min numeric, lance_max numeric, tipo text not null default 'usar' check (tipo in ('usar','bloquear')), em date not null default current_date, unique (negocio_id, termo));
create index if not exists gt_ven_cont on public.gt_vendas(contato_id); create index if not exists gt_ven_neg on public.gt_vendas(negocio_id); create index if not exists gt_ven_camp on public.gt_vendas(campanha_id);
create index if not exists gt_dia_neg on public.gt_diagnosticos(negocio_id); create index if not exists gt_tar_neg on public.gt_tarefas(negocio_id); create index if not exists gt_con_neg on public.gt_conteudos(negocio_id); create index if not exists gt_tes_neg on public.gt_testes(negocio_id);
do $$ declare t text; begin
  foreach t in array array['gt_vendas','gt_metas','gt_diagnosticos','gt_tarefas','gt_conteudos','gt_testes','gt_palavras'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, public', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t); execute format('drop policy if exists gt_admin on public.%I', t);
    execute format('create policy gt_admin on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop; end $$;
-- Resumo do funil da camisaria (Horizontal Company). Só leitura.
create or replace function public.gt_horizontal() returns json language sql stable security invoker set search_path = public as $$
  select case when public.is_admin() then json_build_object(
    'parados', (select count(*) from hz_leads where status in ('orcamento','negociando') and coalesce(updated_at, created_at) < now() - interval '3 days'),
    'abertos', (select count(*) from hz_leads where status in ('orcamento','negociando')),
    'valor_aberto', (select coalesce(sum(valor_pedido),0) from hz_leads where status in ('orcamento','negociando')),
    'vendas', (select coalesce(json_agg(v),'[]'::json) from (select to_char(coalesce(etapa_em, updated_at, created_at) at time zone 'America/Maceio','YYYY-MM') mes, count(*) n, coalesce(sum(valor_pedido),0) valor from hz_leads where status in ('fechado','entregue') group by 1) v)) end $$;
revoke all on function public.gt_horizontal() from public, anon; grant execute on function public.gt_horizontal() to authenticated;
-- gt_gravar_numeros(jsonb): usada só pela rotina diária do Claude (06:41, Maceió). Definição na migração gestor_de_trafego_numeros_do_dia.

-- Ajustes de anúncios pedidos no app (29/12/2026). O Claude aplica na rede e responde aqui.
alter table public.gt_campanhas add column if not exists config jsonb not null default '{}';
create table if not exists public.gt_ajustes (id bigint generated always as identity primary key, campanha_id bigint not null references public.gt_campanhas(id) on delete cascade, mudancas jsonb not null check (jsonb_typeof(mudancas) = 'object'), status text not null default 'pendente' check (status in ('pendente','aplicado','cancelado','recusado')), resposta text, criado_em timestamptz not null default now(), resolvido_em timestamptz);
create index if not exists gt_aju_camp on public.gt_ajustes(campanha_id);
alter table public.gt_ajustes enable row level security;
revoke all on public.gt_ajustes from anon, public;
grant select, insert, update, delete on public.gt_ajustes to authenticated;
drop policy if exists gt_admin on public.gt_ajustes;
create policy gt_admin on public.gt_ajustes for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
