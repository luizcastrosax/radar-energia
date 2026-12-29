-- Parada 10 · versão 2 (rodar depois de parada10.sql). Só acrescenta; pode rodar de novo.
alter table parada10.usuarios add column if not exists dono boolean not null default false;
alter table parada10.config add column if not exists ops jsonb not null default '{}', add column if not exists modelo text not null default 'm3',
  add column if not exists n_horas int not null default 1, add column if not exists tol_cada boolean not null default true,
  add column if not exists faixas jsonb not null default '[]', add column if not exists logo text not null default '';
alter table parada10.tarifas add column if not exists proxima numeric(10,2), add column if not exists meia numeric(10,2), add column if not exists dia_extra numeric(10,2),
  add column if not exists frac1 numeric(10,2), add column if not exists frac2 numeric(10,2), add column if not exists frac numeric(10,2);
alter table parada10.servicos add column if not exists descricao text not null default '', add column if not exists posicao int not null default 99,
  add column if not exists p_carro numeric(10,2), add column if not exists p_moto numeric(10,2), add column if not exists p_grande numeric(10,2);
create table if not exists parada10.convenios (
  id bigint generated always as identity primary key, nome text not null, contato text not null default '', telefone text not null default '', vence date,
  valor_fixo numeric(10,2) check (valor_fixo >= 0), pct numeric(5,2) not null default 0 check (pct between 0 and 100),
  cobrar_cliente boolean not null default true, ativo boolean not null default true, teste boolean not null default false
);
create table if not exists parada10.produtos (
  id bigint generated always as identity primary key, nome text not null, descricao text not null default '', codigo text not null default '',
  valor numeric(10,2) not null check (valor >= 0), custo numeric(10,2) not null default 0 check (custo >= 0), estoque int not null default 0 check (estoque >= 0),
  ativo boolean not null default true, teste boolean not null default false
);
alter table parada10.movimentos add column if not exists cor text not null default '', add column if not exists nome text not null default '', add column if not exists doc text not null default '',
  add column if not exists convenio_id bigint references parada10.convenios on delete set null, add column if not exists valor_convenio numeric(10,2) not null default 0, add column if not exists convenio_pago boolean not null default false,
  add column if not exists prisma int, add column if not exists avarias jsonb not null default '{}', add column if not exists pago boolean not null default true,
  add column if not exists caixa_id bigint references parada10.caixas on delete set null, add column if not exists recebido numeric(10,2), add column if not exists produtos_total numeric(10,2) not null default 0;
-- Avisos de vencimento: quando e para qual vencimento o cliente já foi avisado.
alter table parada10.mensalistas add column if not exists avisado_em timestamptz, add column if not exists avisado_venc date, add column if not exists avisado_tipo text;
alter table parada10.convenios add column if not exists avisado_em timestamptz, add column if not exists avisado_venc date, add column if not exists avisado_tipo text, add column if not exists dia int;
-- Promoção por acessos: cada entrada guarda o seu número no ciclo e se ganhou a gratuidade.
alter table parada10.movimentos add column if not exists acesso_n int, add column if not exists promo_gratis boolean not null default false;
create index if not exists mov_placa_acessos on parada10.movimentos(placa, teste);
-- Clientes trazidos do aplicativo antigo: dados para preencher a entrada e acessos já feitos.
create table if not exists parada10.clientes (
  placa text primary key, modelo text not null default '', cor text not null default '', nome text not null default '', whatsapp text not null default '',
  categoria text not null default 'carro' references parada10.tarifas, acessos int not null default 0 check (acessos>=0), criado_em timestamptz not null default now());
alter table parada10.clientes add column if not exists editado_em timestamptz;
alter table parada10.clientes enable row level security;
create unique index if not exists prisma_em_uso on parada10.movimentos(prisma, teste) where status='aberto' and prisma is not null;
create index if not exists mov_caixa on parada10.movimentos(caixa_id);
create index if not exists mov_saida on parada10.movimentos(saida desc);
create table if not exists parada10.mov_produtos (
  id bigint generated always as identity primary key, movimento_id bigint not null references parada10.movimentos on delete cascade,
  produto_id bigint references parada10.produtos on delete set null, nome text not null, qtd int not null check (qtd > 0), preco numeric(10,2) not null, custo numeric(10,2) not null default 0
);
create index if not exists movprod_mov on parada10.mov_produtos(movimento_id);
create table if not exists parada10.vendas (
  id bigint generated always as identity primary key, caixa_id bigint not null references parada10.caixas on delete cascade, usuario_id bigint not null references parada10.usuarios,
  cliente text not null default '', itens jsonb not null, desconto numeric(10,2) not null default 0, total numeric(10,2) not null, custo numeric(10,2) not null default 0,
  forma text not null, recebido numeric(10,2), cancelada boolean not null default false, teste boolean not null default false, criado_em timestamptz not null default now()
);
create index if not exists vendas_caixa on parada10.vendas(caixa_id);
create table if not exists parada10.fotos (
  id bigint generated always as identity primary key, movimento_id bigint not null references parada10.movimentos on delete cascade,
  tipo text not null check (tipo in ('carro','avaria')), dado text not null, criado_em timestamptz not null default now()
);
create index if not exists fotos_mov on parada10.fotos(movimento_id);
-- tipo = efeito no caixa; origem = de onde veio (estadia, venda, mensalidade, convenio, despesa, retirada, reforco)
alter table parada10.lancamentos add column if not exists origem text not null default 'estadia', add column if not exists cancelado boolean not null default false;
alter table parada10.caixas add column if not exists fechado_por bigint references parada10.usuarios;
create unique index if not exists caixa_unico_geral on parada10.caixas(teste) where fechado_em is null;
alter table parada10.mensalistas add column if not exists doc text not null default '', add column if not exists endereco text not null default '', add column if not exists email text not null default '',
  add column if not exists periodo text not null default 'mensal' check (periodo in ('mensal','quinzenal','semanal')), add column if not exists modelo text not null default '', add column if not exists cor text not null default '', add column if not exists vence date;
do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname='parada10' and not rowsecurity loop execute format('alter table parada10.%I enable row level security', r.tablename); end loop; end $$;

-- ───────── Configurações: o padrão é o do app atual do Luiz ─────────
create or replace function parada10.ops() returns jsonb language sql stable set search_path='' as $$
  select '{"caixa_ativo":true,"caixa_so_admin":false,"abre_auto":true,"fecha_auto":true,"fecha_hora":"18:00","foto_carro":false,"cartao_qr":false,"receber_depois":false,"zap_ativo":true,"zap_auto":true,"zap_link":false,"promo_ativa":true,"promo_acessos":15,"aviso_ativo":true,"aviso_dias":5,"zap_business":false,"avarias":false,"avarias_completo":true,"foto_avarias":false,"obs_ativo":true,"func_edita_obs":true,"obs_no_patio":true,"ocr_placa":true,"valor_menor":false,"func_valor_menor":false,"historico_placa":true,"nao_informar_recebido":false,"alterar_cobranca":false,"modelo_cor":true,"exibir_cliente":true,"exibir_func_entrada":true,"func_altera_forma":false,"func_ve_caixa":true,"func_relatorios":false,"func_oculta_saidas":false,"func_historico":false,"bloqueia_hist_diario":true,"func_cancela":false,"func_cad_mensalista":false,"permanecer_cadastro":false,"imprimir_entrada":false,"imprimir_saida":false,"pix_tipo":"cpf","pix_copia":"","pix_no_ticket":false,"prismas_ativo":false,"prismas":0,"admin_exclui":true,"exclui_so_dono":true,"imp_foto":false,"imp_2via":true,"imp_endereco":true,"imp_num_ticket":true,"imp_num_comp":false,"imp_nome":true,"imp_cobranca":false,"sem_qr":true,"sem_tolerancia":true,"fonte_modelo":true,"imp_avarias":false,"imp_doc":true,"tel_ativo":true,"tel_zap":true,"cnpj":"","cnpj_ativo":false,"boas_vindas":""}'::jsonb || (select c.ops from parada10.config c) $$;
create or replace function parada10.op(k text) returns boolean language sql stable set search_path='' as $$ select coalesce((parada10.ops()->>k)::boolean,false) $$;
create or replace function parada10.pode(u parada10.usuarios, k text) returns boolean language sql stable set search_path='' as $$ select u.papel='admin' or parada10.op(k) $$;
create or replace function parada10.txt(p jsonb, k text, n int) returns text language sql immutable set search_path='' as $$ select left(trim(coalesce(p->>k,'')),n) $$;

-- ───────── Cobrança ─────────
create or replace function parada10.regra(cat text) returns jsonb language sql stable set search_path='' as $$
  select jsonb_strip_nulls(to_jsonb(t)-'categoria'-'ordem'-'mensal')||jsonb_build_object('modelo',c.modelo,'n',c.n_horas,'tol',c.tolerancia,'tol_cada',c.tol_cada)
    ||case when c.modelo='faixas' then jsonb_build_object('faixas',coalesce((select jsonb_agg(jsonb_build_object('ate',(f->>'ate')::int,'valor',(f->>cat)::numeric) order by (f->>'ate')::int) from jsonb_array_elements(c.faixas) f where f->>cat is not null),'[]'::jsonb)) else '{}'::jsonb end
  from parada10.tarifas t, parada10.config c where t.categoria=cat $$;

-- m1 n horas + hora · m2 n + próxima + adicional · m3 = m2 com diária de teto · m4 n + cada 30 min · m5 n + 30 + 30 + cada 30
-- m6 meia diária · m7 meia + hora (teto meia) · m8 diária · m9 diária + hora (teto diária) · m10 entrada · m11 entrada + dias · m12 = m11 + hora · gratis · faixas
create or replace function parada10.tabela(r jsonb, minutos int) returns numeric language plpgsql immutable set search_path='' as $$
declare md text := coalesce(r->>'modelo','m3'); n int := greatest(1,coalesce((r->>'n')::int,1)); tol int := coalesce((r->>'tol')::int,0); t2 int;
  h1 numeric := (r->>'hora1')::numeric; px numeric := (r->>'proxima')::numeric; ad numeric := (r->>'hora_extra')::numeric; me numeric := (r->>'meia')::numeric; d numeric := (r->>'diaria')::numeric;
  fx numeric := (r->>'fixo')::numeric; dx numeric := (r->>'dia_extra')::numeric; f numeric := (r->>'frac')::numeric; dias int := 0; m int := minutos; ex int; v numeric; x jsonb; ult jsonb; b int; teto numeric;
