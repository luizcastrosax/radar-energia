-- Radar Horizontal · novos tipos no link de orçamento (dez/2026)
-- Vindos dos sites antigos da Horizontal: marca própria (private label) e loja/revenda (atacado).
-- Pode rodar de novo.
alter table public.hz_pedidos drop constraint if exists hz_pedidos_tipo_check;
alter table public.hz_pedidos add constraint hz_pedidos_tipo_check
  check (tipo in ('Igreja','Escola','Evento ou corrida','Empresa','Órgão público','Marca própria','Loja ou revenda','Outro'));
