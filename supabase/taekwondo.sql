-- BlackBelt The mayors · estudo de adversários e análise de lutas (tabelas tk_*, isoladas por prefixo e regras próprias)
-- Mora no projeto do Radar Energia porque o plano gratuito só permite 2 projetos ativos.
-- Pode rodar de novo: só acrescenta o que falta.

-- ============ EQUIPE TÉCNICA ============
create table if not exists public.tk_perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '',
  email text,
  papel text not null default 'pendente' check (papel in ('pendente','professor','admin','bloqueado')),
  criado_em timestamptz not null default now()
);
create table if not exists public.tk_convites (
  codigo text primary key default replace(gen_random_uuid()::text,'-',''),
  criado_por uuid references public.tk_perfis(id) on delete set null,
  usado_por uuid,
  usado_em timestamptz,
  expira_em timestamptz not null default now() + interval '7 days',
  criado_em timestamptz not null default now()
);
create table if not exists public.tk_config (
  id int primary key default 1 check (id = 1),
  min_seg int not null default 180 check (min_seg >= 0),
  max_seg int not null default 720,
  check (max_seg > min_seg)
);
insert into public.tk_config(id) values (1) on conflict do nothing;

create or replace function public.tk_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from tk_perfis where id = auth.uid() and papel = 'admin');
$$;
create or replace function public.tk_is_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from tk_perfis where id = auth.uid() and papel in ('professor','admin'));
$$;

-- Logo depois do login. Só o dono (e-mail confirmado) nasce admin; professor entra por convite; o resto fica pendente.
create or replace function public.tk_entrar(p_convite text default null) returns public.tk_perfis
language plpgsql security definer set search_path = public as $$
declare u auth.users; p tk_perfis; ok boolean := false;
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  select * into u from auth.users where id = auth.uid();
  insert into tk_perfis(id, nome, email, papel)
  values (u.id, coalesce(nullif(u.raw_user_meta_data->>'nome',''), split_part(u.email,'@',1)), u.email,
          case when lower(u.email) = 'luizcastrosax@gmail.com' and u.email_confirmed_at is not null then 'admin' else 'pendente' end)
  on conflict (id) do nothing;
  select * into p from tk_perfis where id = u.id;
  if p.papel = 'pendente' and coalesce(p_convite,'') <> '' then
    update tk_convites set usado_por = u.id, usado_em = now()
     where codigo = p_convite and usado_por is null and expira_em > now();
    ok := found;
    if ok then
      update tk_perfis set papel = 'professor' where id = u.id returning * into p;
    end if;
  end if;
  return p;
end $$;

create or replace function public.tk_usuario_existe(p_email text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from auth.users where lower(email) = lower(p_email));
$$;

