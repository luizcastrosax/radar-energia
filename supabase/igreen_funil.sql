-- Radar Energia · funil oficial da iGreen no CRM (dez/2026)
-- Traz do antigo iGreen CRM: situação do cadastro na iGreen, pendências,
-- origem do lead, tipo (cliente, candidato a licenciado, time de captação)
-- e campanha. Só acrescenta colunas com valor padrão: a versão simples
-- (simples/) e os outros apps do repositório continuam iguais.
-- Pode rodar de novo.

alter table public.leads add column if not exists tipo text not null default 'cliente';
alter table public.leads add column if not exists origem text;
alter table public.leads add column if not exists situacao text;
alter table public.leads add column if not exists pendencias smallint not null default 0;
alter table public.leads add column if not exists pendencia_texto text;
alter table public.leads add column if not exists campanha text;

alter table public.leads drop constraint if exists leads_tipo_chk;
alter table public.leads add constraint leads_tipo_chk
  check (tipo in ('cliente', 'licenciado', 'captador'));

alter table public.leads drop constraint if exists leads_origem_chk;
alter table public.leads add constraint leads_origem_chk
  check (origem is null or origem in ('base', 'link', 'documentos', 'whatsapp', 'anuncio', 'indicacao', 'portaporta'));

-- Códigos de situação do cadastro na iGreen
-- 001 contato recebido · 010 em atendimento · 033 link enviado · 045 capturando documentos
-- 058 documento ilegível · 070 análise oficial · 078 reanálise · 090 cadastro aprovado
-- 100 cliente ativo · 200 licenciado ativo · 999 perdido
alter table public.leads drop constraint if exists leads_situacao_chk;
alter table public.leads add constraint leads_situacao_chk
  check (situacao is null or situacao in ('001', '010', '033', '045', '058', '070', '078', '090', '100', '200', '999'));

alter table public.leads drop constraint if exists leads_pendencias_chk;
alter table public.leads add constraint leads_pendencias_chk
  check (pendencias between 0 and 9);

-- Origem dos leads que já existiam
update public.leads set origem = 'link' where origem is null and captacao_id is not null;
update public.leads set origem = 'base' where origem is null and cnpj is not null;

create index if not exists leads_owner_situacao on public.leads (owner, situacao);

-- Resumo do admin: mesmos números de antes + o funil da iGreen
create or replace function public.resumo_admin() returns json
language sql stable security definer set search_path = public as $$
  select case when not public.is_admin() then null else json_build_object(
    'empresas', (select count(*) from empresas where not excluida),
    'al', (select count(*) from empresas where uf='AL' and not excluida),
    'pe', (select count(*) from empresas where uf='PE' and not excluida),
    'excluidas', (select count(*) from empresas where excluida),
    'leads', (select count(*) from leads),
    'fechados', (select count(*) from leads where status='fechado'),
    'captacoes', (select count(*) from captacoes),
    'base', (select max(base_ref) from empresas),
    'clientes_ativos', (select count(*) from leads where situacao='100'),
    'licenciados_ativos', (select count(*) from leads where situacao='200'),
    'com_pendencia', (select count(*) from leads where pendencias > 0 and coalesce(situacao,'') <> '999' and status <> 'perdido')
  ) end;
$$;
revoke execute on function public.resumo_admin() from public, anon;
grant execute on function public.resumo_admin() to authenticated;
