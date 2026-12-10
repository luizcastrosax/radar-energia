-- Radar Horizontal · Espião de conteúdo (menu "Mais")
-- Um só Espião, com perfis de configuração: horizontal, igreen e evolucao.
-- O perfil ATIVO é o que o turno da madrugada varre (Claude, tarefa agendada) e o que a tela mostra primeiro.
-- Moldes = engenharia reversa de anúncios/vídeos que performam (gancho, ritmo, cores, cortes, estrutura).
-- Roteiros = conteúdo novo no mesmo padrão, para a equipe gravar.
-- Pode rodar de novo (não sobrescreve a configuração que o admin já editou).

create table if not exists public.hz_espiao_perfis (
  id text primary key,                       -- horizontal | igreen | evolucao
  nome text not null,
  emoji text not null default '🕵️',
  descricao text not null default '',
  config jsonb not null default '{}'::jsonb,  -- objetivo, publico, tom, subnichos, palavras_chave, concorrentes, referencias, restricoes, metricas
  ativo boolean not null default false,
  ativo_ate date,                            -- até quando o turno da madrugada trabalha neste perfil
  foco text[] not null default '{}',         -- sub-nichos em foco nesta rodada (vazio = todos)
  atualizado_em timestamptz not null default now()
);
create unique index if not exists hz_espiao_um_ativo on public.hz_espiao_perfis (ativo) where ativo;

create table if not exists public.hz_espiao_moldes (
  id bigserial primary key,
  perfil text not null references public.hz_espiao_perfis(id) on delete cascade,
  subnicho text,
  fonte text not null default 'manual',      -- biblioteca_anuncios | web | gravacao | manual
  url text, marca text, titulo text not null default '',
  resumo text,
  gancho text,                               -- o que acontece nos primeiros 3 segundos
  ritmo text,                                -- duração, cortes por segundo, pausas
  cores text,                                -- paleta, luz, contraste
  cortes text,                               -- tipos de corte, legendas, transições
  estrutura jsonb not null default '[]'::jsonb,  -- [{tempo, bloco, o_que_acontece}]
  por_que_funciona text,
  sinais text,                               -- evidência de que performa (dias no ar, versões, engajamento)
  nota smallint check (nota between 1 and 10),
  status text not null default 'novo' check (status in ('novo','salvo','descartado')),
  criado_por text not null default 'app',    -- madrugada | app
  created_at timestamptz not null default now()
);
create index if not exists hz_espiao_moldes_perfil on public.hz_espiao_moldes (perfil, created_at desc);
create unique index if not exists hz_espiao_moldes_url on public.hz_espiao_moldes (perfil, url) where url is not null;

create table if not exists public.hz_espiao_roteiros (
  id bigserial primary key,
  perfil text not null references public.hz_espiao_perfis(id) on delete cascade,
  molde_id bigint references public.hz_espiao_moldes(id) on delete set null,
  subnicho text,
  titulo text not null default '',
  gancho text,
  cenas jsonb not null default '[]'::jsonb,  -- [{tempo, fala, tela, corte}]
  legenda text, cta text,
  o_que_filmar text,                         -- lista prática de tomadas para a equipe
  edicao text,                               -- instruções de edição (ritmo, cores, legendas)
  status text not null default 'rascunho' check (status in ('rascunho','aprovado','gravado','publicado','descartado')),
  resultado text,                            -- o que aconteceu depois de publicado (alimenta o próximo molde)
  criado_por text not null default 'app',
  created_at timestamptz not null default now()
);
create index if not exists hz_espiao_roteiros_perfil on public.hz_espiao_roteiros (perfil, created_at desc);

