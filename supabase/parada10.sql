-- Estacionamento Parada 10 · banco isolado no schema parada10
-- O app só enxerga duas portas: public.p10_api (equipe, com sessão) e public.p10_ticket (cliente, com código).
-- Nenhuma tabela é exposta. Senhas e PINs em bcrypt; sessões guardadas só como hash.
create schema if not exists parada10;
revoke all on schema parada10 from public;

create table if not exists parada10.config (
  id int primary key default 1 check (id = 1),
  nome text not null default 'Estacionamento Parada 10',
  endereco text not null default '', telefone text not null default '', pix text not null default '',
  vagas int not null default 30 check (vagas between 1 and 500),
  tolerancia int not null default 0 check (tolerancia between 0 and 120),
  desconto_operador boolean not null default true,
  msg_entrada text not null default '', msg_saida text not null default '',
  ativacao_hash text
);
insert into parada10.config(id) values (1) on conflict do nothing;

create table if not exists parada10.usuarios (
  id bigint generated always as identity primary key,
  nome text not null, login text not null unique, senha_hash text not null,
  papel text not null default 'operador' check (papel in ('admin','operador')),
  ativo boolean not null default true, tentativas int not null default 0, bloqueado_ate timestamptz,
  criado_em timestamptz not null default now()
);
alter table parada10.usuarios add column if not exists pendente boolean not null default false;
alter table parada10.usuarios add column if not exists teste boolean not null default false;
-- Um link de convite real e um de teste. Quem se cadastra por ele só entra depois de liberado.
create table if not exists parada10.convites (
  teste boolean primary key, codigo text not null unique, expira_em timestamptz not null
);
create table if not exists parada10.sessoes (
  token_hash text primary key, usuario_id bigint not null references parada10.usuarios(id) on delete cascade,
  criada_em timestamptz not null default now(), expira_em timestamptz not null
);
create index if not exists sessoes_usuario on parada10.sessoes(usuario_id);

create table if not exists parada10.tarifas (
  categoria text primary key check (categoria in ('carro','moto','grande')), ordem int not null,
  hora1 numeric(10,2) check (hora1 >= 0), hora_extra numeric(10,2) check (hora_extra >= 0),
  fixo numeric(10,2) check (fixo >= 0), diaria numeric(10,2) check (diaria >= 0),
  pernoite numeric(10,2) check (pernoite >= 0), mensal numeric(10,2) check (mensal >= 0)
);
insert into parada10.tarifas(categoria, ordem) values ('carro',1),('moto',2),('grande',3) on conflict do nothing;

create table if not exists parada10.servicos (
  id bigint generated always as identity primary key, nome text not null,
  preco numeric(10,2) check (preco >= 0), ativo boolean not null default true
);
insert into parada10.servicos(nome) select x from unnest(array['Lavagem simples','Lavagem completa']) x
  where not exists (select 1 from parada10.servicos);

create table if not exists parada10.mensalistas (
  id bigint generated always as identity primary key, nome text not null, whatsapp text not null default '',
  placas text[] not null default '{}', categoria text not null default 'carro' references parada10.tarifas,
  valor numeric(10,2) not null check (valor > 0), dia int not null check (dia between 1 and 31),
  vaga int, inicio date not null, ativo boolean not null default true, teste boolean not null default false
);
create table if not exists parada10.caixas (
  id bigint generated always as identity primary key, usuario_id bigint not null references parada10.usuarios,
  aberto_em timestamptz not null default now(), fundo numeric(10,2) not null default 0 check (fundo >= 0),
  fechado_em timestamptz, contado numeric(10,2), esperado numeric(10,2), obs text not null default '',
  teste boolean not null default false
);
create unique index if not exists caixa_unico on parada10.caixas(usuario_id, teste) where fechado_em is null;

create sequence if not exists parada10.numero_real;
create sequence if not exists parada10.numero_teste;
create table if not exists parada10.movimentos (
  id bigint generated always as identity primary key, numero bigint not null,
  codigo text not null unique default encode(extensions.gen_random_bytes(10),'hex'),
  placa text not null, modelo text not null default '', whatsapp text not null default '',
  categoria text not null references parada10.tarifas,
  modalidade text not null check (modalidade in ('hora','fixo','diaria','pernoite','mensalista')),
  vaga int, tarifa jsonb not null default '{}', obs text not null default '',
  mensalista_id bigint references parada10.mensalistas on delete set null,
  status text not null default 'aberto' check (status in ('aberto','fechado','cancelado')),
  entrada timestamptz not null default now(), saida timestamptz,
  estadia numeric(10,2), servicos_total numeric(10,2), desconto numeric(10,2) not null default 0,
  motivo text not null default '', total numeric(10,2), forma text, valor_manual boolean not null default false,
  op_entrada bigint references parada10.usuarios, op_saida bigint references parada10.usuarios,
  chamado_em timestamptz, teste boolean not null default false
);
create unique index if not exists placa_no_patio on parada10.movimentos(placa, teste) where status='aberto';
create unique index if not exists vaga_ocupada on parada10.movimentos(vaga, teste) where status='aberto' and vaga is not null and categoria <> 'moto';
create index if not exists mov_placa on parada10.movimentos(placa, entrada desc);
create index if not exists mov_entrada on parada10.movimentos(entrada desc);

create table if not exists parada10.mov_servicos (
  id bigint generated always as identity primary key,
  movimento_id bigint not null references parada10.movimentos on delete cascade,
  nome text not null, preco numeric(10,2) not null check (preco >= 0)
);
create index if not exists movserv_mov on parada10.mov_servicos(movimento_id);

