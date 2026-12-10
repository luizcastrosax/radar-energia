-- Radar Horizontal · Secretária com 3 IAs (Gemini, GPT ou Claude)
-- O app reconhece a IA pelo começo da chave:
--   AIza…            -> Gemini (Google)   · tem cota gratuita
--   sk-ant-…         -> Claude (Anthropic)
--   sk-… / sk-proj-… -> GPT (OpenAI)
-- A chave continua só no cofre config_privada (ninguém lê pelo app).

create or replace function public.hz_ia_provedor_da_chave(p text) returns text
language sql immutable set search_path = public as $$
  select case
    when p ~ '^AIza[0-9A-Za-z_\-]{30,}$' then 'gemini'
    when p ~ '^sk-ant-[A-Za-z0-9_\-]{20,}$' then 'claude'
    when p ~ '^sk-[A-Za-z0-9_\-]{20,}$' then 'gpt'
    else null end;
$$;

create or replace function public.hz_salvar_chave_ia(p_chave text) returns boolean
language plpgsql security definer set search_path = public as $$
declare k text := trim(coalesce(p_chave, '')); prov text;
begin
  if not public.hz_is_admin() then raise exception 'apenas o administrador'; end if;
  if k = '' then
    delete from config_privada where chave in ('ia_api_key', 'ia_provedor', 'anthropic_api_key');
    return false;
  end if;
  prov := public.hz_ia_provedor_da_chave(k);
  if prov is null then
    raise exception 'Chave não reconhecida. Gemini começa com AIza, GPT com sk- (ou sk-proj-) e Claude com sk-ant-.';
  end if;
  insert into config_privada(chave, valor) values ('ia_api_key', k) on conflict (chave) do update set valor = excluded.valor;
  insert into config_privada(chave, valor) values ('ia_provedor', prov) on conflict (chave) do update set valor = excluded.valor;
  delete from config_privada where chave = 'anthropic_api_key';
  return true;
end $$;

-- Secretária ligada? (vale a chave nova ou a antiga do Claude)
create or replace function public.hz_ia_configurada() returns boolean
language sql stable security definer set search_path = public as $$
  select public.hz_tem_modulo('secretaria')
     and exists(select 1 from config_privada where chave in ('ia_api_key', 'anthropic_api_key'));
$$;

-- Qual IA está ligada (só o nome: gemini, gpt ou claude). Nunca devolve a chave.
create or replace function public.hz_ia_provedor() returns text
language sql stable security definer set search_path = public as $$
  select case when not public.hz_tem_modulo('secretaria') then null
    else coalesce((select valor from config_privada where chave = 'ia_provedor'),
                  (select 'claude' from config_privada where chave = 'anthropic_api_key')) end;
$$;

revoke execute on function public.hz_ia_provedor_da_chave(text) from public, anon;
revoke execute on function public.hz_salvar_chave_ia(text) from public, anon;
grant execute on function public.hz_salvar_chave_ia(text) to authenticated;
revoke execute on function public.hz_ia_configurada() from public, anon;
grant execute on function public.hz_ia_configurada() to authenticated;
revoke execute on function public.hz_ia_provedor() from public, anon;
grant execute on function public.hz_ia_provedor() to authenticated;
