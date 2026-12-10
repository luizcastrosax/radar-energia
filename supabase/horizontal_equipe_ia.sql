-- Radar Horizontal · convites de funcionários e Secretária de licitações (IA) dentro do app
-- Pode rodar de novo.

-- ============ CONVITES ============
create table if not exists public.hz_convites (
  codigo text primary key default encode(gen_random_bytes(9), 'hex'),
  nome text not null,
  whatsapp text,
  papel text not null default 'vendedor' check (papel in ('vendedor','admin')),
  criado_por uuid references public.hz_perfis(id) on delete set null,
  usado_por uuid references public.hz_perfis(id) on delete set null,
  usado_em timestamptz,
  expira_em timestamptz not null default now() + interval '15 days',
  created_at timestamptz not null default now()
);
alter table public.hz_convites enable row level security;
drop policy if exists hz_conv_admin on public.hz_convites;
create policy hz_conv_admin on public.hz_convites for all using (public.hz_is_admin()) with check (public.hz_is_admin());

-- Página pública do convite: só mostra nome do convidado e de quem convidou
create or replace function public.hz_convite_ver(p_codigo text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('nome', c.nome, 'por', split_part(p.nome, ' ', 1), 'valido', c.usado_por is null and c.expira_em > now())
  from hz_convites c left join hz_perfis p on p.id = c.criado_por where c.codigo = p_codigo;
$$;

-- Entrar: cria o perfil; com convite válido o funcionário já entra liberado
drop function if exists public.hz_entrar();
create or replace function public.hz_entrar(p_convite text default null) returns public.hz_perfis
language plpgsql security definer set search_path = public as $$
declare u auth.users; p hz_perfis; c hz_convites;
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  select * into u from auth.users where id = auth.uid();
  insert into hz_perfis(id, nome, email, whatsapp, papel)
  values (u.id, coalesce(u.raw_user_meta_data->>'nome',''), u.email, u.raw_user_meta_data->>'whatsapp',
          case when exists(select 1 from hz_perfis) then 'pendente' else 'admin' end)
  on conflict (id) do nothing;
  if coalesce(p_convite, u.raw_user_meta_data->>'convite', '') <> '' then
    select * into c from hz_convites
    where codigo = coalesce(nullif(p_convite, ''), u.raw_user_meta_data->>'convite') and usado_por is null and expira_em > now()
    for update;
    if found then
      update hz_perfis set papel = c.papel, nome = case when nome = '' then c.nome else nome end,
             whatsapp = coalesce(whatsapp, c.whatsapp)
      where id = u.id and papel = 'pendente';
      update hz_convites set usado_por = u.id, usado_em = now() where codigo = c.codigo;
    end if;
  end if;
  select * into p from hz_perfis where id = auth.uid();
  return p;
end $$;

-- ============ SECRETÁRIA (IA) ============
create table if not exists public.hz_dossies (
  id bigserial primary key,
  owner uuid not null references public.hz_perfis(id) on delete cascade,
  licitacao_id text references public.hz_licitacoes(id) on delete set null,
  titulo text,
  arquivos text[],
  dados jsonb not null,
  feitas jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists hz_dossies_owner on public.hz_dossies (owner, created_at desc);
alter table public.hz_dossies enable row level security;
drop policy if exists hz_dos_sel on public.hz_dossies;
create policy hz_dos_sel on public.hz_dossies for select using (public.hz_is_ativo());   -- a equipe toda vê os dossiês
drop policy if exists hz_dos_ins on public.hz_dossies;
create policy hz_dos_ins on public.hz_dossies for insert with check (owner = auth.uid() and public.hz_is_ativo());
drop policy if exists hz_dos_upd on public.hz_dossies;
create policy hz_dos_upd on public.hz_dossies for update using (public.hz_is_ativo()) with check (public.hz_is_ativo());
drop policy if exists hz_dos_del on public.hz_dossies;
create policy hz_dos_del on public.hz_dossies for delete using (owner = auth.uid() or public.hz_is_admin());
drop trigger if exists hz_dos_touch on public.hz_dossies;
create trigger hz_dos_touch before update on public.hz_dossies for each row execute function public.touch_updated();

-- Uso da IA (para o admin acompanhar o gasto)
create table if not exists public.hz_ia_uso (
  id bigserial primary key,
  quem uuid references public.hz_perfis(id) on delete set null,
  tokens_entrada integer, tokens_saida integer, modelo text,
  created_at timestamptz not null default now()
);
alter table public.hz_ia_uso enable row level security;
drop policy if exists hz_ia_uso_sel on public.hz_ia_uso;
create policy hz_ia_uso_sel on public.hz_ia_uso for select using (public.hz_is_admin());

-- A chave da IA fica no cofre (config_privada, sem acesso público). Só o admin grava; ninguém lê pelo app.
create or replace function public.hz_salvar_chave_ia(p_chave text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.hz_is_admin() then raise exception 'apenas o administrador'; end if;
  if coalesce(trim(p_chave), '') = '' then delete from config_privada where chave = 'anthropic_api_key'; return false; end if;
  if trim(p_chave) !~ '^sk-ant-[A-Za-z0-9_\-]{20,}$' then raise exception 'chave em formato inesperado (começa com sk-ant-)'; end if;
  insert into config_privada(chave, valor) values ('anthropic_api_key', trim(p_chave))
  on conflict (chave) do update set valor = excluded.valor;
  return true;
end $$;
create or replace function public.hz_ia_configurada() returns boolean
language sql stable security definer set search_path = public as $$
  select public.hz_is_ativo() and exists(select 1 from config_privada where chave = 'anthropic_api_key');
$$;

revoke execute on function public.hz_salvar_chave_ia(text) from public, anon;
grant execute on function public.hz_salvar_chave_ia(text) to authenticated;
revoke execute on function public.hz_ia_configurada() from public, anon;
grant execute on function public.hz_ia_configurada() to authenticated;
revoke execute on function public.hz_entrar(text) from public, anon;
grant execute on function public.hz_entrar(text) to authenticated;
grant execute on function public.hz_convite_ver(text) to anon, authenticated;