create table if not exists parada10.mensalidades (
  id bigint generated always as identity primary key,
  mensalista_id bigint not null references parada10.mensalistas on delete cascade,
  competencia date not null, valor numeric(10,2) not null, forma text not null,
  pago_em timestamptz not null default now(), unique (mensalista_id, competencia)
);
create table if not exists parada10.lancamentos (
  id bigint generated always as identity primary key, caixa_id bigint not null references parada10.caixas on delete cascade,
  tipo text not null check (tipo in ('saida','mensalidade','sangria','suprimento','estorno')),
  forma text not null check (forma in ('dinheiro','pix','debito','credito')),
  valor numeric(10,2) not null, descricao text not null default '',
  movimento_id bigint references parada10.movimentos on delete set null,
  usuario_id bigint not null references parada10.usuarios, criado_em timestamptz not null default now(),
  teste boolean not null default false
);
create index if not exists lanc_caixa on parada10.lancamentos(caixa_id);
create index if not exists lanc_data on parada10.lancamentos(criado_em);
create table if not exists parada10.registro (
  id bigint generated always as identity primary key, usuario_id bigint, acao text not null,
  detalhe text not null default '', teste boolean not null default false, criado_em timestamptz not null default now()
);

do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname='parada10' loop
    execute format('alter table parada10.%I enable row level security', r.tablename);
  end loop; end $$;

-- ───────── Utilidades ─────────
create or replace function parada10.hoje() returns date language sql stable set search_path='' as
$$ select (now() at time zone 'America/Maceio')::date $$;

create or replace function parada10.sha(t text) returns text language sql immutable set search_path='' as
$$ select encode(extensions.digest(t,'sha256'),'hex') $$;

create or replace function parada10.num(p jsonb, k text) returns numeric language plpgsql immutable set search_path='' as $$
declare v numeric;
begin
  if nullif(trim(p->>k),'') is null then return null; end if;
  begin v := (p->>k)::numeric; exception when others then raise exception 'Valor inválido.'; end;
  if v = 'NaN'::numeric or v < 0 or v > 99999 then raise exception 'Valor inválido.'; end if;
  return round(v,2);
end $$;

create or replace function parada10.placa(t text) returns text language sql immutable set search_path='' as
$$ select left(regexp_replace(upper(coalesce(t,'')),'[^A-Z0-9]','','g'),10) $$;

create or replace function parada10.fone(t text) returns text language plpgsql immutable set search_path='' as $$
declare d text := regexp_replace(coalesce(t,''),'\D','','g');
begin
  if d = '' then return ''; end if;
  if length(d) in (10,11) then d := '55'||d; end if;
  if length(d) not between 11 and 15 then raise exception 'WhatsApp incompleto. Use DDD + número.'; end if;
  return d;
end $$;

create or replace function parada10.anotar(u bigint, a text, d text, t boolean) returns void language sql set search_path='' as
$$ insert into parada10.registro(usuario_id,acao,detalhe,teste) values (u,a,d,t) $$;

-- Preço da estadia. Usa a tarifa guardada na entrada; se não havia preço naquele dia, usa a atual.
-- Devolve nulo quando o preço ainda não foi cadastrado.
create or replace function parada10.calcular(m parada10.movimentos, ate timestamptz, modo text) returns numeric
language plpgsql stable set search_path='' as $$
declare t parada10.tarifas; h1 numeric; hx numeric; d numeric; v numeric; tol int; minutos int; dias int; resto int;
begin
  if modo = 'mensalista' then return 0; end if;
  select * into t from parada10.tarifas where categoria = m.categoria;
  select tolerancia into tol from parada10.config;
  minutos := greatest(0, floor(extract(epoch from (ate - m.entrada))/60))::int;
  if modo = 'fixo' then return coalesce((m.tarifa->>'fixo')::numeric, t.fixo); end if;
  d := coalesce((m.tarifa->>'diaria')::numeric, t.diaria);
  if modo in ('diaria','pernoite') then
    v := case modo when 'diaria' then d else coalesce((m.tarifa->>'pernoite')::numeric, t.pernoite) end;
    return v * greatest(1, ceil((minutos - tol)/1440.0));
  end if;
  h1 := coalesce((m.tarifa->>'hora1')::numeric, t.hora1);
  if h1 is null then return null; end if;
  if tol > 0 and minutos <= tol then return 0; end if;
  hx := coalesce((m.tarifa->>'hora_extra')::numeric, t.hora_extra, h1);
  if d is null then return h1 + hx * (greatest(1, ceil((minutos - tol)/60.0)) - 1); end if;
  -- com diária cadastrada, ela vira o teto a cada 24 horas
  dias := minutos / 1440; resto := minutos % 1440;
  if dias > 0 and resto <= tol then return dias * d; end if;
  return dias * d + least(d, h1 + hx * (greatest(1, ceil((resto - tol)/60.0)) - 1));
end $$;

create or replace function parada10.mov_json(m parada10.movimentos) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',m.id,'numero',m.numero,'codigo',m.codigo,'placa',m.placa,'modelo',m.modelo,'whatsapp',m.whatsapp,
    'categoria',m.categoria,'modalidade',m.modalidade,'vaga',m.vaga,'obs',m.obs,'status',m.status,'entrada',m.entrada,'saida',m.saida,
    'desconto',m.desconto,'motivo',m.motivo,'total',m.total,'forma',m.forma,'chamado_em',m.chamado_em,'mensalista_id',m.mensalista_id,
    'estadia', case when m.status='aberto' then parada10.calcular(m,now(),m.modalidade) else m.estadia end,
    'op_entrada',(select nome from parada10.usuarios where id=m.op_entrada),'op_saida',(select nome from parada10.usuarios where id=m.op_saida),
    'servicos',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'nome',s.nome,'preco',s.preco) order by s.id) from parada10.mov_servicos s where s.movimento_id=m.id),'[]'::jsonb)) $$;

create or replace function parada10.caixa_json(c parada10.caixas) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',c.id,'usuario',(select nome from parada10.usuarios where id=c.usuario_id),'aberto_em',c.aberto_em,'fundo',c.fundo,
    'fechado_em',c.fechado_em,'contado',c.contado,'obs',c.obs,
    'esperado',coalesce(c.esperado, c.fundo + coalesce((select sum(valor) from parada10.lancamentos where caixa_id=c.id and forma='dinheiro'),0)),
    'recebido',coalesce((select jsonb_object_agg(forma,v) from (select forma,sum(valor) v from parada10.lancamentos where caixa_id=c.id and tipo in ('saida','mensalidade','estorno') group by forma) x),'{}'::jsonb),
    'lancamentos',coalesce((select jsonb_agg(jsonb_build_object('tipo',l.tipo,'forma',l.forma,'valor',l.valor,'descricao',l.descricao,'criado_em',l.criado_em) order by l.id desc) from parada10.lancamentos l where l.caixa_id=c.id),'[]'::jsonb)) $$;

