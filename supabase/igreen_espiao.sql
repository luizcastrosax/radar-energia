-- Radar Energia · Espião com o perfil iGreen (dez/2026)
-- O Espião continua um só (tabelas hz_espiao_*, módulo do Radar Horizontal).
-- Estas regras só ACRESCENTAM acesso: licenciados ativos do Radar Energia
-- veem e trabalham o perfil "igreen" (moldes, roteiros e a última varredura).
-- Os perfis horizontal e evolucao e as regras do Radar Horizontal não mudam.
-- A IA (função espiao-hz) segue só para quem tem o módulo espiao no Horizontal,
-- porque usa a chave de IA cadastrada lá.
-- Pode rodar de novo.

drop policy if exists radar_esp_perf_sel on public.hz_espiao_perfis;
create policy radar_esp_perf_sel on public.hz_espiao_perfis for select
  using (id = 'igreen' and public.is_ativo());

drop policy if exists radar_esp_mol_sel on public.hz_espiao_moldes;
create policy radar_esp_mol_sel on public.hz_espiao_moldes for select
  using (perfil = 'igreen' and public.is_ativo());
drop policy if exists radar_esp_mol_upd on public.hz_espiao_moldes;
create policy radar_esp_mol_upd on public.hz_espiao_moldes for update
  using (perfil = 'igreen' and public.is_ativo()) with check (perfil = 'igreen' and public.is_ativo());

drop policy if exists radar_esp_rot_sel on public.hz_espiao_roteiros;
create policy radar_esp_rot_sel on public.hz_espiao_roteiros for select
  using (perfil = 'igreen' and public.is_ativo());
drop policy if exists radar_esp_rot_upd on public.hz_espiao_roteiros;
create policy radar_esp_rot_upd on public.hz_espiao_roteiros for update
  using (perfil = 'igreen' and public.is_ativo()) with check (perfil = 'igreen' and public.is_ativo());

drop policy if exists radar_esp_rod_sel on public.hz_espiao_rodadas;
create policy radar_esp_rod_sel on public.hz_espiao_rodadas for select
  using (perfil = 'igreen' and public.is_ativo());
