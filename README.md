# Radar Energia · AL e PE

Prospecção de empresas com perfil de alto consumo de energia em Alagoas e Pernambuco, com CRM e captação de clientes pela fatura (dentro da LGPD). Mesma engenharia da Vila Evolução: GitHub Pages + Supabase, tudo no plano gratuito.

## O que tem
- **Buscar**: estado → cidade → segmento → faixa de conta estimada. Cada empresa mostra CNPJ, endereço, telefone e e-mail cadastrados na Receita e a **estimativa** de conta por segmento e porte (`data/segmentos.json`).
- **Enviar proposta**: abre o WhatsApp com a mensagem do licenciado (editável em Conta) e já coloca a empresa no CRM como "Contatado".
- **CRM**: Novo → Contatado → Proposta → Negociando → Fechado/Perdido, valor real da fatura, anotações e data de retorno. Uma empresa fica com um licenciado por vez; os outros veem "Em atendimento".
- **Funil iGreen no CRM** (dez/2026, trazido do antigo iGreen CRM): situação oficial do cadastro na iGreen (001 contato recebido … 100 cliente ativo, 200 licenciado ativo, 999 perdido), pendências, origem (base, link, anúncio Meta, indicação, porta a porta…), tipo (cliente, candidato a licenciado, time de captação), campanha, **＋ Novo lead** para quem não vem da base, painel do funil e planilha CSV. A situação na iGreen ajusta a etapa de venda sozinha. Banco: `supabase/igreen_funil.sql`. Teste com dados simulados: `tests/crm_igreen.html`.
- **Simulador de economia** (dez/2026, trazido do site iGreen Energia): na página pública de captação, o cliente arrasta o valor da conta e vê a economia estimada (até 15%, como no site); o valor já vai para o formulário.
- **Espião** (barra de baixo): o mesmo Espião do Radar Horizontal (`horizontal/espiao.js`), aberto só no perfil `igreen`. Licenciados ativos do Radar veem moldes, roteiros e a última varredura do perfil iGreen (`supabase/igreen_espiao.sql`); a IA (Analisar, Gerar roteiro) e "Ativar perfil" seguem só para quem tem o Espião no Radar Horizontal, porque usam a chave de IA e a rodada de lá.
- **Captar**: link pessoal do licenciado (`?ref=ID`). O cliente (empresa ou pessoa física) envia a conta de luz e aceita o termo de consentimento. É o único lugar com consumo **real**.
- **Admin**: libera licenciados, muda papéis, vê totais, atualizações da base e pedidos de exclusão.
- **Exclusão LGPD**: página pública `?sair` remove CNPJ, telefone ou e-mail da base (e continua removido nas próximas atualizações).

## De onde vêm os dados
Dados abertos do CNPJ da Receita Federal (empresas ativas, CNAE principal nos segmentos de `data/segmentos.json`, sem administração pública). Não existe fonte pública de consumo de energia por empresa: o valor da busca é estimativa e sempre aparece com esse rótulo.

## Atualização automática
`.github/workflows/atualizar-dados.yml` roda todo dia 22 (ou manualmente em Actions → Run workflow):
1. acha o mês mais recente publicado pela Receita;
2. baixa e filtra os 10 arquivos de Estabelecimentos e os 10 de Empresas (em paralelo);
3. junta tudo, estima a conta, comprime e **criptografa** (AES-256 + RSA, chave pública em `tools/chave_publica.pem`);
4. publica o pacote no ramo `dados` e chama a função `importar` do Supabase, a única que lê a chave privada (guardada na tabela interna `config_privada`, sem acesso público).

## Estrutura
- `index.html`, `config.js`, `supabase.js`, ícones e manifest: o app (GitHub Pages, raiz do ramo `main`).
- `supabase/schema.sql`: tabelas, regras de acesso (RLS), bucket privado `faturas`.
- `supabase/functions/importar`: importação do pacote criptografado.
- `tools/receita.py`: robô da Receita. `tests/mobile.py`: teste ponta a ponta no celular (Supabase simulado).

## Primeiro acesso
A primeira conta criada vira administrador. As seguintes ficam pendentes até o admin liberar.

---

# Radar Horizontal · camisaria e fardamento (pasta `horizontal/`)

Segundo radar no mesmo repositório e no mesmo projeto Supabase (o plano gratuito só permite 2 projetos). Tabelas com prefixo `hz_`, equipe e regras de acesso próprias. App: `horizontal/index.html` (publicado em `/radar-energia/horizontal/`).

