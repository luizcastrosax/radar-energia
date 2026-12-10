-- Radar Horizontal · Registro de ligação (aba Buscar)
-- Cada vez que alguém da equipe liga para um cliente da busca, registra como foi:
-- gostou (vai pro CRM), ligar de novo (com data), não quis (com motivo) ou não conseguiu falar.
-- A equipe toda vê o último registro na próxima busca, para ninguém insistir com quem já respondeu.
-- Pode rodar de novo: só acrescenta o que falta.

create table if not exists public.hz_ligacoes (
  id bigserial primary key,
  cnpj text not null,
  autor uuid not null default auth.uid() references public.hz_perfis(id) on delete cascade,
  resultado text not null check (resultado in (
    'interessado',                                                   -- gostou: vai pro CRM
    'retornar',                                                      -- não agora: ligar de novo em retornar_em
    'sem_interesse','nao_trabalha','ja_tem_fornecedor','nao_ligar',  -- não quis
    'nao_atendeu','numero_errado','contador'                         -- não conseguiu falar
  )),
  retornar_em date,
  nota text,
  created_at timestamptz not null default now()
);
create index if not exists hz_ligacoes_cnpj on public.hz_ligacoes (cnpj, created_at desc);
create index if not exists hz_ligacoes_retorno on public.hz_ligacoes (autor, retornar_em) where resultado = 'retornar';
alter table public.hz_ligacoes enable row level security;
drop policy if exists hz_lig_sel on public.hz_ligacoes;
create policy hz_lig_sel on public.hz_ligacoes for select using (public.hz_is_ativo());
drop policy if exists hz_lig_ins on public.hz_ligacoes;
create policy hz_lig_ins on public.hz_ligacoes for insert with check (autor = auth.uid() and public.hz_is_ativo());
drop policy if exists hz_lig_del on public.hz_ligacoes;
create policy hz_lig_del on public.hz_ligacoes for delete using (autor = auth.uid() or public.hz_is_admin());

-- Último registro de cada CNPJ da página de resultados, com o nome de quem ligou e quantas tentativas sem falar.
create or replace function public.hz_ligacoes_de(p_cnpjs text[])
returns table(cnpj text, resultado text, retornar_em date, nota text, created_at timestamptz, autor_nome text, meu boolean, sem_falar int)
language sql stable security definer set search_path = public as $$
  select distinct on (l.cnpj) l.cnpj, l.resultado, l.retornar_em, l.nota, l.created_at,
         split_part(coalesce(nullif(p.nome, ''), 'Alguém da equipe'), ' ', 1), l.autor = auth.uid(),
         (select count(*)::int from hz_ligacoes x where x.cnpj = l.cnpj and x.resultado in ('nao_atendeu','numero_errado','contador'))
  from hz_ligacoes l left join hz_perfis p on p.id = l.autor
  where public.hz_is_ativo() and l.cnpj = any(p_cnpjs)
  order by l.cnpj, l.created_at desc;
$$;

-- Minhas ligações para retomar (último registro = "ligar de novo"), com os dados da empresa.
create or replace function public.hz_meus_retornos()
returns table(cnpj text, retornar_em date, nota text, created_at timestamptz,
              razao_social text, nome_fantasia text, segmento text, porte text, municipio text, uf text,
              telefone1 text, telefone2 text, email text, potencial int)
language sql stable security definer set search_path = public as $$
  with ult as (
    select distinct on (l.cnpj) l.* from hz_ligacoes l
    where l.cnpj in (select cnpj from hz_ligacoes where autor = auth.uid() and resultado = 'retornar')
    order by l.cnpj, l.created_at desc
  )
  select u.cnpj, u.retornar_em, u.nota, u.created_at, e.razao_social, e.nome_fantasia, e.segmento, e.porte, e.municipio, e.uf,
         e.telefone1, e.telefone2, e.email, e.potencial::int
  from ult u join hz_empresas e on e.cnpj = u.cnpj
  where public.hz_is_ativo() and u.autor = auth.uid() and u.resultado = 'retornar' and not e.excluida
    and not exists (select 1 from hz_leads ld where ld.cnpj = u.cnpj and ld.status <> 'perdido')
  order by u.retornar_em nulls first
  limit 100;
$$;

revoke execute on function public.hz_ligacoes_de(text[]) from public, anon;
revoke execute on function public.hz_meus_retornos() from public, anon;
grant execute on function public.hz_ligacoes_de(text[]) to authenticated;
grant execute on function public.hz_meus_retornos() to authenticated;
