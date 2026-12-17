-- BlackBelt The mayors · convite de administrador e proteção da conta do dono. Rodar depois de taekwondo.sql.
alter table public.tk_convites add column if not exists papel text not null default 'professor' check (papel in ('professor','admin'));

create or replace function public.tk_entrar(p_convite text default null) returns public.tk_perfis
language plpgsql security definer set search_path = public as $$
declare u auth.users; p tk_perfis; novo text;
begin
  if auth.uid() is null then raise exception 'sem sessão'; end if;
  select * into u from auth.users where id = auth.uid();
  insert into tk_perfis(id, nome, email, papel)
  values (u.id, coalesce(nullif(u.raw_user_meta_data->>'nome',''), split_part(u.email,'@',1)), u.email,
          case when lower(u.email) = 'luizcastrosax@gmail.com' and u.email_confirmed_at is not null then 'admin' else 'pendente' end)
  on conflict (id) do nothing;
  select * into p from tk_perfis where id = u.id;
  -- pendente aceita qualquer convite; professor só sobe com convite de administrador; bloqueado nunca entra
  if p.papel in ('pendente','professor') and coalesce(p_convite,'') <> '' then
    update tk_convites c set usado_por = u.id, usado_em = now()
     where c.codigo = p_convite and c.usado_por is null and c.expira_em > now() and (p.papel = 'pendente' or c.papel = 'admin')
     returning c.papel into novo;
    if novo is not null then
      update tk_perfis set papel = novo where id = u.id returning * into p;
    end if;
  end if;
  return p;
end $$;

-- Administrador muda o acesso dos outros, menos o próprio e o do dono
drop policy if exists tk_perfis_upd on public.tk_perfis;
create policy tk_perfis_upd on public.tk_perfis for update to authenticated
  using ((select public.tk_is_admin()) and id <> (select auth.uid()) and lower(coalesce(email,'')) <> 'luizcastrosax@gmail.com')
  with check ((select public.tk_is_admin()));