-- ============ LUTADORES (meus atletas e adversários) ============
create table if not exists public.tk_lutadores (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('meu','adversario')),
  nome text not null check (length(btrim(nome)) between 1 and 120),
  equipe text,
  foto text check (foto is null or (foto like 'data:image/jpeg;base64,%' and length(foto) < 200000)),
  sexo char(1) not null default 'M' check (sexo in ('M','F')),
  classe text not null default 'Adulto',
  categoria text not null,
  ordem int,
  uf text,
  base text,
  ficha jsonb not null default '{}'::jsonb,
  token text not null unique default replace(gen_random_uuid()::text,'-',''),
  consentimento jsonb,
  criado_por uuid references public.tk_perfis(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists tk_lutadores_cat on public.tk_lutadores (tipo, sexo, classe, categoria, ordem);

-- Como ganhou (ou perdeu) as lutas no decorrer dos anos
create table if not exists public.tk_historico (
  id uuid primary key default gen_random_uuid(),
  lutador_id uuid not null references public.tk_lutadores(id) on delete cascade,
  ano int not null check (ano between 1980 and 2100),
  evento text,
  oponente text,
  resultado char(1) not null check (resultado in ('V','D')),
  placar text,
  como text,
  criado_em timestamptz not null default now()
);
create index if not exists tk_historico_l on public.tk_historico (lutador_id, ano desc);

-- ============ LUTAS EM VÍDEO ============
create table if not exists public.tk_lutas (
  id uuid primary key default gen_random_uuid(),
  lutador_id uuid not null references public.tk_lutadores(id) on delete cascade,   -- quem está sendo estudado
  oponente_id uuid references public.tk_lutadores(id) on delete set null,
  oponente_nome text,
  titulo text not null check (length(btrim(titulo)) between 1 and 160),
  evento text,
  data date,
  fonte text not null check (fonte in ('youtube','drive','arquivo')),
  url text,
  arquivo_nome text,
  duracao int,
  origem text not null default 'professor' check (origem in ('professor','atleta')),
  obs_atleta text,
  status text not null default 'recebida' check (status in ('recebida','em_analise','concluida')),
  criado_em timestamptz not null default now(),
  check (oponente_id is distinct from lutador_id),
  check ((fonte = 'arquivo' and url is null)
      or (fonte = 'youtube' and url ~ '^https://www\.youtube\.com/watch\?v=[A-Za-z0-9_-]{11}$')
      or (fonte = 'drive' and url ~ '^https://drive\.google\.com/file/d/[A-Za-z0-9_-]{20,}/view$'))
);
create index if not exists tk_lutas_l on public.tk_lutas (lutador_id, criado_em desc);
create index if not exists tk_lutas_o on public.tk_lutas (oponente_id);

create table if not exists public.tk_marcacoes (
  id uuid primary key default gen_random_uuid(),
  luta_id uuid not null references public.tk_lutas(id) on delete cascade,
  t numeric(8,2) not null check (t >= 0),
  round smallint not null default 1 check (round between 1 and 4),
  quem text not null check (quem in ('foco','outro')),
  situacao text not null check (situacao in ('ataque','contra','antecipa','induz','defesa','falta')),
  acao text not null,
  alvo text check (alvo in ('meio','cabeca')),
  certo boolean not null default true,
  pontos smallint not null default 0 check (pontos between 0 and 10),
  nota text,
  criado_por uuid references public.tk_perfis(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index if not exists tk_marcacoes_l on public.tk_marcacoes (luta_id, t);

-- ============ PLANO: meu lutador em cima do adversário ============
create table if not exists public.tk_confrontos (
  id uuid primary key default gen_random_uuid(),
  meu_id uuid not null references public.tk_lutadores(id) on delete cascade,
  adversario_id uuid not null references public.tk_lutadores(id) on delete cascade,
  plano jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  unique (meu_id, adversario_id)
);
create index if not exists tk_confrontos_a on public.tk_confrontos (adversario_id);

-- ============ RELATÓRIO PARA O ATLETA ============
create table if not exists public.tk_relatorios (
  id uuid primary key default gen_random_uuid(),
  luta_id uuid not null unique references public.tk_lutas(id) on delete cascade,
  corpo jsonb not null default '{}'::jsonb,   -- {resumo, lances:[{t,tipo,texto}], ajustes, exercicios:[{nome,dose,como}], acertos, falhas}
  enviado_em timestamptz,
  lido_em timestamptz,
  atualizado_em timestamptz not null default now()
);

-- ============ REGRAS DE ACESSO ============
do $$
declare t text;
begin
  foreach t in array array['tk_lutadores','tk_historico','tk_lutas','tk_marcacoes','tk_confrontos','tk_relatorios'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists tk_equipe on public.%I', t);
    execute format('create policy tk_equipe on public.%I for all to authenticated using ((select public.tk_is_ativo())) with check ((select public.tk_is_ativo()))', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
alter table public.tk_perfis enable row level security;
alter table public.tk_convites enable row level security;
alter table public.tk_config enable row level security;
revoke all on public.tk_perfis, public.tk_convites, public.tk_config from anon;
drop policy if exists tk_perfis_sel on public.tk_perfis;
create policy tk_perfis_sel on public.tk_perfis for select to authenticated using (id = (select auth.uid()) or (select public.tk_is_admin()));
drop policy if exists tk_perfis_upd on public.tk_perfis;
create policy tk_perfis_upd on public.tk_perfis for update to authenticated
  using ((select public.tk_is_admin()) and id <> (select auth.uid())) with check ((select public.tk_is_admin()));
drop policy if exists tk_convites_adm on public.tk_convites;
create policy tk_convites_adm on public.tk_convites for all to authenticated using ((select public.tk_is_admin())) with check ((select public.tk_is_admin()));
drop policy if exists tk_config_sel on public.tk_config;
create policy tk_config_sel on public.tk_config for select to authenticated using ((select public.tk_is_ativo()));
drop policy if exists tk_config_upd on public.tk_config;
create policy tk_config_upd on public.tk_config for update to authenticated using ((select public.tk_is_admin())) with check ((select public.tk_is_admin()));

-- ============ LINK DO ATLETA (sem senha; o código do link é a chave) ============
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
      where l.lutador_id = a.id and (l.origem = 'atleta' or r.enviado_em is not null)), '[]'::jsonb));
end $$;

create or replace function public.tk_portal_consentir(p_token text, p_maior boolean, p_responsavel text, p_parentesco text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if p_maior is null then raise exception 'Informe se o atleta é maior de idade.'; end if;
  if not p_maior and length(btrim(coalesce(p_responsavel,''))) < 5 then raise exception 'Informe o nome completo do responsável.'; end if;
  update tk_lutadores set consentimento = jsonb_build_object('maior',p_maior,
      'responsavel',case when p_maior then null else left(btrim(p_responsavel),120) end,
      'parentesco',case when p_maior then null else left(btrim(coalesce(p_parentesco,'')),40) end,'em',now(),'versao',1)
   where token = p_token and tipo = 'meu' and consentimento is null;
  return found;
end $$;

create or replace function public.tk_portal_enviar(p_token text, p_titulo text, p_evento text, p_data date, p_fonte text, p_url text, p_duracao int, p_obs text) returns uuid
language plpgsql security definer set search_path = public as $$
declare a tk_lutadores; c tk_config; novo uuid;
begin
  select * into a from tk_lutadores where token = p_token and tipo = 'meu' for update;
  if not found then raise exception 'Link inválido.'; end if;
  if a.consentimento is null then raise exception 'Falta aceitar a autorização.'; end if;
  if p_fonte is null or p_fonte not in ('youtube','drive') then raise exception 'Use um link do YouTube ou do Google Drive.'; end if;
  select * into c from tk_config where id = 1;
  if p_duracao is null or p_duracao < c.min_seg or p_duracao > c.max_seg then
    raise exception 'O vídeo precisa ter entre % e % minutos.', round(c.min_seg/60.0,1), round(c.max_seg/60.0,1);
  end if;
  if (select count(*) from tk_lutas where lutador_id = a.id and origem = 'atleta' and criado_em > now() - interval '1 day') >= 10 then
    raise exception 'Limite de 10 lutas por dia.';
  end if;
  insert into tk_lutas(lutador_id,titulo,evento,data,fonte,url,duracao,origem,obs_atleta)
  values (a.id,left(btrim(p_titulo),160),left(p_evento,160),p_data,p_fonte,p_url,p_duracao,'atleta',left(p_obs,1000)) returning id into novo;
  return novo;
end $$;

create or replace function public.tk_portal_excluir(p_token text, p_luta uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from tk_lutas l using tk_lutadores a
   where l.id = p_luta and l.lutador_id = a.id and a.token = p_token and a.tipo = 'meu' and l.origem = 'atleta' and l.status = 'recebida';
  return found;
end $$;

create or replace function public.tk_portal_lido(p_token text, p_luta uuid) returns void
language sql security definer set search_path = public as $$
  update tk_relatorios r set lido_em = now() from tk_lutas l, tk_lutadores a
   where r.luta_id = l.id and l.id = p_luta and l.lutador_id = a.id and a.token = p_token and a.tipo = 'meu' and r.enviado_em is not null and r.lido_em is null;
$$;

revoke all on function public.tk_entrar(text), public.tk_is_admin(), public.tk_is_ativo() from public, anon;
grant execute on function public.tk_entrar(text), public.tk_is_admin(), public.tk_is_ativo() to authenticated;
revoke all on function public.tk_usuario_existe(text) from public, anon, authenticated;
grant execute on function public.tk_usuario_existe(text) to service_role;
grant execute on function public.tk_portal(text), public.tk_portal_consentir(text,boolean,text,text),
  public.tk_portal_enviar(text,text,text,date,text,text,int,text), public.tk_portal_excluir(text,uuid), public.tk_portal_lido(text,uuid) to anon, authenticated;

-- Professor do Taekwondo não vira licenciado pendente no Radar Energia (mesma regra que já valia para a Horizontal)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare primeiro boolean;
begin
  if coalesce(new.raw_user_meta_data->>'app','') in ('horizontal','taekwondo') then return new; end if;
  select not exists(select 1 from profiles) into primeiro;
  insert into profiles(id, nome, email, whatsapp, papel)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nome',''),
          new.email,
          new.raw_user_meta_data->>'whatsapp',
          case when primeiro then 'admin' else 'pendente' end)
  on conflict (id) do nothing;
  return new;
end $$;
