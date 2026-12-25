-- Radar Energia · módulo Divulgação (Google Ads e Meta Ads) — dez/2026
-- Campanhas com criativo do mês, páginas de captura e origem de cada contato.
-- Só acrescenta tabelas/colunas: o resto do app continua igual. Pode rodar de novo.

-- ============ CAMPANHAS ============
create table if not exists public.campanhas (
  id text primary key,                         -- summit | telecom | energia
  nome text not null,
  produto text not null,                       -- summit | telecom | energia
  ativa boolean not null default true,
  ordem smallint not null default 0,
  titulo text,                                 -- título da página de captura
  subtitulo text,
  cta text,                                    -- texto do botão
  criativo_url text,                           -- arte atual (troca todo mês no Summit)
  criativo_ref text,                           -- ex.: 2027-01
  evento_data date,                            -- Summit
  evento_inicio text,                          -- ex.: Check-in 14h · Início 14h30
  evento_local text,                           -- "Local a definir" até fechar
  regiao text,                                 -- texto para a equipe
  whatsapp text,                               -- número que recebe os contatos desta campanha (55DDDNÚMERO)
  mensagem_whatsapp text,                      -- mensagem já escrita quando a pessoa clica
  meta_campanha_id text,
  meta_status text default 'nao_criada',
  google_campanha_id text,
  google_status text default 'nao_criada',
  updated_at timestamptz not null default now()
);
alter table public.campanhas enable row level security;
drop policy if exists campanhas_sel on public.campanhas;
create policy campanhas_sel on public.campanhas for select to anon, authenticated using (true);
drop policy if exists campanhas_upd on public.campanhas;
create policy campanhas_upd on public.campanhas for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop trigger if exists campanhas_touch on public.campanhas;
create trigger campanhas_touch before update on public.campanhas for each row execute function public.touch_updated();

-- Rastreio (Pixel do Meta e tag do Google), uma linha só
create table if not exists public.marketing_config (
  id smallint primary key default 1 check (id = 1),
  meta_pixel_id text,
  google_tag_id text,          -- AW-XXXXXXXXX
  google_conversao_label text, -- rótulo da conversão "Lead"
  updated_at timestamptz not null default now()
);
alter table public.marketing_config enable row level security;
drop policy if exists mkt_sel on public.marketing_config;
create policy mkt_sel on public.marketing_config for select to anon, authenticated using (true);
drop policy if exists mkt_upd on public.marketing_config;
create policy mkt_upd on public.marketing_config for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
insert into public.marketing_config (id) values (1) on conflict do nothing;

-- ============ ORIGEM DOS CONTATOS ============
alter table public.captacoes add column if not exists campanha text;
alter table public.captacoes add column if not exists produto text;
alter table public.captacoes add column if not exists detalhe jsonb;      -- operadora, linhas, acompanhantes etc.
alter table public.captacoes add column if not exists utm_source text;
alter table public.captacoes add column if not exists utm_medium text;
alter table public.captacoes add column if not exists utm_campaign text;
alter table public.captacoes add column if not exists utm_content text;
alter table public.captacoes add column if not exists utm_term text;
alter table public.captacoes add column if not exists clique_id text;     -- gclid / fbclid
create index if not exists captacoes_campanha on public.captacoes (campanha, created_at desc);