begin
  if md='gratis' then return 0; end if;
  t2 := case when coalesce((r->>'tol_cada')::boolean,true) then tol else 0 end;
  if md in ('m1','m2','m3','m4','m5') and h1 is null then return null; end if;
  if tol>0 and minutos<=tol and md in ('m1','m2','m3','m4','m5','faixas') then return 0; end if;
  if md in ('m3','m4','m5','faixas') and d is not null then
    dias := minutos/1440; m := minutos%1440; teto := d;
    if dias>0 and m<=t2 then return dias*d; end if;
  end if;
  ex := greatest(0,ceil((m-n*60-t2)/60.0));
  if md='m1' then v := h1+ex*coalesce(ad,h1);
  elsif md in ('m2','m3') then v := h1+case when ex>0 then coalesce(px,ad,h1)+(ex-1)*coalesce(ad,px,h1) else 0 end;
  elsif md in ('m4','m5') then
    ex := greatest(0,ceil((m-n*60-t2)/30.0)); if f is null then return null; end if;
    v := h1+case when md='m4' then ex*f else least(ex,1)*coalesce((r->>'frac1')::numeric,f)+least(greatest(ex-1,0),1)*coalesce((r->>'frac2')::numeric,f)+greatest(ex-2,0)*f end;
  elsif md in ('m6','m7','m8','m9') then
    b := case when md in ('m6','m7') then 720 else 1440 end; if b=720 then d := me; end if;
    if md in ('m6','m8') or minutos<=b+t2 then return d*greatest(1,ceil((minutos-t2)/b::numeric)); end if;
    return (minutos/b)*d+least(d,greatest(0,ceil((minutos%b-t2)/60.0))*ad);
  elsif md='m10' then return fx;
  elsif md='m11' then return fx+dx*(greatest(1,ceil((minutos-t2)/1440.0))-1);
  elsif md='m12' then return fx+case when minutos>=1440 then dx*(minutos/1440)+greatest(0,ceil((minutos%1440-t2)/60.0))*ad else 0 end;
  elsif md='faixas' then
    for x in select * from jsonb_array_elements(coalesce(r->'faixas','[]')) loop ult := x; if m<=(x->>'ate')::int+t2 then v := (x->>'valor')::numeric; exit; end if; end loop;
    if ult is null then return null; end if;
    if v is null then v := (ult->>'valor')::numeric+ceil((m-(ult->>'ate')::int-t2)/60.0)*coalesce(ad,0); end if;
  else return null; end if;
  return dias*coalesce(teto,0)+case when teto is null then v else least(teto,v) end;
end $$;

create or replace function parada10.calcular(m parada10.movimentos, ate timestamptz, modo text) returns numeric language plpgsql stable set search_path='' as $$
declare g jsonb; c parada10.convenios; v numeric; mi int := greatest(0,floor(extract(epoch from (ate-m.entrada))/60))::int; tol int;
begin
  if modo='mensalista' or m.promo_gratis then return 0; end if;
  if m.convenio_id is not null then select * into c from parada10.convenios where id=m.convenio_id; if c.valor_fixo is not null then return c.valor_fixo; end if; end if;
  g := parada10.regra(m.categoria);
  if modo='hora' then v := coalesce(parada10.tabela(m.tarifa,mi),parada10.tabela(g,mi));
  else
    v := coalesce((m.tarifa->>modo)::numeric,(g->>modo)::numeric); tol := case when coalesce((g->>'tol_cada')::boolean,true) then (g->>'tol')::int else 0 end;
    if modo in ('diaria','pernoite') then v := v*greatest(1,ceil((mi-tol)/1440.0)); end if;
  end if;
  return round(v*(1-coalesce(c.pct,0)/100),2);
end $$;

create or replace function parada10.extras(i bigint) returns numeric language sql stable set search_path='' as $$
  select coalesce((select sum(preco) from parada10.mov_servicos where movimento_id=i),0)+coalesce((select sum(preco*qtd) from parada10.mov_produtos where movimento_id=i),0) $$;

create or replace function parada10.mov_json(m parada10.movimentos) returns jsonb language sql stable set search_path='' as $$
  select (to_jsonb(m)-'tarifa'-'teste'-'servicos_total'-'produtos_total'-'caixa_id'-'convenio_pago')||jsonb_build_object(
    'estadia',case when m.status<>'aberto' then m.estadia when cv.cobrar_cliente is false then 0 else z.v end,
    'valor_convenio',case when m.status<>'aberto' then m.valor_convenio when cv.cobrar_cliente is false then z.v else 0 end,'convenio',cv.nome,
    'op_entrada',(select nome from parada10.usuarios where id=m.op_entrada),'op_saida',(select nome from parada10.usuarios where id=m.op_saida),
    'servicos',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'nome',s.nome,'preco',s.preco) order by s.id) from parada10.mov_servicos s where s.movimento_id=m.id),'[]'::jsonb),
    'produtos',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'nome',s.nome,'qtd',s.qtd,'preco',s.preco) order by s.id) from parada10.mov_produtos s where s.movimento_id=m.id),'[]'::jsonb),
    'fotos',(select count(*) from parada10.fotos f where f.movimento_id=m.id))
  from (select 1) q left join parada10.convenios cv on cv.id=m.convenio_id left join lateral (select case when m.status='aberto' then parada10.calcular(m,now(),m.modalidade) end v) z on true $$;

-- ───────── Caixa único do estacionamento ─────────
create or replace function parada10.caixa_json(c parada10.caixas) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('id',c.id,'usuario',(select nome from parada10.usuarios where id=c.usuario_id),'fechado_por',(select nome from parada10.usuarios where id=c.fechado_por),'aberto_em',c.aberto_em,'fundo',c.fundo,'fechado_em',c.fechado_em,'contado',c.contado,'obs',c.obs,
    'esperado',coalesce(c.esperado,c.fundo+coalesce((select sum(valor) from parada10.lancamentos where caixa_id=c.id and forma='dinheiro'),0)),
    'recebido',coalesce((select jsonb_object_agg(forma,v) from (select forma,sum(valor) v from parada10.lancamentos where caixa_id=c.id and tipo in ('saida','mensalidade','estorno') group by forma) x),'{}'::jsonb),
    'despesas',coalesce((select -sum(valor) from parada10.lancamentos where caixa_id=c.id and origem='despesa'),0),
    'saidas',(select count(*) from parada10.movimentos where caixa_id=c.id and status='fechado'),
    'lancamentos',coalesce((select jsonb_agg(jsonb_build_object('tipo',l.tipo,'origem',l.origem,'forma',l.forma,'valor',l.valor,'descricao',l.descricao,'criado_em',l.criado_em,'usuario',u.nome) order by l.id desc) from parada10.lancamentos l join parada10.usuarios u on u.id=l.usuario_id where l.caixa_id=c.id),'[]'::jsonb)) $$;

create or replace function parada10.caixa_aberto(u bigint, t boolean) returns bigint language plpgsql set search_path='' as $$
declare i bigint;
begin
  select id into i from parada10.caixas where teste=t and fechado_em is null for update;
  if i is null and not parada10.op('caixa_ativo') then insert into parada10.caixas(usuario_id,teste) values (u,t) returning id into i; end if;
  if i is null then raise exception 'Abra o caixa antes de receber.'; end if;
  return i;
end $$;

create or replace function parada10.lancar(u bigint, t boolean, tp text, org text, fm text, v numeric, ds text, mv bigint) returns bigint language plpgsql set search_path='' as $$
declare cx bigint := parada10.caixa_aberto(u,t);
begin
  insert into parada10.lancamentos(caixa_id,tipo,origem,forma,valor,descricao,movimento_id,usuario_id,teste) values (cx,tp,org,parada10.forma(fm),v,left(ds,200),mv,u,t);
  return cx;
end $$;

create or replace function parada10.a_caixa(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare c parada10.caixas; v numeric := parada10.num(p,'valor'); tp text := p->>'tipo'; ds text := parada10.txt(p,'descricao',200); esp numeric;
begin
  if tp in ('abrir','fechar') and u.papel<>'admin' and parada10.op('caixa_so_admin') then raise exception 'Só o administrador abre e fecha o caixa.'; end if;
  if tp='abrir' then
    select contado into esp from parada10.caixas where teste=t and fechado_em is not null order by fechado_em desc limit 1;
    begin insert into parada10.caixas(usuario_id,fundo,teste) values (u.id,coalesce(v,0),t) returning * into c;
    exception when unique_violation then raise exception 'O caixa já está aberto.'; end;
    if esp<>c.fundo then perform parada10.anotar(u.id,'caixa aberto com valor diferente','Fechou com R$ '||replace(esp::text,'.',',')||' e abriu com R$ '||replace(c.fundo::text,'.',','),t); end if;
    return parada10.caixa_json(c);
  end if;
  select * into c from parada10.caixas where id=parada10.caixa_aberto(u.id,t);
  select c.fundo+coalesce(sum(valor),0) into esp from parada10.lancamentos where caixa_id=c.id and forma='dinheiro';
  if tp in ('sangria','suprimento','despesa') then
    if coalesce(v,0)<=0 then raise exception 'Informe o valor.'; end if;
    if ds='' then raise exception 'Escreva a descrição.'; end if;
    if tp<>'suprimento' and v>esp then raise exception 'Só há R$ % em dinheiro no caixa.',replace(esp::text,'.',','); end if;
    perform parada10.lancar(u.id,t,case tp when 'despesa' then 'sangria' else tp end,case tp when 'despesa' then 'despesa' when 'sangria' then 'retirada' else 'reforco' end,'dinheiro',case tp when 'suprimento' then v else -v end,ds,null);
  elsif tp='fechar' then
    if v is null then raise exception 'Informe quanto dinheiro há na gaveta.'; end if;
    update parada10.caixas set fechado_em=now(),fechado_por=u.id,contado=v,esperado=esp,obs=ds where id=c.id returning * into c;
  else raise exception 'Operação de caixa inválida.'; end if;
  return parada10.caixa_json(c);
end $$;

-- ───────── Mensalistas: uma data de vencimento que anda a cada pagamento ─────────
create or replace function parada10.proximo(v date, per text, d int) returns date language sql immutable set search_path='' as $$
  select case per when 'semanal' then v+7 when 'quinzenal' then v+15 else (select least(x+(d-1),(x+interval '1 month - 1 day')::date) from (select (date_trunc('month',v)+interval '1 month')::date x) q) end $$;
create or replace function parada10.atrasos(k parada10.mensalistas) returns int language plpgsql stable set search_path='' as $$
declare n int := 0; v date := k.vence; h date := parada10.hoje();
begin while v<h and n<200 loop n := n+1; v := parada10.proximo(v,k.periodo,k.dia); end loop; return n; end $$;
create or replace function parada10.a_mensalistas(t boolean) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(to_jsonb(k)||jsonb_build_object('atrasos',parada10.atrasos(k),'dias',k.vence-parada10.hoje(),
    'pagamentos',(select coalesce(jsonb_agg(to_jsonb(x)-'mensalista_id' order by x.id desc),'[]'::jsonb) from (select * from parada10.mensalidades where mensalista_id=k.id order by id desc limit 6) x)) order by k.nome),'[]'::jsonb)
  from parada10.mensalistas k where k.teste=t and k.ativo $$;