create or replace function parada10.caixa_aberto(u bigint, t boolean) returns bigint language plpgsql set search_path='' as $$
declare i bigint;
begin
  select id into i from parada10.caixas where usuario_id=u and teste=t and fechado_em is null for update;
  if i is null then raise exception 'Abra o seu caixa antes de receber.'; end if;
  return i;
end $$;

create or replace function parada10.forma(t text) returns text language plpgsql immutable set search_path='' as $$
begin
  if coalesce(t,'') not in ('dinheiro','pix','debito','credito') then raise exception 'Escolha a forma de pagamento.'; end if;
  return t;
end $$;

-- ───────── Leitura geral (tela do pátio) ─────────
create or replace function parada10.a_estado(u parada10.usuarios, t boolean) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('agora',now(),'hoje',parada10.hoje(),
    'usuario',jsonb_build_object('id',u.id,'nome',u.nome,'login',u.login,'papel',u.papel,'teste',u.teste),
    'pendentes',case when u.papel='admin' then (select count(*) from parada10.usuarios x where x.pendente and x.teste=t) else 0 end,
    'config',(select to_jsonb(c)-'ativacao_hash'-'id' from parada10.config c),
    'tarifas',(select jsonb_agg(to_jsonb(x) order by x.ordem) from parada10.tarifas x),
    'servicos',(select coalesce(jsonb_agg(to_jsonb(s) order by s.id),'[]'::jsonb) from parada10.servicos s where s.ativo),
    'patio',(select coalesce(jsonb_agg(parada10.mov_json(m) order by m.entrada desc),'[]'::jsonb) from parada10.movimentos m where m.status='aberto' and m.teste=t),
    'reservadas',(select coalesce(jsonb_agg(jsonb_build_object('vaga',k.vaga,'nome',k.nome)),'[]'::jsonb) from parada10.mensalistas k where k.ativo and k.vaga is not null and k.teste=t),
    'caixa',(select parada10.caixa_json(c) from parada10.caixas c where c.usuario_id=u.id and c.teste=t and c.fechado_em is null)) $$;

-- ───────── Entrada, edição, serviços e saída ─────────
create or replace function parada10.a_buscar_placa(t boolean, p jsonb) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'ultima',(select jsonb_build_object('modelo',m.modelo,'whatsapp',m.whatsapp,'categoria',m.categoria,'modalidade',m.modalidade,'entrada',m.entrada)
       from parada10.movimentos m where m.placa=parada10.placa(p->>'placa') and m.teste=t and m.status<>'cancelado' order by m.entrada desc limit 1),
    'mensalista',(select jsonb_build_object('id',k.id,'nome',k.nome,'whatsapp',k.whatsapp,'categoria',k.categoria,'vaga',k.vaga)
       from parada10.mensalistas k where k.ativo and k.teste=t and parada10.placa(p->>'placa')=any(k.placas) limit 1)) $$;

