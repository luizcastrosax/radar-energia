// O método: diagnóstico, roteiros de venda, mensagens de retorno, ideias de conteúdo e o mapa das 12 áreas.
export const ETAPAS_METODO = [
  { id: 'aquisicao', nome: 'Aquisição', frase: 'Trazer gente certa', itens: [
    { id: 'a1', q: 'Sei quem é o meu melhor cliente e onde ele está', t: 'Escrever quem é o melhor cliente: o que compra, onde mora e por que comprou', v: 'negocios' },
    { id: 'a2', q: 'Tenho anúncio no ar com verba definida', t: 'Montar e aprovar o primeiro plano de anúncio', v: 'novo' },
    { id: 'a3', q: 'Sei quanto custa cada contato', t: 'Preencher o lucro do negócio e conferir o custo por contato', v: 'indicadores' },
    { id: 'a4', q: 'Apareço em pelo menos dois canais, além da indicação', t: 'Abrir um segundo canal: Google, Instagram, YouTube ou TikTok', v: 'redes' }] },
  { id: 'engajamento', nome: 'Engajamento', frase: 'Despertar o interesse', itens: [
    { id: 'e1', q: 'Digo a minha oferta em uma frase clara', t: 'Escrever a oferta em uma frase: o que é, para quem e por que agora', v: 'negocios' },
    { id: 'e2', q: 'Tenho página, loja ou catálogo que abre bem no celular', t: 'Colocar no ar uma página simples com botão de WhatsApp', v: 'central' },
    { id: 'e3', q: 'Tenho fotos e vídeos reais do que vendo', t: 'Separar um dia para fotografar e filmar: 10 fotos e 3 vídeos curtos', v: 'criar' },
    { id: 'e4', q: 'Mostro avaliações e trabalhos verdadeiros', t: 'Pedir avaliação a 5 clientes satisfeitos e publicar com autorização', v: 'roteiros' }] },
  { id: 'monetizacao', nome: 'Monetização', frase: 'Transformar em venda', itens: [
    { id: 'm1', q: 'Respondo todo contato em até 10 minutos no horário de trabalho', t: 'Definir quem responde e ligar o som das notificações do WhatsApp', v: 'seguir' },
    { id: 'm2', q: 'Uso um roteiro de atendimento e sei responder objeções', t: 'Ler o roteiro do negócio e adaptar ao seu jeito de falar', v: 'roteiros' },
    { id: 'm3', q: 'Volto a falar com quem pediu preço e sumiu', t: 'Zerar a lista de retorno de hoje', v: 'seguir' },
    { id: 'm4', q: 'Sei quanto lucro em cada venda', t: 'Preencher valor médio, lucro e fechamento do negócio', v: 'negocios' }] },
  { id: 'retencao', nome: 'Retenção', frase: 'Fazer o cliente voltar', itens: [
    { id: 'r1', q: 'Guardo o nome e o WhatsApp de todo cliente', t: 'Cadastrar em Contatos os clientes dos últimos 90 dias', v: 'contatos' },
    { id: 'r2', q: 'Falo com o cliente depois da entrega', t: 'Mandar a mensagem de pós-venda aos últimos 10 clientes', v: 'seguir' },
    { id: 'r3', q: 'Dou um motivo para o cliente comprar de novo', t: 'Criar uma oferta só para quem já comprou', v: 'conteudo' },
    { id: 'r4', q: 'Peço indicação a quem ficou satisfeito', t: 'Pedir uma indicação a cada cliente satisfeito do mês', v: 'roteiros' }] }
];
const ESP = {
  energia: { q: ['Quanto veio a última conta de luz?', 'A conta está no seu nome?', 'É casa, comércio ou condomínio?', 'Qual é a sua distribuidora?'], o: [['Isso é golpe?', 'Faz bem em perguntar. Você pode conferir a empresa no site oficial e falar comigo por vídeo antes de enviar qualquer coisa. Não peço senha nem pagamento para analisar a conta.'], ['Quanto vou economizar?', 'Depende da distribuidora e do seu consumo. Por isso peço a conta: analiso e mostro o seu caso, sem chute.'], ['Vou ter que instalar placa?', 'Não. Não tem obra nem instalação na sua casa.']] },
  telecom: { q: ['Quanto você paga por mês hoje?', 'Quantos gigas costuma usar?', 'O sinal funciona bem na sua casa e no trabalho?', 'Quantas linhas tem na família?'], o: [['Vou perder meu número?', 'Não. A portabilidade é um direito seu, e o número continua com você.'], ['Tenho fidelidade no plano atual', 'Então vamos olhar a data e a multa antes. Se não compensar agora, eu te aviso quando compensar.']] },
  evento: { q: ['Você já conhece a empresa?', 'Vem sozinho ou com alguém?', 'De qual bairro você vem?', 'O que você mais quer entender no dia?'], o: [['Vão querer me vender alguma coisa?', 'Você vai conhecer o projeto e tirar dúvidas. Decidir qualquer coisa é com você, sem obrigação.'], ['Não sei se vou poder ir', 'Deixo seu nome na lista e confirmo com você 3 dias antes. Se não der, me avise para eu liberar o lugar.']] },
  moda: { q: ['É para você ou para revender?', 'Qual tamanho você usa?', 'Para quando você precisa?', 'Prefere qual modelo ou cor?'], o: [['Tenho medo de não servir', 'Me passe suas medidas de busto, cintura e quadril. Eu confiro na tabela antes de separar.'], ['Vi mais barato em site de fora', 'Aqui a peça sai da nossa fábrica, você sabe com quem falou e resolve comigo se precisar trocar.']] },
  camisaria: { q: ['Quantas camisas são? O mínimo é 15.', 'Para qual data?', 'Já tem a arte pronta?', 'É para evento, empresa, igreja ou corrida?'], o: [['Só quero uma peça', 'Nosso mínimo é de 15 peças, porque a produção é de fábrica. Se juntar um grupo, eu monto o orçamento.'], ['Achei outro mais barato', 'Me mande o orçamento e o tipo de tecido. Comparo malha, gramatura e estampa com você: às vezes a diferença está aí.'], ['Vai ficar pronto a tempo?', 'Me diga a data. Só fecho o pedido se eu puder cumprir o prazo.']] },
  imoveis: { q: ['É para morar ou investir?', 'Quais bairros você prefere?', 'Qual a faixa de preço?', 'Vai financiar ou pagar à vista?'], o: [['Só estou pesquisando', 'Ótimo momento. Me diga o que procura e mando só o que combina, sem encher seu WhatsApp.'], ['Está caro', 'Vamos comparar com os vizinhos do mesmo tamanho. Se estiver fora do preço, eu mesmo digo.']] },
  estacionamento: { q: ['É para hoje ou mensal?', 'Qual o modelo do veículo?', 'Quais horários você usa?', 'Trabalha aqui perto?'], o: [['O mensal está caro', 'Faça a conta: quanto você gasta por dia vezes os dias que vem? O mensal costuma compensar para quem vem quase todo dia.'], ['Meu carro fica seguro?', 'Venha conhecer o espaço e como registramos a entrada e a saída.']] },
  academia: { q: ['É para você ou para seu filho?', 'Qual a idade?', 'Já treinou antes?', 'Qual horário é melhor?'], o: [['Tenho medo de meu filho se machucar', 'Venha assistir a uma aula. O treino é por idade, com proteção e professor acompanhando.'], ['Não tenho tempo', 'São poucas horas na semana. Vamos achar a turma que cabe na sua rotina.']] }
};
const PADRAO = { q: ['O que você precisa resolver?', 'Para quando?', 'Já tentou resolver antes?', 'Quem decide com você?'], o: [] };
const OBJ = [['Vou pensar', 'Claro. Para eu te ajudar a pensar: o que pesa mais, o preço, o prazo ou a confiança?'], ['Está caro', 'Entendo. Caro comparado com o quê? Me diga e eu mostro o que muda.'], ['Preciso falar com outra pessoa', 'Perfeito. Quer que eu mande um resumo curto para vocês verem juntos?'], ['Depois eu te chamo', 'Combinado. Posso te chamar na quinta para saber como ficou?']];
export const roteiro = (n) => { const e = ESP[n.modelo] || PADRAO; return { perguntas: e.q, objecoes: [...e.o, ...OBJ], passos: [
  ['1. Abrir', 'Oi, {nome}! Aqui é o Luiz, da {negocio}. Vi que você se interessou. Posso fazer 3 perguntas rápidas para te ajudar melhor?'],
  ['2. Entender', 'Faça as perguntas abaixo, uma de cada vez. Ouça mais do que fala.'],
  ['3. Apresentar', 'Pelo que você me contou, o que resolve é isto: [solução]. Fica em [valor] e o prazo é [prazo].'],
  ['4. Fechar', 'Prefere que eu já deixe reservado para [dia 1] ou [dia 2]?'],
  ['5. Se não fechar', 'Sem problema. Posso te chamar em [dia] para saber como ficou?'],
  ['6. Depois da venda', 'Oi, {nome}! Deu tudo certo com o seu pedido? Se algo não ficou bom, me diga que eu resolvo.'],
  ['7. Pedir indicação', '{nome}, fico feliz que gostou! Você conhece mais alguém que precisa disso? Pode passar meu contato.']] }; };