create or replace function parada10.resumo_mensal(t boolean) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('quantidade',count(*),'atraso',count(*) filter (where a>0),'proximos',count(*) filter (where a=0 and vence-parada10.hoje()<=(parada10.ops()->>'aviso_dias')::int),'a_receber',coalesce(sum(a*valor),0),
    'recebido30',(select coalesce(sum(valor),0) from parada10.lancamentos where tipo='mensalidade' and teste=t and criado_em>now()-interval '30 days'),
    'total_mes',coalesce(sum(valor*case periodo when 'semanal' then 4 when 'quinzenal' then 2 else 1 end),0))
  from (select k.*,parada10.atrasos(k) a from parada10.mensalistas k where k.ativo and k.teste=t) q $$;

create or replace function parada10.a_mensalista_salvar(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare pls text[]; i bigint := nullif(p->>'id','')::bigint; v numeric := parada10.num(p,'valor'); vc date := nullif(p->>'vence','')::date; vg int := nullif(p->>'vaga','')::int; q text; nm text := parada10.txt(p,'nome',80);
begin
  if not parada10.pode(u,'func_cad_mensalista') then raise exception 'Só o administrador pode fazer isso.'; end if;
  if p->>'desativar'='true' then
    if u.papel<>'admin' then raise exception 'Só o administrador pode fazer isso.'; end if;
    update parada10.mensalistas set ativo=false where id=i and teste=t returning nome into nm; perform parada10.anotar(u.id,'mensalista encerrado',nm,t); return parada10.a_mensalistas(t);
  end if;
  select array_agg(distinct parada10.placa(x)) into pls from unnest(array[p->>'placa',p->>'placa2']) x where length(parada10.placa(x))>=5;
  if nm='' then raise exception 'Informe o nome.'; end if;
  if pls is null then raise exception 'Informe a placa.'; end if;
  if coalesce(v,0)<=0 then raise exception 'Informe o valor.'; end if;
  if vc is null then raise exception 'Informe a data de vencimento.'; end if;
  if vg is not null and vg not between 1 and (select vagas from parada10.config) then raise exception 'A vaga % não existe.',vg; end if;
  select k.nome into q from parada10.mensalistas k where k.ativo and k.teste=t and k.id is distinct from i and (k.placas && pls or k.vaga=vg) limit 1;
  if q is not null then raise exception 'Placa ou vaga já está com o mensalista %.',q; end if;
  if i is null then insert into parada10.mensalistas(nome,placas,valor,dia,inicio,teste) values (nm,pls,v,extract(day from vc),parada10.hoje(),t) returning id into i; end if;
  update parada10.mensalistas k set nome=nm,placas=pls,valor=v,vence=vc,dia=case when k.vence is not distinct from vc then k.dia else extract(day from vc)::int end,vaga=vg,whatsapp=parada10.fone(p->>'whatsapp'),doc=parada10.txt(p,'doc',20),endereco=parada10.txt(p,'endereco',160),email=parada10.txt(p,'email',100),
    periodo=coalesce(nullif(p->>'periodo',''),'mensal'),categoria=coalesce(nullif(p->>'categoria',''),'carro'),modelo=parada10.txt(p,'modelo',60),cor=parada10.txt(p,'cor',20) where k.id=i and k.teste=t;
  return parada10.a_mensalistas(t);
end $$;

create or replace function parada10.a_mensalidade(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare k parada10.mensalistas;
begin
  select * into k from parada10.mensalistas where id=(p->>'id')::bigint and teste=t and ativo for update;
  if k.id is null then raise exception 'Mensalista não encontrado.'; end if;
  if p ? 'vence' and (p->>'vence')::date<>k.vence then raise exception 'Este vencimento já foi pago. Atualize a tela.'; end if;
  perform parada10.lancar(u.id,t,'mensalidade','mensalidade',p->>'forma',k.valor,k.nome||' · venc. '||to_char(k.vence,'DD/MM/YYYY'),null);
  insert into parada10.mensalidades(mensalista_id,competencia,valor,forma) values (k.id,k.vence,k.valor,p->>'forma') on conflict do nothing;
  update parada10.mensalistas set vence=parada10.proximo(k.vence,k.periodo,k.dia) where id=k.id;
  return parada10.a_mensalistas(t);
end $$;

create or replace function parada10.avisos(u parada10.usuarios, t boolean) returns jsonb language sql stable set search_path='' as $$
  with h as (select parada10.hoje() d,(parada10.ops()->>'aviso_dias')::int lim),
  l as (
    select 'mensalista' de,k.id,k.nome,'' contato,k.whatsapp fone,k.vence,parada10.atrasos(k) atrasos,k.valor,k.valor*greatest(1,parada10.atrasos(k)) total,k.placas,0 usos,k.avisado_em,k.avisado_venc,k.avisado_tipo
    from parada10.mensalistas k where k.ativo and k.teste=t and parada10.pode(u,'func_ve_caixa')
    union all
    select 'convenio',c.id,c.nome,c.contato,c.telefone,c.vence,0,x.v,x.v,'{}'::text[],x.n::int,c.avisado_em,c.avisado_venc,c.avisado_tipo
    from parada10.convenios c cross join lateral (select coalesce(sum(m.valor_convenio),0) v,count(*) n from parada10.movimentos m where m.convenio_id=c.id and m.status='fechado' and not m.convenio_pago and m.valor_convenio>0) x
    where c.ativo and c.teste=t and u.papel='admin' and x.v>0),
  s as (select l.*,l.vence-h.d dias,case when l.vence<h.d then 'vencido' else 'proximo' end situacao from l,h where l.vence-h.d<=h.lim)
  select coalesce(jsonb_agg(to_jsonb(s)-'avisado_venc'-'avisado_tipo'||jsonb_build_object('avisado_em',case when s.avisado_venc=s.vence and s.avisado_tipo=s.situacao then s.avisado_em end,
    'pendente',s.fone<>'' and not coalesce(s.avisado_venc=s.vence and s.avisado_tipo=s.situacao and (s.situacao='proximo' or s.avisado_em>now()-interval '7 days'),false)) order by s.vence,s.nome),'[]'::jsonb) from s $$;
create or replace function parada10.a_avisos(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare a jsonb; i bigint := nullif(p->>'id','')::bigint;
begin
  if p->>'tipo'='marcar' then
    select x into a from jsonb_array_elements(parada10.avisos(u,t)) x where x->>'de'=p->>'de' and (x->>'id')::bigint=i;
    if a->>'de'='mensalista' then update parada10.mensalistas set avisado_em=now(),avisado_venc=vence,avisado_tipo=a->>'situacao' where id=i and teste=t;
    elsif a->>'de'='convenio' then update parada10.convenios set avisado_em=now(),avisado_venc=vence,avisado_tipo=a->>'situacao' where id=i and teste=t; end if;
  end if;
  return parada10.avisos(u,t);
end $$;

-- ───────── Leitura geral ─────────
create or replace function parada10.a_estado(u parada10.usuarios, t boolean) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('agora',now(),'hoje',parada10.hoje(),'usuario',jsonb_build_object('id',u.id,'nome',u.nome,'login',u.login,'papel',u.papel,'teste',u.teste,'dono',u.dono),
    'pendentes',case when u.papel='admin' then (select count(*) from parada10.usuarios x where x.pendente and x.teste=t) else 0 end,
    'config',(select (to_jsonb(c)-'ativacao_hash'-'id'-'logo'-'desconto_operador')||jsonb_build_object('ops',parada10.ops(),'logo_ver',case when c.logo='' then '' else md5(c.logo) end) from parada10.config c),
    'proximo_numero',(select case when is_called then last_value+1 else last_value end from parada10.numero_real),
    'tarifas',(select jsonb_agg(to_jsonb(x) order by x.ordem) from parada10.tarifas x),
    'servicos',(select coalesce(jsonb_agg(to_jsonb(s) order by s.posicao,s.id),'[]'::jsonb) from parada10.servicos s where s.ativo),
    'produtos',(select coalesce(jsonb_agg(to_jsonb(s)-case when u.papel='admin' then 'teste' else 'custo' end order by s.nome),'[]'::jsonb) from parada10.produtos s where s.ativo and s.teste=t),
    'convenios',(select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'nome',s.nome,'valor_fixo',s.valor_fixo,'pct',s.pct,'cobrar_cliente',s.cobrar_cliente) order by s.nome),'[]'::jsonb) from parada10.convenios s where s.ativo and s.teste=t),
    'patio',(select coalesce(jsonb_agg(parada10.mov_json(m) order by m.entrada),'[]'::jsonb) from parada10.movimentos m where m.status='aberto' and m.teste=t),
    'reservadas',(select coalesce(jsonb_agg(jsonb_build_object('vaga',k.vaga,'nome',k.nome)),'[]'::jsonb) from parada10.mensalistas k where k.ativo and k.vaga is not null and k.teste=t),
    'mens',case when parada10.pode(u,'func_ve_caixa') then parada10.resumo_mensal(t) end,'devedores',(select count(*) from parada10.movimentos where teste=t and not pago and status='fechado'),
    'avisos',case when parada10.op('aviso_ativo') then (select count(*) from jsonb_array_elements(parada10.avisos(u,t)) x where (x->>'pendente')::boolean) else 0 end,
    'ultimo_caixa',(select jsonb_build_object('fechado_em',c.fechado_em,'fechado_por',(select nome from parada10.usuarios where id=c.fechado_por),'contado',case when parada10.pode(u,'func_ve_caixa') then c.contado end) from parada10.caixas c where c.teste=t and c.fechado_em is not null order by c.fechado_em desc limit 1),
    'caixa',(select case when parada10.pode(u,'func_ve_caixa') then parada10.caixa_json(c) else jsonb_build_object('id',c.id,'aberto_em',c.aberto_em,'oculto',true,'saidas',parada10.caixa_json(c)->'saidas') end
       - case when u.papel<>'admin' and parada10.op('func_oculta_saidas') then 'saidas' else '-' end from parada10.caixas c where c.teste=t and c.fechado_em is null)) $$;