## O que tem
- **Buscar**: estado → cidade → segmento → potencial de peças/ano. Segmentos: igrejas, escolas, faculdades, órgãos públicos e secretarias, **corridas e eventos esportivos**, organizadores de eventos, agências de promoção, clubes, academias, associações e sindicatos, e fardamento corporativo (segurança, limpeza, construção, saúde, restaurantes e hotéis, varejo, transporte, usinas). 🔥 marca o segmento que está na **época de compra** (meses em `data/segmentos_hz.json`).
- **Licitações**: compras públicas de AL e PE com proposta em aberto no PNCP que citam camisa, fardamento, uniforme, abadá, vestuário, jaleco ou colete. Status da equipe (nova, analisando, vamos participar, descartada) e "Levar ao CRM".
- **CRM**: Novo → Contatado → Orçamento enviado → Negociando → Fechado/Perdido, com produto, quantidade, valor do pedido e data do evento.
- **Orçamentos**: link pessoal do vendedor (`horizontal/?ref=ID`). O cliente escolhe o tipo (igreja, escola, evento ou corrida…), modelo, quantidade, data, manda a arte e aceita o termo LGPD.
- **Admin**: libera vendedores, totais, atualizações (Receita e PNCP), pedidos de exclusão.
- **LGPD**: a página `?sair` vale para os dois radares (um pedido de exclusão tira o CNPJ/telefone/e-mail das duas bases).

## Dados
- **Receita Federal**: `.github/workflows/atualizar-horizontal.yml` roda todo dia 23 (um dia depois do Radar Energia) com `tools/receita_hz.py`, que reaproveita o download e a criptografia de `tools/receita.py`. Pacote no ramo `dados-hz`, importado pela função `importar-hz`. Órgãos públicos entram (compram por licitação).
- **PNCP**: função `licitacoes-hz`, agendada pelo `pg_cron` a cada 6 minutos entre 07h e 08h e entre 13h e 14h (Maceió). Trabalha em fatias de ~100 s (o PNCP é lento e limita rajadas) e guarda onde parou em `hz_estado`.
- **Potencial de peças/ano** é estimativa por CNAE e porte; ajuste os números em `data/segmentos_hz.json` (o robô roda de novo sozinho quando o arquivo muda).

## Banco
`supabase/horizontal.sql` (pode rodar de novo). Teste no celular: `python tests/mobile_hz.py`.

## Venda e produção (dez/2026)
- **Orçamento em PDF** no modelo da Horizontal (CRM → Enviar orçamento), **grade de tamanhos** por link público (`?grade=`), **Pix da entrada** com copia e cola e **tabelas de medidas** (`horizontal/medidas/`, geradas por `tools/medidas_hz.py` a partir de `data/medidas_hz.json`). Banco: `supabase/horizontal_orcamento.sql`.
- **Guia** (`horizontal/guia.js`): licitação do cadastro ao pagamento, fisco e jurídico, calculadora de preço mínimo e pasta de documentos com vencimentos.
- **Custos** (`horizontal/custos.js`): calculadora têxtil (tecido com perda, ribana, aviamentos, personalização, corte, costura, embalagem, frete, impostos e margem); modelos salvos em `hz_config.custos_modelos`.
- **Secretária de licitações**: página no claude.ai que lê o edital em PDF e monta o dossiê (link nas abas Licitações e Guia).
- **Secretária dentro do app** (`horizontal/secretaria.js`): busca os arquivos da licitação no PNCP (função `pncp-arquivos`), lê os PDFs/ZIP no celular (pdf.js e JSZip locais) e pede o dossiê à IA (função `secretaria-hz`, chave cadastrada pelo admin no cofre `config_privada`). Dossiês em `hz_dossies`, uso em `hz_ia_uso`.
  Aceita 3 IAs, reconhecidas pelo começo da chave (`supabase/horizontal_ia_multi.sql`): **Gemini** `AIza…` (cota grátis, modelo `gemini-3.5-flash`, reserva `gemini-2.5-flash`), **GPT** `sk-…`/`sk-proj-…` (`gpt-6.1-terra`) e **Claude** `sk-ant-…` (`claude-sonnet-5-5`). Para trocar o modelo, grave `ia_modelo` em `config_privada`. O passo a passo de cada chave está no app (Admin → Secretária).