const nomeNeg = (n) => n ? n.nome.replace(/^iGreen Summit$/, 'iGreen').replace(/^Radar Imóveis$/, 'área de imóveis') : '';
const INICIO = { energia: 'Você pediu a análise grátis da sua conta de luz. Pode me enviar uma foto ou o PDF da fatura?', telecom: 'Você pediu para comparar seu plano de celular. Quanto você paga por mês hoje?', evento: 'Você demonstrou interesse no nosso evento. Posso confirmar a sua presença?', imoveis: 'Você pediu informações sobre imóveis. Qual bairro você procura?', camisaria: 'Você pediu um orçamento de camisas. Qual a quantidade e para qual data?', moda: 'Você se interessou pelas nossas peças. Qual modelo e tamanho você procura?', estacionamento: 'Você perguntou sobre vaga no estacionamento. É para hoje ou mensal?', academia: 'Você perguntou sobre as aulas. É para você ou para seu filho?' };
const SAIR = ' Se preferir não receber mensagens, é só me dizer.';
// Mensagem certa para a etapa e o número do toque.
export function mensagem(x, n) {
  const nome = String(x.nome || '').trim().split(/\s+/)[0].toLowerCase().replace(/^./, c => c.toUpperCase()), m = n?.modelo, t = x.toques || 0, oi = `Oi, ${nome}!`;
  const abre = `Olá, ${nome}! Aqui é o Luiz Castro${n ? ', da ' + nomeNeg(n) : ''}. ${INICIO[m] || 'Recebi o seu contato. Como posso ajudar?'}`;
  const T = {
    novo: [abre, abre, `${oi} Ainda posso te ajudar com o que você pediu? Se não for mais do seu interesse, sem problema.${SAIR}`],
    chamado: [`${oi} Conseguiu ver minha mensagem? ${INICIO[m] || 'Como posso ajudar?'}`, `${oi} Sei que o dia corre. Prefere que eu te ligue ou continuamos por aqui?`, `${oi} Vou encerrar seu atendimento por enquanto, para não incomodar. Se quiser retomar, é só responder aqui.`],
    conversando: [`${oi} Ficou alguma dúvida do que conversamos?`, `${oi} Pensei no seu caso. Quer que eu te mande uma opção para comparar?`, `${oi} Você ainda está procurando ou já resolveu? Assim eu sei se continuo te ajudando.${SAIR}`],
    proposta: [`${oi} Conseguiu olhar a proposta? Se algo não ficou claro, eu explico.`, `${oi} O que falta para você decidir: preço, prazo ou outra coisa?`, `${oi} Quer que eu ajuste a proposta para caber melhor no que você precisa?`, `${oi} Vou arquivar a sua proposta. Se quiser retomar, me chame que eu atualizo.${SAIR}`],
    fechado: [`${oi} Deu tudo certo? Se algo não ficou como você esperava, me diga que eu resolvo.`, `${oi} Que bom ter você como cliente. Pode me contar em uma frase o que achou? E se conhecer alguém que precise, pode passar meu contato.`, `${oi} Já faz um tempo! Precisa de algo novo? Quem já é cliente tem prioridade no atendimento.${SAIR}`]
  };
  const l = T[x.etapa] || T.novo; return l[Math.min(t, l.length - 1)];
}
export const MOTIVOS = ['Preço', 'Prazo', 'Comprou de outro', 'Desistiu', 'Não respondeu', 'Não é o cliente certo', 'Pediu para parar'];
// Quatro semanas de conteúdo, três posts por semana, alternando quatro pilares.
export function calendario(n, M, inicio, addDias) {
  const [p1, p2, p3 = p1] = M.pessoas, of = (n.oferta || n.nome).replace(/[.!]+$/, ''), cui = (M.cuidados[0] || '').replace(/[.!]+$/, '');
  const I = [
    ['Ensino', 'Reels', `${p1[0]}: por onde começar`, `Abra com a dor: “${p1[1]}”. Dê 3 passos simples. Feche com: “Quer ajuda? Me chame”.`],
    ['Prova', 'Carrossel', 'Antes e depois de um cliente real', 'Mostre como estava, o que foi feito e como ficou. Só com autorização do cliente.'],
    ['Bastidor', 'Stories', 'Como o trabalho é feito', 'Grave 4 cenas curtas do dia de trabalho. Termine com uma caixa de perguntas.'],
    ['Oferta', 'Reels', of, `${M.gancho.replaceAll('{cidade}', n.cidade || 'sua cidade')} Mostre a oferta e diga: “${M.acao}”`],
    ['Ensino', 'Carrossel', `3 erros comuns de quem está nesta situação: ${p2[1].toLowerCase()}`, 'Uma tela por erro, com a solução ao lado. Última tela: convite para o WhatsApp.'],
    ['Prova', 'Reels', 'Um cliente conta a experiência', 'Vídeo de até 30 segundos, com autorização. Pergunte: como estava antes e o que mudou?'],
    ['Bastidor', 'Reels', 'Quem está por trás do negócio', 'Conte em 20 segundos por que você começou e o que não aceita fazer mal feito.'],
    ['Oferta', 'Stories', 'Enquete: qual você escolheria?', `Mostre duas opções e chame no direto quem votar. Oferta: ${of}.`],
    ['Ensino', 'Reels', 'A pergunta que mais recebemos', `Responda em 30 segundos uma dúvida real do WhatsApp. Público: ${p3[0].toLowerCase()}.`],
    ['Prova', 'Stories', 'Print de elogio', 'Cubra nome e foto. Agradeça e diga o que foi feito naquele atendimento.'],
    ['Bastidor', 'Carrossel', 'O cuidado que quase ninguém vê', `Mostre um detalhe de qualidade do seu trabalho. Lembrete: ${cui}.`],
    ['Oferta', 'Reels', `Última chamada: ${of}`, 'Só diga “última” se for verdade. Mostre o que a pessoa recebe e como chamar.']
  ];
  return I.map(([pilar, formato, tema, rot], i) => ({ pilar, formato, tema, roteiro: rot, dia: addDias(inicio, Math.floor(i / 3) * 7 + [0, 2, 4][i % 3]) }));
}
const HC = 'https://atendimento.horizontalmodapraia.com/app/', ZD = 'https://luizcastrosax.github.io/zapdesk/';
// As 12 áreas de uma assessoria completa e onde cada uma vive nos seus sistemas.
export const AREAS = [
  ['Estratégia', 'ok', 'Diagnóstico, gargalo e plano de ação', [['Fazer diagnóstico', '#diagnostico'], ['Metas', '#metas']]],
  ['Tráfego pago', 'ok', 'Google, Meta, YouTube e TikTok, com público e verba', [['Planos', '#planos'], ['Palavras', '#palavras']]],
  ['Criativos', 'ok', 'Arte e vídeo na medida de cada rede', [['Criativos', '#criativos'], ['Testes', '#testes']]],
  ['Textos e conteúdo', 'ok', 'Calendário de posts e roteiros', [['Conteúdo', '#conteudo'], ['Roteiros', '#roteiros']]],
  ['Sites e páginas', 'ok', 'Páginas da iGreen, catálogo e loja da Horizontal', [['Horizontal Company', HC]]],
  ['CRM', 'ok', 'Contatos por campanha, etapas, vendas e recompra', [['Contatos', '#contatos'], ['CRM da camisaria', HC]]],
  ['Automação', 'parte', 'O app avisa e escreve a mensagem; você toca em enviar. Sozinho, só depois de migrar o número para o ZapDesk', [['Retornos', '#seguir'], ['ZapDesk', ZD]]],
  ['Inteligência artificial', 'parte', 'Mayara e Rafaela no ZapDesk, Secretária e Espião no Horizontal Company. Falta ligar os números de WhatsApp', [['ZapDesk', ZD], ['Horizontal Company', HC]]],
  ['Estrutura comercial', 'ok', 'Roteiro, objeções, cadência e metas', [['Roteiros', '#roteiros'], ['Retornos', '#seguir']]],
  ['Análise de dados', 'ok', 'Custo por cliente, retorno e lucro por canal', [['Indicadores', '#indicadores'], ['Relatório', '#relatorio']]],
  ['Loja virtual', 'parte', 'Loja da moda praia montada, ainda sem divulgação. Falta a recuperação de carrinho', [['Horizontal Company', HC]]],
  ['Acompanhamento', 'ok', 'Tarefas e reunião da semana', [['Tarefas', '#tarefas'], ['Reunião da semana', '#relatorio']]]
];
export const EXPLICA = { cpl: ['Custo por contato', 'CPL', 'Quanto você gastou para cada pessoa chamar'], cac: ['Custo por cliente', 'CAC', 'Quanto você gastou para cada cliente que comprou'], roas: ['Retorno do anúncio', 'ROAS', 'Quantos reais entraram para cada real gasto'], roi: ['Lucro sobre o gasto', 'ROI', 'O que sobrou, já tirando o anúncio'], conversao: ['Fechamento', 'Conversão', 'De cada 100 contatos, quantos compraram'], ticket: ['Valor médio da venda', 'Ticket médio', 'Quanto cada venda traz'], ltv: ['Lucro por cliente', 'LTV', 'Lucro somado de todas as compras do mesmo cliente'], recompra: ['Compraram de novo', 'Recompra', 'Clientes com mais de uma compra'], ctr: ['Taxa de cliques', 'CTR', 'De cada 100 que viram, quantos clicaram'], cpc: ['Custo por clique', 'CPC', 'Quanto custa cada clique'], cpm: ['Custo por mil exibições', 'CPM', 'Quanto custa aparecer mil vezes'] };
