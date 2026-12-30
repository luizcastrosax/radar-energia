// Fases da Aventura, escritas como uma receita: cada linha acrescenta um pedaço do caminho.
// chao(comprimento, opções) · vao(metros) · sobe(altura, com escada) · degrau(altura) · itens relativos ao último pedaço
HK.FASES = [
  { nome: 'Piscinas Naturais', lugar: 'Pajuçara', clima: 150, tempo: 90, faz(f) {
    f.chao(13, { tipo: 'areia', larg: 9 }).palmeira(-3.6, 3).palmeira(3.7, 7).moedas(0, 5, 5);
    f.vao(1.6).chao(9, { tipo: 'deque' }).moedas(0, 1, 5).caixa(1.6, 7).caixa(-1.6, 7);
    f.vao(2.2).chao(8, { tipo: 'deque', x: 1 }).siri(4.5).moedas(1, 1, 4);
    f.vao(2.4).jangada({ x: 0 }).moedas(0, 1, 3).vao(2.2).jangada({ x: 1.5 }).moedas(1.5, 1, 3);
    f.vao(2.2).chao(10, { tipo: 'coral', larg: 6 }).bandeira(1).ourico(-1.6, 5).ourico(1.6, 7).moedas(0, 3, 5).caixa(-2, 9, 'bomba');
    f.degrau(1.1).chao(7, { tipo: 'coral', larg: 5 }).caixa(0, 4).caixa(1.2, 4).moedas(-1.3, 2, 4);
    f.vao(2.8).jangada({ mov: 'x', amp: 2 }).moedas(0, 1, 3).vao(2.6).jangada({ mov: 'x', amp: -2 });
    f.vao(2.4).chao(12, { tipo: 'deque', larg: 5 }).bandeira(1).siri(5).siri(9).pedra(-1.7, 7).moedas(1.4, 2, 6).caixa(-1.7, 10, 'vida');
    f.vao(3).chao(14, { tipo: 'areia', larg: 9 }).palmeira(-3.7, 5).palmeira(3.7, 9).moedas(0, 2, 5).chegada(11);
  } },
  { nome: 'Falésias', lugar: 'Litoral sul', clima: 1050, tempo: 130, faz(f) {
    f.chao(12, { tipo: 'areia', larg: 9 }).palmeira(3.8, 5).moedas(0, 4, 5);
    f.sobe(3.2).chao(8, { tipo: 'falesia', larg: 6 }).moedas(0, 2, 4).caixa(2, 5).caixa(-2, 5);
    f.vao(2.6).chao(7, { tipo: 'falesia', x: -1.5, larg: 4 }).siri(4).moedas(-1.5, 1, 4);
    f.degrau(1.4).chao(6, { tipo: 'falesia', x: 1, larg: 4.5 }).ourico(1, 3).moedas(-.4, 1, 4);
    f.sobe(4).chao(9, { tipo: 'falesia', larg: 6 }).bandeira(1).caixa(0, 5, 'bomba').caixa(1.2, 5).moedas(-1.8, 2, 5);
    f.vao(3).chao(3, { tipo: 'tabua', mov: 'x', amp: 2.2 }).moedas(0, .5, 2).vao(2.6).chao(3, { tipo: 'tabua', mov: 'y', amp: 1.1 }).moedas(0, .5, 2);
    f.vao(2.6).chao(11, { tipo: 'falesia', larg: 6 }).siri(4).siri(7.5).pedra(1.8, 6).caixa(1.8, 8.5, 'vida').moedas(-1.5, 2, 6);
    f.sobe(4.5).chao(7, { tipo: 'falesia', larg: 5 }).bandeira(1).ourico(-1.2, 4.5).ourico(1.2, 4.5).moedas(0, 2, 4);
    f.vao(3.2).chao(5, { tipo: 'falesia', x: 1.6, larg: 3.4 }).vao(3).chao(5, { tipo: 'falesia', x: -1.6, larg: 3.4 }).moedas(-1.6, 1, 3).caixa(-1.6, 4);
    f.degrau(1.5).chao(13, { tipo: 'falesia', larg: 8 }).palmeira(-3.2, 4).palmeira(3.3, 8).moedas(0, 2, 5).chegada(10);
  } },
  { nome: 'Farol da Ponta Verde', lugar: 'Ponta Verde à noite', clima: 1650, tempo: 170, faz(f) {
    f.chao(11, { tipo: 'coral', larg: 7 }).moedas(0, 4, 4).siri(8);
    f.vao(2.6).jangada({ mov: 'z', amp: 1.2 }).moedas(0, 1, 3).vao(3.4).jangada({ mov: 'x', amp: 2.4 }).moedas(0, 1, 3);
    f.vao(2.6).chao(8, { tipo: 'coral', larg: 5 }).ourico(0, 4).caixa(-1.7, 6, 'bomba').caixa(1.7, 6).moedas(1.6, 1, 4);
    f.sobe(4).chao(8, { tipo: 'pedra', larg: 5 }).bandeira(1).siri(5).moedas(0, 2, 4);
    f.vao(3).chao(3, { tipo: 'tabua', mov: 'y', amp: 1.4 }).vao(2.8).chao(3, { tipo: 'tabua', mov: 'x', amp: 2.6 }).moedas(0, .5, 2);
    f.vao(2.8).chao(9, { tipo: 'pedra', larg: 5 }).ourico(-1.4, 3).ourico(1.4, 3).siri(6.5).caixa(-1.5, 8, 'bomba').caixa(1.5, 8).moedas(0, 2, 5);
    f.sobe(5).chao(7, { tipo: 'pedra', larg: 5 }).bandeira(1).pedra(0, 4).caixa(-1.7, 5.5, 'vida').moedas(1.7, 1, 4);
    f.vao(3.4).chao(3, { tipo: 'tabua', x: 1.4 }).vao(3).chao(3, { tipo: 'tabua', x: -1.4 }).vao(3).chao(3, { tipo: 'tabua', mov: 'x', amp: 2 }).moedas(0, .5, 2);
    f.vao(2.8).chao(8, { tipo: 'pedra', larg: 5 }).siri(3).siri(6).moedas(0, 1, 5).caixa(1.6, 7).caixa(-1.6, 7);
    f.sobe(5.5).chao(12, { tipo: 'pedra', larg: 8 }).bandeira(1).moedas(0, 3, 4).chegada(9);
  } }
];