- **Barra de baixo**: no máximo 5 botões; com mais abas liberadas, Secretária, Treino, Custos, Guia e Admin vão para **☰ Mais**.
- **Convite de funcionário** (Admin → Equipe): link `?convite=` que já entra liberado, mensagem de WhatsApp com o passo a passo para instalar o app; `sw.js` + manifest permitem instalar. Banco: `supabase/horizontal_equipe_ia.sql`.
- **Versão do vendedor** (`supabase/horizontal_modulos.sql`): cada perfil tem `modulos`; o admin escolhe no convite ou em Admin → Equipe → Acessos ("Só vendas" ou "Vendas + licitações"). O banco também barra (licitações, dossiês, custos). Bloquear/Reativar acesso e "Ver o app como vendedor" no Admin.
- **Treino** (`horizontal/treino.js`, `supabase/horizontal_treinamento.sql`): 11 aulas com quiz (marca, fibras, malhas, gramatura, estamparia, camisaria, modelagem, indicação por cliente, regras de ouro, processo, objeções); progresso por vendedor no Admin.

- **Cadastro por convite sem e-mail** (`supabase/functions/hz-cadastro`, pública, `verify_jwt` desligado): com um código de convite válido, cria a conta já confirmada (ou confirma uma conta antiga que ficou presa) e o app entra direto. Correção da liberação em `supabase/horizontal_convite_libera.sql`.
- **Peças salvas na aba Custos** (`horizontal/custos.js`, tabela `hz_pecas` em `supabase/horizontal_pecas.sql`): cada peça guarda a ficha de custo completa, pode ser aberta e atualizada (com motivo) e mantém histórico de preço (últimas 30 versões). Tabela de preço sugerido por faixa: 1–9 (40%), 10–29 (32%), 30–49 (28%), 50–99 (25%), 100–299 (22%), 300–499 (20%), 500–999 (18%), 1.000+ (15%), editáveis por peça; preço na fábrica, calculado no menor número da faixa, frete de entrega à parte. Sem a tabela no banco, as peças ficam no celular e sobem sozinhas quando ela existir.
- **Conversa com o cliente dentro do app** (`horizontal/conversa.js`, `supabase/horizontal_conversas.sql`): cada cliente do CRM tem a tela `#conversa/<id>` com orçamento, Pix, grade, arte para aprovação e link da conversa. O cliente conversa sem login em `?chat=<token>` (RPCs `hz_chat_abrir`, `hz_chat_enviar`, `hz_chat_aprovar_arte`). Mensagens em `hz_mensagens`; vendedor vê as dele, admin vê todas (Admin → Conversas da equipe). Orçamento, Pix, grade e arte aprovada também vão ao WhatsApp do cliente.
- **Avisos no celular (Web Push)**: inscrições em `hz_push`; gatilhos em `hz_mensagens`/`hz_leads` chamam a função `push-hz` via pg_net (segredo `push_segredo` no cofre). VAPID e criptografia aes128gcm feitos com WebCrypto em `supabase/functions/push-hz/webpush.ts` (conferidos com a biblioteca Python `http_ece`). Chave pública no `conversa.js`; privada só em `config_privada.vapid_privada`. Admin escolhe os tipos em Admin → Avisos.
- **Preço sugerido no orçamento**: `hz_precos_sugeridos()` entrega ao vendedor só nome e tabela de preço por faixa (coluna `hz_pecas.tabela`), nunca a ficha de custos. Abaixo do sugerido o editor alerta e o aviso ao admin sinaliza.

## Espião de conteúdo (menu "Mais", dez/2026)
Engenharia reversa do que performa no nicho e roteiros novos no mesmo padrão (`horizontal/espiao.js`, banco `supabase/horizontal_espiao.sql`).
- **Perfis** (`hz_espiao_perfis`): `horizontal` (moda praia, fitness, camisaria para eventos, fardamento, corridas), `igreen` (alto consumo e residencial) e `evolucao` (evangelismo, células, discipulado, jovens). O admin edita tudo em Espião → Config (sub-nichos, palavras-chave, concorrentes, restrições).
- **Perfil ativo**: o admin escolhe em Espião → "Ativar este perfil" (dias e sub-nichos em foco, função `hz_espiao_ativar`). Só um perfil fica ativo por vez.
- **Turno da madrugada**: tarefa agendada no Claude (todo dia 03:18, Maceió) lê o perfil ativo, varre a Biblioteca de Anúncios da Meta e a web, grava moldes (`hz_espiao_moldes`), roteiros (`hz_espiao_roteiros`) e o registro da rodada (`hz_espiao_rodadas`).
- **No app**: Moldes (gerar roteiro, salvar, descartar), Roteiros (status rascunho → publicado, copiar/enviar, resultado), Analisar (a equipe descreve uma referência e a IA faz o molde, função `espiao-hz`, mesma chave da Secretária).
- Módulo `espiao` na liberação de acessos; sempre dentro do "Mais" (`NAV_SO_MAIS`). Teste: `python tests/mobile_espiao.py`.

