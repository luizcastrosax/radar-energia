/* Horizontal Company · Treinamento da equipe (aba "Treino")
   Aulas curtas sobre a marca, fibras, malhas, estamparia, camisaria, modelagem e venda consultiva,
   cada uma com quiz. O texto "Nossa marca" é editável pelo admin (hz_config.marca_texto). */
'use strict';
window.TREINO = (() => {
  const AULAS = [
    {
      id: 'marca', icone: '🛡️', titulo: 'A T-Shirt Horizontal', min: 5,
      html: `<div id="marcaTexto"></div>
      <h4>O que a fábrica faz</h4>
      <ul><li><b>Camisas personalizadas</b> para igrejas, escolas, corridas, eventos e empresas.</li>
      <li><b>Fardamento</b> (uniformes) para empresas e órgãos públicos.</li>
      <li><b>Camisaria social</b>, <b>moda praia</b> e <b>moda fitness</b>.</li></ul>
      <h4>Como nos apresentar</h4>
      <p>Somos <b>fábrica</b>: o cliente fala direto com quem produz. Isso significa controle de qualidade, prazo combinado com a produção e preço sem atravessador. Use sempre: "sou da T-Shirt Horizontal, fábrica de camisas aqui de Maceió".</p>
      <h4>Canais oficiais</h4><div id="marcaContatos"></div>`,
      quiz: [
        ['Qual é o principal argumento de quem compra da Horizontal?', ['Somos uma loja de revenda', 'Somos fábrica: falamos direto com quem produz', 'Somos importadores'], 1, 'Fábrica própria = controle de qualidade, prazo e preço sem intermediário.'],
        ['Qual destes NÃO é um público da Horizontal?', ['Igrejas e escolas', 'Organizadores de corrida', 'Venda de calçados'], 2, 'A Horizontal trabalha com vestuário: camisas, fardamento, camisaria, praia e fitness.'],
      ],
    },
    {
      id: 'oferta', icone: '🤝', titulo: 'O que oferecemos e como vendemos', min: 6,
      html: `<p>São as condições que a Horizontal sempre publicou no site. Fale exatamente assim com o cliente; se alguma mudar, a gerência atualiza esta aula.</p>
      <h4>As três frentes da fábrica</h4>
      <ul><li><b>Eventos e equipes</b>: camisas, uniformes e fardamento para igrejas, escolas, corridas, empresas e prefeituras. <b>A partir de 50 peças.</b></li>
      <li><b>Marca própria (private label)</b>: moda praia, fitness e camisaria com a etiqueta, a tag e a embalagem do cliente. <b>A partir de 200 peças por coleção.</b> Ideal para lojistas, revendedoras e influenciadoras.</li>
      <li><b>Atacado</b>: linha de biquínis, maiôs e sungas para lojas e revendedores.</li></ul>
      <h4>Nossas condições</h4>
      <ul><li><b>Arte inclusa</b>: o cliente manda a ideia ou o logo e a gente ajusta até ele aprovar, sem custo de design.</li>
      <li><b>Prazo</b>: 15 dias úteis a partir da arte aprovada e da entrada paga.</li>
      <li><b>Pagamento</b>: 50% de entrada para começar e 50% na entrega.</li>
      <li><b>Preço por quantidade</b>: quanto maior o lote, menor o valor por peça (faixas de 50, 100 a 200 e acima de 200).</li>
      <li><b>Entrega</b>: retirada em Maceió ou envio para todo o Nordeste.</li>
      <li><b>Setor público</b>: participamos de pregões, registro de preços e credenciamentos (veja a aba Guia).</li></ul>
      <h4>Quando cada cliente compra</h4>
      <ul><li><b>Corridas de rua</b>: o organizador fecha de 60 a 90 dias antes da prova.</li>
      <li><b>Carnaval e prévias</b>: abadás e camisas de bloco, de agosto a fevereiro.</li>
      <li><b>Formaturas e atléticas</b>: no início de cada semestre.</li>
      <li><b>Volta às aulas</b>: fardamento escolar, de outubro a janeiro.</li></ul>
      <p>Use isso para puxar o cliente antes da época: quem fecha cedo garante o prazo e o melhor preço.</p>
      <h4>Perguntas que o cliente sempre faz</h4>
      <ul><li><b>"Qual o mínimo?"</b> 50 peças em camisas personalizadas; 200 por coleção em marca própria.</li>
      <li><b>"Vocês criam a arte?"</b> Sim, sem custo extra. Se ele já tiver a arte, a gente adapta para a produção.</li>
      <li><b>"Entregam fora de Maceió?"</b> Sim, em todo o Nordeste.</li>
      <li><b>"Como recebo o orçamento?"</b> Pelo link de orçamento do vendedor ou direto no WhatsApp, com peça, quantidade e data.</li></ul>`,
      quiz: [
        ['Qual é o pedido mínimo de camisas personalizadas?', ['10 peças', '50 peças', '200 peças'], 1, '50 peças em camisas; 200 por coleção é o mínimo da marca própria.'],
        ['Como funciona o pagamento?', ['100% antes de produzir', '50% de entrada e 50% na entrega', 'Tudo na entrega'], 1, 'Entrada de 50% para iniciar e o restante na entrega.'],
        ['Um organizador de corrida costuma fechar as camisas…', ['Na semana da prova', 'De 60 a 90 dias antes', 'Depois da prova'], 1, 'Por isso vale procurar os organizadores com 3 meses de antecedência.'],
      ],
    },
    {
      id: 'fibras', icone: '🌱', titulo: 'Fibras: algodão, poliéster, viscose e misturas', min: 8,
      html: `<p>Todo tecido começa numa <b>fibra</b>. A fibra decide conforto, durabilidade, preço e <b>que tipo de estampa o tecido aceita</b>.</p>
      <table class="tb"><tr><th>Fibra</th><th>Pontos fortes</th><th>Cuidados</th></tr>
      <tr><td><b>Algodão</b> (natural)</td><td>Macio, fresco, absorve o suor, aceita bem silk e DTF.</td><td>Amassa e pode encolher se não for pré-encolhido. <b>Não aceita sublimação.</b></td></tr>
      <tr><td><b>Poliéster</b> (sintético)</td><td>Resistente, seca rápido, quase não amassa nem encolhe. <b>É o único que aceita sublimação.</b></td><td>Esquenta mais se não tiver tecnologia de respiração (dry fit).</td></tr>
      <tr><td><b>Viscose</b> (artificial, de celulose)</td><td>Toque macio e caimento bonito.</td><td>Sozinha é delicada; por isso costuma vir misturada.</td></tr>
      <tr><td><b>Elastano</b></td><td>Dá elasticidade (fitness, baby look).</td><td>Usado em pequena porcentagem junto com outra fibra.</td></tr></table>
      <h4>As misturas mais comuns</h4>
      <ul><li><b>PV</b> = <b>P</b>oliéster + <b>V</b>iscose: não amassa, caimento bom, preço intermediário. Muito usado em fardamento e uniforme escolar.</li>
      <li><b>PA</b> (ou 50/50) = <b>P</b>oliéster + <b>A</b>lgodão: une o conforto do algodão com a resistência do poliéster.</li>
      <li><b>100% algodão</b>: o mais confortável e "premium" para camiseta do dia a dia.</li></ul>
      <div class="note">💡 Leia a etiqueta de composição: a ordem e a porcentagem dizem tudo. "67% poliéster 33% viscose" é PV.</div>`,
      quiz: [
        ['Qual fibra aceita sublimação?', ['Algodão', 'Poliéster', 'Viscose'], 1, 'A tinta da sublimação vira gás e se liga só ao poliéster.'],
        ['O que significa PV?', ['Poliéster + viscose', 'Poliamida + vinil', 'Pré-lavado'], 0, 'PV = poliéster + viscose: não amassa e tem bom caimento.'],
        ['Cliente quer a camiseta mais confortável para o dia a dia. O que indicar?', ['100% algodão penteado', 'Helanca', 'Tactel'], 0, 'Algodão penteado é o mais macio e fresco para uso diário.'],
      ],
    },
    {
      id: 'malhas', icone: '🧵', titulo: 'As malhas que mais vendemos', min: 8,
      html: `<table class="tb"><tr><th>Malha</th><th>Como é</th><th>Melhor para</th></tr>
      <tr><td><b>Meia malha algodão</b></td><td>A malha clássica de camiseta.</td><td>Igreja, evento, empresa, camiseta do dia a dia.</td></tr>
      <tr><td><b>Malha PV / "malha fria"</b></td><td>Lisa, fresca, quase não amassa.</td><td>Uniforme escolar, fardamento, eventos com orçamento apertado.</td></tr>
      <tr><td><b>Dry fit</b></td><td>Poliéster técnico, leve, seca rápido, afasta o suor da pele.</td><td><b>Corridas</b>, esporte, academia, abadá, eventos ao ar livre.</td></tr>
      <tr><td><b>Piquet</b></td><td>Trama em "favinhos", mais encorpada.</td><td><b>Camisa polo</b>: empresas, equipes, recepção.</td></tr>
      <tr><td><b>Helanca</b></td><td>Poliéster mais grosso e resistente.</td><td>Uniforme escolar esportivo (agasalho, short).</td></tr>
      <tr><td><b>Ribana</b></td><td>Malha canelada e elástica.</td><td>Golas, punhos e barras.</td></tr></table>
      <div class="note gold">Regra rápida: <b>suor e movimento → dry fit</b>; <b>conforto → algodão</b>; <b>custo e durabilidade em uniforme → PV</b>; <b>polo → piquet</b>.</div>`,
      quiz: [
        ['Organizador de corrida de 5 km pede camisas para os atletas. Qual malha?', ['Meia malha algodão', 'Dry fit', 'Piquet'], 1, 'Dry fit é leve e seca rápido: feito para esporte.'],
        ['Empresa quer polo para a recepção. Qual malha?', ['Piquet', 'Ribana', 'Helanca'], 0, 'A camisa polo é feita em piquet.'],
        ['Para que serve a ribana?', ['Estampar', 'Golas, punhos e barras', 'Forrar bolsos'], 1, 'Ribana é a malha canelada e elástica das golas e punhos.'],
      ],
    },
    {
      id: 'gramatura', icone: '⚖️', titulo: 'Gramatura, fio e acabamento', min: 6,
      html: `<h4>Gramatura (g/m²)</h4><p>É o <b>peso do tecido</b> por metro quadrado. Quanto maior, mais encorpada (e mais cara) a peça.</p>
      <ul><li><b>Leve</b>: abaixo de ~150 g/m², fresca, mais transparente.</li><li><b>Média</b>: ~150 a 180 g/m², a camiseta padrão.</li><li><b>Encorpada</b>: acima de ~180 g/m², sensação de peça "premium".</li></ul>
      <h4>Fio 30.1, 24.1…</h4><p>No algodão, o número do fio indica a espessura: <b>quanto maior o número, mais fino o fio</b>. O <b>30.1</b> é mais fino e macio; o <b>24.1</b> é mais grosso e encorpado.</p>
      <h4>Penteado x cardado</h4><p><b>Penteado</b>: o algodão passa por um processo que tira as fibras curtas. Fica mais macio, liso e solta menos "bolinhas". <b>Cardado</b>: mais simples e barato, toque mais áspero.</p>
      <div class="note">💡 Quando um concorrente tiver preço menor, pergunte a gramatura, o fio e se é penteado. Muitas vezes a diferença de preço está aí.</div>`,
      quiz: [
        ['Fio 30.1 comparado ao 24.1 é…', ['Mais grosso', 'Mais fino e macio', 'Igual'], 1, 'Número maior = fio mais fino.'],
        ['Algodão penteado tem…', ['Toque mais macio e menos bolinhas', 'Toque mais áspero', 'Mais poliéster'], 0, 'O penteamento tira as fibras curtas.'],
        ['O concorrente cobrou bem menos. O que perguntar primeiro?', ['A cor', 'Gramatura, fio e se é penteado', 'O nome do dono'], 1, 'É aí que está a diferença de qualidade.'],
      ],
    },
    {
      id: 'estampa', icone: '🎨', titulo: 'Estamparia: silk, DTF, sublimação e bordado', min: 10,
      html: `<table class="tb"><tr><th>Técnica</th><th>Como funciona</th><th>Quando indicar</th><th>Atenção</th></tr>
      <tr><td><b>Silk screen</b></td><td>Tinta passada através de uma tela; uma tela por cor.</td><td>Muitas peças com poucas cores (igreja, evento).</td><td>Cada cor tem custo de tela: muitas cores em poucas peças fica caro.</td></tr>
      <tr><td><b>DTF</b></td><td>Arte impressa num filme e aplicada na peça com calor.</td><td>Poucas peças, muitas cores, fotos, degradê; qualquer cor de tecido.</td><td>Tem um leve toque de película; área muito grande diminui a respiração do tecido.</td></tr>
      <tr><td><b>Sublimação</b></td><td>A tinta vira gás com o calor e entra na fibra.</td><td>Dry fit de corrida, abadá, peça toda estampada ("sublimação total").</td><td><b>Só em poliéster e em tecido claro</b> (branco é o ideal). Não tem toque e não desbota.</td></tr>
      <tr><td><b>Bordado</b></td><td>Desenho feito com linha.</td><td>Logo de empresa em polo e camisa social: passa sofisticação.</td><td>Preço pelo número de pontos; evite bordado grande em malha fina (repuxa).</td></tr>
      <tr><td><b>Transfer / vinil</b></td><td>Material recortado e aplicado com calor.</td><td>Nomes e números (equipes).</td><td>Bom para personalizar peça por peça.</td></tr></table>`,
      quiz: [
        ['Cliente quer sublimação em camiseta preta de algodão. O que dizer?', ['Fazemos sem problema', 'Não dá: sublimação só em poliéster claro; sugerir DTF ou silk', 'Só se pagar mais'], 1, 'Sublimação não funciona em algodão nem em tecido escuro.'],
        ['20 camisas com uma foto colorida. Melhor técnica?', ['Silk', 'DTF', 'Bordado'], 1, 'DTF reproduz fotos e muitas cores sem custo de tela.'],
        ['500 camisas com logo de 1 cor para um congresso. Melhor técnica?', ['Silk', 'Sublimação total', 'Bordado'], 0, 'Silk é o mais econômico em grande quantidade com poucas cores.'],
      ],
    },
    {
      id: 'camisaria', icone: '👔', titulo: 'Camisaria social', min: 6,
      html: `<p>Camisa social é feita em <b>tecido plano</b> (não é malha): tem trama fechada e não estica.</p>
      <ul><li><b>Tricoline</b>: liso, leve e fácil de passar; o mais comum em camisa social.</li>
      <li><b>Oxford</b>: trama mais aparente e encorpada; visual mais casual.</li>
      <li><b>Misturas com poliéster</b>: amassam menos, boas para uniforme corporativo.</li></ul>
      <h4>Detalhes que o cliente pergunta</h4>
      <ul><li><b>Colarinho</b> (com entretela para ficar firme), <b>punho</b>, <b>bolso</b>, <b>botões</b>.</li>
      <li><b>Manga curta ou longa</b>, <b>modelagem tradicional ou slim</b>.</li>
      <li>Personalização mais usada: <b>bordado</b> do logo no peito.</li></ul>`,
      quiz: [
        ['Camisa social é feita em…', ['Malha', 'Tecido plano', 'Ribana'], 1, 'Tecido plano tem trama fechada e não estica.'],
        ['Qual personalização combina mais com camisa social?', ['Sublimação total', 'Bordado no peito', 'Vinil'], 1, 'O bordado passa sofisticação.'],
      ],
    },
    {
      id: 'modelagem', icone: '📏', titulo: 'Modelagem, golas e tamanhos', min: 6,
      html: `<ul><li><b>Tradicional</b> (unissex) x <b>baby look</b> (feminina, mais ajustada) x <b>infantil</b>.</li>
      <li><b>Golas</b>: careca (redonda), V, polo. <b>Mangas</b>: curta, longa, raglan (costura do ombro na diagonal), regata.</li>
      <li><b>Tamanhos variam de marca para marca.</b> Sempre mande a <b>tabela de medidas</b> (botão 📐 Medidas no CRM) antes de fechar a grade.</li></ul>
      <h4>Como orientar a grade</h4>
      <ol><li>Mande a tabela de medidas.</li><li>Peça para o cliente comparar com uma peça que ele já usa, esticada na mesa.</li><li>Mande o link da grade (botão 📏 no CRM): cada pessoa informa o tamanho.</li><li>Só mande para a produção com a grade completa e conferida.</li></ol>`,
      quiz: [
        ['Antes de fechar a grade, o que enviar ao cliente?', ['A tabela de medidas', 'O Pix', 'Nada'], 0, 'Tamanhos variam entre marcas: a tabela evita troca.'],
        ['Baby look é…', ['Modelagem feminina mais ajustada', 'Tamanho infantil', 'Tipo de tecido'], 0, 'Baby look é a modelagem feminina.'],
      ],
    },
    {
      id: 'indicacao', icone: '🎯', titulo: 'O produto certo para cada cliente', min: 7,
      html: `<table class="tb"><tr><th>Cliente</th><th>Indicação</th><th>Pergunte sempre</th></tr>
      <tr><td>⛪ Igreja / congresso</td><td>Meia malha algodão ou PV com silk (muitas peças) ou DTF (poucas).</td><td>Data do evento, quantidade, cores da arte, se tem baby look e infantil.</td></tr>
      <tr><td>🎒 Escola</td><td>PV ou helanca (resistentes), logo em silk, DTF ou bordado.</td><td>Ano letivo, quantos alunos, se compra por licitação.</td></tr>
      <tr><td>🏃 Corrida</td><td>Dry fit com sublimação (atleta) e camiseta de staff.</td><td>Data da prova, número de inscritos, kit atleta, patrocinadores na arte.</td></tr>
      <tr><td>🎉 Evento / abadá</td><td>Dry fit ou PV sublimado, abadá.</td><td>Data, quantidade, se precisa de numeração.</td></tr>
      <tr><td>🏢 Empresa / fardamento</td><td>Polo piquet com bordado, camisa social, camiseta PV.</td><td>Quantos funcionários, funções, reposição ao longo do ano.</td></tr>
      <tr><td>💪 Academia</td><td>Dry fit e linha fitness.</td><td>Uniforme da equipe ou revenda para alunos.</td></tr></table>`,
      quiz: [
        ['Escola quer fardamento resistente para o ano todo. Indicação?', ['PV ou helanca', 'Viscose pura', 'Tricoline'], 0, 'PV e helanca aguentam muitas lavagens.'],
        ['Primeira pergunta para um organizador de corrida?', ['A cor preferida', 'Data da prova e número de inscritos', 'Se ele corre'], 1, 'Data e quantidade definem prazo e preço.'],
      ],
    },
    {
      id: 'regras', icone: '🚫', titulo: 'Regras de ouro: o que nunca vender', min: 5,
      html: `<ol class="regras">
      <li><b>Nunca</b> vender <b>sublimação em algodão</b> ou em <b>tecido escuro</b>: não funciona. Ofereça DTF ou silk.</li>
      <li><b>Nunca</b> prometer <b>prazo</b> sem confirmar com a produção.</li>
      <li><b>Nunca</b> mandar para a produção <b>sem arte aprovada por escrito</b> (WhatsApp) e <b>sem grade completa</b>.</li>
      <li><b>Nunca</b> começar a produção <b>sem a entrada (Pix)</b> confirmada.</li>
      <li><b>Nunca</b> orçar <b>silk com muitas cores para poucas peças</b> sem avisar o custo de tela: ofereça DTF.</li>
      <li><b>Nunca</b> prometer <b>cor exata</b> (tom idêntico ao da logo) sem prova de cor: a cor muda conforme o tecido.</li>
      <li><b>Nunca</b> vender <b>dry fit com DTF cobrindo a peça toda</b> para corrida: tira a respiração. Para estampa total em dry fit, use sublimação.</li>
      <li><b>Nunca</b> trocar o tecido do orçamento sem avisar o cliente.</li></ol>
      <div class="note gold">Na dúvida, diga: "Vou confirmar com a produção e te retorno hoje." Confiança vende mais que pressa.</div>`,
      quiz: [
        ['O cliente aprovou a arte por telefone. Pode mandar produzir?', ['Sim', 'Não: precisa da aprovação por escrito', 'Só se for urgente'], 1, 'Aprovação por escrito evita retrabalho e discussão.'],
        ['Pode começar a produção sem a entrada?', ['Pode', 'Não', 'Só para igreja'], 1, 'Produção começa com a entrada confirmada.'],
        ['Cliente quer o azul "exatamente igual" ao da logo. O que dizer?', ['Garantimos igual', 'O tom pode variar conforme o tecido; fazemos prova de cor', 'Não fazemos azul'], 1, 'Cada tecido reage diferente à tinta.'],
      ],
    },
    {
      id: 'processo', icone: '🔁', titulo: 'Do primeiro contato à entrega (no app)', min: 5,
      html: `<ol><li><b>Buscar</b> o cliente (aba Buscar) ou receber pelo <b>link de orçamento</b> (aba Orçamentos).</li>
      <li><b>Conversar</b> e entender: data, quantidade, peças, arte (aula "O produto certo").</li>
      <li><b>Enviar orçamento</b> em PDF (CRM → 🧾).</li>
      <li><b>Mandar as medidas</b> (📐) e o <b>link da grade</b> (📏).</li>
      <li><b>Aprovar a arte</b> por escrito.</li>
      <li><b>Pix da entrada</b> (💠) e comprovante.</li>
      <li>Passar para a <b>produção</b> com arte, grade e prazo.</li>
      <li><b>Entregar</b>, conferir quantidades e tamanhos.</li>
      <li><b>Pós-venda</b>: pedir foto do evento e indicação. Cliente satisfeito compra de novo no próximo evento.</li></ol>`,
      quiz: [
        ['Depois de enviar o orçamento, o próximo passo é…', ['Mandar medidas e o link da grade', 'Entregar', 'Cobrar o restante'], 0, 'Medidas e grade vêm antes da produção.'],
        ['Onde fica o botão do Pix da entrada?', ['No CRM, no cartão do cliente', 'Na Busca', 'No Guia'], 0, 'CRM → 💠 Pix da entrada.'],
      ],
    },
    {
      id: 'conversa', icone: '💬', titulo: 'Conversa com o cliente e objeções', min: 6,
      html: `<h4>Perguntas de diagnóstico</h4><ul><li>Para quando você precisa das camisas?</li><li>Quantas pessoas vão usar? Tem infantil ou baby look?</li><li>Já tem a arte? Quantas cores?</li><li>É para um evento só ou para usar no dia a dia?</li></ul>
      <h4>"Está caro"</h4><p>Compare <b>o que está sendo comparado</b>: gramatura, fio, penteado, técnica de estampa, prazo e garantia. Mostre que somos fábrica. Se precisar baixar, mude o produto (ex.: PV em vez de algodão), não a qualidade.</p>
      <h4>"Preciso para amanhã"</h4><p>Não prometa sem a produção. Ofereça alternativas: menos cores, DTF, entrega parcial.</p>
      <h4>"Vou pensar"</h4><p>Combine uma data de retorno e anote no CRM (Próximo contato). Quem anota, vende.</p>`,
      quiz: [
        ['Cliente diz "está caro". Melhor resposta?', ['Baixar o preço na hora', 'Comparar gramatura, fio, estampa e prazo; mostrar que somos fábrica', 'Desistir'], 1, 'Mostre o valor antes de mexer no preço.'],
        ['Cliente disse "vou pensar". O que fazer no app?', ['Nada', 'Marcar o próximo contato no CRM', 'Excluir o contato'], 1, 'O CRM avisa no dia de retornar.'],
      ],
    },
  ];

  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function tela(raiz, ctx) {
    const { sb, ME, CONFIG } = ctx;
    let prog = {};
    const ler = async () => {
      const r = await sb.from('hz_treino').select('aula,acertos,total').eq('perfil', ME.id);
      if (!r.error) (r.data || []).forEach(p => prog[p.aula] = p);
      else try { prog = JSON.parse(localStorage.getItem('hz_treino') || '{}'); } catch (_) {}
    };
    const lista = () => {
      const feitas = AULAS.filter(a => prog[a.id]).length;
      raiz.innerHTML = `<h1>Treinamento</h1><p class="lead">Aulas curtas para falar com segurança sobre a marca, os tecidos e a estamparia. Cada aula termina com um quiz.</p>
        <div class="card"><div class="row"><b style="flex:1">Seu progresso</b><b style="flex:none;color:var(--gold)">${feitas}/${AULAS.length}</b></div><div style="height:8px;border-radius:9px;background:#1d2a6b;margin-top:8px"><div style="height:100%;width:${feitas / AULAS.length * 100}%;background:var(--gold);border-radius:9px"></div></div></div>
        ${AULAS.map((a, i) => { const p = prog[a.id]; return `<button class="card alt" data-aula="${a.id}" style="display:flex;gap:12px;align-items:center;width:100%;text-align:left;font-weight:600">
          <span style="font-size:26px">${a.icone}</span><span style="flex:1">${i + 1}. ${e(a.titulo)}<br><small style="color:var(--mute);font-weight:500">${a.min} min${p ? ` · ✅ quiz ${p.acertos}/${p.total}` : ''}</small></span><span>›</span></button>`; }).join('')}`;
      raiz.onclick = ev => { const b = ev.target.closest('[data-aula]'); if (b) aula(AULAS.find(a => a.id === b.dataset.aula)); };
    };
    const aula = a => {
      const i = AULAS.indexOf(a);
      raiz.innerHTML = `<button class="back" id="tv">← Todas as aulas</button><h1>${a.icone} ${e(a.titulo)}</h1>
        <div class="card guia treino">${a.html}</div>
        <div class="card"><h3>Quiz</h3><div id="tq">${a.quiz.map(([p, ops], k) => `<div style="margin:12px 0" data-q="${k}"><b>${k + 1}. ${e(p)}</b>${ops.map((o, j) => `<label class="check" style="margin:6px 0"><input type="radio" name="q${k}" value="${j}"><span>${e(o)}</span></label>`).join('')}<div class="msg" data-fb></div></div>`).join('')}</div>
          <button id="tc" style="width:100%">Corrigir</button></div>
        <div class="acts">${i > 0 ? '<button class="alt" id="tant">← Anterior</button>' : ''}${i < AULAS.length - 1 ? '<button class="alt" id="tprox">Próxima →</button>' : ''}</div>`;
      if (a.id === 'marca') {
        raiz.querySelector('#marcaTexto').innerHTML = CONFIG.marca_texto ? `<p>${e(CONFIG.marca_texto).replace(/\n/g, '<br>')}</p>` : `<div class="note gold">${ME.papel === 'admin' ? 'Escreva aqui a história, os valores e os diferenciais da marca em Admin → Treinamento.' : 'Em breve: a história da marca contada pela gerência.'}</div>`;
        raiz.querySelector('#marcaContatos').innerHTML = [CONFIG.telefone && '📞 ' + e(CONFIG.telefone), CONFIG.email && '✉️ ' + e(CONFIG.email), CONFIG.instagram && '📷 ' + e(CONFIG.instagram)].filter(Boolean).map(x => `<div class="ln">${x}</div>`).join('');
      }
      window.scrollTo(0, 0);
      raiz.onclick = async ev => {
        const t = ev.target;
        if (t.id === 'tv') return lista();
        if (t.id === 'tant') return aula(AULAS[i - 1]);
        if (t.id === 'tprox') return aula(AULAS[i + 1]);
        if (t.id === 'tc') {
          let ok = 0;
          a.quiz.forEach(([, , certa, exp], k) => {
            const m = raiz.querySelector(`input[name=q${k}]:checked`); const fb = raiz.querySelector(`[data-q="${k}"] [data-fb]`);
            const acertou = m && +m.value === certa; if (acertou) ok++;
            fb.textContent = (acertou ? '✅ Certo. ' : '❌ Resposta certa: ' + a.quiz[k][1][certa] + '. ') + exp; fb.className = 'msg ' + (acertou ? 'ok' : 'err');
          });
          prog[a.id] = { aula: a.id, acertos: ok, total: a.quiz.length };
          const r = await sb.from('hz_treino').upsert({ perfil: ME.id, aula: a.id, acertos: ok, total: a.quiz.length, concluido_em: new Date().toISOString() }, { onConflict: 'perfil,aula' });
          if (r.error) try { localStorage.setItem('hz_treino', JSON.stringify(prog)); } catch (_) {}
          ctx.toast(ok === a.quiz.length ? 'Gabaritou! 🏆' : `Você acertou ${ok} de ${a.quiz.length}`);
        }
      };
    };
    ler().then(lista);
  }
  return { tela, AULAS };
})();
