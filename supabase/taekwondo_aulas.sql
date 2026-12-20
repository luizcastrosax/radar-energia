-- BlackBelt The mayors · aulas (presencial e Google Meet), chamada e vídeos de ensino. Rodar depois de taekwondo_admins.sql.
-- Pode rodar de novo: só acrescenta o que falta.

-- ============ AULAS ============
create table if not exists public.tk_aulas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(btrim(titulo)) between 1 and 120),
  modo text not null default 'presencial' check (modo in ('presencial','online','hibrida')),
  inicio timestamptz not null,
  duracao_min int not null default 60 check (duracao_min between 15 and 300),
  local text check (local is null or length(local) <= 160),
  meet_url text check (meet_url is null or meet_url ~ '^https://meet\.google\.com/[A-Za-z0-9_-]{3,60}$'),
  classe text,                       -- turma: nulo = todos os atletas
  conteudo text check (conteudo is null or length(conteudo) <= 2000),
  cancelada boolean not null default false,
  serie uuid,                        -- aulas criadas juntas na repetição semanal
  criado_por uuid references public.tk_perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  check (modo = 'presencial' or meet_url is not null)
);
create index if not exists tk_aulas_inicio on public.tk_aulas (inicio);

-- ============ CHAMADA ============
create table if not exists public.tk_presencas (
  aula_id uuid not null references public.tk_aulas(id) on delete cascade,
  lutador_id uuid not null references public.tk_lutadores(id) on delete cascade,
  situacao text not null check (situacao in ('presente','falta','justificada')),
  modo text check (modo in ('presencial','online')),
  origem text not null default 'professor' check (origem in ('professor','atleta')),
  marcado_em timestamptz not null default now(),
  primary key (aula_id, lutador_id)
);
create index if not exists tk_presencas_l on public.tk_presencas (lutador_id);

-- ============ VÍDEOS DE ENSINO ============
create table if not exists public.tk_videos_ensino (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(btrim(titulo)) between 1 and 120),
  tema text not null default 'Técnica',
  descricao text check (descricao is null or length(descricao) <= 2000),
  fonte text not null check (fonte in ('youtube','drive')),
  url text not null,
  duracao int,
  classe text,                       -- turma: nulo = todos os atletas
  visivel boolean not null default true,
  criado_por uuid references public.tk_perfis(id) on delete set null,
  criado_em timestamptz not null default now(),
  check ((fonte = 'youtube' and url ~ '^https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}$')
      or (fonte = 'drive' and url ~ '^https://drive\.google\.com/file/d/[A-Za-z0-9_-]{20,}/view$'))
);
create index if not exists tk_videos_ensino_tema on public.tk_videos_ensino (tema, criado_em desc);

-- ============ REGRAS DE ACESSO (mesma regra das outras tabelas: só professor e administrador) ============
do $$
declare t text;
begin
  foreach t in array array['tk_aulas','tk_presencas','tk_videos_ensino'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists tk_equipe on public.%I', t);
    execute format('create policy tk_equipe on public.%I for all to authenticated using ((select public.tk_is_ativo())) with check ((select public.tk_is_ativo()))', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;

-- ============ LINK DO ATLETA: agora também traz aulas, frequência e vídeos de ensino ============
create or replace function public.tk_portal(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a tk_lutadores;
begin
  select * into a from tk_lutadores where token = p_token and tipo = 'meu';
  if not found then return null; end if;
  return jsonb_build_object(
    'atleta', jsonb_build_object('nome',a.nome,'equipe',a.equipe,'foto',a.foto,'classe',a.classe,'categoria',a.categoria,'consentiu',a.consentimento is not null),
    'config', (select jsonb_build_object('min_seg',min_seg,'max_seg',max_seg) from tk_config where id = 1),
    'lutas', coalesce((select jsonb_agg(jsonb_build_object(
        'id',l.id,'titulo',l.titulo,'evento',l.evento,'data',l.data,'fonte',l.fonte,'url',l.url,'duracao',l.duracao,
        'origem',l.origem,'status',l.status,'criado_em',l.criado_em,
        'relatorio', case when r.enviado_em is not null then r.corpo end,'enviado_em',r.enviado_em,'lido_em',r.lido_em) order by l.criado_em desc)
      from tk_lutas l left join tk_relatorios r on r.luta_id = l.id
      where l.lutador_id = a.id and (l.origem = 'atleta' or r.enviado_em is not null)), '[]'::jsonb),
    -- próximas aulas da turma dele (14 dias) e as últimas 60 dias para a frequência
    'aulas', coalesce((select jsonb_agg(jsonb_build_object(
        'id',x.id,'titulo',x.titulo,'modo',x.modo,'inicio',x.inicio,'duracao_min',x.duracao_min,'local',x.local,
        'conteudo',x.conteudo,'cancelada',x.cancelada,'tem_meet',x.meet_url is not null,
        'situacao',p.situacao,'presenca_modo',p.modo) order by x.inicio)
      from tk_aulas x left join tk_presencas p on p.aula_id = x.id and p.lutador_id = a.id
      where (x.classe is null or x.classe = a.classe)
        and x.inicio between now() - interval '60 days' and now() + interval '14 days'), '[]'::jsonb),
    'videos', coalesce((select jsonb_agg(jsonb_build_object(
        'id',v.id,'titulo',v.titulo,'tema',v.tema,'descricao',v.descricao,'fonte',v.fonte,'url',v.url,'duracao',v.duracao) order by v.tema, v.criado_em desc)
      from tk_videos_ensino v where v.visivel and (v.classe is null or v.classe = a.classe)), '[]'::jsonb));
end $$;

-- Atleta toca em "Entrar na aula": registra a presença online e devolve o link do Meet.
-- Abre 15 minutos antes e fecha no fim da aula. Não desfaz o que o professor já marcou.
create or replace function public.tk_portal_entrar_aula(p_token text, p_aula uuid) returns text
language plpgsql security definer set search_path = public as $$
declare a tk_lutadores; x tk_aulas;
begin
  select * into a from tk_lutadores where token = p_token and tipo = 'meu';
  if not found then raise exception 'Link inválido.'; end if;
  select * into x from tk_aulas where id = p_aula and (classe is null or classe = a.classe);
  if not found then raise exception 'Aula não encontrada.'; end if;
  if x.cancelada then raise exception 'Esta aula foi cancelada.'; end if;
  if x.meet_url is null then raise exception 'Esta aula é só presencial.'; end if;
  if now() < x.inicio - interval '15 minutes' then raise exception 'A sala abre 15 minutos antes da aula.'; end if;
  if now() > x.inicio + make_interval(mins => x.duracao_min) then raise exception 'Esta aula já terminou.'; end if;
  insert into tk_presencas(aula_id, lutador_id, situacao, modo, origem)
  values (x.id, a.id, 'presente', 'online', 'atleta')
  on conflict (aula_id, lutador_id) do nothing;
  return x.meet_url;
end $$;

revoke all on function public.tk_portal_entrar_aula(text, uuid) from public;
grant execute on function public.tk_portal(text), public.tk_portal_entrar_aula(text, uuid) to anon, authenticated;
