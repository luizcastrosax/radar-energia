-- Radar Horizontal · versão do vendedor: cada funcionário vê só os módulos que o admin liberar.
-- Módulos: buscar, crm, orcamentos, licitacoes, secretaria, custos, guia. Admin vê tudo.
-- Pode rodar de novo.

alter table public.hz_perfis   add column if not exists modulos text[] not null default '{buscar,crm,orcamentos}';
alter table public.hz_convites add column if not exists modulos text[] not null default '{buscar,crm,orcamentos}';

create or replace function public.hz_tem_modulo(p_modulo text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from hz_perfis where id = auth.uid()
                and (papel = 'admin' or (papel = 'vendedor' and p_modulo = any(modulos))));
$$;
revoke execute on function public.hz_tem_modulo(text) from public, anon;
grant execute on function public.hz_tem_modulo(text) to authenticated;

-- Só o admin muda papel e módulos
create or replace function public.hz_protege_papel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.hz_is_admin() then
    new.papel := old.papel;
    new.modulos := old.modulos;
  end if;
  return new;
end $$;

-- Convite aplica papel e módulos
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
      update hz_perfis set papel = c.papel, modulos = c.modulos,
             nome = case when nome = '' then c.nome else nome end, whatsapp = coalesce(whatsapp, c.whatsapp)
      where id = u.id and papel = 'pendente';
      update hz_convites set usado_por = u.id, usado_em = now() where codigo = c.codigo;
    end if;
  end if;
  select * into p from hz_perfis where id = auth.uid();
  return p;
end $$;

-- O banco também barra o que o vendedor não tem liberado
drop policy if exists hz_lic_sel on public.hz_licitacoes;
create policy hz_lic_sel on public.hz_licitacoes for select using (public.hz_tem_modulo('licitacoes'));
drop policy if exists hz_lic_upd on public.hz_licitacoes;
create policy hz_lic_upd on public.hz_licitacoes for update using (public.hz_tem_modulo('licitacoes')) with check (public.hz_tem_modulo('licitacoes'));

drop policy if exists hz_dos_sel on public.hz_dossies;
create policy hz_dos_sel on public.hz_dossies for select using (public.hz_tem_modulo('secretaria'));
drop policy if exists hz_dos_ins on public.hz_dossies;
create policy hz_dos_ins on public.hz_dossies for insert with check (owner = auth.uid() and public.hz_tem_modulo('secretaria'));
drop policy if exists hz_dos_upd on public.hz_dossies;
create policy hz_dos_upd on public.hz_dossies for update using (public.hz_tem_modulo('secretaria')) with check (public.hz_tem_modulo('secretaria'));

-- Configuração: dados do orçamento e Pix para todos; custos e pasta de documentos só para quem tem o módulo
drop policy if exists hz_config_sel on public.hz_config;
create policy hz_config_sel on public.hz_config for select using (
  public.hz_is_ativo() and (
    chave not in ('custos_modelos', 'docs_licitacao')
    or (chave = 'custos_modelos' and public.hz_tem_modulo('custos'))
    or (chave = 'docs_licitacao' and (public.hz_tem_modulo('licitacoes') or public.hz_tem_modulo('guia')))));

create or replace function public.hz_ia_configurada() returns boolean
language sql stable security definer set search_path = public as $$
  select public.hz_tem_modulo('secretaria') and exists(select 1 from config_privada where chave = 'anthropic_api_key');
$$;
