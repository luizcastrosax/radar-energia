/* Horizontal Company · Guia de licitações (aba "Guia")
   Conteúdo didático do início ao pagamento, com olhar de contador.
   Base: Lei 14.133/2021, LC 123/2006 (arts. 42–49), Decreto 12.807/2025 (valores de 2026),
   IN RFB 1.234/2012 (retenções) e orientações do TCU. O edital de cada licitação sempre prevalece. */
'use strict';
window.GUIA = {
  atualizado: 'dezembro de 2026',
  linha: ['Preparar a empresa', 'Achar a licitação', 'Ler o edital', 'Formar o preço', 'Cadastrar a proposta', 'Disputa de lances', 'Habilitação e amostra', 'Recurso', 'Ata ou contrato', 'Empenho e entrega', 'Nota fiscal', 'Receber o pagamento'],
  docs: [
    ['cnpj', 'Cartão CNPJ com CNAE de confecção/comércio de vestuário', 'Receita Federal', 'O objeto da licitação precisa combinar com as atividades do CNPJ.'],
    ['contrato', 'Contrato social e todas as alterações (ou a consolidação)', 'Junta Comercial', ''],
    ['socios', 'RG e CPF dos sócios / administrador', '', ''],
    ['govbr', 'Conta gov.br nível prata ou ouro do responsável', 'gov.br', 'Nível bronze não acessa o SICAF.'],
    ['sicaf', 'Cadastro no SICAF (Compras.gov.br)', 'gov.br/compras', 'Gratuito. Desconfie de sites que cobram pelo cadastro.'],
    ['federal', 'Certidão federal (Receita + PGFN, inclui INSS)', 'Receita Federal', 'Validade de 180 dias.'],
    ['fgts', 'Certificado de Regularidade do FGTS (CRF)', 'Caixa', 'Validade de 30 dias: é a que mais vence.'],
    ['cndt', 'Certidão Negativa de Débitos Trabalhistas (CNDT)', 'TST', 'Validade de 180 dias.'],
    ['estadual', 'Certidão de débitos estaduais', 'SEFAZ-AL', ''],
    ['municipal', 'Certidão de débitos municipais', 'Prefeitura da sede', ''],
    ['falencia', 'Certidão negativa de falência e recuperação judicial', 'TJ-AL', 'Muitos editais exigem emissão nos últimos 30 ou 90 dias.'],
    ['balanco', 'Balanço patrimonial e DRE dos 2 últimos exercícios, assinados pelo contador', 'Contador', 'Comprova a saúde financeira (índices de liquidez).'],
    ['atestados', 'Atestados de capacidade técnica (clientes que já compraram camisas)', 'Clientes', 'Peça a igrejas, escolas e empresas: papel timbrado, CNPJ, quantidade, tipo de peça, data e assinatura.'],
    ['alvara', 'Alvará de funcionamento e inscrição estadual', 'Prefeitura / SEFAZ', ''],
    ['simples', 'Comprovante de opção pelo Simples Nacional (se for o caso)', 'Portal do Simples', 'Usado para afastar retenções de impostos no pagamento.'],
  ],
  secoes: [
    {
      id: 'mapa', icone: '🗺️', titulo: 'Comece aqui: o caminho inteiro em 1 minuto',
      html: `<p>Vender para o governo é como uma corrida com várias etapas: quem pula uma etapa é desclassificado, mesmo com o melhor preço. O caminho é sempre este:</p>
      <ol><li><b>Preparar a empresa</b>: documentos em dia e cadastro nos portais. Faça uma vez e mantenha atualizado.</li>
      <li><b>Achar a licitação</b>: o Radar já faz isso na aba Licitações.</li>
      <li><b>Ler o edital</b>: descobrir o que pedem, até quando e com quais documentos.</li>
      <li><b>Formar o preço</b>: saber o menor valor que ainda dá lucro <i>antes</i> da disputa.</li>
      <li><b>Cadastrar a proposta</b> no portal indicado no edital, antes da data de abertura.</li>
      <li><b>Disputa de lances</b>: no dia e hora marcados.</li>
      <li><b>Habilitação</b>: o pregoeiro confere seus documentos (e às vezes pede amostra).</li>
      <li><b>Recurso</b>: se alguém contestar, ou se você contestar.</li>
      <li><b>Ata ou contrato</b>: o documento que garante a venda.</li>
      <li><b>Empenho e entrega</b>: só produza quando o órgão emitir o empenho ou a ordem de fornecimento.</li>
      <li><b>Nota fiscal</b> com os dados certos.</li>
      <li><b>Pagamento</b>: liquidação e fila de pagamento.</li></ol>
      <div class="note gold">Regra de ouro: <b>o edital manda</b>. Este guia explica a regra geral (Lei 14.133/2021); se o edital disser diferente, vale o edital. Na dúvida, pergunte ao pregoeiro por escrito (pedido de esclarecimento).</div>`
    },
    {
      id: 'preparar', icone: '🗂️', titulo: '1. Preparar a empresa (faça uma vez, mantenha sempre)',
      html: `<p><b>Por que isso vem primeiro?</b> Na hora da disputa não dá tempo de tirar certidão. Empresa que vence com certidão vencida pode ser inabilitada e o item vai para o segundo colocado.</p>
      <h4>Passo a passo</h4>
      <ol><li><b>Conta gov.br prata ou ouro</b> do sócio responsável. Suba o nível pelo app gov.br (validação pelo banco ou biometria).</li>
      <li><b>SICAF</b>: entre em gov.br/compras → Fornecedor → "Entrar com gov.br" e cadastre a empresa. É gratuito e é o "RG do fornecedor" no governo federal. Muitas prefeituras e estados aceitam o SICAF como prova de documentos.</li>
      <li><b>Portais das prefeituras</b>: cada edital informa em qual plataforma a disputa acontece (Compras.gov.br ou plataformas privadas). Cadastre-se com <b>pelo menos 3 dias de antecedência</b>: algumas liberam o acesso só depois de conferir os documentos.</li>
      <li><b>Monte a pasta de documentos</b> (lista abaixo, com as datas de vencimento) e salve tudo em PDF numa pasta no celular e no computador.</li>
      <li><b>Atestados de capacidade técnica</b>: é aqui que a Horizontal ganha vantagem. Toda igreja, escola ou empresa que já comprou camisas pode assinar um atestado. Peça sempre que entregar um pedido grande.</li></ol>
      <div class="note">💡 <b>Olho de contador:</b> o balanço precisa estar registrado/assinado e os índices (liquidez geral, corrente) costumam ter que ser maiores que 1. Se a empresa tem prejuízo acumulado ou patrimônio líquido baixo, converse com o contador <i>antes</i> de entrar em licitação grande: o edital pode exigir capital mínimo ou patrimônio líquido de até 10% do valor estimado.</div>
      <div id="docsBox"></div>`
    },
    {
      id: 'achar', icone: '🔎', titulo: '2. Achar a licitação certa',
      html: `<ol><li>Abra a aba <b>Licitações</b> do Radar: ela mostra as compras de AL e PE com proposta aberta que falam de camisa, fardamento, uniforme, abadá ou vestuário.</li>
      <li>Leia o <b>objeto</b> e veja o <b>prazo</b>. Vermelho = encerra em até 3 dias: só entre se os documentos já estiverem prontos.</li>
      <li>Toque em <b>📄 Edital no PNCP</b> e baixe o edital e o <b>Termo de Referência</b> (é ali que estão as especificações das peças).</li>
      <li>Marque o status <b>Analisando</b> para a equipe saber que alguém está olhando.</li></ol>
      <h4>Filtro rápido: vale a pena?</h4>
      <ul><li>✅ Tem item/lote só de vestuário que a fábrica produz (camisa, polo, calça, boné, colete).</li>
      <li>✅ Prazo de entrega compatível com a capacidade da fábrica.</li>
      <li>⚠️ Lote misturando itens que você não fabrica (sapato, mochila, cama, mesa e banho): só vale se tiver parceiro confiável para revender esses itens.</li>
      <li>⚠️ Entrega em outro estado: inclua o frete no preço.</li>
      <li>❌ Prazo de entrega impossível: não entre. Atrasar gera multa e pode gerar impedimento de licitar.</li></ul>
      <div class="note">📌 <b>Dispensa eletrônica</b> é a "licitação expressa": compras menores, com disputa rápida. Em 2026 o limite para compras é <b>R$ 65.492,11</b> (Decreto 12.807/2025). Ótima porta de entrada para pegar os primeiros atestados com o governo.</div>`
    },
    {
      id: 'edital', icone: '📑', titulo: '3. Ler o edital sem se perder',
      html: `<p>O edital parece enorme, mas você só precisa achar <b>10 respostas</b>. Anote cada uma no CRM (botão "Status e anotações" da licitação):</p>
      <ol><li><b>Item ou lote</b> que interessa, com quantidade e unidade.</li>
      <li><b>Especificação</b> no Termo de Referência: tecido (algodão, PV, dry fit), gramatura, cor, gola, tipo de estampa (silk, DTF, sublimação, bordado), tamanhos e grade.</li>
      <li><b>Amostra?</b> Se pedirem, o prazo costuma ser curto. Deixe uma peça-piloto pronta.</li>
      <li><b>Exclusivo para ME/EPP?</b> Itens de até R$ 80 mil podem ser só para micro e pequenas empresas, e em bens divisíveis pode haver <b>cota reservada</b> de até 25%.</li>
      <li><b>Registro de preços (SRP)?</b> Se for, o órgão <i>não é obrigado</i> a comprar tudo: ele pede aos poucos durante a validade da ata. Não compre tecido para a quantidade total antes do primeiro pedido.</li>
      <li><b>Prazo e local de entrega</b> (dias corridos ou úteis, contados do empenho ou da ordem).</li>
      <li><b>Documentos de habilitação</b> pedidos (compare com a sua pasta).</li>
      <li><b>Critério</b>: menor preço por item, por lote ou maior desconto.</li>
      <li><b>Forma e prazo de pagamento</b>.</li>
      <li><b>Data, hora e plataforma</b> da sessão, e o prazo para enviar proposta.</li></ol>
      <div class="note">❓ Algo confuso? Faça um <b>pedido de esclarecimento</b> ou, se a regra estiver errada ou restringir a concorrência, uma <b>impugnação</b>. Prazo: até <b>3 dias úteis antes</b> da abertura (art. 164). É gratuito e por escrito.</div>`
    },
    {
      id: 'preco', icone: '🧮', titulo: '4. Formar o preço (a parte do contador)',
      html: `<p>Jesus já ensinava: antes de construir a torre, sente-se e calcule o custo, para não começar e não conseguir terminar (Lucas 14:28-30). Na licitação é igual: <b>quem decide o preço mínimo na hora do lance é a emoção; quem decide antes é a planilha.</b></p>
      <h4>Monte o custo de 1 peça</h4>
      <ol><li><b>Matéria-prima</b>: tecido (quantas peças saem de 1 kg ou de 1 metro), linha, etiqueta, gola/punho, aviamentos.</li>
      <li><b>Personalização</b>: DTF, silk, sublimação ou bordado por peça (frente e costas contam separado).</li>
      <li><b>Mão de obra</b>: corte, costura, acabamento (por peça ou rateio da folha).</li>
      <li><b>Embalagem e etiquetagem</b> exigidas no edital.</li>
      <li><b>Frete</b> até o local de entrega (divida pelo total de peças).</li></ol>
      <h4>Depois, o que vem por cima</h4>
      <ul><li><b>Despesas fixas rateadas</b> (aluguel, energia, administrativo): em % do preço.</li>
      <li><b>Impostos</b>: no Simples Nacional, use a <b>alíquota efetiva</b> do mês (pergunte ao contador; muda com o faturamento dos últimos 12 meses). Em 2026, empresa do Simples ainda não precisa destacar CBS/IBS na nota; isso passa a valer em 2027.</li>
      <li><b>Custo financeiro</b>: o governo paga depois da entrega. Se você paga o tecido hoje e recebe em 45–60 dias, isso tem custo.</li>
      <li><b>Margem</b> de lucro.</li></ul>
      <div class="card" id="calc" style="margin-top:10px">
        <h3>Calculadora do preço mínimo</h3>
        <div class="row"><div><label>Custo direto por peça (R$)</label><input id="c_custo" inputmode="decimal" value="22,00"></div><div><label>Frete por peça (R$)</label><input id="c_frete" inputmode="decimal" value="1,00"></div></div>
        <div class="row"><div><label>Impostos (%)</label><input id="c_imp" inputmode="decimal" value="8"></div><div><label>Despesas fixas (%)</label><input id="c_desp" inputmode="decimal" value="10"></div><div><label>Margem (%)</label><input id="c_marg" inputmode="decimal" value="15"></div></div>
        <div class="row"><div><label>Dias até receber</label><input id="c_dias" inputmode="numeric" value="45"></div><div><label>Custo do dinheiro (% ao mês)</label><input id="c_juros" inputmode="decimal" value="2"></div></div>
        <div class="stat" style="margin-top:12px"><div><b id="c_min">—</b><span>preço mínimo por peça (lucro zero)</span></div><div><b id="c_alvo">—</b><span>preço com a margem</span></div></div>
        <p class="lead" style="margin-top:10px;font-size:13px" id="c_exp"></p>
        <div class="note gold">Na disputa, <b>nunca dê lance abaixo do preço mínimo</b>. Escreva esse número num papel antes de a sessão começar.</div>
      </div>
      <div class="note">⚠️ <b>Preço inexequível</b>: se o seu preço ficar muito abaixo do estimado pelo órgão, o pregoeiro pode pedir que você prove que consegue cumprir. Guarde esta planilha de custos: ela é a sua defesa.</div>`
    },
    {
      id: 'proposta', icone: '📝', titulo: '5. Cadastrar a proposta no portal',
      html: `<ol><li>Entre no portal indicado no edital <b>com antecedência</b> (não deixe para a última hora: sistemas ficam lentos perto do prazo).</li>
      <li>Procure a licitação pelo número ou pela UASG/órgão.</li>
      <li>Para cada item: <b>valor unitário</b> (o sistema calcula o total), <b>marca</b> (ex.: "Horizontal" ou "própria"), <b>modelo/fabricante</b> e a <b>descrição</b> do que você vai entregar, conferindo com a especificação.</li>
      <li>Marque a declaração de <b>ME/EPP</b> (se a empresa é) e as declarações padrão (não emprega menor, cumpre cota de PcD, proposta independente etc.). Declaração falsa gera sanção.</li>
      <li>Anexe o que o edital pedir nesta fase (alguns pedem só depois, na habilitação).</li>
      <li>Confirme e <b>baixe o comprovante</b>.</li></ol>
      <div class="note">💡 O valor que você coloca aqui é o <b>lance inicial</b>. Não precisa ser o seu mínimo: deixe espaço para a disputa, mas não exagere (alguns sistemas desclassificam propostas muito acima do estimado).</div>`
    },
    {
      id: 'lances', icone: '⚡', titulo: '6. A sessão de lances (pregão eletrônico)',
      html: `<ol><li>Entre <b>15 minutos antes</b>, com o papel do preço mínimo ao lado.</li>
      <li>O pregoeiro abre e começa a fase de lances. Os modos mais comuns:
        <ul><li><b>Aberto</b>: todos dão lances e a disputa se prorroga enquanto houver lances nos minutos finais.</li>
        <li><b>Aberto e fechado</b>: depois da fase aberta, os melhores colocados dão <b>um último lance sigiloso</b>. Tenha esse número pronto.</li></ul></li>
      <li>Respeite o <b>intervalo mínimo</b> entre lances definido no edital (em R$ ou %).</li>
      <li>Acompanhe o <b>chat do pregoeiro</b> o tempo todo: ele convoca, pede documentos e dá prazos por ali.</li>
      <li><b>Empate ficto (ME/EPP)</b>: se uma empresa grande vencer e a sua ME/EPP estiver até <b>5% acima</b> (no pregão), você é convocado para cobrir o preço. Fique atento: o prazo é curto.</li>
      <li>Depois dos lances, o pregoeiro pode <b>negociar</b> com o primeiro colocado. Só baixe se ainda ficar acima do seu mínimo.</li></ol>`
    },
    {
      id: 'habilitacao', icone: '✅', titulo: '7. Aceitação, habilitação e amostra',
      html: `<ol><li>Se você ficou em primeiro, o pregoeiro pede a <b>proposta ajustada</b> ao último lance e os <b>documentos de habilitação</b>. O prazo costuma ser de algumas horas: por isso a pasta precisa estar pronta.</li>
      <li>Ele confere 4 blocos: <b>jurídica</b> (contrato social), <b>fiscal, social e trabalhista</b> (certidões), <b>econômico-financeira</b> (balanço, índices) e <b>técnica</b> (atestados).</li>
      <li><b>ME/EPP com certidão vencida?</b> Não perde a vaga: tem <b>5 dias úteis</b> (prorrogáveis por mais 5) para regularizar a parte fiscal e trabalhista. Atenção: isso não vale para documento jurídico, técnico ou financeiro.</li>
      <li><b>Amostra</b>: envie exatamente como especificado, com etiqueta de identificação (número da licitação, item e empresa). Amostra reprovada = desclassificação no item.</li></ol>
      <div class="note">💡 Se o pregoeiro pedir um documento por "diligência", responda rápido e completo. Silêncio no chat é o caminho mais curto para a inabilitação.</div>`
    },
    {
      id: 'recurso', icone: '⚖️', titulo: '8. Recurso: contestar ou se defender',
      html: `<ol><li>Logo que o pregoeiro declara o vencedor, abre-se o prazo para <b>intenção de recorrer</b>. Ela tem que ser registrada <b>na hora, na sessão</b>; se ninguém registrar, perde-se o direito.</li>
      <li>Quem registrou a intenção tem <b>3 dias úteis</b> para apresentar as razões por escrito (art. 165). Os demais têm mais <b>3 dias úteis</b> para as contrarrazões.</li>
      <li>Se você venceu e alguém recorreu, <b>sempre apresente contrarrazões</b>, rebatendo ponto a ponto com base no edital.</li>
      <li>Contra multa ou impedimento, o prazo de recurso é de <b>15 dias úteis</b>.</li></ol>
      <div class="note">Recurso bom é curto, cita o item exato do edital e o artigo da lei, e pede uma coisa clara ("habilitar a empresa X", "desclassificar a proposta Y"). Para recursos complexos, vale a pena um advogado especializado.</div>`
    },
    {
      id: 'ata', icone: '🖊️', titulo: '9. Homologação, ata de registro de preços ou contrato',
      html: `<ol><li>Resolvidos os recursos, o órgão <b>adjudica</b> (entrega o objeto ao vencedor) e <b>homologa</b> (confirma que o processo está regular).</li>
      <li>Você é convocado para assinar a <b>ata de registro de preços</b> ou o <b>contrato</b>. Assine dentro do prazo: recusar sem motivo justo gera sanção.</li>
      <li><b>Ata de registro de preços</b>: preço fixo, o órgão pede quando precisar, sem garantia de comprar tudo. Outros órgãos podem até "pegar carona" na ata.</li>
      <li>Leia as cláusulas de <b>reajuste</b>, <b>prazo de entrega</b>, <b>multas</b> e <b>pagamento</b> antes de assinar.</li></ol>`
    },
    {
      id: 'entrega', icone: '🚚', titulo: '10. Empenho, produção e entrega',
      html: `<ol><li><b>Só comece a produzir</b> quando receber a <b>nota de empenho</b> ou a <b>ordem de fornecimento</b>. O empenho é a reserva do dinheiro no orçamento do órgão: sem ele, não há garantia de pagamento.</li>
      <li>Confira no empenho: <b>item, quantidade, valor e prazo</b>. O prazo de entrega começa a contar dele.</li>
      <li>Produza exatamente conforme a amostra aprovada e a especificação. Separe por tamanho conforme a grade pedida.</li>
      <li>Na entrega, peça o <b>recibo/canhoto assinado com data</b>. O fiscal faz o <b>recebimento provisório</b> e, depois de conferir, o <b>definitivo</b>.</li>
      <li>Precisa de mais prazo? Peça <b>por escrito e antes de vencer</b>, com justificativa (falta de tecido no mercado, por exemplo).</li></ol>
      <div class="note gold">Depois de entregar, peça ao órgão um <b>atestado de capacidade técnica</b>. Ele vale ouro na próxima licitação.</div>`
    },
    {
      id: 'nota', icone: '🧾', titulo: '11. Nota fiscal e impostos (olho de contador)',
      html: `<ol><li>Emita a <b>NF-e</b> em nome do órgão (CNPJ e endereço do empenho), com a <b>descrição igual à da ata/empenho</b>, quantidade, valor unitário e, nas informações complementares: <b>nº do empenho, nº do processo/pregão e da ata</b>.</li>
      <li><b>Empresa do Simples Nacional</b>: escreva na nota <b>"Documento emitido por ME ou EPP optante pelo Simples Nacional"</b> e, se o órgão pedir, entregue a declaração de optante. Isso evita a retenção de imposto de renda na fonte.</li>
      <li><b>Empresa fora do Simples</b> (Lucro Presumido/Real): órgãos federais retêm IR, CSLL, PIS e COFINS no pagamento (IN RFB 1.234/2012), e estados e municípios retêm o IR. O valor retido é antecipação do imposto: o contador compensa depois. Sem isso no preço, a margem some.</li>
      <li><b>Reforma tributária</b>: em 2026 as empresas do Simples ainda não precisam destacar CBS e IBS na nota; essa obrigação começa em 1º de janeiro de 2027. Confirme com o contador a configuração do emissor.</li>
      <li>Junte à nota as <b>certidões atualizadas</b>: muitos órgãos conferem a regularidade fiscal antes de pagar.</li></ol>
      <div class="note">📒 <b>Contabilidade:</b> lance a venda em "clientes – órgãos públicos", separe por empenho e acompanhe o recebimento. Retenções sofridas devem ser lançadas e compensadas: não deixe esse dinheiro esquecido.</div>`
    },
    {
      id: 'pagamento', icone: '💰', titulo: '12. Receber o pagamento',
      html: `<ol><li>Depois do recebimento definitivo, o órgão faz a <b>liquidação</b> (reconhece que você entregou e quanto deve).</li>
      <li>A despesa liquidada entra na <b>fila de pagamento por ordem cronológica</b> (art. 141). O órgão não pode "furar a fila" sem justificativa.</li>
      <li>O <b>prazo de pagamento é o do contrato/edital</b>. Não existe um prazo único de 30 dias para todo o país. No governo federal, a referência é de até 10 dias úteis para liquidar e mais 10 para pagar (metade disso em compras pequenas).</li>
      <li>Atrasou? 1) Confira se a nota e as certidões estão corretas; 2) peça a posição por escrito (e-mail/protocolo); 3) consulte a ordem cronológica no portal de transparência do órgão; 4) atrasos longos dão direito a correção e, em último caso, a suspender a execução: aí vale um advogado.</li></ol>`
    },
    {
      id: 'fiscal', icone: '🏛️', titulo: 'Fisco: regularidade, tributos e retenções (visão de contador)',
      html: `<h4>Regularidade fiscal: o "passaporte" da empresa</h4>
      <p>Para vender e para <b>receber</b>, a empresa precisa provar que está em dia com: União (Receita + PGFN, que já inclui o INSS), FGTS, Justiça do Trabalho (CNDT), Estado (SEFAZ) e Município. Certidão "positiva com efeito de negativa" vale como negativa (ex.: dívida parcelada e em dia).</p>
      <ul><li>Tem dívida? <b>Parcelar antes da licitação</b> resolve na maioria dos casos: com o parcelamento em dia, a certidão sai positiva com efeito de negativa.</li>
      <li>Pendência de declaração (DCTF, DEFIS, PGDAS-D, eSocial) também bloqueia certidão. Peça ao contador um "check-up de certidões" todo mês.</li></ul>
      <h4>Tributos sobre a venda</h4>
      <ul><li><b>Simples Nacional</b>: um único DAS sobre o faturamento. Na indústria de confecção, a tabela costuma ser a do Anexo II; o contador informa a <b>alíquota efetiva</b> do mês, que é a que entra no preço.</li>
      <li><b>Lucro Presumido/Real</b>: ICMS, IPI (se industrializa), PIS, COFINS, IRPJ e CSLL. Aqui as retenções no pagamento pesam: calcule o preço já sabendo quanto ficará retido.</li>
      <li><b>Venda para órgão de outro estado</b>: pode haver diferencial de alíquota de ICMS (DIFAL), conforme o regime da empresa. Pergunte ao contador antes de cotar fora de AL.</li>
      <li><b>Reforma tributária (CBS/IBS)</b>: 2026 é ano de teste; para o Simples, o destaque na nota passa a ser exigido em 2027. Fique atento aos contratos que atravessam 2027: o edital pode prever revisão de preço por mudança de tributo.</li></ul>
      <h4>Retenções no pagamento</h4>
      <ul><li>Órgãos <b>federais</b> retêm IR, CSLL, PIS e COFINS; <b>estados e municípios</b> retêm IR (IN RFB 1.234/2012).</li>
      <li>Optante do Simples: em regra <b>não sofre</b> essa retenção, desde que se identifique na nota e entregue a declaração quando pedida.</li>
      <li>Imposto retido não é perda: é antecipação. Mas só volta se o contador lançar e compensar.</li></ul>`
    },
    {
      id: 'juridico', icone: '⚖️', titulo: 'Jurídico: o que a lei exige e protege',
      html: `<h4>As regras do jogo</h4>
      <ul><li><b>Lei 14.133/2021</b> (Nova Lei de Licitações) vale para União, estados e municípios. A antiga Lei 8.666 está revogada.</li>
      <li><b>LC 123/2006, arts. 42 a 49</b>: benefícios da ME/EPP (empate ficto, prazo para regularizar certidões, itens exclusivos até R$ 80 mil, cota reservada).</li>
      <li>O <b>edital</b> é a lei daquela licitação. O que não estiver nele não pode ser exigido de surpresa.</li></ul>
      <h4>Quem não pode participar</h4>
      <ul><li>Empresa com sócio, administrador ou parente próximo que seja agente público do órgão que compra, ou que participe da licitação (conflito de interesse, art. 14).</li>
      <li>Empresa impedida ou declarada inidônea (consulte o CEIS e o CNEP no Portal da Transparência).</li></ul>
      <h4>Conduta e anticorrupção</h4>
      <ul><li>Combinar preço com concorrente, oferecer vantagem a servidor ou entregar documento falso é crime e gera responsabilização da empresa (Lei 12.846/2013, a Lei Anticorrupção), além das sanções da Lei 14.133.</li>
      <li>Toda conversa com o órgão: <b>por escrito</b> (chat do sistema, e-mail oficial, protocolo).</li></ul>
      <h4>Contrato e garantias</h4>
      <ul><li>O edital pode exigir <b>garantia contratual</b> (em regra até 5% do contrato): caução em dinheiro, seguro-garantia ou fiança bancária. Ponha o custo do seguro no preço.</li>
      <li>Alterações de quantidade só valem dentro dos limites legais e por escrito (termo aditivo/apostilamento).</li>
      <li><b>Reequilíbrio econômico-financeiro</b>: se um fato imprevisível desequilibrar o contrato (disparada do algodão, por exemplo), peça a revisão com notas fiscais de compra antes e depois. Sem prova documental, não há revisão.</li></ul>
      <h4>Se vier uma penalidade</h4>
      <ol><li>Não ignore a notificação: o prazo para defesa costuma ser de <b>15 dias úteis</b>.</li>
      <li>Junte provas: e-mails, pedidos de prorrogação, canhotos, notas de compra de matéria-prima.</li>
      <li>Da decisão cabe recurso (multa e impedimento: 15 dias úteis).</li>
      <li>Impedimento ou inidoneidade fecham as portas para todos os órgãos: aqui, advogado especializado é investimento, não custo.</li></ol>`
    },
    {
      id: 'riscos', icone: '🚨', titulo: 'Armadilhas e penalidades',
      html: `<p>A Lei 14.133 prevê, conforme a gravidade (art. 156): <b>advertência</b>, <b>multa</b>, <b>impedimento de licitar e contratar</b> (até 3 anos) e <b>declaração de inidoneidade</b> (3 a 6 anos).</p>
      <h4>Os 10 erros que mais derrubam fornecedores de vestuário</h4>
      <ol><li>Certidão do FGTS vencida (validade de 30 dias).</li>
      <li>Não ler a especificação do tecido (gramatura/composição) e entregar diferente da amostra.</li>
      <li>Dar lance abaixo do custo no calor da disputa.</li>
      <li>Comprar tecido para a ata inteira antes do primeiro empenho.</li>
      <li>Não acompanhar o chat e perder o prazo de envio de documentos.</li>
      <li>Atrasar a entrega sem pedir prorrogação por escrito.</li>
      <li>Não assinar a ata no prazo.</li>
      <li>Esquecer o frete no preço.</li>
      <li>Nota fiscal com descrição diferente do empenho.</li>
      <li>Marcar ME/EPP sem estar enquadrado (declaração falsa).</li></ol>`
    },
    {
      id: 'glossario', icone: '📖', titulo: 'Glossário: as palavras do edital',
      html: `<dl class="gl">
      <dt>Edital</dt><dd>O "regulamento" da licitação: regras, prazos, documentos.</dd>
      <dt>Termo de Referência (TR)</dt><dd>Anexo com a descrição detalhada das peças, quantidades e entrega.</dd>
      <dt>Pregão eletrônico</dt><dd>Disputa por lances pela internet. É a modalidade mais comum para comprar camisas.</dd>
      <dt>Dispensa eletrônica</dt><dd>Compra direta de menor valor, com disputa rápida (limite de R$ 65.492,11 em 2026 para compras).</dd>
      <dt>Item / Lote</dt><dd>Item = uma peça específica. Lote = grupo de itens que precisa ser cotado junto.</dd>
      <dt>Registro de preços (SRP) e Ata</dt><dd>O preço fica registrado e o órgão compra aos poucos, sem obrigação de comprar tudo.</dd>
      <dt>Carona (adesão)</dt><dd>Outro órgão usa a sua ata para comprar também, se você aceitar.</dd>
      <dt>Habilitação</dt><dd>Conferência dos documentos da empresa vencedora.</dd>
      <dt>Atestado de capacidade técnica</dt><dd>Declaração de um cliente de que você já forneceu algo parecido.</dd>
      <dt>Impugnação</dt><dd>Contestar uma regra do edital antes da sessão.</dd>
      <dt>Diligência</dt><dd>Pedido do pregoeiro para esclarecer ou completar uma informação.</dd>
      <dt>Adjudicação / Homologação</dt><dd>Entregar o objeto ao vencedor / confirmar que o processo está regular.</dd>
      <dt>Empenho</dt><dd>Reserva do dinheiro no orçamento do órgão. Sem empenho, não produza.</dd>
      <dt>Liquidação</dt><dd>O órgão reconhece que você entregou e quanto ele deve.</dd>
      <dt>UASG</dt><dd>Código da unidade compradora no Compras.gov.br.</dd>
      <dt>SICAF</dt><dd>Cadastro oficial de fornecedores do governo federal.</dd>
      <dt>PNCP</dt><dd>Portal Nacional de Contratações Públicas: onde todas as licitações são publicadas.</dd>
      <dt>ME / EPP</dt><dd>Microempresa (até R$ 360 mil/ano) e Empresa de Pequeno Porte (até R$ 4,8 milhões/ano), com benefícios na LC 123/2006.</dd>
      <dt>Empate ficto</dt><dd>Benefício da ME/EPP: até 5% acima do vencedor no pregão, ela pode cobrir o preço.</dd>
      <dt>Inexequível</dt><dd>Preço tão baixo que parece impossível de cumprir.</dd>
      </dl>`
    },
  ],
};