-- Contagem por campanha e canal (para o painel)
create or replace function public.resumo_divulgacao(p_dias int default 30)
returns table(campanha text, canal text, total bigint, ultimos7 bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(c.campanha, 'link'), coalesce(c.utm_source, 'direto'),
         count(*), count(*) filter (where c.created_at > now() - interval '7 days')
  from captacoes c
  where public.is_ativo() and c.created_at > now() - make_interval(days => p_dias)
    and (public.is_admin() or c.ref = auth.uid())
  group by 1, 2;
$$;
revoke execute on function public.resumo_divulgacao(int) from public, anon;
grant execute on function public.resumo_divulgacao(int) to authenticated;

-- ============ ARTES (bucket público, só o admin troca) ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('criativos', 'criativos', true, 10485760, array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists criativos_ins on storage.objects;
create policy criativos_ins on storage.objects for insert to authenticated
  with check (bucket_id = 'criativos' and public.is_admin());
drop policy if exists criativos_upd on storage.objects;
create policy criativos_upd on storage.objects for update to authenticated
  using (bucket_id = 'criativos' and public.is_admin());
drop policy if exists criativos_del on storage.objects;
create policy criativos_del on storage.objects for delete to authenticated
  using (bucket_id = 'criativos' and public.is_admin());

-- ============ AS 3 CAMPANHAS INICIAIS ============
insert into public.campanhas (id, nome, produto, ordem, titulo, subtitulo, cta, criativo_url, criativo_ref,
  evento_data, evento_inicio, evento_local, regiao, mensagem_whatsapp)
values
 ('summit', 'iGreen Summit Maceió', 'summit', 1,
  'iGreen Summit Maceió',
  'Um encontro presencial para conhecer a iGreen de perto: economia de energia, telecom e a oportunidade de se tornar licenciado.',
  'Quero participar', 'divulgacao/criativos/2027-01-summit.jpg', '2027-01',
  '2027-01-10', 'Check-in 14h · Início 14h30', 'Local a definir',
  'Maceió (prioridade) e Alagoas',
  'Olá! Vi o anúncio do iGreen Summit Maceió e quero saber mais.'),
 ('telecom', 'iGreen Telecom · Portabilidade', 'telecom', 2,
  'Mude de plano. Mantenha seu número.',
  'Compare seu plano atual com a iGreen Telecom. A portabilidade mantém o seu número e você só troca se valer a pena.',
  'Comparar meu plano', 'divulgacao/criativos/telecom.jpg', 'base',
  null, null, null, 'Todo o Brasil',
  'Olá! Quero comparar meu plano de celular com a iGreen Telecom.'),
 ('energia', 'iGreen Energy · Desconto na conta de luz', 'energia', 3,
  'Quanto dá pra economizar na conta de luz?',
  'Mande sua última conta de luz e receba uma análise gratuita do desconto, sem obra e sem instalar nada.',
  'Pedir minha análise', 'divulgacao/criativos/energia.jpg', 'base',
  null, null, null, 'Todo o Brasil',
  'Olá! Quero uma análise de desconto na minha conta de luz.')
on conflict (id) do nothing;

-- Origem "Anúncio Google" no CRM (acrescenta, não tira nenhum valor existente)
alter table public.leads drop constraint if exists leads_origem_chk;
alter table public.leads add constraint leads_origem_chk
  check (origem is null or origem in ('base', 'link', 'documentos', 'whatsapp', 'anuncio', 'google', 'indicacao', 'portaporta'));

-- Correção (24/12/2026): cadastro público sem login voltou a funcionar.
-- A regra antiga consultava "profiles", cuja leitura exige is_admin(), que o visitante não pode executar.
create or replace function public.ref_valido(p_ref uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_ref is null or exists(select 1 from profiles where id = p_ref and papel in ('licenciado','admin'));
$$;
revoke execute on function public.ref_valido(uuid) from public;
grant execute on function public.ref_valido(uuid) to anon, authenticated;
drop policy if exists capt_ins on public.captacoes;
create policy capt_ins on public.captacoes for insert to anon, authenticated
  with check (consentimento = true and status = 'nova' and public.ref_valido(ref));

-- Aba Condomínios: cidades com contagem só do segmento escolhido
create or replace function public.municipios_segmento(p_uf text, p_segmento text)
returns table(municipio text, total bigint)
language sql stable security invoker set search_path = public as $$
  select municipio, count(*) from empresas
  where uf = p_uf and segmento = p_segmento and not excluida
  group by municipio order by count(*) desc;
$$;
revoke execute on function public.municipios_segmento(text, text) from public, anon;
grant execute on function public.municipios_segmento(text, text) to authenticated;

-- Status das conexões de anúncio, mostrado no painel Divulgar (o Claude atualiza)
alter table public.marketing_config add column if not exists status_meta text;
alter table public.marketing_config add column if not exists status_google text;
