-- Radar Horizontal · treinamento da equipe (aba "Treino"): progresso de cada vendedor nas aulas e quizzes.
-- Pode rodar de novo.
alter table public.hz_perfis   alter column modulos set default '{buscar,crm,orcamentos,treinamento}';
alter table public.hz_convites alter column modulos set default '{buscar,crm,orcamentos,treinamento}';

create table if not exists public.hz_treino (
  perfil uuid not null references public.hz_perfis(id) on delete cascade,
  aula text not null,
  acertos integer not null default 0,
  total integer not null default 0,
  concluido_em timestamptz not null default now(),
  primary key (perfil, aula)
);
alter table public.hz_treino enable row level security;
drop policy if exists hz_treino_sel on public.hz_treino;
create policy hz_treino_sel on public.hz_treino for select using (perfil = auth.uid() or public.hz_is_admin());
drop policy if exists hz_treino_ins on public.hz_treino;
create policy hz_treino_ins on public.hz_treino for insert with check (perfil = auth.uid() and public.hz_is_ativo());
drop policy if exists hz_treino_upd on public.hz_treino;
create policy hz_treino_upd on public.hz_treino for update using (perfil = auth.uid()) with check (perfil = auth.uid());