---

# BlackBelt The mayors · Taekwondo (pasta `taekwondo/`)

Estudo de adversários e análise de lutas. Mesmo repositório e mesmo projeto Supabase (limite de 2 projetos gratuitos), com tabelas `tk_*`, equipe e regras próprias. Publicado em `/radar-energia/taekwondo/`.

- **Adversários e atletas** por sexo, classe e categoria, com ficha técnica, histórico por ano e plano de luta (`js/lutadores.js`, `js/confronto.js`).
- **Análise de vídeo** (`js/analise.js`, `js/video.js`): marcação de lances, linha do tempo e estatística. Origens: YouTube, Google Drive e arquivo do aparelho (não é enviado). Golpes, pontos e exercícios ficam em `js/catalogo.js` (pontuação WT 2026).
- **Link do atleta** (`?atleta=CODIGO`, `js/portal.js`): autorização de imagem, envio da luta e relatório.
- **Acesso**: o dono entra com a conta dele; professor entra por convite (`?convite=`, função `tk-cadastro`).
- **Banco**: `supabase/taekwondo.sql` (pode rodar de novo).

## Estacionamento Parada 10 (`parada10/`)
App do estacionamento: pátio, entrada e saída por placa, ticket no WhatsApp, caixa por funcionário, serviços e mensalistas. Endereço: https://luizcastrosax.github.io/radar-energia/parada10/
- Banco isolado no schema `parada10` (`supabase/parada10.sql`), sem relação com as tabelas dos outros apps. O navegador só chama `p10_api` (equipe, com sessão) e `p10_ticket` (cliente, com o código do ticket).
- Acesso próprio, fora do Supabase Auth: funcionário com PIN de 6 números, administrador com senha.
- Modo teste (`teste = true`) separa os registros de treino do pátio, do caixa e do painel.

## Castro Performance (`trafego/`, antes Gestor de Tráfego)
Campanhas, contatos e planos de anúncio de todos os negócios (Google Ads, Meta Ads, YouTube e TikTok Ads). Endereço: https://luizcastrosax.github.io/radar-energia/trafego/
- Entra com a conta do Radar Energia, só administrador. Tabelas `gt_*` (`supabase/trafego.sql`), sem alterar as dos outros apps.
- **Contatos**: `gt_absorver()` copia os cadastros de `captacoes` (só leitura) para `gt_contatos`, com campanha e rede. Conversas que só existem no WhatsApp são adicionadas à mão.
- **Estratégia**: `js/modelos.js` (tipos de negócio) e `js/motor.js` (divisão da verba, custo ideal por contato, semáforo). Regras abertas, sem IA paga.
- **Números**: `gt_metricas` (um registro por campanha e dia) e `gt_config.atualizado_em` são gravados pelo Claude, que lê o Meta e o Google. O app não publica anúncio: plano aprovado é publicado no Claude, com ok do Luiz.
- Testes: `node tests/trafego.mjs` e `python3 tests/mobile_trafego.py`.
- **Criativos** (`js/criativos.js`, `js/arte.js`, `js/video.js`, tabela `gt_criativos`): artes em canvas e vídeo MP4 (WebCodecs + Mediabunny, licença MPL-2.0 em `lib/`) feitos no aparelho e guardados no bucket `criativos`, pasta `trafego/`. As medidas de cada rede ficam em `FORMATOS`.
- **Vídeo no YouTube**: o anúncio usa o link do YouTube salvo no criativo. Teste no celular: `python3 tests/mobile_trafego.py <saída> <foto1> <foto2>`.
- **Método completo** (`js/gestao.js`, `js/conhecimento.js`, `js/calculos.js`): diagnóstico, metas, indicadores, retornos com cadência, roteiros, conteúdo, palavras (`dados/palavras.json`, Google Ads), testes A/B, tarefas, relatório em PDF e central das 12 áreas. Teste das contas: `node tests/calculos.mjs`.
- `gt_horizontal()` só lê um resumo do CRM da camisaria. Marca: `logo.png` e `icone-*.png`, recortados do arquivo original do Luiz.
- **Atualização diária**: tarefa agendada no Claude (06:41, Maceió) lê o Meta e o Google e grava com `gt_gravar_numeros()`. Não altera anúncio nem verba.
- **Medição nas páginas de captura** (`divulgacao/index.html`): o Pixel e a tag do Google só carregam depois do aceite da pessoa. Teste: `python3 tests/medicao.py`.