create or replace function parada10.a_entrada(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos; pl text := parada10.placa(p->>'placa'); md text := p->>'modalidade'; vg int := nullif(p->>'vaga','')::int; mens bigint; tot int; cat text := p->>'categoria';
begin
  if length(pl) < 5 then raise exception 'Digite a placa completa.'; end if;
  if cat not in ('carro','moto','grande') or cat is null then raise exception 'Escolha o tipo de veículo.'; end if;
  if md is null or md not in ('hora','fixo','diaria','pernoite','mensalista') then raise exception 'Escolha a forma de cobrança.'; end if;
  if md='mensalista' then
    select id into mens from parada10.mensalistas where ativo and teste=t and pl=any(placas) limit 1;
    if mens is null then raise exception 'A placa % não está em nenhum mensalista ativo.', pl; end if;
  end if;
  select vagas into tot from parada10.config;
  if vg is not null and vg not between 1 and tot then raise exception 'A vaga % não existe.', vg; end if;
  if exists(select 1 from parada10.movimentos where placa=pl and teste=t and status='aberto') then raise exception 'O veículo % já está no pátio.', pl; end if;
  begin
    insert into parada10.movimentos(numero,placa,modelo,whatsapp,categoria,modalidade,vaga,tarifa,obs,mensalista_id,op_entrada,teste)
    values (case when t then nextval('parada10.numero_teste') else nextval('parada10.numero_real') end, pl, left(trim(coalesce(p->>'modelo','')),60),
      parada10.fone(p->>'whatsapp'), cat, md, vg,
      (select jsonb_strip_nulls(to_jsonb(x)-'categoria'-'ordem'-'mensal') from parada10.tarifas x where x.categoria=cat),
      left(trim(coalesce(p->>'obs','')),300), mens, u.id, t) returning * into m;
  exception when unique_violation then raise exception 'Placa ou vaga já ocupada. Atualize o pátio e tente de novo.'; end;
  return parada10.mov_json(m);
end $$;

create or replace function parada10.mov_aberto(p jsonb, t boolean) returns parada10.movimentos language plpgsql set search_path='' as $$
declare m parada10.movimentos;
begin
  select * into m from parada10.movimentos where id=(p->>'id')::bigint and teste=t for update;
  if m.id is null then raise exception 'Registro não encontrado.'; end if;
  if m.status <> 'aberto' then raise exception 'Este veículo já saiu do pátio.'; end if;
  return m;
end $$;

-- Quanto daria em cada forma de cobrança, para a tela de saída.
create or replace function parada10.a_simular(t boolean, p jsonb) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('mov',parada10.mov_json(m),'valores',(select jsonb_object_agg(x,parada10.calcular(m,now(),x)) from unnest(array['hora','fixo','diaria','pernoite']||case when m.modalidade='mensalista' then array['mensalista'] else '{}'::text[] end) x))
  from parada10.movimentos m where m.id=(p->>'id')::bigint and m.teste=t and m.status='aberto' $$;

create or replace function parada10.a_editar(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos := parada10.mov_aberto(p,t); vg int := nullif(p->>'vaga','')::int; tot int; pl text := parada10.placa(p->>'placa');
begin
  if length(pl) < 5 then raise exception 'Digite a placa completa.'; end if;
  select vagas into tot from parada10.config;
  if vg is not null and vg not between 1 and tot then raise exception 'A vaga % não existe.', vg; end if;
  if pl <> m.placa then perform parada10.anotar(u.id,'placa corrigida',m.placa||' → '||pl,t); end if;
  begin
    update parada10.movimentos set placa=pl, modelo=left(trim(coalesce(p->>'modelo','')),60), whatsapp=parada10.fone(p->>'whatsapp'), vaga=vg, obs=left(trim(coalesce(p->>'obs','')),300)
      where id=m.id returning * into m;
  exception when unique_violation then raise exception 'Placa ou vaga já ocupada.'; end;
  return parada10.mov_json(m);
end $$;

create or replace function parada10.a_servico(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos := parada10.mov_aberto(p,t); s parada10.servicos; v numeric; r parada10.mov_servicos;
begin
  if p ? 'remover' then
    delete from parada10.mov_servicos where id=(p->>'remover')::bigint and movimento_id=m.id returning * into r;
    if r.id is not null then perform parada10.anotar(u.id,'serviço removido',m.placa||' · '||r.nome||' · R$ '||r.preco,t); end if;
  else
    select * into s from parada10.servicos where id=(p->>'servico')::bigint and ativo;
    if s.id is null then raise exception 'Serviço não encontrado.'; end if;
    v := coalesce(s.preco, parada10.num(p,'preco'));
    if v is null then raise exception 'Informe o valor de %.', s.nome; end if;
    insert into parada10.mov_servicos(movimento_id,nome,preco) values (m.id,s.nome,v);
  end if;
  return parada10.mov_json(m);
end $$;

create or replace function parada10.a_saida(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos := parada10.mov_aberto(p,t); md text := coalesce(p->>'modalidade',m.modalidade); est numeric; srv numeric; dsc numeric := coalesce(parada10.num(p,'desconto'),0);
  tot numeric; cx bigint; man boolean := false; fm text; mt text := left(trim(coalesce(p->>'motivo','')),200);
begin
  if md not in ('hora','fixo','diaria','pernoite','mensalista') then raise exception 'Escolha a forma de cobrança.'; end if;
  if md='mensalista' and m.modalidade<>'mensalista' then raise exception 'Este veículo não entrou como mensalista.'; end if;
  est := parada10.calcular(m,now(),md);
  if est is null then est := parada10.num(p,'valor_manual'); man := true;
    if est is null then raise exception 'Preço não cadastrado. Informe o valor da estadia.'; end if; end if;
  select coalesce(sum(preco),0) into srv from parada10.mov_servicos where movimento_id=m.id;
  if dsc > 0 then
    if u.papel<>'admin' and not (select desconto_operador from parada10.config) then raise exception 'Só o administrador pode dar desconto.'; end if;
    if dsc > est+srv then raise exception 'O desconto é maior que o total.'; end if;
    if mt='' then raise exception 'Escreva o motivo do desconto.'; end if;
  end if;
  tot := est+srv-dsc;
  -- A tela mostra um total; se ele mudou (virou a hora), o operador confirma o novo valor antes de cobrar.
  if p ? 'total_visto' and parada10.num(p,'total_visto') <> tot then return jsonb_build_object('mudou',true,'mov',parada10.mov_json(m),'total',tot); end if;
  if tot > 0 then
    fm := parada10.forma(p->>'forma'); cx := parada10.caixa_aberto(u.id,t);
    insert into parada10.lancamentos(caixa_id,tipo,forma,valor,descricao,movimento_id,usuario_id,teste) values (cx,'saida',fm,tot,m.placa,m.id,u.id,t);
  end if;
  update parada10.movimentos set status='fechado',saida=now(),modalidade=md,estadia=est,servicos_total=srv,desconto=dsc,motivo=mt,total=tot,forma=fm,valor_manual=man,op_saida=u.id where id=m.id returning * into m;
  if dsc>0 then perform parada10.anotar(u.id,'desconto',m.placa||' · R$ '||dsc||' · '||mt,t); end if;
  if man then perform parada10.anotar(u.id,'valor digitado',m.placa||' · R$ '||est,t); end if;
  return jsonb_build_object('mov',parada10.mov_json(m));
end $$;

create or replace function parada10.a_corrigir(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos; cx bigint; mt text := left(trim(coalesce(p->>'motivo','')),200);
begin
  if mt='' then raise exception 'Escreva o motivo.'; end if;
  select * into m from parada10.movimentos where id=(p->>'id')::bigint and teste=t for update;
  if m.id is null then raise exception 'Registro não encontrado.'; end if;
  if p->>'tipo'='cancelar' and m.status='aberto' then
    update parada10.movimentos set status='cancelado',saida=now(),motivo=mt,op_saida=u.id where id=m.id returning * into m;
    perform parada10.anotar(u.id,'entrada cancelada',m.placa||' · '||mt,t);
  elsif p->>'tipo'='reabrir' and m.status='fechado' then
    if exists(select 1 from parada10.movimentos where placa=m.placa and teste=t and status='aberto') then raise exception 'Este veículo já entrou de novo no pátio.'; end if;
    if m.total>0 then
      select l.caixa_id into cx from parada10.lancamentos l join parada10.caixas c on c.id=l.caixa_id
        where l.movimento_id=m.id and l.tipo='saida' and c.fechado_em is null order by l.id desc limit 1 for update of c;
      if cx is null then
        if not exists(select 1 from parada10.caixas where usuario_id=u.id and teste=t and fechado_em is null) then raise exception 'O caixa que recebeu já foi fechado. Abra o seu caixa para registrar o estorno.'; end if;
        cx := parada10.caixa_aberto(u.id,t);
      end if;
      insert into parada10.lancamentos(caixa_id,tipo,forma,valor,descricao,movimento_id,usuario_id,teste) values (cx,'estorno',m.forma,-m.total,m.placa||' · '||mt,m.id,u.id,t);
    end if;
    perform parada10.anotar(u.id,'saída desfeita',m.placa||' · R$ '||coalesce(m.total,0)||' · '||mt,t);
    update parada10.movimentos set status='aberto',saida=null,estadia=null,servicos_total=null,desconto=0,motivo='',total=null,forma=null,valor_manual=false,op_saida=null,
      vaga=case when exists(select 1 from parada10.movimentos o where o.vaga=m.vaga and o.teste=t and o.status='aberto') then null else vaga end
      where id=m.id returning * into m;
  else raise exception 'Esta correção não se aplica a este registro.'; end if;
  return parada10.mov_json(m);
end $$;

create or replace function parada10.a_historico(t boolean, p jsonb) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(parada10.mov_json(m) order by m.entrada desc),'[]'::jsonb) from (
    select * from parada10.movimentos where teste=t and status<>'aberto'
      and (coalesce(p->>'placa','')='' or placa like '%'||parada10.placa(p->>'placa')||'%')
      and (coalesce(p->>'dia','')='' or (saida at time zone 'America/Maceio')::date=(p->>'dia')::date)
    order by entrada desc limit 100) m $$;

-- ───────── Caixa ─────────
create or replace function parada10.a_caixa(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare c parada10.caixas; v numeric := parada10.num(p,'valor'); tp text := p->>'tipo'; ds text := left(trim(coalesce(p->>'descricao','')),200); esp numeric;
begin
  if tp='abrir' then
    begin insert into parada10.caixas(usuario_id,fundo,teste) values (u.id,coalesce(v,0),t) returning * into c;
    exception when unique_violation then raise exception 'Você já tem um caixa aberto.'; end;
    return parada10.caixa_json(c);
  end if;
  select * into c from parada10.caixas where id=parada10.caixa_aberto(u.id,t);
  if tp in ('sangria','suprimento') then
    if coalesce(v,0)<=0 then raise exception 'Informe o valor.'; end if;
    if ds='' then raise exception 'Escreva o motivo.'; end if;
    select c.fundo+coalesce(sum(valor),0) into esp from parada10.lancamentos where caixa_id=c.id and forma='dinheiro';
    if tp='sangria' and v>esp then raise exception 'Só há R$ % em dinheiro no caixa.', replace(esp::text,'.',','); end if;
    insert into parada10.lancamentos(caixa_id,tipo,forma,valor,descricao,usuario_id,teste) values (c.id,tp,'dinheiro',case tp when 'sangria' then -v else v end,ds,u.id,t);
  elsif tp='fechar' then
    if v is null then raise exception 'Informe quanto dinheiro há na gaveta.'; end if;
    select c.fundo+coalesce(sum(valor),0) into esp from parada10.lancamentos where caixa_id=c.id and forma='dinheiro';
    update parada10.caixas set fechado_em=now(),contado=v,esperado=esp,obs=ds where id=c.id returning * into c;
  else raise exception 'Operação de caixa inválida.'; end if;
  return parada10.caixa_json(c);
end $$;

-- ───────── Mensalistas ─────────
create or replace function parada10.vencimento(k parada10.mensalistas, comp date) returns date language sql immutable set search_path='' as $$
  select greatest(k.inicio, least(comp + (k.dia-1), (comp + interval '1 month - 1 day')::date)) $$;

create or replace function parada10.a_mensalistas(t boolean) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(k)||jsonb_build_object(
    'pendentes',(select coalesce(jsonb_agg(jsonb_build_object('competencia',g.d,'vence',parada10.vencimento(k,g.d)) order by g.d),'[]'::jsonb)
       from (select generate_series(date_trunc('month',k.inicio),date_trunc('month',parada10.hoje()),interval '1 month')::date d) g
       where not exists(select 1 from parada10.mensalidades x where x.mensalista_id=k.id and x.competencia=g.d)),
    'ultimo',(select to_jsonb(x) from parada10.mensalidades x where x.mensalista_id=k.id order by competencia desc limit 1)) order by k.nome),'[]'::jsonb)
  from parada10.mensalistas k where k.teste=t and k.ativo $$;

create or replace function parada10.a_mensalista_salvar(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare pls text[]; i bigint := nullif(p->>'id','')::bigint; v numeric := parada10.num(p,'valor'); d int := nullif(p->>'dia','')::int; vg int := nullif(p->>'vaga','')::int; q text;
begin
  if p->>'desativar'='true' then
    update parada10.mensalistas set ativo=false where id=i and teste=t; perform parada10.anotar(u.id,'mensalista encerrado',i::text,t); return parada10.a_mensalistas(t);
  end if;
  select array_agg(distinct parada10.placa(x)) into pls from regexp_split_to_table(coalesce(p->>'placas',''),'[,;\n]+') x where length(parada10.placa(x))>=5;
  if trim(coalesce(p->>'nome',''))='' then raise exception 'Informe o nome.'; end if;
  if pls is null then raise exception 'Informe pelo menos uma placa.'; end if;
  if coalesce(v,0)<=0 then raise exception 'Informe o valor da mensalidade.'; end if;
  if d is null or d not between 1 and 31 then raise exception 'O dia de vencimento vai de 1 a 31.'; end if;
  if vg is not null and vg not between 1 and (select vagas from parada10.config) then raise exception 'A vaga % não existe.', vg; end if;
  select k.nome into q from parada10.mensalistas k where k.ativo and k.teste=t and k.id is distinct from i and (k.placas && pls or k.vaga=vg) limit 1;
  if q is not null then raise exception 'Placa ou vaga já está com o mensalista %.', q; end if;
  if i is null then
    insert into parada10.mensalistas(nome,whatsapp,placas,categoria,valor,dia,vaga,inicio,teste)
    values (left(trim(p->>'nome'),80),parada10.fone(p->>'whatsapp'),pls,p->>'categoria',v,d,vg,coalesce(nullif(p->>'inicio','')::date,parada10.hoje()),t);
  else
    update parada10.mensalistas set nome=left(trim(p->>'nome'),80),whatsapp=parada10.fone(p->>'whatsapp'),placas=pls,categoria=p->>'categoria',valor=v,dia=d,vaga=vg,inicio=coalesce(nullif(p->>'inicio','')::date,inicio) where id=i and teste=t;
  end if;
  return parada10.a_mensalistas(t);
end $$;

create or replace function parada10.a_mensalidade(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare k parada10.mensalistas; comp date := date_trunc('month',(p->>'competencia')::date)::date; fm text := parada10.forma(p->>'forma'); cx bigint;
begin
  select * into k from parada10.mensalistas where id=(p->>'id')::bigint and teste=t and ativo;
  if k.id is null then raise exception 'Mensalista não encontrado.'; end if;
  if comp is null or comp<date_trunc('month',k.inicio) or comp>parada10.hoje()+interval '12 months' then raise exception 'Mês inválido.'; end if;
  cx := parada10.caixa_aberto(u.id,t);
  begin insert into parada10.mensalidades(mensalista_id,competencia,valor,forma) values (k.id,comp,k.valor,fm);
  exception when unique_violation then raise exception 'Este mês já foi pago.'; end;
  insert into parada10.lancamentos(caixa_id,tipo,forma,valor,descricao,usuario_id,teste) values (cx,'mensalidade',fm,k.valor,k.nome||' · '||to_char(comp,'MM/YYYY'),u.id,t);
  return parada10.a_mensalistas(t);
end $$;

-- ───────── Administrativo ─────────
create or replace function parada10.a_painel(t boolean, p jsonb) returns jsonb language sql stable set search_path='' as $$
  with per as (select (p->>'de')::date::timestamp at time zone 'America/Maceio' a, ((p->>'ate')::date+1)::timestamp at time zone 'America/Maceio' b),
  l as (select x.* from parada10.lancamentos x, per where x.teste=t and x.criado_em>=per.a and x.criado_em<per.b),
  r as (select * from l where tipo in ('saida','mensalidade','estorno')),
  m as (select x.* from parada10.movimentos x, per where x.teste=t and x.status='fechado' and x.saida>=per.a and x.saida<per.b)
  select jsonb_build_object('total',(select coalesce(sum(valor),0) from r),
    'entradas',(select count(*) from parada10.movimentos x, per where x.teste=t and x.status<>'cancelado' and x.entrada>=per.a and x.entrada<per.b),
    'saidas',(select count(*) from m),'pagantes',(select count(*) from m where total>0),'avulso',(select coalesce(sum(total),0) from m),
    'estadias',(select coalesce(sum(estadia),0) from m),'servicos',(select coalesce(sum(servicos_total),0) from m),'descontos',(select coalesce(sum(desconto),0) from m),
    'mensalidades',(select coalesce(sum(valor),0) from r where tipo='mensalidade'),
    'permanencia',(select coalesce(round(avg(extract(epoch from saida-entrada)/60)),0) from m where modalidade<>'mensalista'),
    'formas',(select coalesce(jsonb_object_agg(forma,v),'{}'::jsonb) from (select forma,sum(valor) v from r group by 1) x),
    'dias',(select coalesce(jsonb_agg(jsonb_build_object('dia',d,'valor',v) order by d desc),'[]'::jsonb) from (select (criado_em at time zone 'America/Maceio')::date d,sum(valor) v from r group by 1) x),
    'caixas',(select coalesce(jsonb_agg(parada10.caixa_json(c)-'lancamentos' order by c.aberto_em desc),'[]'::jsonb) from (select x.* from parada10.caixas x, per where x.teste=t and x.aberto_em<per.b and coalesce(x.fechado_em,now())>=per.a order by x.aberto_em desc limit 40) c),
    'registro',(select coalesce(jsonb_agg(jsonb_build_object('acao',g.acao,'detalhe',g.detalhe,'criado_em',g.criado_em,'usuario',g.nome) order by g.id desc),'[]'::jsonb)
       from (select x.*,s.nome from parada10.registro x left join parada10.usuarios s on s.id=x.usuario_id, per where x.teste=t and x.criado_em>=per.a and x.criado_em<per.b order by x.id desc limit 40) g)) $$;

create or replace function parada10.a_equipe() returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'nome',nome,'login',login,'papel',papel,'ativo',ativo,'pendente',pendente,'teste',teste) order by ativo desc,nome),'[]'::jsonb) from parada10.usuarios $$;

create or replace function parada10.senha_ok(papel text, s text) returns text language plpgsql set search_path='' as $$
begin
  if papel='operador' and s !~ '^\d{6}$' then raise exception 'O PIN do funcionário tem 6 números.'; end if;
  if papel='operador' and (s ~ '^(\d)\1{5}$' or s in ('123456','654321')) then raise exception 'Escolha um PIN menos óbvio.'; end if;
  if papel='admin' and length(coalesce(s,''))<8 then raise exception 'A senha do administrador tem pelo menos 8 caracteres.'; end if;
  if length(s)>60 then raise exception 'Senha longa demais.'; end if;
  return extensions.crypt(s,extensions.gen_salt('bf',8));
end $$;

create or replace function parada10.a_equipe_salvar(u parada10.usuarios, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare i bigint := nullif(p->>'id','')::bigint; lg text := lower(regexp_replace(coalesce(p->>'login',''),'[^A-Za-z0-9._@+-]','','g')); alvo parada10.usuarios; s text := coalesce(p->>'senha','');
begin
  if i is not null then
    select * into alvo from parada10.usuarios where id=i;
    if alvo.id is null then raise exception 'Funcionário não encontrado.'; end if;
    if p ? 'ativo' then
      if i=u.id then raise exception 'Você não pode desativar o próprio acesso.'; end if;
      update parada10.usuarios set ativo=(p->>'ativo')::boolean,pendente=false where id=i;
      delete from parada10.sessoes where usuario_id=i;
    end if;
    if s<>'' then
      update parada10.usuarios set senha_hash=parada10.senha_ok(alvo.papel,s),tentativas=0,bloqueado_ate=null where id=i;
      delete from parada10.sessoes where usuario_id=i and i<>u.id;
    end if;
    return parada10.a_equipe();
  end if;
  if trim(coalesce(p->>'nome',''))='' or length(lg)<3 then raise exception 'Informe o nome e um usuário com 3 letras ou mais.'; end if;
  if p->>'papel' not in ('admin','operador') then raise exception 'Escolha o tipo de acesso.'; end if;
  begin insert into parada10.usuarios(nome,login,senha_hash,papel) values (left(trim(p->>'nome'),60),lg,parada10.senha_ok(p->>'papel',s),p->>'papel');
  exception when unique_violation then raise exception 'Já existe alguém com o usuário %.', lg; end;
  return parada10.a_equipe();
end $$;

create or replace function parada10.a_convite(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
begin
  if p->>'tipo'='gerar' then
    insert into parada10.convites(teste,codigo,expira_em) values (t,encode(extensions.gen_random_bytes(12),'hex'),now()+interval '7 days')
      on conflict (teste) do update set codigo=excluded.codigo,expira_em=excluded.expira_em;
    perform parada10.anotar(u.id,'link de convite gerado','',t);
  elsif p->>'tipo'='cancelar' then update parada10.convites set expira_em=now() where teste=t;
  end if;
  return coalesce((select jsonb_build_object('codigo',codigo,'expira_em',expira_em) from parada10.convites where teste=t and expira_em>now()),'{}'::jsonb);
end $$;

create or replace function parada10.a_cadastrar(p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare c parada10.convites; lg text := lower(regexp_replace(coalesce(p->>'login',''),'[^A-Za-z0-9._@+-]','','g')); nm text := left(trim(coalesce(p->>'nome','')),60);
begin
  select * into c from parada10.convites where codigo=coalesce(p->>'codigo','') and expira_em>now();
  if c.codigo is null then return jsonb_build_object('erro','Este convite não vale mais. Peça um novo ao administrador.'); end if;
  if (select count(*) from parada10.usuarios where pendente and teste=c.teste)>=20 then return jsonb_build_object('erro','Há muitos cadastros esperando liberação. Fale com o administrador.'); end if;
  if nm='' or length(lg)<3 then raise exception 'Informe o nome e um usuário com 3 letras ou mais.'; end if;
  begin insert into parada10.usuarios(nome,login,senha_hash,papel,ativo,pendente,teste) values (nm,lg,parada10.senha_ok('operador',coalesce(p->>'senha','')),'operador',false,true,c.teste);
  exception when unique_violation then raise exception 'O usuário % já existe. Escolha outro.', lg; end;
  return jsonb_build_object('nome',nm,'login',lg);
end $$;

create or replace function parada10.a_ajustes(u parada10.usuarios, p jsonb) returns void language plpgsql set search_path='' as $$
declare x jsonb; ct text;
begin
  if p ? 'tarifas' then
    for x in select * from jsonb_array_elements(p->'tarifas') loop
      update parada10.tarifas set hora1=parada10.num(x,'hora1'),hora_extra=parada10.num(x,'hora_extra'),fixo=parada10.num(x,'fixo'),diaria=parada10.num(x,'diaria'),pernoite=parada10.num(x,'pernoite'),mensal=parada10.num(x,'mensal') where categoria=x->>'categoria';
    end loop;
    update parada10.config set tolerancia=coalesce(nullif(p->>'tolerancia','')::int,0) where id=1;
    perform parada10.anotar(u.id,'tabela de preços alterada','',false);
  end if;
  if p ? 'servico' then x := p->'servico';
    if x->>'excluir'='true' then update parada10.servicos set ativo=false where id=(x->>'id')::bigint;
    else
      if trim(coalesce(x->>'nome',''))='' then raise exception 'Informe o nome do serviço.'; end if;
      if nullif(x->>'id','') is null then insert into parada10.servicos(nome,preco) values (left(trim(x->>'nome'),50),parada10.num(x,'preco'));
      else update parada10.servicos set nome=left(trim(x->>'nome'),50),preco=parada10.num(x,'preco') where id=(x->>'id')::bigint; end if;
    end if;
  end if;
  if p ? 'config' then x := p->'config';
    if coalesce((x->>'vagas')::int,0) not between 1 and 500 then raise exception 'Informe de 1 a 500 vagas.'; end if;
    update parada10.config set endereco=left(trim(coalesce(x->>'endereco','')),160),telefone=left(trim(coalesce(x->>'telefone','')),30),pix=left(trim(coalesce(x->>'pix','')),100),
      vagas=(x->>'vagas')::int,desconto_operador=coalesce((x->>'desconto_operador')::boolean,false),msg_entrada=left(trim(coalesce(x->>'msg_entrada','')),400),msg_saida=left(trim(coalesce(x->>'msg_saida','')),400) where id=1;
  end if;
end $$;

create or replace function parada10.a_limpar_teste() returns void language sql set search_path='' as $$
  delete from parada10.lancamentos where teste; delete from parada10.movimentos where teste; delete from parada10.caixas where teste;
  delete from parada10.mensalistas where teste; delete from parada10.registro where teste; delete from parada10.usuarios where teste $$;

-- ───────── Porta da equipe ─────────
create or replace function parada10.nova_sessao(uid bigint) returns text language plpgsql set search_path='' as $$
declare tk text := encode(extensions.gen_random_bytes(32),'hex');
begin
  delete from parada10.sessoes where expira_em<now();
  insert into parada10.sessoes(token_hash,usuario_id,expira_em) values (parada10.sha(tk),uid,now()+interval '30 days');
  return tk;
end $$;

create or replace function public.p10_api(acao text, token text default null, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u parada10.usuarios; t boolean; lg text; c parada10.config;
begin
  if length(p::text)>20000 then raise exception 'Pedido grande demais.'; end if;
  if acao='entrar' then
    lg := lower(trim(coalesce(p->>'login','')));
    select * into u from parada10.usuarios where login=lg for update;
    if u.bloqueado_ate>now() then return jsonb_build_object('erro','Muitas tentativas. Aguarde alguns minutos.'); end if;
    if u.pendente and extensions.crypt(coalesce(p->>'senha',''),u.senha_hash)=u.senha_hash then return jsonb_build_object('erro','Seu cadastro está esperando a liberação do administrador.'); end if;
    if u.id is null or not u.ativo or extensions.crypt(coalesce(p->>'senha',''),u.senha_hash)<>u.senha_hash then
      if u.id is not null then
        update parada10.usuarios set tentativas=tentativas+1, bloqueado_ate=case when (tentativas+1)%5=0 then now()+interval '5 minutes'*least(12,(tentativas+1)/5) end where id=u.id;
      end if;
      return jsonb_build_object('erro','Usuário ou senha incorretos.');
    end if;
    update parada10.usuarios set tentativas=0,bloqueado_ate=null where id=u.id;
    return jsonb_build_object('token',parada10.nova_sessao(u.id));
  elsif acao='cadastrar' then return parada10.a_cadastrar(p);
  elsif acao='ativar' then
    select * into c from parada10.config for update;
    if c.ativacao_hash is null or c.ativacao_hash<>parada10.sha(coalesce(p->>'codigo','')) then return jsonb_build_object('erro','Este link de ativação já foi usado ou não vale mais.'); end if;
    lg := lower(regexp_replace(coalesce(p->>'login',''),'[^A-Za-z0-9._@+-]','','g'));
    if length(lg)<3 or trim(coalesce(p->>'nome',''))='' then raise exception 'Informe o nome e um usuário com 3 letras ou mais.'; end if;
    insert into parada10.usuarios(nome,login,senha_hash,papel) values (left(trim(p->>'nome'),60),lg,parada10.senha_ok('admin',p->>'senha'),'admin')
      on conflict (login) do update set nome=excluded.nome,senha_hash=excluded.senha_hash,papel='admin',ativo=true,tentativas=0,bloqueado_ate=null returning * into u;
    delete from parada10.sessoes where usuario_id=u.id;
    update parada10.config set ativacao_hash=null where id=1;
    return jsonb_build_object('token',parada10.nova_sessao(u.id));
  end if;

  select x.* into u from parada10.sessoes s join parada10.usuarios x on x.id=s.usuario_id where s.token_hash=parada10.sha(coalesce(token,'')) and s.expira_em>now() and x.ativo;
  if u.id is null then return jsonb_build_object('sessao','expirada'); end if;
  t := u.teste or (u.papel='admin' and coalesce(p->>'_teste','')='true');

  case acao
    when 'estado' then return parada10.a_estado(u,t);
    when 'sair' then delete from parada10.sessoes where token_hash=parada10.sha(token); return '{}';
    when 'trocar_senha' then
      if extensions.crypt(coalesce(p->>'atual',''),u.senha_hash)<>u.senha_hash then raise exception 'A senha atual não confere.'; end if;
      update parada10.usuarios set senha_hash=parada10.senha_ok(u.papel,p->>'nova') where id=u.id; return '{}';
    when 'buscar_placa' then return parada10.a_buscar_placa(t,p);
    when 'entrada' then return parada10.a_entrada(u,t,p);
    when 'simular' then return parada10.a_simular(t,p);
    when 'editar' then return parada10.a_editar(u,t,p);
    when 'servico' then return parada10.a_servico(u,t,p);
    when 'saida' then return parada10.a_saida(u,t,p);
    when 'historico' then return parada10.a_historico(t,p);
    when 'caixa' then return parada10.a_caixa(u,t,p);
    when 'mensalistas' then return parada10.a_mensalistas(t);
    when 'mensalidade' then return parada10.a_mensalidade(u,t,p);
    else null;
  end case;
  if u.papel<>'admin' then raise exception 'Só o administrador pode fazer isso.'; end if;
  case acao
    when 'corrigir' then return parada10.a_corrigir(u,t,p);
    when 'mensalista_salvar' then return parada10.a_mensalista_salvar(u,t,p);
    when 'painel' then return parada10.a_painel(t,p);
    when 'convite' then return parada10.a_convite(u,t,p);
    when 'equipe' then return parada10.a_equipe();
    when 'equipe_salvar' then return parada10.a_equipe_salvar(u,p);
    when 'ajustes' then perform parada10.a_ajustes(u,p); return parada10.a_estado(u,t);
    when 'limpar_teste' then perform parada10.a_limpar_teste(); return '{}';
    else raise exception 'Ação desconhecida.';
  end case;
end $$;

-- ───────── Porta do cliente (ticket) ─────────
create or replace function public.p10_ticket(codigo text, avisar boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m parada10.movimentos; c parada10.config; cod text := codigo;
begin
  select * into m from parada10.movimentos x where x.codigo=cod;
  if m.id is null or m.status='cancelado' or m.saida<now()-interval '30 days' then return jsonb_build_object('erro','Ticket não encontrado.'); end if;
  if avisar and m.status='aberto' then update parada10.movimentos set chamado_em=now() where id=m.id returning * into m; end if;
  select * into c from parada10.config;
  return jsonb_build_object('agora',now(),'nome',c.nome,'endereco',c.endereco,'telefone',c.telefone,'pix',c.pix,'tolerancia',c.tolerancia,
    'tarifa',coalesce((select jsonb_strip_nulls(to_jsonb(x)-'categoria'-'ordem'-'mensal') from parada10.tarifas x where x.categoria=m.categoria),'{}'::jsonb)||m.tarifa,
    'mov',parada10.mov_json(m)-'id'-'codigo'-'whatsapp'-'obs'-'motivo'-'op_entrada'-'op_saida'-'mensalista_id');
end $$;

revoke all on all functions in schema parada10 from public;
revoke all on function public.p10_api(text,text,jsonb) from public;
revoke all on function public.p10_ticket(text,boolean) from public;
grant execute on function public.p10_api(text,text,jsonb) to anon, authenticated;
grant execute on function public.p10_ticket(text,boolean) to anon, authenticated;
