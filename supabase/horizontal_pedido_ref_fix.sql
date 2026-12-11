-- Defeito: o formulário público de orçamento (cliente sem login, link ?ref= do vendedor) era recusado com
-- "new row violates row-level security policy for table hz_pedidos": a política checava o vendedor em
-- hz_perfis, que o visitante não enxerga (RLS). A checagem agora roda numa função definer.
create or replace function public.hz_ref_valido(p_ref uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from hz_perfis p where p.id = p_ref and p.papel in ('vendedor', 'admin'));
$$;
revoke execute on function public.hz_ref_valido(uuid) from public;
grant execute on function public.hz_ref_valido(uuid) to anon, authenticated;
drop policy if exists hz_ped_ins on public.hz_pedidos;
create policy hz_ped_ins on public.hz_pedidos for insert to anon, authenticated
  with check (consentimento = true and status = 'nova' and (ref is null or public.hz_ref_valido(ref)));
