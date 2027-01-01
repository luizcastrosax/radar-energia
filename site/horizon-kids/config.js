// Todos os ajustes do jogo ficam aqui: velocidade, vidas, preços, bairros e cores.
window.HK = window.HK || {};
HK.CFG = {
  faixas: [-2.2, 0, 2.2],
  vidas: 5, vidasMax: 6,
  velMax: 42,   // m/s; a velocidade de cada praia está em velEtapa
  gravidade: 34, pulo: 11.2, puloDuplo: 9.6,
  tempoDeslize: 0.72, invencivel: 2.2,
  palavra: 'HORIZONTAL', premioPalavra: 100,
  poderes: { ima: 9, coco: 5.5 },
  // Armário. preco = compra com moedas do jogo (ou sai na caixa surpresa); raro = libera sozinho ao somar tantos km corridos.
  slots: [['tenis', 'Tênis'], ['cao', 'Cachorros'], ['theo', 'Roupas do Theo'], ['pingo', 'Roupas do Pingo'], ['camiseta', 'Camiseta UV'], ['cabeca', 'Chapéu'], ['oculos', 'Óculos'], ['pescoco', 'Pescoço e capa']],
  itens: [
    { id: 'classico', slot: 'tenis', nome: 'Clássico', preco: 0,    a: '#0046dc', b: '#f7f5f1', c: '#ffc000', d: '#0a2a8a' },
    { id: 'coral',    slot: 'tenis', nome: 'Coral',    preco: 150,  a: '#ff5a3c', b: '#fff6ea', c: '#ffd23c', d: '#a8261a' },
    { id: 'mar',      slot: 'tenis', nome: 'Verde-mar',preco: 250,  a: '#00b8a9', b: '#ffffff', c: '#ffe45c', d: '#00655f' },
    { id: 'rosa',     slot: 'tenis', nome: 'Rosa',     preco: 350,  a: '#ff5fa8', b: '#ffffff', c: '#ffe45c', d: '#b32a6d' },
    { id: 'noite',    slot: 'tenis', nome: 'Noite',    preco: 500,  a: '#20243f', b: '#3d6bff', c: '#ffce34', d: '#0b0d1c' },
    { id: 'campeao',  slot: 'tenis', nome: 'Campeão',  preco: 900,  a: '#ffc21a', b: '#ffffff', c: '#0046dc', d: '#b06f00' },
    { id: 'raio',     slot: 'tenis', nome: 'Relâmpago',raro: 5,     a: '#7a2cff', b: '#36f0c8', c: '#fff03a', d: '#ff3d8b' },
    // Camisetas UV: prêmio de cada farol da Corrida da Maré (cor, detalhe)
    { id: 'uvsol',    slot: 'camiseta', nome: 'Sol',   farol: 'Farol da Vila',   a: '#ffc21a', b: '#ff5a3c' },
    { id: 'uvcoral',  slot: 'camiseta', nome: 'Coral', farol: 'Farol do Recife', a: '#ff5f7e', b: '#ffffff' },
    { id: 'uvlua',    slot: 'camiseta', nome: 'Lua',   farol: 'Farol da Lua',    a: '#5a3fd0', b: '#ffce34' },
    { id: 'bone',     slot: 'cabeca', nome: 'Boné',             preco: 200 },
    { id: 'palha',    slot: 'cabeca', nome: 'Chapéu de palha',  preco: 350 },
    { id: 'coroa',    slot: 'cabeca', nome: 'Coroa',            raro: 21 },
    { id: 'taca',     slot: 'cabeca', nome: 'Taça',              premio: 1 },
    { id: 'capitao',  slot: 'cabeca', nome: 'Quepe de capitão',  premio: 2 },
    { id: 'coroamar', slot: 'cabeca', nome: 'Coroa dos mares',   premio: 4 },
    { id: 'mascaraouro', slot: 'oculos', nome: 'Máscara de ouro', premio: 3 },
    { id: 'capacete', slot: 'cabeca', nome: 'Capacete',          premio: 5 },
    { id: 'capaceteouro', slot: 'cabeca', nome: 'Capacete de ouro', premio: 6 },
    { id: 'capacetefogo', slot: 'cabeca', nome: 'Capacete de fogo', premio: 7 },
    { id: 'chapeusiri', slot: 'cabeca', nome: 'Chapéu de siri',  premio: 10 },
    { id: 'chapeugolfinho', slot: 'cabeca', nome: 'Chapéu de golfinho', premio: 11 },
    { id: 'chapeutubarao', slot: 'cabeca', nome: 'Chapéu de tubarão', premio: 12 },
    { id: 'guerreiro',slot: 'cabeca', nome: 'Guerreiro',        raro: 60 },
    { id: 'sol',      slot: 'oculos', nome: 'Óculos de sol',    preco: 250 },
    { id: 'mergulho', slot: 'oculos', nome: 'Mergulho',         preco: 400 },
    { id: 'estrela',  slot: 'oculos', nome: 'Estrela',          raro: 10 },
    { id: 'cachecol', slot: 'pescoco', nome: 'Cachecol',        preco: 180 },
    { id: 'colar',    slot: 'pescoco', nome: 'Colar de flores', preco: 300 },
    { id: 'medalha',  slot: 'pescoco', nome: 'Medalha',         raro: 15 },
    { id: 'capa',     slot: 'pescoco', nome: 'Capa de herói',   preco: 600 },
    { id: 'capalenda', slot: 'pescoco', nome: 'Capa da Lenda', premio: 13 },
    { id: 'capaouro', slot: 'pescoco', nome: 'Capa dourada',    raro: 42 },
    // Cachorros: quem está em uso começa a Corrida da Maré junto e vale uma vida. cao = modelo
    { id: 'theo',     slot: 'cao', nome: 'Theo',               preco: 500, cao: 'mLulu' },
    { id: 'pingo',    slot: 'cao', nome: 'Pingo',              preco: 500, cao: 'mSalsicha' },
    { id: 'tlaco',    slot: 'theo', nome: 'Gravata-borboleta', preco: 80,  cao: 'mLulu' },
    { id: 'tbone',    slot: 'theo', nome: 'Boné e regata',     preco: 150, cao: 'mLulu' },
    { id: 'tcamisa10', slot: 'theo', nome: 'Camisa 10',         preco: 220, cao: 'mLulu' },
    { id: 'tjaqueta', slot: 'theo', nome: 'Jaqueta de couro',  preco: 300, cao: 'mLulu' },
    { id: 'tterno',   slot: 'theo', nome: 'Terno',             preco: 400, cao: 'mLulu' },
    { id: 'tbandana', slot: 'theo', nome: 'Bandana',           preco: 120, cao: 'mLulu' },
    { id: 'tsueter',  slot: 'theo', nome: 'Suéter',            preco: 200, cao: 'mLulu' },
    { id: 'tpraia',   slot: 'theo', nome: 'Camisa de praia',   preco: 250, cao: 'mLulu' },
    { id: 'tchuva',   slot: 'theo', nome: 'Capa de chuva',     preco: 350, cao: 'mLulu' },
    { id: 'prefri',   slot: 'pingo', nome: 'HorizonCola',      preco: 200, cao: 'mSalsicha' },
    { id: 'photdog',  slot: 'pingo', nome: 'Cachorro-quente',  preco: 300, cao: 'mSalsicha' },
    { id: 'phorizontal', slot: 'pingo', nome: 'Camisa Horizontal', preco: 150, cao: 'mSalsicha' },
    { id: 'psueter',  slot: 'pingo', nome: 'Suéter',           preco: 200, cao: 'mSalsicha' },
    { id: 'pcolete',  slot: 'pingo', nome: 'Colete salva-vidas', preco: 250, cao: 'mSalsicha' }
  ],
  caixa: { primeira: 450, intervalo: 900, chanceItem: .4, moedas: 60 },
  // Corrida: viagem pelo litoral de Alagoas, do sul para o norte, na ordem real. comp = metros até a chegada; duas bandeiras (1/3 e 2/3) salvam o ponto. O céu muda de ceu para ceu2 no caminho.
  cenarios: [
    { nome: 'Pontal do Peba',      cena: 'dunas',     comp: 1100, ceu: 'amanhece', ceu2: 'manha', especial: ['siri'] },
    { nome: 'Pontal do Coruripe',  cena: 'vila',      comp: 1100, ceu: 'tarde', ceu2: 'por',    especial: ['bike'] },
    { nome: 'Dunas de Marapé',     cena: 'mangue',    comp: 1200, ceu: 'dia', ceu2: 'tarde',      especial: ['buraco'] },
    { nome: 'Praia do Gunga',      cena: 'falesia',   comp: 1200, ceu: 'dia', ceu2: 'tarde',      especial: ['bugue'] },
    { nome: 'Barra de São Miguel', cena: 'coqueiral', comp: 1300, ceu: 'manha', ceu2: 'dia',    especial: ['rolante'] },
    { nome: 'Praia do Francês',    cena: 'piscina',   comp: 1300, ceu: 'dia', ceu2: 'tarde',      especial: ['onda'] },
    { nome: 'Pontal da Barra',     cena: 'mangue',    comp: 1300, ceu: 'por', ceu2: 'noite',      especial: ['buraco', 'siri'] },
    { nome: 'Pajuçara',            cena: 'orla',      comp: 1400, ceu: 'manha', ceu2: 'dia',    especial: ['bike'] },
    { nome: 'Ponta Verde',         cena: 'orla',      comp: 1400, ceu: 'tarde', ceu2: 'por',    especial: ['rolante', 'bike'] },
    { nome: 'Jatiúca',             cena: 'orla',      comp: 1400, ceu: 'noite', ceu2: 'amanhece',    especial: ['onda', 'siri'] },
    { nome: 'Paripueira',          cena: 'piscina',   comp: 1500, ceu: 'manha', ceu2: 'dia',    especial: ['buraco', 'onda'] },
    { nome: 'Carro Quebrado',      cena: 'falesia',   comp: 1500, ceu: 'por', ceu2: 'noite',      especial: ['rocha'] },
    { nome: 'São Miguel dos Milagres', cena: 'coqueiral', comp: 1500, ceu: 'amanhece', ceu2: 'manha', especial: ['rolante', 'bugue'] },
    { nome: 'Maragogi',            cena: 'vila',      comp: 1700, ceu: 'festa', ceu2: 'amanhece',    especial: ['fogos', 'rocha', 'bike', 'rolante'] }
  ],
  ceus: {
    amanhece: { topo: '#3b86e0', hor: '#ffdcb8', mar: '#3fc0c8', sol: '#ffd9a0', solF: .70, amb: .56, noite: .05, dir: [.6, .4, -.72] },
    manha:    { topo: '#1187ec', hor: '#c9f1ff', mar: '#12c3c4', sol: '#fff3d6', solF: .70, amb: .59, noite: 0,   dir: [.55, .75, -.35] },
    dia:      { topo: '#0a9fd8', hor: '#e8fbf0', mar: '#00b8b0', sol: '#fffbe8', solF: .72, amb: .60, noite: 0,   dir: [-.2, .95, -.3] },
    tarde:    { topo: '#2f86d8', hor: '#ffe9bf', mar: '#1fb0ae', sol: '#ffe2a8', solF: .74, amb: .56, noite: 0,   dir: [-.6, .6, -.45] },
    por:      { topo: '#5a4fc0', hor: '#ffb37a', mar: '#3c8fb8', sol: '#ffb070', solF: .72, amb: .50, noite: .35, dir: [-.62, .38, -.68] },
    tormenta: { topo: '#22304f', hor: '#8fa3b8', mar: '#2c7f8c', sol: '#dbe6ff', solF: .52, amb: .58, noite: .25, dir: [.3, .8, -.5] },
    noite:    { topo: '#07124a', hor: '#2f55a8', mar: '#14509a', sol: '#a9c4ff', solF: .48, amb: .56, noite: 1,   dir: [.35, .7, -.6] },
    festa:    { topo: '#0a1450', hor: '#6a4f9c', mar: '#14509a', sol: '#ffd9ec', solF: .54, amb: .62, noite: 1,   dir: [.35, .7, -.6] }
  },
  // Obstáculos comuns de cada cenário: alto = desviar, baixo = pular
  tipos: { orla: ['carrinho', 'caixa'], dunas: ['palhoca', 'covo'], vila: ['barraca', 'fogueira'], mangue: ['raiz', 'covo'], falesia: ['palhoca', 'rochinha'], coqueiral: ['palhoca', 'caixa'], piscina: ['veleiro', 'coral'] },
  dicas: { siri: ['Siri na pista!', 'Pule por cima'], bike: ['Bicicletas!', 'Saia da frente'], buraco: ['Cuidado com o buraco!', 'Pule ou desvie'], bugue: ['Olha o bugue!', 'Saia da frente'], rolante: ['Cocos rolando!', 'Desvie ou pule'], onda: ['Olha a onda!', 'Pule na hora certa'], rocha: ['Pedras caindo!', 'Fuja do círculo vermelho'], fogos: ['Fogueiras em fila!', 'Pule uma atrás da outra'] },
  // Desafios que se misturam na segunda metade de cada praia
  extras: { orla: ['siri', 'rolante', 'bike', 'onda'], dunas: ['siri', 'bugue', 'rolante'], vila: ['bike', 'fogos', 'siri'], mangue: ['buraco', 'siri'], falesia: ['bugue', 'rolante', 'siri', 'onda'], coqueiral: ['rolante', 'siri', 'bugue'], piscina: ['onda', 'siri', 'buraco'] },
  // m/s: toda praia começa em base e chega à velocidade máxima dela (topo) com ate% do caminho
  // basePorEtapa: cada praia já larga mais rápida que a anterior
  velEtapa: { base: 10, basePorEtapa: .85, topo: 20.5, porEtapa: .3, ate: .5, porVolta: 2 },
  // Disparada final: depois da última bandeira (de = 2/3 do caminho) acelera sem parar até quase a chegada. Bateu ali, volta à bandeira.
  // aperto = segundos a menos entre um obstáculo e outro, da primeira para a última praia
  disparada: { de: 2 / 3, ate: .93, vel: 32, porEtapa: .45, aperto: [.2, .3] },
  // Corrida da Maré (sem fim). Tempos em segundos; vel = [segundo da corrida, m/s], depois sobe "sobe" m/s por segundo até o teto.
  mare: {
    troca: .18, salto: .75, rolagem: .6, altura: 1.75, descida: 20, livra: .5, protege: 2, brisa: 6, aviso: 3.2,
    vel: [[0, 12], [20, 16.5], [50, 22], [90, 26.5]], sobe: .1, teto: 46,
    // Dificuldade pelo tempo de corrida. fases = segundos em que entram desafios novos; folga = [segundo, tempo livre entre um desafio e outro]
    fases: [16, 40, 80, 130], folga: [[0, 1], [16, .85], [40, .68], [80, .54], [130, .44], [200, .36]], respiro: [4, 5, 7, 9, 12], raspao: 3.5, // da 3ª fase em diante, dois raspões em "raspao" segundos derrubam
    itemCada: [11, 7], aulas: 2,
    novato: { pleno: 300, ate: 900, tempo: 30, vel: 2.5, folga: .9 }, // média de até 300 m = começo bem suave; de 900 m em diante = normal; tempo = segundos até apertar
    recordeZerado: 27497, // recorde da versão fácil, zerado em 31/12/2026 a pedido do dono
    companheiroCada: [26, 14], volta: 18, raro: 32, cava: 6, // prancha, skate, patinete e cachorros: um por vez, até bater. volta = segundos sem companheiro depois de perder um
    capa: 8, espada: 9, raio: 1.8, turma: 9, relogio: [5, .62], // relogio = [segundos, velocidade]
    gelo: 5, fogo: 4, gigante: 7, dobro: 10, // efeitos no mascote, em segundos
    // Marca Horizontal na pista: letras (segundos entre uma e outra), camisa = vida extra, sacola = moedas, portal = cada praia tem "cada" metros; voo e mola (supertênis: [segundos, força]) em segundos
    letraCada: [4.5, 3.5], camisaCada: [55, 30], vidasMax: 3, palavra: { conchas: 50, pontos: 200 }, sacola: 20, portal: { cada: 400, conchas: 10 }, voo: 6, mola: [10, 1.24], roupa: { a: '#ffce34', b: '#0046dc' },
    concha: [1, 5], dourada: [5, 25], bonus: 50, // [carteira, pontos]
    // m = metros somados, c = moedas, s = sequências perfeitas
    farois: [{ nome: 'Farol da Vila', m: 500, c: 50, s: 3, premio: 'uvsol' }, { nome: 'Farol do Recife', m: 4000, c: 400, s: 10, premio: 'uvcoral' }, { nome: 'Farol da Lua', m: 12000, c: 1200, s: 30, premio: 'uvlua' }]
  },
  letraCada: [24, 14],
  ranking: { url: 'https://ekhfnkwmphktbjqxlfub.supabase.co/rest/v1/rpc/', chave: 'sb_publishable_UuG41Vu63-gS5EwveYtAGQ_S7TZZpeA' }, // chave pública, só alcança as funções do ranking
  // Climas usados nas fases da Aventura (ordem real da orla, do sul para o norte).
  bairros: [
    { nome: 'Pajuçara',        ate: 350,  topo: '#1187ec', hor: '#c9f1ff', mar: '#12c3c4', sol: '#fff3d6', solF: 0.70, amb: 0.59, noite: 0,   dir: [.55, .75, -.35] },
    { nome: 'Ponta Verde',     ate: 800,  topo: '#0a9fd8', hor: '#e4fbef', mar: '#00b3a4', sol: '#fffbe8', solF: 0.74, amb: 0.62, noite: 0,   dir: [-.2, .95, -.3] },
    { nome: 'Jatiúca',         ate: 1350, topo: '#5a4fc0', hor: '#ffb37a', mar: '#3c8fb8', sol: '#ffb070', solF: 0.70, amb: 0.50, noite: .35, dir: [-.62, .38, -.68] },
    { nome: 'Cruz das Almas',  ate: 1950, topo: '#07124a', hor: '#2f55a8', mar: '#14509a', sol: '#a9c4ff', solF: 0.46, amb: 0.52, noite: 1,   dir: [.35, .7, -.6] },
    { nome: 'Guaxuma',         ate: 2600, topo: '#3b86e0', hor: '#ffd9b8', mar: '#3fc0c8', sol: '#ffd9a0', solF: 0.70, amb: 0.56, noite: .1,  dir: [.6, .34, -.72] }
  ]
};
HK.CFG.cenarios.forEach((c, i, l) => { Object.assign(c, { ceus: [{ ...HK.CFG.ceus[c.ceu], ate: c.comp * .6 }, { ...HK.CFG.ceus[c.ceu2], ate: 1e9 }], inicio: i ? l[i - 1].inicio + l[i - 1].comp : 0 }); });
HK.CFG.total = HK.CFG.cenarios.reduce((t, c) => t + c.comp, 0);