-- ───────── Entrada, extras, saída ─────────
create or replace function parada10.promo(pl text, t boolean, fora bigint) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('n',case when g.gratis then g.lim when g.ativa then g.pagos-g.usados*g.lim+1 else g.pagos+g.usados+1 end,'gratis',g.gratis)
  from (select x.*,x.ativa and x.pagos-x.usados*x.lim>=x.lim gratis from (
    select o.lim,parada10.op('promo_ativa') and o.lim>0 ativa,count(m.id) filter (where not m.promo_gratis)+coalesce((select c.acessos from parada10.clientes c where c.placa=pl and not t),0) pagos,count(m.id) filter (where m.promo_gratis) usados
    from (select (parada10.ops()->>'promo_acessos')::int lim) o left join parada10.movimentos m on m.placa=pl and m.teste=t and m.id<>fora and m.status<>'cancelado' and m.modalidade<>'mensalista' and m.convenio_id is null group by o.lim) x) g $$;
create or replace function parada10.conta_acesso() returns trigger language plpgsql set search_path='' as $$
declare j jsonb;
begin
  if new.status<>'aberto' then return new; end if;
  if new.modalidade='mensalista' or new.convenio_id is not null then new.acesso_n := null; new.promo_gratis := false; return new; end if;
  j := parada10.promo(new.placa,new.teste,new.id); new.acesso_n := (j->>'n')::int; new.promo_gratis := (j->>'gratis')::boolean; return new;
end $$;
drop trigger if exists conta_acesso on parada10.movimentos;
create trigger conta_acesso before insert or update of placa on parada10.movimentos for each row execute function parada10.conta_acesso();
create or replace function parada10.a_buscar_placa(t boolean, p jsonb) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'ultima',(select jsonb_build_object('categoria',(array_agg(m.categoria order by m.entrada desc))[1],'entrada',max(m.entrada),'modelo',(array_agg(m.modelo order by m.entrada desc) filter (where m.modelo<>''))[1],'cor',(array_agg(m.cor order by m.entrada desc) filter (where m.cor<>''))[1],'nome',(array_agg(m.nome order by m.entrada desc) filter (where m.nome<>''))[1],'whatsapp',(array_agg(m.whatsapp order by m.entrada desc) filter (where m.whatsapp<>''))[1])
       from parada10.movimentos m where m.placa=parada10.placa(p->>'placa') and m.teste=t and m.status<>'cancelado' having count(*)>0),
    'mensalista',(select jsonb_build_object('id',k.id,'nome',k.nome,'whatsapp',k.whatsapp,'categoria',k.categoria,'vaga',k.vaga,'modelo',k.modelo,'cor',k.cor,'atrasos',parada10.atrasos(k)) from parada10.mensalistas k where k.ativo and k.teste=t and parada10.placa(p->>'placa')=any(k.placas) limit 1),
    'cadastro',(select to_jsonb(c)-'criado_em'-'acessos' from parada10.clientes c where c.placa=parada10.placa(p->>'placa') and not t),'promo',parada10.promo(parada10.placa(p->>'placa'),t,0)) $$;

create or replace function parada10.baixa_estoque(t boolean, i bigint, q int) returns parada10.produtos language plpgsql set search_path='' as $$
declare s parada10.produtos;
begin
  select * into s from parada10.produtos where id=i and teste=t for update;
  if s.id is null then raise exception 'Produto não encontrado.'; end if;
  if q is null or q=0 then raise exception 'Informe a quantidade.'; end if;
  if s.estoque<q then raise exception 'Só há % de % no estoque.',s.estoque,s.nome; end if;
  update parada10.produtos set estoque=estoque-q where id=i; return s;
end $$;

