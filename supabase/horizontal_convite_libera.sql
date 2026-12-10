-- Radar Horizontal · correção do convite (aplicado em 2026-12-10)
-- Defeito: a trava hz_protege_papel (vendedor não muda o próprio cargo) também barrava a liberação
-- feita pelo hz_entrar ao usar o convite. O convite era gasto e o funcionário ficava "pendente".
create or replace function public.hz_protege_papel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.hz_is_admin() and coalesce(current_setting('hz.liberando_convite', true), '') <> '1' then
    new.papel := old.papel;
    new.modulos := old.modulos;
  end if;
  return new;
end $$;

create or replace function public.hz_entrar(p_convite text default null) returns hz_perfis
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
    where codigo = coalesce(nullif(p_convite, ''), u.raw_user_meta_data->>'convite')
      and (usado_por is null or usado_por = u.id) and expira_em > now()
    for update;
    if found then
      perform set_config('hz.liberando_convite', '1', true);
      update hz_perfis set papel = c.papel, modulos = c.modulos,
             nome = case when nome = '' then c.nome else nome end, whatsapp = coalesce(whatsapp, c.whatsapp)
      where id = u.id and papel = 'pendente';
      perform set_config('hz.liberando_convite', '', true);
      update hz_convites set usado_por = u.id, usado_em = coalesce(usado_em, now()) where codigo = c.codigo;
    end if;
  end if;
  select * into p from hz_perfis where id = auth.uid();
  return p;
end $$;
revoke execute on function public.hz_entrar(text) from public, anon;
grant execute on function public.hz_entrar(text) to authenticated;

-- quem já caiu no defeito: convite usado, perfil pendente
do $$ begin
  perform set_config('hz.liberando_convite', '1', true);
  update hz_perfis p set papel = c.papel, modulos = c.modulos
  from hz_convites c where c.usado_por = p.id and p.papel = 'pendente';
end $$;

-- Usada só pela função hz-cadastro (service role): o e-mail já tem conta? está confirmada?
create or replace function public.hz_usuario_por_email(p_email text)
returns table(id uuid, confirmado boolean)
language sql stable security definer set search_path = public as $$
  select u.id, u.email_confirmed_at is not null from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1;
$$;
revoke execute on function public.hz_usuario_por_email(text) from public, anon, authenticated;
grant execute on function public.hz_usuario_por_email(text) to service_role;
