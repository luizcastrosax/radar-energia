-- Busca (aplicado como horizontal_atendimento_nome + horizontal_atendimento_token): "Em atendimento" mostra o nome do vendedor só para o administrador.
drop function if exists public.hz_cnpjs_em_atendimento(text[]);
create function public.hz_cnpjs_em_atendimento(p_cnpjs text[])
returns table(cnpj text, meu boolean, vendedor text, token uuid)
language sql stable security definer set search_path = public as $$
  select l.cnpj, l.owner = auth.uid(),
         case when public.hz_is_admin() then coalesce(nullif(p.nome, ''), split_part(p.email, '@', 1), 'vendedor') end,
         case when l.owner = auth.uid() then l.token end   -- link da conversa na 1ª mensagem
  from hz_leads l left join hz_perfis p on p.id = l.owner
  where public.hz_is_ativo() and l.cnpj = any(p_cnpjs) and l.status <> 'perdido';
$$;
revoke execute on function public.hz_cnpjs_em_atendimento(text[]) from public, anon;
grant execute on function public.hz_cnpjs_em_atendimento(text[]) to authenticated;