create or replace function parada10.a_extra(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos := parada10.mov_aberto(p,t); s parada10.servicos; r record; v numeric; x jsonb; pr parada10.produtos;
begin
  if p ? 'tirar_servico' then
    delete from parada10.mov_servicos where id=(p->>'tirar_servico')::bigint and movimento_id=m.id returning * into r;
    if r.id is not null then perform parada10.anotar(u.id,'serviço removido',m.placa||' · '||r.nome||' · R$ '||r.preco,t); end if;
  end if;
  if p ? 'tirar_produto' then
    delete from parada10.mov_produtos where id=(p->>'tirar_produto')::bigint and movimento_id=m.id returning * into r;
    if r.id is not null then update parada10.produtos set estoque=estoque+r.qtd where id=r.produto_id; perform parada10.anotar(u.id,'produto removido',m.placa||' · '||r.qtd||' '||r.nome,t); end if;
  end if;
  for x in select * from jsonb_array_elements(coalesce(p->'servicos','[]')) loop
    select * into s from parada10.servicos where id=(x->>'id')::bigint and ativo;
    if s.id is null then raise exception 'Serviço não encontrado.'; end if;
    v := coalesce(case m.categoria when 'carro' then s.p_carro when 'moto' then s.p_moto else s.p_grande end,s.preco,parada10.num(x,'preco'));
    if v is null then raise exception 'Informe o valor de %.',s.nome; end if;
    insert into parada10.mov_servicos(movimento_id,nome,preco) values (m.id,s.nome,v);
  end loop;
  for x in select * from jsonb_array_elements(coalesce(p->'produtos','[]')) loop
    if coalesce((x->>'qtd')::int,0)<1 then raise exception 'Informe a quantidade.'; end if;
    pr := parada10.baixa_estoque(t,(x->>'id')::bigint,(x->>'qtd')::int);
    insert into parada10.mov_produtos(movimento_id,produto_id,nome,qtd,preco,custo) values (m.id,pr.id,pr.nome,(x->>'qtd')::int,pr.valor,pr.custo);
  end loop;
  return parada10.mov_json(m);
end $$;

create or replace function parada10.limpa_avarias(p jsonb) returns jsonb language sql immutable set search_path='' as $$
  select case when jsonb_typeof(p->'avarias')='object' and length((p->'avarias')::text)<=3000 then p->'avarias' else '{}'::jsonb end $$;

create or replace function parada10.a_entrada(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos; pl text := parada10.placa(p->>'placa'); md text := coalesce(nullif(p->>'modalidade',''),'hora'); vg int := nullif(p->>'vaga','')::int; pr int := nullif(p->>'prisma','')::int; mens bigint; cat text := p->>'categoria'; cv bigint := nullif(p->>'convenio','')::bigint;
begin
  if length(pl)<5 then raise exception 'Digite a placa completa.'; end if;
  if cat is null or cat not in ('carro','moto','grande') then raise exception 'Escolha a categoria do veículo.'; end if;
  if md not in ('hora','fixo','diaria','pernoite','mensalista') then raise exception 'Escolha a forma de cobrança.'; end if;
  if md='mensalista' then
    select id into mens from parada10.mensalistas where ativo and teste=t and pl=any(placas) limit 1;
    if mens is null then raise exception 'A placa % não está em nenhum mensalista ativo.',pl; end if;
  end if;
  if cv is not null and not exists(select 1 from parada10.convenios where id=cv and ativo and teste=t) then raise exception 'Convênio não encontrado.'; end if;
  if vg is not null and vg not between 1 and (select vagas from parada10.config) then raise exception 'A vaga % não existe.',vg; end if;
  if pr is not null and (pr<1 or (parada10.op('prismas_ativo') and pr>(parada10.ops()->>'prismas')::int)) then raise exception 'Este número de prisma ou cartão não existe.'; end if;
  if exists(select 1 from parada10.movimentos where placa=pl and teste=t and status='aberto') then raise exception 'O veículo % já está no pátio.',pl; end if;
  begin
    insert into parada10.movimentos(numero,placa,modelo,cor,nome,whatsapp,categoria,modalidade,vaga,prisma,convenio_id,tarifa,obs,avarias,mensalista_id,op_entrada,teste)
    values (case when t then nextval('parada10.numero_teste') else nextval('parada10.numero_real') end,pl,parada10.txt(p,'modelo',60),parada10.txt(p,'cor',20),parada10.txt(p,'nome',80),parada10.fone(p->>'whatsapp'),cat,md,vg,pr,cv,parada10.regra(cat),
      parada10.txt(p,'obs',300),parada10.limpa_avarias(p),mens,u.id,t) returning * into m;
  exception when unique_violation then raise exception 'Placa, vaga ou prisma já em uso. Atualize o pátio e tente de novo.'; end;
  return parada10.a_extra(u,t,p||jsonb_build_object('id',m.id));
end $$;

create or replace function parada10.a_editar(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos := parada10.mov_aberto(p,t); vg int := nullif(p->>'vaga','')::int; pl text := parada10.placa(p->>'placa'); ob text := parada10.txt(p,'obs',300);
begin
  if length(pl)<5 then raise exception 'Digite a placa completa.'; end if;
  if vg is not null and vg not between 1 and (select vagas from parada10.config) then raise exception 'A vaga % não existe.',vg; end if;
  if ob<>m.obs and not parada10.pode(u,'func_edita_obs') then raise exception 'Só o administrador muda as observações.'; end if;
  if pl<>m.placa then perform parada10.anotar(u.id,'placa corrigida',m.placa||' → '||pl,t); end if;
  begin
    update parada10.movimentos set placa=pl,modelo=parada10.txt(p,'modelo',60),cor=parada10.txt(p,'cor',20),nome=parada10.txt(p,'nome',80),whatsapp=parada10.fone(p->>'whatsapp'),vaga=vg,obs=ob where id=m.id returning * into m;
  exception when unique_violation then raise exception 'Placa ou vaga já ocupada.'; end;
  return parada10.mov_json(m);
end $$;

-- Completa o contato mesmo depois da saída, para o comprovante poder ser enviado.
create or replace function parada10.a_contato(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos; f text := parada10.fone(p->>'whatsapp');
begin
  if f='' then raise exception 'Digite o celular com DDD.'; end if;
  select * into m from parada10.movimentos where id=(p->>'id')::bigint and teste=t and status<>'cancelado' and (status='aberto' or saida>now()-interval '7 days') for update;
  if m.id is null then raise exception 'Este registro não aceita mais alteração.'; end if;
  update parada10.movimentos set whatsapp=f,nome=coalesce(nullif(parada10.txt(p,'nome',80),''),nome) where id=m.id returning * into m;
  return parada10.mov_json(m);
end $$;

create or replace function parada10.a_simular(t boolean, p jsonb) returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object('mov',parada10.mov_json(m),'valores',(select jsonb_object_agg(x,case when cv.cobrar_cliente is false then 0 else parada10.calcular(m,now(),x) end) from unnest(array['hora','fixo','diaria','pernoite']||case when m.modalidade='mensalista' then array['mensalista'] else '{}'::text[] end) x))
  from parada10.movimentos m left join parada10.convenios cv on cv.id=m.convenio_id where m.id=(p->>'id')::bigint and m.teste=t and m.status='aberto' $$;

create or replace function parada10.a_saida(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos := parada10.mov_aberto(p,t); md text := coalesce(nullif(p->>'modalidade',''),m.modalidade); est numeric; vc numeric := 0; ext numeric; dsc numeric := coalesce(parada10.num(p,'desconto'),0);
  tot numeric; cx bigint; man boolean := false; fm text; pg boolean := true; mt text := parada10.txt(p,'motivo',200); nm text := coalesce(nullif(parada10.txt(p,'nome',80),''),m.nome);
begin
  if md<>m.modalidade and (md not in ('hora','fixo','diaria','pernoite') or not parada10.op('alterar_cobranca')) then raise exception 'A forma de cobrança não pode mudar na saída.'; end if;
  est := parada10.calcular(m,now(),md);
  if est is null then est := parada10.num(p,'valor_manual'); man := true; if est is null then raise exception 'Preço não cadastrado. Informe o valor da estadia.'; end if; end if;
  if m.convenio_id is not null and exists(select 1 from parada10.convenios where id=m.convenio_id and not cobrar_cliente) then vc := est; est := 0; end if;
  ext := parada10.extras(m.id);
  if dsc>0 then
    if not parada10.op('valor_menor') or (u.papel<>'admin' and not parada10.op('func_valor_menor')) then raise exception 'Receber valor menor está desligado nas configurações.'; end if;
    if dsc>est+ext then raise exception 'O desconto é maior que o total.'; end if;
  end if;
  tot := est+ext-dsc;
  if p ? 'total_visto' and parada10.num(p,'total_visto')<>tot then return jsonb_build_object('mudou',true,'mov',parada10.mov_json(m),'total',tot); end if;
  if tot>0 and p->>'forma'='depois' then
    if not parada10.op('receber_depois') then raise exception 'Receber depois está desligado nas configurações.'; end if;
    if nm='' then raise exception 'Informe o nome de quem vai pagar depois.'; end if;
    pg := false; cx := parada10.caixa_aberto(u.id,t); perform parada10.anotar(u.id,'pagamento para depois',m.placa||' · '||nm||' · R$ '||tot,t);
  elsif tot>0 then fm := p->>'forma'; cx := parada10.lancar(u.id,t,'saida','estadia',fm,tot,m.placa,m.id);
  else select id into cx from parada10.caixas where teste=t and fechado_em is null; end if;
  update parada10.movimentos set status='fechado',saida=now(),modalidade=md,estadia=est,valor_convenio=vc,servicos_total=(select coalesce(sum(preco),0) from parada10.mov_servicos where movimento_id=m.id),produtos_total=(select coalesce(sum(preco*qtd),0) from parada10.mov_produtos where movimento_id=m.id),
    desconto=dsc,motivo=mt,total=tot,forma=fm,pago=pg,recebido=parada10.num(p,'recebido'),nome=nm,doc=parada10.txt(p,'doc',20),valor_manual=man,op_saida=u.id,caixa_id=cx where id=m.id returning * into m;
  if dsc>0 then perform parada10.anotar(u.id,'valor menor',m.placa||' · R$ '||dsc||case when mt='' then '' else ' · '||mt end,t); end if;
  if man then perform parada10.anotar(u.id,'valor digitado',m.placa||' · R$ '||est,t); end if;
  return jsonb_build_object('mov',parada10.mov_json(m));
end $$;

create or replace function parada10.a_receber(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos;
begin
  if p ? 'id' then
    select * into m from parada10.movimentos where id=(p->>'id')::bigint and teste=t and status='fechado' and not pago for update;
    if m.id is null then raise exception 'Este pagamento já foi recebido.'; end if;
    perform parada10.lancar(u.id,t,'saida','estadia',p->>'forma',m.total,m.placa||' · recebido depois',m.id);
    update parada10.movimentos set pago=true,forma=p->>'forma' where id=m.id;
  end if;
  return (select coalesce(jsonb_agg(parada10.mov_json(x) order by x.saida desc),'[]'::jsonb) from parada10.movimentos x where x.teste=t and x.status='fechado' and not x.pago);
end $$;

create or replace function parada10.a_corrigir(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare m parada10.movimentos; cx bigint; mt text := parada10.txt(p,'motivo',200); tp text := p->>'tipo'; v numeric := coalesce(parada10.num(p,'recebido'),0); l record;
begin
  select * into m from parada10.movimentos where id=(p->>'id')::bigint and teste=t for update;
  if m.id is null then raise exception 'Registro não encontrado.'; end if;
  if tp='cancelar' and m.status='aberto' then
    if not parada10.pode(u,'func_cancela') then raise exception 'Só o administrador pode cancelar a entrada.'; end if;
    if v>0 then cx := parada10.lancar(u.id,t,'saida','estadia',coalesce(nullif(p->>'forma',''),'dinheiro'),v,m.placa||' · cancelado',m.id); end if;
    update parada10.produtos q set estoque=q.estoque+x.qtd from (select produto_id,sum(qtd)::int qtd from parada10.mov_produtos where movimento_id=m.id group by 1) x where q.id=x.produto_id;
    update parada10.movimentos set status='cancelado',saida=now(),motivo=mt,total=v,forma=case when v>0 then coalesce(nullif(p->>'forma',''),'dinheiro') end,op_saida=u.id,caixa_id=cx where id=m.id returning * into m;
    perform parada10.anotar(u.id,'entrada cancelada',m.placa||case when v>0 then ' · recebeu R$ '||v else '' end||case when mt='' then '' else ' · '||mt end,t);
  elsif tp='forma' and m.status='fechado' and m.total>0 and m.pago then
    if not parada10.pode(u,'func_altera_forma') then raise exception 'Só o administrador muda a forma de pagamento.'; end if;
    update parada10.lancamentos x set forma=parada10.forma(p->>'forma') where x.id=(select max(y.id) from parada10.lancamentos y join parada10.caixas c on c.id=y.caixa_id where y.movimento_id=m.id and y.tipo='saida' and c.fechado_em is null) returning * into l;
    if l.id is null then raise exception 'O caixa que recebeu já foi fechado.'; end if;
    perform parada10.anotar(u.id,'forma de pagamento alterada',m.placa||' · '||m.forma||' → '||(p->>'forma'),t);
    update parada10.movimentos set forma=p->>'forma' where id=m.id returning * into m;
  elsif tp in ('reabrir','excluir') and m.status='fechado' then
    if u.papel<>'admin' then raise exception 'Só o administrador pode fazer isso.'; end if;
    if tp='excluir' and (not parada10.op('admin_exclui') or (parada10.op('exclui_so_dono') and not u.dono)) then raise exception 'Só o proprietário pode excluir veículos do caixa.'; end if;
    if mt='' then raise exception 'Escreva o motivo.'; end if;
    if tp='reabrir' and exists(select 1 from parada10.movimentos where placa=m.placa and teste=t and status='aberto') then raise exception 'Este veículo já entrou de novo no pátio.'; end if;
    if m.total>0 and m.pago then
      select y.caixa_id into cx from parada10.lancamentos y join parada10.caixas c on c.id=y.caixa_id where y.movimento_id=m.id and y.tipo='saida' and c.fechado_em is null order by y.id desc limit 1;
      if cx is null then select id into cx from parada10.caixas where teste=t and fechado_em is null; end if;
      if cx is null then raise exception 'O caixa que recebeu já foi fechado. Abra o caixa para registrar o estorno.'; end if;
      insert into parada10.lancamentos(caixa_id,tipo,origem,forma,valor,descricao,movimento_id,usuario_id,teste) values (cx,'estorno','estadia',m.forma,-m.total,left(m.placa||' · '||mt,200),m.id,u.id,t);
    end if;
    perform parada10.anotar(u.id,case tp when 'excluir' then 'veículo excluído do caixa' else 'saída desfeita' end,m.placa||' · R$ '||coalesce(m.total,0)||' · '||mt,t);
    if tp='excluir' then
      update parada10.produtos q set estoque=q.estoque+x.qtd from (select produto_id,sum(qtd)::int qtd from parada10.mov_produtos where movimento_id=m.id group by 1) x where q.id=x.produto_id;
      update parada10.movimentos set status='cancelado',motivo=mt,pago=true,valor_convenio=0 where id=m.id returning * into m;
    else
      update parada10.movimentos a set status='aberto',saida=null,estadia=null,servicos_total=null,produtos_total=0,valor_convenio=0,desconto=0,motivo='',total=null,forma=null,pago=true,recebido=null,valor_manual=false,op_saida=null,caixa_id=null,
        vaga=case when exists(select 1 from parada10.movimentos o where o.vaga=m.vaga and o.teste=t and o.status='aberto') then null else a.vaga end,
        prisma=case when exists(select 1 from parada10.movimentos o where o.prisma=m.prisma and o.teste=t and o.status='aberto') then null else a.prisma end where a.id=m.id returning * into m;
    end if;
  else raise exception 'Esta correção não se aplica a este registro.'; end if;
  return parada10.mov_json(m);
end $$;

create or replace function parada10.a_foto(t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare i bigint := (p->>'id')::bigint; d text := p->>'dado';
begin
  if not exists(select 1 from parada10.movimentos where id=i and teste=t) then raise exception 'Registro não encontrado.'; end if;
  if d is not null then
    if d !~ '^data:image/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$' or length(d)>200000 then raise exception 'Foto inválida ou grande demais.'; end if;
    if (select count(*) from parada10.fotos where movimento_id=i)>=8 then raise exception 'O limite é de 8 fotos por veículo.'; end if;
    delete from parada10.fotos where criado_em<now()-interval '60 days';
    insert into parada10.fotos(movimento_id,tipo,dado) values (i,coalesce(p->>'tipo','carro'),d);
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('tipo',tipo,'dado',dado) order by id),'[]'::jsonb) from parada10.fotos where movimento_id=i);
end $$;

-- ───────── Venda, cadastros, relatórios ─────────
create or replace function parada10.a_venda(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare x jsonb; s parada10.produtos; its jsonb := '[]'; tot numeric := 0; cus numeric := 0; q int; dsc numeric := coalesce(parada10.num(p,'desconto'),0); r parada10.vendas; cx bigint;
begin
  if p ? 'cancelar' then
    if u.papel<>'admin' then raise exception 'Só o administrador pode fazer isso.'; end if;
    select * into r from parada10.vendas where id=(p->>'cancelar')::bigint and teste=t and not cancelada for update;
    if r.id is null then raise exception 'Venda não encontrada.'; end if;
    if r.total>0 then perform parada10.lancar(u.id,t,'estorno','venda',r.forma,-r.total,'Venda '||r.id||' cancelada',null); end if;
    for x in select * from jsonb_array_elements(r.itens) loop update parada10.produtos set estoque=estoque+(x->>'qtd')::int where id=(x->>'id')::bigint; end loop;
    update parada10.vendas set cancelada=true where id=r.id returning * into r; perform parada10.anotar(u.id,'venda cancelada','R$ '||r.total,t); return to_jsonb(r);
  end if;
  for x in select * from jsonb_array_elements(coalesce(p->'itens','[]')) loop
    q := (x->>'qtd')::int; if coalesce(q,0)<1 then raise exception 'Informe a quantidade.'; end if;
    s := parada10.baixa_estoque(t,(x->>'id')::bigint,q); its := its||jsonb_build_object('id',s.id,'nome',s.nome,'qtd',q,'preco',s.valor); tot := tot+q*s.valor; cus := cus+q*s.custo;
  end loop;
  if its='[]' then raise exception 'Selecione pelo menos um produto.'; end if;
  if dsc>0 and (not parada10.op('valor_menor') or (u.papel<>'admin' and not parada10.op('func_valor_menor'))) then raise exception 'Receber valor menor está desligado nas configurações.'; end if;
  if dsc>tot then raise exception 'O desconto é maior que o total.'; end if;
  tot := tot-dsc;
  if tot>0 then cx := parada10.lancar(u.id,t,'saida','venda',p->>'forma',tot,(select string_agg((y->>'qtd')||' '||(y->>'nome'),', ') from jsonb_array_elements(its) y),null); else cx := parada10.caixa_aberto(u.id,t); end if;
  insert into parada10.vendas(caixa_id,usuario_id,cliente,itens,desconto,total,custo,forma,recebido,teste) values (cx,u.id,parada10.txt(p,'cliente',80),its,dsc,tot,cus,coalesce(p->>'forma','dinheiro'),parada10.num(p,'recebido'),t) returning * into r;
  return to_jsonb(r);
end $$;

create or replace function parada10.a_produto(u parada10.usuarios, t boolean, p jsonb) returns void language plpgsql set search_path='' as $$
declare i bigint := nullif(p->>'id','')::bigint; e int := coalesce(nullif(p->>'estoque','')::int,0);
begin
  if p->>'excluir'='true' then update parada10.produtos set ativo=false where id=i and teste=t; return; end if;
  if parada10.txt(p,'nome',60)='' then raise exception 'Informe o nome do produto.'; end if;
  if parada10.num(p,'valor') is null then raise exception 'Informe o valor.'; end if;
  if e not between 0 and 99999 then raise exception 'Estoque inválido.'; end if;
  if i is null then insert into parada10.produtos(nome,valor,teste) values (parada10.txt(p,'nome',60),parada10.num(p,'valor'),t) returning id into i; end if;
  update parada10.produtos set nome=parada10.txt(p,'nome',60),descricao=parada10.txt(p,'descricao',120),codigo=parada10.txt(p,'codigo',40),valor=parada10.num(p,'valor'),custo=coalesce(parada10.num(p,'custo'),0),estoque=e where id=i and teste=t;
end $$;

create or replace function parada10.a_convenio(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare i bigint := nullif(p->>'id','')::bigint; v numeric;
begin
  if p->>'tipo'='excluir' then update parada10.convenios set ativo=false where id=i and teste=t;
  elsif p->>'tipo'='receber' then
    select coalesce(sum(valor_convenio),0) into v from parada10.movimentos where convenio_id=i and teste=t and status='fechado' and not convenio_pago;
    if v<=0 then raise exception 'Não há valor em aberto neste convênio.'; end if;
    perform parada10.lancar(u.id,t,'saida','convenio',p->>'forma',v,(select nome from parada10.convenios where id=i),null);
    update parada10.movimentos set convenio_pago=true where convenio_id=i and teste=t and status='fechado' and not convenio_pago;
    update parada10.convenios set vence=(select min(d) from (select (date_trunc('month',vence)+make_interval(months=>n)+make_interval(days=>least(coalesce(dia,extract(day from vence)::int),extract(day from date_trunc('month',vence)+make_interval(months=>n+1)-interval '1 day')::int)-1))::date d from generate_series(1,240) n) q where d>parada10.hoje()) where id=i and teste=t and vence is not null;
  elsif p->>'tipo'='salvar' then
    if parada10.txt(p,'nome',80)='' then raise exception 'Informe o nome do convênio.'; end if;
    if coalesce(parada10.num(p,'pct'),0)>100 then raise exception 'O desconto vai até 100%%.'; end if;
    if i is null then insert into parada10.convenios(nome,teste) values (parada10.txt(p,'nome',80),t) returning id into i; end if;
    update parada10.convenios set nome=parada10.txt(p,'nome',80),contato=parada10.txt(p,'contato',80),telefone=parada10.fone(p->>'telefone'),vence=nullif(p->>'vence','')::date,dia=extract(day from nullif(p->>'vence','')::date)::int,valor_fixo=parada10.num(p,'valor_fixo'),pct=coalesce(parada10.num(p,'pct'),0),cobrar_cliente=coalesce((p->>'cobrar_cliente')::boolean,false) where id=i and teste=t;
  end if;
  return (select coalesce(jsonb_agg(to_jsonb(c)||jsonb_build_object('aberto',(select coalesce(sum(m.valor_convenio),0) from parada10.movimentos m where m.convenio_id=c.id and m.status='fechado' and not m.convenio_pago),
    'usos',(select count(*) from parada10.movimentos m where m.convenio_id=c.id and m.status='fechado')) order by c.nome),'[]'::jsonb) from parada10.convenios c where c.ativo and c.teste=t);
end $$;

create or replace function parada10.a_despesas(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare l parada10.lancamentos;
begin
  if p ? 'cancelar' then
    if u.papel<>'admin' then raise exception 'Só o administrador pode cancelar uma despesa.'; end if;
    select x.* into l from parada10.lancamentos x join parada10.caixas c on c.id=x.caixa_id where x.id=(p->>'cancelar')::bigint and x.teste=t and x.origem='despesa' and x.valor<0 and not x.cancelado and c.fechado_em is null for update of x;
    if l.id is null then raise exception 'Só dá para cancelar despesa do caixa aberto.'; end if;
    update parada10.lancamentos set cancelado=true where id=l.id;
    perform parada10.lancar(u.id,t,'suprimento','despesa','dinheiro',-l.valor,'Cancelada: '||l.descricao,null); perform parada10.anotar(u.id,'despesa cancelada',l.descricao||' · R$ '||(-l.valor),t);
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'descricao',x.descricao,'valor',-x.valor,'criado_em',x.criado_em,'usuario',x.nome,'aberto',x.fechado_em is null) order by x.id desc),'[]'::jsonb)
    from (select y.*,s.nome,c.fechado_em from parada10.lancamentos y join parada10.usuarios s on s.id=y.usuario_id join parada10.caixas c on c.id=y.caixa_id where y.origem='despesa' and y.valor<0 and not y.cancelado and y.teste=t and (u.papel='admin' or c.fechado_em is null) order by y.id desc limit 150) x);
end $$;

create or replace function parada10.a_caixas(t boolean) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg((parada10.caixa_json(c)-'lancamentos') order by c.id desc),'[]'::jsonb) from (select * from parada10.caixas where teste=t order by id desc limit 90) c $$;

create or replace function parada10.a_historico(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql stable set search_path='' as $$
declare pl text := parada10.placa(p->>'placa'); cx bigint := nullif(p->>'caixa','')::bigint;
begin
  if u.papel<>'admin' and not parada10.op('func_historico') then
    if length(pl)>=5 then if not parada10.op('historico_placa') then raise exception 'O histórico por placa está desligado.'; end if;
    elsif parada10.op('bloqueia_hist_diario') or not exists(select 1 from parada10.caixas where id=cx and fechado_em is null) then raise exception 'Você não tem acesso ao histórico.'; end if;
  end if;
  return (select coalesce(jsonb_agg(parada10.mov_json(m) order by m.saida desc),'[]'::jsonb) from (select * from parada10.movimentos where teste=t and status<>'aberto'
    and (pl='' or placa=pl) and (cx is null or caixa_id=cx) and (pl<>'' or cx is not null) and (nullif(p->>'ano','') is null or extract(year from entrada at time zone 'America/Maceio')=(p->>'ano')::int) order by saida desc limit 300) m);
end $$;

create or replace function parada10.a_relatorio(t boolean, p jsonb) returns jsonb language sql stable set search_path='' as $$
  with f as (select nullif(p->>'caixa','')::bigint cx,(p->>'de')::date::timestamp at time zone 'America/Maceio' a,((p->>'ate')::date+1)::timestamp at time zone 'America/Maceio' b,nullif(p->>'usuario','')::bigint us,nullif(p->>'convenio','')::bigint cv),
  m as (select x.* from parada10.movimentos x,f where x.teste=t and x.status='fechado' and case when f.cx is not null then x.caixa_id=f.cx else x.saida>=f.a and x.saida<f.b end and (f.us is null or x.op_saida=f.us) and (f.cv is null or x.convenio_id=f.cv)),
  l as (select x.* from parada10.lancamentos x,f where f.cv is null and x.teste=t and case when f.cx is not null then x.caixa_id=f.cx else x.criado_em>=f.a and x.criado_em<f.b end and (f.us is null or x.usuario_id=f.us)),
  r as (select * from l where tipo in ('saida','mensalidade','estorno'))
  select jsonb_build_object('total',(select coalesce(sum(valor),0) from r),'formas',(select coalesce(jsonb_object_agg(forma,v),'{}'::jsonb) from (select forma,sum(valor) v from r group by 1) x),
    'origens',(select coalesce(jsonb_object_agg(origem,v),'{}'::jsonb) from (select origem,sum(valor) v from r group by 1) x),'despesas',(select coalesce(-sum(valor),0) from l where origem='despesa'),
    'veiculos',(select count(*) from m),'por_tipo',(select coalesce(jsonb_object_agg(categoria,n),'{}'::jsonb) from (select categoria,count(*) n from m group by 1) x),'total_veiculos',(select coalesce(sum(total),0) from m),'a_receber',(select coalesce(sum(total),0) from m where not pago),
    'estadias',(select coalesce(sum(estadia),0) from m),'servicos',(select coalesce(sum(servicos_total),0) from m),'produtos',(select coalesce(sum(produtos_total),0) from m),'descontos',(select coalesce(sum(desconto),0) from m),'convenio',(select coalesce(sum(valor_convenio),0) from m),
    'permanencia',(select coalesce(round(avg(extract(epoch from saida-entrada)/60)),0) from m where modalidade<>'mensalista'),
    'dias',(select coalesce(jsonb_agg(jsonb_build_object('dia',d,'valor',v) order by d desc),'[]'::jsonb) from (select (criado_em at time zone 'America/Maceio')::date d,sum(valor) v from r group by 1) x),
    'movs',(select coalesce(jsonb_agg(parada10.mov_json(x) order by x.saida),'[]'::jsonb) from (select z.* from parada10.movimentos z where z.id in (select id from m) order by z.saida limit 1500) x),
    'vendas',(select coalesce(jsonb_agg((to_jsonb(x)-'custo'-'teste')||jsonb_build_object('usuario',s.nome) order by x.id),'[]'::jsonb) from parada10.vendas x join parada10.usuarios s on s.id=x.usuario_id,f where f.cv is null and x.teste=t and case when f.cx is not null then x.caixa_id=f.cx else x.criado_em>=f.a and x.criado_em<f.b end and (f.us is null or x.usuario_id=f.us)),
    'gastos',(select coalesce(jsonb_agg(jsonb_build_object('descricao',descricao,'valor',-valor,'criado_em',criado_em) order by id),'[]'::jsonb) from l where origem='despesa'),
    'registro',(select coalesce(jsonb_agg(jsonb_build_object('acao',g.acao,'detalhe',g.detalhe,'criado_em',g.criado_em,'usuario',g.nome) order by g.id desc),'[]'::jsonb) from (select x.*,s.nome from parada10.registro x left join parada10.usuarios s on s.id=x.usuario_id,f where x.teste=t and case when f.cx is not null then x.criado_em>=(select aberto_em from parada10.caixas where id=f.cx) and x.criado_em<=coalesce((select fechado_em from parada10.caixas where id=f.cx),now()) else x.criado_em>=f.a and x.criado_em<f.b end order by x.id desc limit 60) g)) $$;

-- ───────── Ajustes ─────────
create or replace function parada10.a_ajustes(u parada10.usuarios, p jsonb) returns void language plpgsql set search_path='' as $$
declare x jsonb; i bigint; k text; pad jsonb := parada10.ops();
begin
  if p ? 'tarifas' then
    for x in select * from jsonb_array_elements(p->'tarifas') loop
      update parada10.tarifas set hora1=parada10.num(x,'hora1'),proxima=parada10.num(x,'proxima'),hora_extra=parada10.num(x,'hora_extra'),meia=parada10.num(x,'meia'),diaria=parada10.num(x,'diaria'),fixo=parada10.num(x,'fixo'),dia_extra=parada10.num(x,'dia_extra'),
        frac1=parada10.num(x,'frac1'),frac2=parada10.num(x,'frac2'),frac=parada10.num(x,'frac'),pernoite=parada10.num(x,'pernoite'),mensal=parada10.num(x,'mensal') where categoria=x->>'categoria';
    end loop;
    perform parada10.anotar(u.id,'tabela de preços alterada','',false);
  end if;
  if p ? 'regra' then x := p->'regra';
    if x->>'modelo' not in ('m1','m2','m3','m4','m5','m6','m7','m8','m9','m10','m11','m12','gratis','faixas') then raise exception 'Forma de cobrança inválida.'; end if;
    if coalesce(nullif(x->>'n','')::int,1) not between 1 and 23 or coalesce(nullif(x->>'tol','')::int,0) not between 0 and 120 then raise exception 'Confira a tolerância e o número de horas.'; end if;
    update parada10.config set modelo=x->>'modelo',n_horas=coalesce(nullif(x->>'n','')::int,1),tolerancia=coalesce(nullif(x->>'tol','')::int,0),tol_cada=coalesce((x->>'tol_cada')::boolean,false),faixas=case when jsonb_typeof(x->'faixas')='array' and jsonb_array_length(x->'faixas')<=40 then x->'faixas' else faixas end where id=1;
  end if;
  if p ? 'servico' then x := p->'servico'; i := nullif(x->>'id','')::bigint;
    if x->>'excluir'='true' then update parada10.servicos set ativo=false where id=i;
    else
      if parada10.txt(x,'nome',50)='' then raise exception 'Informe o nome do serviço.'; end if;
      if i is null then insert into parada10.servicos(nome) values (parada10.txt(x,'nome',50)) returning id into i; end if;
      update parada10.servicos set nome=parada10.txt(x,'nome',50),descricao=parada10.txt(x,'descricao',120),posicao=coalesce(nullif(x->>'posicao','')::int,99),p_carro=parada10.num(x,'p_carro'),p_moto=parada10.num(x,'p_moto'),p_grande=parada10.num(x,'p_grande'),preco=null where id=i;
    end if;
  end if;
  if p ? 'config' then x := p->'config';
    if x ? 'nome' and parada10.txt(x,'nome',60)='' then raise exception 'Informe o nome do estacionamento.'; end if;
    if x ? 'vagas' and coalesce(nullif(x->>'vagas','')::int,0) not between 1 and 500 then raise exception 'Informe de 1 a 500 vagas.'; end if;
    update parada10.config c set nome=case when x ? 'nome' then parada10.txt(x,'nome',60) else c.nome end,endereco=case when x ? 'endereco' then parada10.txt(x,'endereco',160) else c.endereco end,telefone=case when x ? 'telefone' then parada10.txt(x,'telefone',30) else c.telefone end,
      pix=case when x ? 'pix' then parada10.txt(x,'pix',100) else c.pix end,vagas=case when x ? 'vagas' then (x->>'vagas')::int else c.vagas end,msg_entrada=case when x ? 'msg_entrada' then parada10.txt(x,'msg_entrada',400) else c.msg_entrada end,msg_saida=case when x ? 'msg_saida' then parada10.txt(x,'msg_saida',400) else c.msg_saida end where c.id=1;
  end if;
  if p ? 'ops' then
    for k in select jsonb_object_keys(p->'ops') loop
      if not pad ? k or jsonb_typeof(pad->k)<>jsonb_typeof(p->'ops'->k) or length((p->'ops'->k)::text)>600 then raise exception 'Configuração inválida: %',k; end if;
    end loop;
    update parada10.config set ops=ops||(p->'ops') where id=1;
  end if;
  if p ? 'numero' then
    if coalesce(nullif(p->>'numero','')::int,0) not between 1 and 9999999 then raise exception 'Informe o próximo número.'; end if;
    perform setval('parada10.numero_real',(p->>'numero')::int,false);
  end if;
  if p ? 'logo' then
    if p->>'logo'<>'' and (p->>'logo' !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$' or length(p->>'logo')>40000) then raise exception 'Imagem inválida ou grande demais.'; end if;
    update parada10.config set logo=p->>'logo' where id=1;
  end if;
end $$;

create or replace function parada10.a_limpar_teste() returns void language sql set search_path='' as $$
  delete from parada10.vendas where teste; delete from parada10.lancamentos where teste; delete from parada10.movimentos where teste; delete from parada10.caixas where teste;
  delete from parada10.mensalistas where teste; delete from parada10.convenios where teste; delete from parada10.produtos where teste; delete from parada10.registro where teste; delete from parada10.usuarios where teste $$;

-- ───────── Portas ─────────
create or replace function parada10.a_clientes(u parada10.usuarios, t boolean, p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare pl text := parada10.placa(p->>'placa'); cat text := coalesce(nullif(p->>'categoria',''),'carro');
begin
  if p->>'tipo'='salvar' then
    if t then raise exception 'Saia do modo teste para cadastrar clientes.'; end if;
    if length(pl)<5 then raise exception 'Digite a placa completa.'; end if;
    if cat not in ('carro','moto','grande') then raise exception 'Escolha a categoria do veículo.'; end if;
    if exists(select 1 from parada10.mensalistas where ativo and not teste and pl=any(placas)) then raise exception 'Esta placa é de um mensalista. Altere em Mensalistas.'; end if;
    insert into parada10.clientes(placa,modelo,cor,nome,whatsapp,categoria,editado_em) values (pl,parada10.txt(p,'modelo',60),parada10.txt(p,'cor',20),parada10.txt(p,'nome',80),parada10.fone(p->>'whatsapp'),cat,now())
      on conflict (placa) do update set modelo=excluded.modelo,cor=excluded.cor,nome=excluded.nome,whatsapp=excluded.whatsapp,categoria=excluded.categoria,editado_em=now();
  end if;
  return (with v as (
      select m.placa,count(*)::int acessos,max(m.entrada) ultima,(array_agg(m.categoria order by m.entrada desc))[1] categoria,(array_agg(m.modelo order by m.entrada desc) filter (where m.modelo<>''))[1] modelo,(array_agg(m.cor order by m.entrada desc) filter (where m.cor<>''))[1] cor,
        (array_agg(m.nome order by m.entrada desc) filter (where m.nome<>''))[1] nome,(array_agg(m.whatsapp order by m.entrada desc) filter (where m.whatsapp<>''))[1] whatsapp
      from parada10.movimentos m where m.teste=t and m.status<>'cancelado' group by m.placa),
    k as (select distinct on (x.pl) x.pl placa,q.nome,q.whatsapp,q.categoria,q.modelo,q.cor from parada10.mensalistas q cross join lateral unnest(q.placas) x(pl) where q.ativo and q.teste=t and x.pl<>'' order by x.pl,q.id),
    c as (select * from parada10.clientes where not t),
    j as (select coalesce(k.placa,c.placa,v.placa) placa,k.placa is not null mensalista,coalesce(c.editado_em>v.ultima,true) c1,c.modelo cm,c.cor cc,c.nome cn,c.whatsapp cw,c.categoria ct,k.nome kn,k.whatsapp kw,k.modelo km,k.cor kc,k.categoria kt,v.modelo vm,v.cor vc,v.nome vn,v.whatsapp vw,v.categoria vt,coalesce(v.acessos,0)+coalesce(c.acessos,0) acessos,v.ultima
      from v full join c on c.placa=v.placa full join k on k.placa=coalesce(v.placa,c.placa)),
    r as (select j.placa,j.mensalista,j.acessos,j.ultima,coalesce(nullif(j.kn,''),case when j.c1 then nullif(j.cn,'') end,j.vn,j.cn,'') nome,coalesce(nullif(j.kw,''),case when j.c1 then nullif(j.cw,'') end,j.vw,j.cw,'') whatsapp,
        coalesce(nullif(j.km,''),case when j.c1 then nullif(j.cm,'') end,j.vm,j.cm,'') modelo,coalesce(nullif(j.kc,''),case when j.c1 then nullif(j.cc,'') end,j.vc,j.cc,'') cor,coalesce(j.kt,case when j.c1 then j.ct end,j.vt,j.ct) categoria from j)
    select coalesce(jsonb_agg(to_jsonb(r) order by lower(nullif(r.nome,'')) nulls last,r.placa),'[]'::jsonb) from r);
end $$;

create or replace function public.p10_api(acao text, token text default null, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare u parada10.usuarios; t boolean; lg text; c parada10.config;
begin
  if length(p::text)>(case when acao in ('foto','ajustes') then 260000 else 20000 end) then raise exception 'Pedido grande demais.'; end if;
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
  elsif acao='recuperar' then
    -- Só vale com a prova assinada pelo Supabase de que a pessoa abriu, há menos de uma hora, o link enviado ao e-mail dela.
    lg := lower(coalesce(auth.jwt()->>'email',''));
    if coalesce(auth.jwt()->>'role','')<>'authenticated' or lg='' or not exists(select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]')) a where a->>'method' in ('otp','recovery','magiclink') and to_timestamp((a->>'timestamp')::bigint)>now()-interval '1 hour')
      then return jsonb_build_object('erro','O link do e-mail venceu. Peça outro.'); end if;
    select * into u from parada10.usuarios where login=lg and papel='admin' and ativo for update;
    if u.id is null then return jsonb_build_object('erro','Este e-mail não é de um administrador.'); end if;
    update parada10.usuarios set senha_hash=parada10.senha_ok('admin',p->>'senha'),tentativas=0,bloqueado_ate=null where id=u.id;
    delete from parada10.sessoes where usuario_id=u.id;
    return jsonb_build_object('token',parada10.nova_sessao(u.id),'login',u.login);
  elsif acao='cadastrar' then return parada10.a_cadastrar(p);
  elsif acao='ativar' then
    select * into c from parada10.config for update;
    if c.ativacao_hash is null or c.ativacao_hash<>parada10.sha(coalesce(p->>'codigo','')) then return jsonb_build_object('erro','Este link de ativação já foi usado ou não vale mais.'); end if;
    lg := lower(regexp_replace(coalesce(p->>'login',''),'[^A-Za-z0-9._@+-]','','g'));
    if length(lg)<3 or trim(coalesce(p->>'nome',''))='' then raise exception 'Informe o nome e um usuário com 3 letras ou mais.'; end if;
    insert into parada10.usuarios(nome,login,senha_hash,papel,dono) values (left(trim(p->>'nome'),60),lg,parada10.senha_ok('admin',p->>'senha'),'admin',not exists(select 1 from parada10.usuarios where dono))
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
    when 'logo' then return (select jsonb_build_object('logo',x.logo) from parada10.config x);
    when 'buscar_placa' then return parada10.a_buscar_placa(t,p);
    when 'entrada' then return parada10.a_entrada(u,t,p);
    when 'simular' then return parada10.a_simular(t,p);
    when 'editar' then return parada10.a_editar(u,t,p);
    when 'contato' then return parada10.a_contato(u,t,p);
    when 'extra' then return parada10.a_extra(u,t,p);
    when 'saida' then return parada10.a_saida(u,t,p);
    when 'corrigir' then return parada10.a_corrigir(u,t,p);
    when 'foto' then return parada10.a_foto(t,p);
    when 'venda' then return parada10.a_venda(u,t,p);
    when 'historico' then return parada10.a_historico(u,t,p);
    when 'caixa' then return parada10.a_caixa(u,t,p);
    when 'receber' then return parada10.a_receber(u,t,p);
    when 'despesas' then return parada10.a_despesas(u,t,p);
    when 'mensalistas' then return parada10.a_mensalistas(t);
    when 'avisos' then return parada10.a_avisos(u,t,p);
    when 'mensalidade' then return parada10.a_mensalidade(u,t,p);
    when 'mensalista_salvar' then return parada10.a_mensalista_salvar(u,t,p);
    when 'caixas' then if not (parada10.pode(u,'func_relatorios') or parada10.op('func_historico')) then raise exception 'Só o administrador pode fazer isso.'; end if; return parada10.a_caixas(t);
    when 'relatorio' then if not parada10.pode(u,'func_relatorios') then raise exception 'Só o administrador pode fazer isso.'; end if; return parada10.a_relatorio(t,p);
    else null;
  end case;
  if u.papel<>'admin' then raise exception 'Só o administrador pode fazer isso.'; end if;
  case acao
    when 'produto' then perform parada10.a_produto(u,t,p); return parada10.a_estado(u,t);
    when 'clientes' then return parada10.a_clientes(u,t,p);
    when 'convenio' then return parada10.a_convenio(u,t,p);
    when 'testar_precos' then return (select jsonb_object_agg(x.key,(select jsonb_agg(parada10.tabela(x.value,mi.value::int) order by mi.ordinality) from jsonb_array_elements_text(p->'minutos') with ordinality mi)) from jsonb_each(p->'regras') x);
    when 'convite' then return parada10.a_convite(u,t,p);
    when 'equipe' then return parada10.a_equipe();
    when 'equipe_salvar' then return parada10.a_equipe_salvar(u,p);
    when 'ajustes' then perform parada10.a_ajustes(u,p); return parada10.a_estado(u,t);
    when 'limpar_teste' then perform parada10.a_limpar_teste(); return '{}';
    else raise exception 'Ação desconhecida.';
  end case;
end $$;

create or replace function public.p10_ticket(codigo text, avisar boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare m parada10.movimentos; c parada10.config; o jsonb := parada10.ops(); cod text := codigo; j jsonb;
begin
  select * into m from parada10.movimentos x where x.codigo=cod;
  if m.id is null or m.status='cancelado' or m.saida<now()-interval '30 days' then return jsonb_build_object('erro','Ticket não encontrado.'); end if;
  if avisar and m.status='aberto' then update parada10.movimentos set chamado_em=now() where id=m.id returning * into m; end if;
  select * into c from parada10.config; j := parada10.mov_json(m);
  return jsonb_build_object('agora',now(),'nome',c.nome,'endereco',c.endereco,'telefone',case when (o->>'tel_ativo')::boolean then c.telefone else '' end,'boas_vindas',o->>'boas_vindas','logo',c.logo,
    'pix',case when (o->>'pix_no_ticket')::boolean then c.pix else '' end,'pix_copia',case when (o->>'pix_no_ticket')::boolean then o->>'pix_copia' else '' end,'pix_tipo',o->>'pix_tipo',
    'regra',parada10.regra(m.categoria)||m.tarifa||jsonb_build_object('sem_tol',(o->>'sem_tolerancia')::boolean),
    'mov',(select jsonb_object_agg(key,value) from jsonb_each(j) where key in ('numero','placa','modelo','cor','categoria','modalidade','vaga','status','entrada','saida','desconto','total','forma','chamado_em','estadia','convenio','servicos','produtos','pago','valor_convenio','promo_gratis')));
end $$;
revoke all on all functions in schema parada10 from public;