create table if not exists public.hz_espiao_rodadas (
  id bigserial primary key,
  perfil text references public.hz_espiao_perfis(id) on delete cascade,
  resumo text, moldes int not null default 0, roteiros int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.hz_espiao_perfis   enable row level security;
alter table public.hz_espiao_moldes   enable row level security;
alter table public.hz_espiao_roteiros enable row level security;
alter table public.hz_espiao_rodadas  enable row level security;

drop policy if exists hz_esp_perf_sel on public.hz_espiao_perfis;
create policy hz_esp_perf_sel on public.hz_espiao_perfis for select using (public.hz_tem_modulo('espiao'));
drop policy if exists hz_esp_perf_upd on public.hz_espiao_perfis;
create policy hz_esp_perf_upd on public.hz_espiao_perfis for update using (public.hz_is_admin()) with check (public.hz_is_admin());

drop policy if exists hz_esp_mol_sel on public.hz_espiao_moldes;
create policy hz_esp_mol_sel on public.hz_espiao_moldes for select using (public.hz_tem_modulo('espiao'));
drop policy if exists hz_esp_mol_ins on public.hz_espiao_moldes;
create policy hz_esp_mol_ins on public.hz_espiao_moldes for insert with check (public.hz_tem_modulo('espiao'));
drop policy if exists hz_esp_mol_upd on public.hz_espiao_moldes;
create policy hz_esp_mol_upd on public.hz_espiao_moldes for update using (public.hz_tem_modulo('espiao')) with check (public.hz_tem_modulo('espiao'));
drop policy if exists hz_esp_mol_del on public.hz_espiao_moldes;
create policy hz_esp_mol_del on public.hz_espiao_moldes for delete using (public.hz_is_admin());

drop policy if exists hz_esp_rot_sel on public.hz_espiao_roteiros;
create policy hz_esp_rot_sel on public.hz_espiao_roteiros for select using (public.hz_tem_modulo('espiao'));
drop policy if exists hz_esp_rot_ins on public.hz_espiao_roteiros;
create policy hz_esp_rot_ins on public.hz_espiao_roteiros for insert with check (public.hz_tem_modulo('espiao'));
drop policy if exists hz_esp_rot_upd on public.hz_espiao_roteiros;
create policy hz_esp_rot_upd on public.hz_espiao_roteiros for update using (public.hz_tem_modulo('espiao')) with check (public.hz_tem_modulo('espiao'));
drop policy if exists hz_esp_rot_del on public.hz_espiao_roteiros;
create policy hz_esp_rot_del on public.hz_espiao_roteiros for delete using (public.hz_is_admin());

drop policy if exists hz_esp_rod_sel on public.hz_espiao_rodadas;
create policy hz_esp_rod_sel on public.hz_espiao_rodadas for select using (public.hz_tem_modulo('espiao'));

-- Troca o perfil ativo (só admin). p_dias = quantos dias o turno da madrugada fica nele.
create or replace function public.hz_espiao_ativar(p_perfil text, p_dias int default 7, p_foco text[] default '{}')
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.hz_is_admin() then raise exception 'apenas o administrador'; end if;
  if not exists (select 1 from hz_espiao_perfis where id = p_perfil) then raise exception 'perfil inexistente'; end if;
  update hz_espiao_perfis set ativo = false, ativo_ate = null where ativo and id <> p_perfil;
  update hz_espiao_perfis set ativo = true, ativo_ate = current_date + greatest(1, least(coalesce(p_dias, 7), 60)),
         foco = coalesce(p_foco, '{}'), atualizado_em = now()
  where id = p_perfil;
end $$;
revoke execute on function public.hz_espiao_ativar(text, int, text[]) from public, anon;
grant execute on function public.hz_espiao_ativar(text, int, text[]) to authenticated;

-- Perfis iniciais (só insere se ainda não existir; depois o admin edita pelo app)
insert into public.hz_espiao_perfis (id, nome, emoji, descricao, ativo, ativo_ate, config) values
('horizontal', 'T-Shirt Horizontal', '👕', 'Moda praia, fitness, camisaria para eventos, fardamento e corridas', true, current_date + 7, $j${
  "marca": "T-Shirt Horizontal (Maceió/AL) · Instagram @horizontalmodapraia",
  "objetivo": "Vender: B2C em moda praia e fitness; B2B (pedido em quantidade) em eventos, fardamento e corridas",
  "publico": "Nordeste, com foco em Alagoas e Pernambuco",
  "tom": "Confiante, praiano e direto; mostra a peça de verdade, no corpo e na fábrica",
  "subnichos": [
    {"nome": "Moda praia", "tipo": "B2C", "foco": "biquíni, maiô, saída de praia, moda praia masculina", "angulo": "corpo real, verão nordestino, provador, antes e depois do look"},
    {"nome": "Fitness", "tipo": "B2C", "foco": "top, legging, short, dry fit", "angulo": "teste de tecido (agacha, sua, não marca), treino real"},
    {"nome": "Camisaria para eventos", "tipo": "B2B", "foco": "congressos, igrejas, formaturas, aniversários, abadás, ações promocionais", "angulo": "do briefing à entrega: arte, estampa, grupo vestido no dia"},
    {"nome": "Fardamento", "tipo": "B2B", "foco": "empresas, escolas, órgãos públicos, segurança, saúde, restaurantes", "angulo": "durabilidade depois de 50 lavagens, padronização, prazo cumprido; decisor é RH, compras ou diretor"},
    {"nome": "Corridas", "tipo": "B2B", "foco": "kit atleta, camisa de corrida dry fit sublimada, assessorias esportivas, staff", "angulo": "a camisa vira lembrança da prova; decisor é o organizador ou a assessoria"}
  ],
  "palavras_chave": ["moda praia", "biquíni", "maiô", "saída de praia", "moda fitness", "legging", "camisa personalizada", "camisa para evento", "abadá", "fardamento", "uniforme empresarial", "uniforme escolar", "camisa de corrida", "kit atleta", "dry fit sublimado", "malharia", "confecção de uniformes"],
  "concorrentes": [],
  "referencias": [],
  "fontes": ["Biblioteca de Anúncios da Meta (anúncios ativos há mais tempo = anúncios que dão lucro)", "Pesquisa web e TikTok/Reels de referência", "Gravações de tela enviadas pela equipe"],
  "restricoes": ["Copiar estrutura, ritmo e gancho; nunca a arte, a marca, a foto ou o texto de terceiros", "Não prometer prazo ou preço fora da tabela da fábrica", "Mostrar sempre o produto real da Horizontal"],
  "metricas": ["B2C: cliques no link, mensagens no WhatsApp, vendas", "B2B: pedidos de orçamento pelo link do vendedor"]
}$j$::jsonb),
('igreen', 'iGreen Energy', '⚡', 'Desconto na conta de luz: empresas de alto consumo e residencial', false, null, $j${
  "marca": "iGreen Energy · licenciado Luiz Castro",
  "objetivo": "Gerar contatos (leads) de quem paga conta de luz e quer desconto sem obra e sem investimento",
  "publico": "Alagoas e Pernambuco",
  "tom": "Claro, sem jargão, com números de conta de luz reais; confiança acima de euforia",
  "subnichos": [
    {"nome": "Alto consumo (empresas)", "tipo": "B2B", "foco": "padarias, supermercados, academias, clínicas, hotéis, restaurantes, indústrias", "angulo": "custo fixo e margem: quanto da conta de luz volta para o caixa por ano; decisor é o dono ou o financeiro"},
    {"nome": "Residencial", "tipo": "B2C", "foco": "famílias com conta alta (ar-condicionado, chuveiro, home office)", "angulo": "desconto na conta sem placa no telhado, sem obra e sem investimento; mostrar a fatura"},
    {"nome": "Licenciados", "tipo": "Rede", "foco": "pessoas interessadas em ser licenciadas", "angulo": "renda recorrente; só usar se o admin colocar em foco", "opcional": true}
  ],
  "palavras_chave": ["desconto conta de luz", "energia solar sem investimento", "geração distribuída", "energia por assinatura", "conta de luz alta", "economia de energia empresa", "iGreen Energy"],
  "concorrentes": [],
  "referencias": [],
  "fontes": ["Biblioteca de Anúncios da Meta (energia por assinatura, energia solar compartilhada, cooperativas de energia)", "Pesquisa web", "Gravações de tela enviadas pela equipe"],
  "restricoes": ["Nunca prometer percentual de desconto que não seja o oficial vigente da iGreen", "Não usar nome ou logo da distribuidora (Equatorial, Neoenergia) como se fosse parceria", "Sem 'energia grátis' ou promessa enganosa", "Dados de clientes só com consentimento (LGPD)"],
  "metricas": ["Contas de luz recebidas pelo link de captação", "Mensagens no WhatsApp", "Custo por contato"]
}$j$::jsonb),
('evolucao', 'Equipe Evolução', '✝️', 'Alcançar pessoas e levar a Palavra: evangelismo, células e discipulado', false, null, $j${
  "marca": "Equipe Evolução · ministério (Maceió e Pilar)",
  "objetivo": "Alcance com propósito: levar a Palavra de Deus a quem ainda não conhece e trazer pessoas para as células",
  "publico": "Maceió, Pilar e quem chegar pelo digital",
  "tom": "Verdadeiro, acolhedor e direto; a forma se adapta, a mensagem não (1 Coríntios 9:22)",
  "subnichos": [
    {"nome": "Evangelismo", "tipo": "Alcance", "foco": "quem não conhece Jesus ou se afastou", "angulo": "dor real, esperança real, versículo no centro; convite simples"},
    {"nome": "Células", "tipo": "Convite", "foco": "pessoas da cidade que podem visitar uma célula", "angulo": "mostrar a mesa, a casa e as pessoas; 'você tem lugar aqui'"},
    {"nome": "Discipulado", "tipo": "Edificação", "foco": "membros e novos convertidos", "angulo": "ensino curto e prático, um princípio por vídeo"},
    {"nome": "Jovens", "tipo": "Alcance", "foco": "adolescentes e jovens", "angulo": "linguagem atual sem diluir a verdade"}
  ],
  "palavras_chave": ["pregação curta", "devocional", "versículo do dia", "testemunho", "célula", "evangelismo", "igreja em Maceió", "palavra de Deus"],
  "concorrentes": [],
  "referencias": [],
  "fontes": ["Pesquisa web e Reels/TikTok de ministérios de referência", "Biblioteca de Anúncios da Meta (campanhas de igrejas e eventos cristãos)", "Gravações de tela enviadas pela equipe"],
  "restricoes": ["Fidelidade bíblica: todo versículo com referência e no contexto", "Sem sensacionalismo, manipulação emocional ou promessa de prosperidade", "Não expor pessoas, testemunhos ou rostos sem autorização", "O molde dita o formato; a Escritura dita o conteúdo"],
  "metricas": ["Compartilhamentos e salvamentos", "Mensagens no direct", "Visitas às células"]
}$j$::jsonb)
on conflict (id) do nothing;

-- Admin passa a ver o módulo; vendedores só se o admin liberar "espiao".
