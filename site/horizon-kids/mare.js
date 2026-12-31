// Corrida da Maré: corrida sem fim em três faixas. Um impacto encerra; a maré muda o caminho; os selos acendem o farol.
{
  const T = THREE, C = HK.CFG, Q = C.mare, F = C.faixas, { min, max, abs, sin, cos, floor, random, PI, exp } = Math, $ = id => document.getElementById(id);
  const lim = (v, a = 0, b = 1) => max(a, min(b, v)), sorteia = l => l[floor(random() * l.length)], mil = n => floor(n).toLocaleString('pt-BR');
  const G = 8 * Q.altura / Q.salto ** 2, PULO = G * Q.salto / 2, TOPO = 1.5; // TOPO = altura da passarela

  // Placar: 1 ponto por metro inteiro + conchas + sequências
  const pontos = (m, comuns, douradas, seqs) => floor(m) + comuns * Q.concha[1] + douradas * Q.dourada[1] + seqs * Q.bonus;
  const carteira = (comuns, douradas) => comuns * Q.concha[0] + douradas * Q.dourada[0];

  // ---------- modelos ----------
  const { Molde, malha, tela } = HK.base, vidro = (cor, op) => new T.MeshLambertMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false });
  const plano = (w, n) => new T.PlaneGeometry(w, 1, 1, n).rotateX(-PI / 2).translate(0, 0, -.5);
  Object.assign(HK.MODELOS, {
    mCesto() { // cesto de pesca: baixo, com o chão visível atrás
      const m = new Molde(); m.add(new T.CylinderGeometry(.82, .62, .42, 14, 1).scale(1, 1, .62), '#d9934a', 0, .22, 0); for (const y of [.1, .24, .38]) m.add(new T.TorusGeometry(.7 + y * .3, .045, 5, 18).scale(1, .62, 1), y > .3 ? '#ff5a3c' : '#a8652c', 0, y, 0, PI / 2);
      for (const [x, z, r] of [[-.4, .1, .4], [.05, -.12, -.5], [.42, .12, .9]]) { m.add(new T.SphereGeometry(.2, 8, 6).scale(1.5, .6, .6), '#7fd0e8', x, .48, z, 0, r, .2); m.cil(.001, .15, .2, 4, '#4aa9c9', x - .32, .47, z, 0, 0, -PI / 2); } return malha(m);
    },
    mVela() { // vela estendida: tecido alto, abertura livre por baixo
      const m = new Molde(); for (const x of [-1.02, 1.02]) { m.cil(.07, .09, 3.1, 7, '#8f5226', x, 1.55, 0); m.esf(.12, '#ffce34', x, 3.15, 0, 7); }
      const n = 8; for (let i = 0; i < n; i++) { const a = -1 + i * 2 / n, b = a + 2 / n, z = x => .22 * cos(x * PI / 2), c = i % 2 ? '#ffffff' : '#ff5a3c', y = 1.02; m.tri([[a, y, z(a)], [b, y, z(b)], [b, 2.95, 0]], c); m.tri([[a, y, z(a)], [b, 2.95, 0], [a, 2.95, 0]], c); }
      m.cil(.05, .05, 2.1, 6, '#0046dc', 0, 1.0, .1, 0, 0, PI / 2); return malha(m);
    },
    mJangada() { // casco grande na largura toda da faixa
      const m = new Molde(); for (let i = 0; i < 5; i++) m.cil(.22, .22, 2.1, 8, i % 2 ? '#e8b877' : '#c98a4b', 0, .24, -.5 + i * .25, 0, 0, PI / 2); m.cx(2.12, .62, .95, '#0046dc', 0, .75, 0); m.cx(2.16, .14, 1, '#ffffff', 0, .98, 0); m.cx(2.12, .12, .3, '#8f5226', 0, 1.12, 0);
      m.cil(.06, .07, 2.6, 6, '#8f5226', .3, 2.2, 0); m.tri([[.3, 3.45, 0], [.3, 1.3, 0], [-.95, 1.4, .1]], '#ffce34'); m.cx(.5, .08, .05, '#ffffff', -.55, .75, .5); m.cx(.5, .08, .05, '#ffffff', .55, .75, .5); return malha(m);
    },
    mRampa() { const m = new Molde(), a = Math.atan2(TOPO, 4), l = Math.hypot(TOPO, 4); for (let i = 0; i < 9; i++) { const k = (i + .5) / 9; m.cx(2.1, .12, l / 9 - .04, i % 2 ? '#e8ac63' : '#d9924f', 0, TOPO * k - .05, -4 * k, 0, a); } for (const x of [-1.02, 1.02]) { m.cx(.1, .22, l, '#8f5226', x, TOPO / 2 - .04, -2, 0, a); m.cil(.06, .06, TOPO, 5, '#8f5226', x, TOPO / 2, -3.9); } for (const k of [.25, .6]) for (const s of [-1, 1]) m.cx(.62, .03, .16, '#ffffff', s * .24, TOPO * k + .05, -4 * k, s * .6, a); return malha(m); },
    mDeck() { const m = new Molde(); for (let i = 0; i < 14; i++) m.cx(2.1, .12, 8 / 14 - .05, i % 2 ? '#e8ac63' : '#d9924f', 0, TOPO - .06, -(i + .5) * 8 / 14); for (const x of [-1.02, 1.02]) { m.cx(.1, .26, 8, '#8f5226', x, TOPO - .08, -4); m.cx(.06, .5, 8, '#c27a3a', x, TOPO * .42, -4); for (const z of [-.2, -4]) m.cil(.09, .1, TOPO, 6, '#6d3f1d', x, TOPO / 2, z); } return malha(m); },
    mBandeira() { const g = new T.Group(), m = new Molde(); m.cil(.08, .1, 4.4, 7, '#ffffff', 0, 2.2, 0); m.esf(.17, '#ffce34', 0, 4.45, 0, 8); m.cil(.4, .48, .3, 10, '#0a2a8a', 0, .15, 0); g.add(malha(m)); const p = new Molde(); for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, z = k => .14 * sin(k * 6), h = k => .62 * (1 - k * .25), c = i % 2 ? '#ffffff' : '#00a7c4'; p.tri([[a * 1.7, h(a), z(a)], [a * 1.7, -h(a), z(a)], [b * 1.7, -h(b), z(b)]], c); p.tri([[a * 1.7, h(a), z(a)], [b * 1.7, -h(b), z(b)], [b * 1.7, h(b), z(b)]], c); } const f = malha(p); f.position.y = .9; g.add(f); g.userData.pano = f; return g; },
    // Áreas da maré: comprimento 1, esticadas depois. Origem na borda esquerda.
    mAgua() { const g = new T.Group(), a = new T.Mesh(plano(12, 28).translate(6, 0, 0), vidro('#12b5cc', .9)); a.receiveShadow = true; g.add(a); const m = new Molde(); for (let i = 0; i < 60; i++) { m.add(new T.SphereGeometry(1, 6, 4).scale(.17 + .1 * (i % 3), .1, .014), i % 4 ? '#ffffff' : '#d5f6fb', .06 + .1 * sin(i * .9), .02, -(i + .5) / 60); if (i % 5 === 0) for (const x of [1.1, 2.6, 4.4, 7]) m.cx(.75, .02, .003, '#c9f4fa', x + sin(i + x) * .5, .02, -(i + .3 * x) / 62); } const e = malha(m, false); g.add(e); return g; },
    mEspuma() { const g = new T.Group(), m = new Molde(); for (let i = 0; i < 30; i++) for (let k = 0; k < 6; k++) m.add(new T.PlaneGeometry(.3, .012).rotateX(-PI / 2), '#ffffff', .25 + k * .72 + .25 * (i % 2), 0, -(i + .5) / 30, 0, 0, 0); const o = new T.Mesh(m.geo(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .9, depthWrite: false })); const f = new T.Mesh(plano(4.4, 28).translate(2.2, -.005, 0), vidro('#4fd6ea', .5)); g.add(f, o); g.userData.o = o; return g; },
    mSeta() { const m = new Molde(); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) m.cx(.9, .02, .2, '#ff3b1c', k * 1.15, .03, s * .28, s * .7); return malha(m, false); },
    mEscudo() { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(.5, 14, 10), vidro('#7fe3f5', .55))); const m = new Molde(); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = -.45 + i * .068, r = Math.sqrt(max(0, .25 - y * y)); m.esf(.06 + .03 * (i % 3), '#ffffff', cos(a) * r, y, sin(a) * r, 6); } g.add(malha(m)); return g; },
    mBrisa() { const m = new Molde(); m.cil(.035, .035, .9, 5, '#8f5226', 0, -.5, -.06); for (let i = 0; i < 4; i++) { const a = i * PI / 2, P = (r, b, z) => [cos(a + b) * r, sin(a + b) * r, z]; m.tri([[0, 0, .03], P(.62, .1, .02), P(.5, .85, .12)], ['#ff5fa8', '#ffce34', '#0046dc', '#12b98a'][i]); } m.esf(.08, '#ffffff', 0, 0, .06, 7); return malha(m); },
    mFarol() {
      const g = new T.Group(), m = new Molde(); m.add(new T.DodecahedronGeometry(1.9), '#8a93a8', 0, -.5, 0); m.add(new T.DodecahedronGeometry(1.2), '#a7afc2', 1.3, -.4, .6); for (let i = 0; i < 6; i++) m.cil(.78 - (i + 1) * .055, .78 - i * .055, 1, 14, i % 2 ? '#ffffff' : '#e23b2e', 0, 1.3 + i, 0); m.cil(.75, .7, .18, 14, '#0a2a8a', 0, 6.9, 0); for (let i = 0; i < 8; i++) { const a = i * PI / 4; m.cil(.025, .025, .5, 4, '#ffffff', cos(a) * .7, 7.2, sin(a) * .7); m.cil(.03, .03, 1.1, 4, '#0a2a8a', cos(a + .4) * .42, 7.5, sin(a + .4) * .42); } m.cil(.02, .62, .6, 14, '#e23b2e', 0, 8.35, 0); m.esf(.1, '#ffce34', 0, 8.7, 0, 7); m.cx(.5, .9, .1, '#0046dc', 0, 1.35, .76); g.add(malha(m));
      const luz = new T.Mesh(new T.SphereGeometry(.34, 12, 8), new T.MeshBasicMaterial({ color: '#4a5468' })); luz.position.y = 7.5; const f = new T.Group(), mat = new T.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, fog: false }); for (const s of [0, PI]) { const c = new T.Mesh(new T.ConeGeometry(1.7, 13, 16, 1, true).translate(0, -6.5, 0).rotateZ(PI / 2), mat); c.rotation.y = s; f.add(c); } f.position.y = 7.5; g.add(luz, f); Object.assign(g.userData, { luz, facho: f }); return g;
    }
  });
  function concha(a, b, c) { const m = new Molde(), n = 9; for (let i = 0; i < n * 2; i++) { const P = k => { const t = PI * (.06 + .88 * k / (n * 2)), r = .7 * (1 - .12 * abs(cos(t))) * (k % 2 ? 1 : .93); return [cos(t) * r * .78, -.32 + sin(t) * r, k % 2 ? .13 : .03]; }; m.tri([[0, -.34, .05], P(i), P(i + 1)], i % 4 < 2 ? a : b); const q = P(i), w = P(i + 1); m.tri([[0, -.34, -.03], [q[0], q[1], -.05], [w[0], w[1], -.05]], c); m.tri([q, w, [w[0], w[1], -.05]], c); m.tri([q, [w[0], w[1], -.05], [q[0], q[1], -.05]], c); } m.cx(.34, .13, .14, c, 0, -.34, .02); return m.geo(); }

  // ---------- trechos ----------
  // Cada trecho declara entradas (faixas por onde se pode chegar), saídas e a rota segura: [{s, faixa?, acao?}], que os testes executam com a física real.
  // k: {s, v, p (faixa em que se vem), obs(tipo,faixa,s), reta, arco, diagonal, fila, ouro, rampa, mare, carrinho}
  const outras = (...l) => [0, 1, 2].filter(f => !l.includes(f)), perto = p => sorteia(p === 1 ? [0, 2] : [1]), TODAS = [0, 1, 2];
  const pula = (s, v) => ({ s: s - v * Q.salto / 2, acao: 'cima' }), rola = (s, v) => ({ s: s - v * Q.rolagem * .45, acao: 'baixo' });
  const TRECHOS = HK.TRECHOS = {
    cesto: { fase: 0, faz: k => { k.obs('mCesto', k.p); if (k.fase && random() < .6) k.obs('mJangada', sorteia(outras(k.p))); k.arco(k.p, k.s); return { saidas: TODAS, rota: [pula(k.s, k.v)], fim: k.s }; } },
    vela: { fase: 0, faz: k => { k.obs('mVela', k.p); if (k.fase && random() < .6) k.obs('mJangada', sorteia(outras(k.p))); k.reta(k.p, k.s - 3, 5, .42); return { saidas: TODAS, rota: [rola(k.s, k.v)], fim: k.s }; } },
    jangada: { fase: 0, faz: k => { const q = perto(k.p); k.obs('mJangada', k.p); k.diagonal(k.p, q, k.s - k.v * .75, k.s); k.reta(q, k.s + 1.5, 3); return { saidas: TODAS, rota: [{ s: k.s - k.v * .5, faixa: q }], fim: k.s }; } },
    cestos: { fase: 1, faz: k => { for (const f of TODAS) k.obs('mCesto', f); k.arco(k.p, k.s); return { saidas: TODAS, rota: [pula(k.s, k.v)], fim: k.s }; } },
    velas: { fase: 1, faz: k => { for (const f of TODAS) k.obs('mVela', f); k.reta(k.p, k.s - 3, 5, .42); return { saidas: TODAS, rota: [rola(k.s, k.v)], fim: k.s }; } },
    corredor: { fase: 1, faz: k => { const q = sorteia(TODAS); for (const f of outras(q)) k.obs('mJangada', f); k.reta(q, k.s - 4, 6); return { saidas: TODAS, rota: [{ s: k.antes, faixa: q }], fim: k.s }; } },
    misto: { fase: 1, faz: k => { const l = TODAS.slice().sort(() => random() - .5), q = l[random() < .5 ? 0 : 1]; k.obs('mCesto', l[0]); k.obs('mVela', l[1]); k.obs('mJangada', l[2]); q === l[0] ? k.arco(q, k.s) : k.reta(q, k.s - 3, 5, .42); return { saidas: TODAS, rota: [{ s: k.antes, faixa: q }, q === l[0] ? pula(k.s, k.v) : rola(k.s, k.v)], fim: k.s }; } },
    escolha: { fase: 1, faz: k => { // rota livre de um lado; do outro, a fileira marcada com um salto no meio
      const [a, r] = sorteia([[0, 2], [2, 0], [0, 1], [2, 1]]), L = k.v * 1.3, m = k.s + L * .5; k.obs(random() < .5 ? 'mCesto' : 'mVela', r, m); const alto = k.ultimo === 'mCesto'; k.fila(r, k.s, k.s + L, x => alto ? k.alturaArco(x - m) : .45); k.ouro(r, k.s + L + 3); k.obs('mJangada', outras(a, r)[0], m); return { saidas: TODAS, rota: [{ s: k.antes, faixa: a }], fim: k.s + L + 3 }; } },
    salta_rola: { fase: 2, faz: k => { const b = k.s + k.v * 1.05, inv = random() < .5, t = inv ? ['mVela', 'mCesto'] : ['mCesto', 'mVela']; for (const f of TODAS) { k.obs(t[0], f); k.obs(t[1], f, b); } for (const [i, s] of [k.s, b].entries()) t[i] === 'mCesto' ? k.arco(k.p, s) : k.reta(k.p, s - 3, 5, .42); const f = (i, s) => t[i] === 'mCesto' ? pula(s, k.v) : rola(s, k.v); return { saidas: TODAS, rota: [f(0, k.s), f(1, b)], fim: b }; } },
    ziguezague: { fase: 2, faz: k => { const q = k.p, r = perto(q), b = k.s + k.v * 1; for (const f of outras(q)) k.obs('mJangada', f); for (const f of outras(r)) k.obs('mJangada', f, b); k.reta(q, k.s - 3, 4); k.diagonal(q, r, k.s + k.v * .3, k.s + k.v * .7); k.reta(r, b - 1.5, 3); return { saidas: TODAS, rota: [{ s: k.s + k.v * .35, faixa: r }], fim: b }; } },
    carrinho: { fase: 2, faz: k => { const lado = sorteia([-1, 1]), alvo = sorteia(lado > 0 ? [2, 1] : [0, 1]), q = sorteia(outras(alvo)), o = outras(alvo, q)[0]; k.carrinho(alvo, lado); k.obs(sorteia(['mCesto', 'mJangada', 'mVela']), o); k.reta(q, k.s - 4, 6); return { saidas: TODAS, rota: [{ s: k.antes, faixa: q }], fim: k.s }; } },
    rampa: { fase: 2, faz: k => { // subir é opcional: em cima, a fileira marcada e a dourada; embaixo, um salto ou uma rolagem
      const r = sorteia(TODAS), n = max(2, Math.round((k.v * 1.5 - 4) / 8)), fim = k.s + 4 + n * 8, a = perto(r), m = k.s + (fim - k.s) * .55, sobe = random() < .5, t = sorteia(['mCesto', 'mVela']); k.rampa(r, n); k.fila(r, k.s + 6, fim - 4, () => TOPO + .75); k.ouro(r, fim - 1, TOPO + .75); k.obs(t, a, m); const o = outras(r, a)[0]; k.obs('mJangada', o, m); return { saidas: TODAS, rota: sobe ? [{ s: k.antes, faixa: r }] : [{ s: k.antes, faixa: a }, t === 'mCesto' ? pula(m, k.v) : rola(m, k.v)], fim: sobe ? fim + k.v * .1 : fim }; } },
    mare: { fase: 2, faz: k => { // a água vem do mar. Larga: some a faixa do mar e a do meio (passarela por cima). Curta: some só a do mar.
      const larga = random() < .6; let L; if (larga) { const n = max(3, Math.round((k.v * 1.9 - 4) / 8)); L = 4 + n * 8; k.rampa(1, n); k.fila(1, k.s + 6, k.s + L - 4, () => TOPO + .75); k.ouro(1, k.s + L - 1, TOPO + .75); k.mare(1, k.s + 1, k.s + L - 1); }
      else { L = k.v * 1.9; const a = k.s + L * .3, b = a + k.v * .9; k.mare(2, k.s, k.s + L); k.obs('mCesto', 1, a); k.obs('mVela', 1, b); k.fila(1, a - k.v * .3, b + 2, x => max(.45, k.alturaArco(x - a))); k.ouro(1, k.s + L); } k.reta(0, k.s + L * .3, 4); return { saidas: [0, 1], rota: [{ s: k.antes, faixa: 0 }], fim: k.s + L }; } }
  };

  HK.criaMare = ctx => {
    const { cena, cam, render, W, M, salvo, salva, modo, aviso, liberaRaros, armario, limpaTela } = ctx, retrato = () => innerWidth < innerHeight;
    const clima = [{ ...C.ceus.tarde, ate: 1e9 }], maxC = 90; let S = null, volta = 0, vira = PI, deita = 0, inclina = 0, corte = true, farol = null;
    const pos = new T.Vector3(), alvo = new T.Vector3(), olha = new T.Vector3(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), e3 = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    const matC = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#4a2a18' }), INST = {};
    for (const [n, c] of Object.entries({ comum: ['#ffe3d6', '#ffb49f', '#ff8f78'], fila: ['#e6fffb', '#4fe3d4', '#0fae9f'], ouro: ['#fff0a0', '#ffc21a', '#e08a00'] })) { const o = INST[n] = new T.InstancedMesh(concha(...c), matC, maxC); o.count = 0; o.frustumCulled = false; o.castShadow = true; W.mundo.add(o); }
    // Poderes visíveis no próprio mascote
    const bolha = new T.Group(); bolha.add(new T.Mesh(new T.SphereGeometry(1.12, 20, 14), vidro('#9fecfa', .3))); { const m = new Molde(); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -.95 + i * .075, r = Math.sqrt(max(0, 1.25 - y * y)); m.esf(.05 + .03 * (i % 3), '#ffffff', cos(a) * r, y, sin(a) * r, 6); } bolha.add(malha(m, false)); } bolha.position.y = .95; bolha.visible = false; M.grupo.add(bolha);
    const vento = new T.Group(); { const m = new Molde(); for (const [y, r] of [[.45, .95], [1.05, 1.1], [1.6, .9]]) for (let k = 0; k < 2; k++) m.add(new T.TorusGeometry(r, .03, 5, 18, PI * .7), k ? '#ffffff' : '#ffce34', 0, y, 0, PI / 2, 0, k * PI + y); vento.add(malha(m, false)); } vento.visible = false; M.grupo.add(vento);

    // ---------- progresso ----------
    const ZERO = { dist: 0, pontos: 0, farol: 0, m: 0, c: 0, s: 0, jogos: 0 }, P = () => { const p = salvo.mare = salvo.mare || {}; for (const k in ZERO) if (p[k] === undefined) p[k] = 0; return p; }, meta = () => Q.farois[P().farol];
    const MISSAO = [['m', n => `Correr ${mil(n)} m no total`], ['c', n => `Pegar ${mil(n)} conchas comuns`], ['s', n => `Completar ${n} sequências perfeitas`]];
    const feito = () => ({ m: floor(S.dist) - S.banco.m, c: S.comuns - S.banco.c, s: S.seqs - S.banco.s });
    // Entrega ao progresso só a diferença desde a última vez: nada é contado em dobro
    function guarda() {
      const p = P(), d = feito(), q = carteira(S.comuns, S.douradas), f = meta(); salvo.moedas += q - S.banco.q; salvo.metros += d.m; S.banco = { m: floor(S.dist), c: S.comuns, s: S.seqs, q };
      if (f) { for (const [k] of MISSAO) { const antes = p[k]; p[k] = min(f[k], p[k] + d[k]); if (antes < f[k] && p[k] >= f[k]) S.selos.push(k); } if (MISSAO.every(([k]) => p[k] >= f[k])) { p.farol++; p.m = p.c = p.s = 0; if (!salvo.itens.includes(f.premio)) salvo.itens.push(f.premio); S.acendeu = f; } }
      const pt = pontos(S.dist, S.comuns, S.douradas, S.seqs); if (floor(S.dist) > p.dist) { p.dist = floor(S.dist); S.recD = true; } if (pt > p.pontos) { p.pontos = pt; S.recP = true; }
      for (const r of liberaRaros()) S.novos.push(r.nome + ' (raro)'); salva();
    }

    // ---------- montagem ----------
    function limpa() { if (S) for (const l of [S.obs, S.itens, S.cenas]) for (const o of l) W.larga(o.o); if (farol) { W.larga(farol); farol = null; } S = null; for (const n in INST) INST[n].count = 0; bolha.visible = vento.visible = false; M.mat.emissive.setRGB(0, 0, 0); M.rosto('normal', 1); M.gira.rotation.x = 0; }
    function comeca() {
      limpa(); armario().veste(salvo.usa); HK.som.abre(); const p = P(); p.jogos++;
      S = { t: 0, dist: 0, faixa: 1, de: 1, x: 0, x0: 0, troca: 1, y: 0, vy: 0, ar: 0, rola: 0, querRolar: false, querPular: 0, vel: Q.vel[0][1], obs: [], itens: [], cenas: [], rampas: [], mares: [], conchas: [], filas: [], rota: [], trechos: [], comuns: 0, douradas: 0, seqs: 0, seguidas: 0, escudo: false, brisa: 0, inv: 0, livra: 0, cai: 0, fase: 0, treme: 0, susto: 0, acabou: 0, conta: 0, prox: 30, faixaGera: 1, desdeAberto: 0, proxItem: 130, ultimo: '', selos: [], novos: [], avisados: [], recAntes: p.dist, passouRec: false, banco: { m: 0, c: 0, s: 0, q: 0 },
        aulas: p.jogos <= Q.aulas ? [['jangada', 'lado'], ['cesto', 'cima'], ['vela', 'baixo']] : [], aula: null };
      gera(); hud(true); modo('mare'); $('m-dica').hidden = $('m-mare').hidden = $('m-conta').hidden = true; corte = false; HK.som.ritmo(1); HK.som.musica(true); HK.mede(salvo.id, 'mare'); document.activeElement.blur();
    }
    const velEm = t => { const V = Q.vel; for (let i = 1; i < V.length; i++) if (t < V[i][0]) { const [a, x] = V[i - 1], [b, y] = V[i]; return x + (y - x) * (t - a) / (b - a); } const [a, x] = V[V.length - 1]; return min(Q.teto, x + (t - a) * Q.sobe); };
    const faseEm = t => t < 20 ? 0 : t < 60 ? 1 : t < 120 ? 2 : 3;
    function trecho() {
      const s0 = S.prox, tp = S.t + (s0 - S.dist) / S.vel, v = velEm(tp), fase = faseEm(tp), aula = S.aulas.shift();
      if (!aula && ++S.desdeAberto > Q.respiro) { S.desdeAberto = 0; const q = perto(S.faixaGera), n = 9; reta(S.faixaGera, s0, 4); diagonal(S.faixaGera, q, s0 + 7, s0 + 7 + v * .5); reta(q, s0 + 9 + v * .5, 4); S.rota.push({ s: s0 + 7, faixa: q }); S.faixaGera = q; S.prox = s0 + v * 1.7; return; }
      let nome; if (aula) nome = aula[0]; else { const l = Object.keys(TRECHOS).filter(n => TRECHOS[n].fase <= fase && n !== S.ultimo && !(fase > 1 && TRECHOS[n].fase === 0 && random() < .7)); nome = fase >= 2 && !S.viuMare ? 'mare' : sorteia(l); } if (nome === 'mare') S.viuMare = true;
      const s = s0 + (nome === 'mare' ? v * .5 : 0), k = { s, v, p: S.faixaGera, fase, antes: s0 - v * .5, reta, diagonal, ouro, obs: (t, f, q = s) => { k.ultimo = t; return poe(t, f, q); }, alturaArco: d => { const t = d / v + Q.salto / 2; return .7 + max(0, PULO * t - G * t * t / 2) * (t > 0 && t < Q.salto ? 1 : 0); }, arco: (f, q) => { for (let i = -2; i <= 2; i++) moeda(f, q + i * v * .13, k.alturaArco(i * v * .13)); }, fila: (f, a, b, h) => { const g = { n: 0, falhou: false }; S.filas.push(g); for (let i = 0; i < 10; i++) { const q = a + (b - a) * i / 9; moeda(f, q, h(q), 'fila', g); } }, carrinho, rampa: (f, n) => rampa(f, s, n), mare };
      const r = TRECHOS[nome].faz(k); if (aula) for (const o of S.obs) if (o.s === s) o.aula = aula[1];
      S.rota.push(...r.rota); const u = r.rota.filter(q => q.faixa !== undefined).pop(); if (u) S.faixaGera = u.faixa; S.trechos.push({ nome, s, v, ...r }); S.ultimo = nome;
      let fim = r.fim + v * .4 + (aula ? v * 1.2 : 0); const folga = v * Q.folga[fase];
      if (fim > S.proxItem) { const t = sorteia(['mEscudo', 'mBrisa']), o = W.pega(t); S.itens.push({ o, tipo: t, s: fim + folga * .3, x: F[S.faixaGera] }); S.proxItem = fim + v * (Q.itemCada[0] + random() * Q.itemCada[1]); }
      S.prox = fim + folga;
    }
    function moeda(f, s, y = .75, tipo = 'comum', fila) { S.conchas.push({ s, x: F[f], y, tipo, fila }); }
    function reta(f, s, n, y = .75) { for (let i = 0; i < n; i++) moeda(f, s + i * 1.6, y); }
    function diagonal(a, b, s0, s1) { for (let i = 0; i < 5; i++) { moeda(a, s0 + (s1 - s0) * i / 4); S.conchas[S.conchas.length - 1].x = F[a] + (F[b] - F[a]) * i / 4; } }
    function ouro(f, s, y = .8) { moeda(f, s, y, 'ouro'); }
    const CLASSE = { mCesto: ['baixo', .45], mVela: ['vela', .2], mJangada: ['alto', .6], carrinho: ['alto', .6] };
    function poe(tipo, f, s, extra) { const o = W.pega(tipo), [cl, fundo] = CLASSE[tipo]; o.position.set(F[f], 0, -s); const r = { o, tipo, cl, fundo, s, x: F[f], ...extra }; S.obs.push(r); return r; }
    function cenario(tipo, x, s, y = 0) { const o = W.pega(tipo); o.position.set(x, y, -s); const r = { o, tipo, s, fim: s + 10 }; S.cenas.push(r); return r; }
    function carrinho(f, lado) { const s = S.prox; poe('carrinho', f, s, { vem: lado * 7.5, alvo: F[f] }); const q = cenario('mSeta', lado * 6.2, s); q.o.rotation.y = lado > 0 ? PI : 0; q.o.scale.x = (6.2 - F[f] * lado) / 4.4; }
    function rampa(f, s, n) { cenario('mRampa', F[f], s); for (let i = 0; i < n; i++) cenario('mDeck', F[f], s + 4 + i * 8); S.rampas.push({ f, x: F[f], s0: s, s1: s + 4 + n * 8 }); }
    // f = primeira faixa tomada; dali até o mar vira água
    function mare(f, s0, s1) { const x = F[f] - 1.1, L = s1 - s0, m = { f, x, s0, s1, sobe: 0, a: cenario('mAgua', x + 12, s0, .1), e: cenario('mEspuma', x, s0, .05), b: [cenario('mBandeira', 4.75, s0 - 1), cenario('mBandeira', -4.75, s0 - 1)] }; for (const c of [m.a, m.e]) { c.o.scale.z = L; c.fim = s1 + 6; } m.e.o.scale.x = (4.2 - x) / 4.4; S.mares.push(m); }
    function gera() { while (S.prox < S.dist + 135) trecho(); }

    // ---------- comandos ----------
    const livre = () => S && !S.acabou && !S.conta;
    const cmd = {
      lado(d) { if (!livre()) return; const n = lim(S.faixa + d, 0, 2); if (n === S.faixa) return; S.de = S.faixa; S.faixa = n; S.x0 = S.x; S.troca = 0; HK.som.lado(); if (S.aula === 'lado') fimAula(); },
      cima() { if (!livre()) return; if (S.ar) { S.querPular = .13; return; } S.vy = PULO; S.ar = 1; S.rola = 0; S.querRolar = false; HK.som.pulo(); W.solta(S.x, S.y + .1, 0, '#fff2d0', 5, 2); if (S.aula === 'cima') fimAula(); },
      baixo() { if (!livre()) return; if (S.ar) { S.vy = min(S.vy, -Q.descida); S.querRolar = true; } else { S.rola = Q.rolagem; HK.som.desliza(); } if (S.aula === 'baixo') fimAula(); }
    };
    const AULA = { lado: ['Arraste para o lado e desvie', 'Setas ← → para desviar'], cima: ['Arraste para cima e salte', 'Seta ↑ para saltar'], baixo: ['Arraste para baixo e role', 'Seta ↓ para rolar'] };
    function fimAula() { S.aula = null; $('m-dica').hidden = true; }

    // ---------- acontecimentos ----------
    function pega(c) {
      c.fim = true; const z = S.dist - c.s; if (c.tipo === 'ouro') { S.douradas++; HK.som.letra(); W.solta(c.x, c.y, z, '#ffce34', 12, 5); return; }
      S.comuns++; S.seguidas++; HK.som.moeda(c.fila ? c.fila.n : S.seguidas % 4); W.solta(c.x, c.y, z, c.fila ? '#4fe3d4' : '#ffb49f', 4, 3);
      if (c.fila && !c.fila.falhou && ++c.fila.n === 10) { S.seqs++; HK.som.sequencia(); aviso('Sequência perfeita!', `+${Q.bonus} pontos`); for (const k of ['#4fe3d4', '#ffffff', '#ffce34']) W.solta(S.x, S.y + 1, -.5, k, 8, 6); }
    }
    const quebraFilas = () => { S.seguidas = 0; for (const g of S.filas) if (g.n && g.n < 10) g.falhou = true; };
    function raspa() { // devolve à última posição segura, sem jogar o mascote em cima de outra coisa
      const v = S.de; S.de = S.faixa; S.faixa = v; S.x0 = S.x; S.troca = 0; S.livra = Q.livra; S.treme = .25; S.susto = .5; quebraFilas(); HK.som.raspa(); HK.vibra(30); W.solta(S.x, S.y + .8, 0, '#ffffff', 6, 4);
    }
    function impacto(o) {
      W.solta(S.x, S.y + 1, -.6, '#ffffff', 14, 6); HK.som.bate(); HK.vibra(70); S.treme = .5; quebraFilas();
      if (S.escudo) { S.escudo = false; S.inv = Q.protege; S.susto = 1.1; aviso('O escudo segurou!'); for (let i = 0; i < 3; i++) W.solta(S.x, S.y + 1, 0, ['#ffffff', '#9fecfa', '#7fe3f5'][i], 12, 7); if (o.agua) { S.de = S.faixa = 0; S.x0 = S.x; S.troca = 0; } else if (o.o) o.voa = { vx: (random() - .5) * 9, vy: 9, vz: -S.vel * .9, g: random() * 8 - 4 }; return; }
      S.acabou = .001; S.cai = 1; S.brisa = 0; fimAula(); $('m-mare').hidden = true; HK.som.musica(false);
    }

    // ---------- um passo da simulação ----------
    // Altura do piso sob o mascote (passarelas)
    const piso = (x, s) => { for (const r of S.rampas) if (abs(x - r.x) < 1.02 && s >= r.s0 && s <= r.s1) return { h: min(TOPO, TOPO * (s - r.s0) / 4), r }; return { h: 0 }; };
    function passo(dt) {
      if (S.conta > 0) { S.conta = max(0, S.conta - dt); $('m-conta').textContent = Math.ceil(S.conta); if (!S.conta) { $('m-conta').hidden = true; HK.som.musica(true); } return; }
      if (S.acabou) { S.acabou += dt; S.cai = max(0, S.cai - dt * .95); S.y += (piso(S.x, S.dist).h - S.y) * min(1, dt * 10); if (S.acabou > 1.15) mostraFim(); return; }
      S.t += dt; S.vel = velEm(S.t); S.dist += S.vel * dt;
      for (const k of ['brisa', 'inv', 'livra', 'rola', 'querPular', 'susto']) S[k] = max(0, S[k] - dt);
      S.troca = min(1, S.troca + dt / Q.troca); { const k = S.troca, e = 1 - (1 - k) * (1 - k); S.x = S.x0 + (F[S.faixa] - S.x0) * e; }
      // altura
      const p = piso(S.x, S.dist);
      if (p.h > S.y + .4) { if (!S.livra) raspa(); } // de lado, a passarela é parede
      else { if (S.ar) { S.vy -= G * dt; S.y += S.vy * dt; if (S.y <= p.h && S.vy <= 0) { S.y = p.h; S.vy = 0; S.ar = 0; W.solta(S.x, S.y + .08, 0, '#fff2d0', 4, 2); if (S.querRolar) { S.querRolar = false; S.rola = Q.rolagem; HK.som.desliza(); } else if (S.querPular) { S.querPular = 0; cmd.cima(); } } else if (S.y < p.h) S.y = p.h; } else if (S.y > p.h + .15) { S.ar = 1; S.vy = 0; } else S.y = p.h; }
      gera();
      // obstáculos
      for (const o of S.obs) {
        const d = o.s - S.dist; if (o.voa) continue;
        if (o.vem) { const k = lim((S.vel * 2.5 - d) / (S.vel * 1.35)); o.x = o.vem + (o.alvo - o.vem) * (k * k * (3 - 2 * k)); }
        if (d < -2) continue; const longo = abs(d) < o.fundo + .3, lado = abs(o.x - S.x) < (o.cl === 'alto' ? 1.02 : .95);
        if (longo && lado && !o.ok) { const bateu = o.cl === 'vela' ? S.rola <= 0 && S.y < 2.4 : S.y < (o.cl === 'baixo' ? .42 : 1.9); if (bateu) { if (o.aoLado && S.troca < 1) { if (!S.inv && !S.livra) { raspa(); break; } } else if (!S.inv && !S.livra) { o.ok = 1; impacto(o); if (S.acabou) return; } } }
        o.aoLado = longo && !lado;
      }
      // maré
      let perigo = null;
      for (const m of S.mares) {
        const d = m.s0 - S.dist, t = d / S.vel; if (!m.avisou && t < Q.aviso) { m.avisou = true; HK.som.mare(); } if (t < Q.aviso && S.dist < m.s1) perigo = m; m.sobe = lim((Q.aviso - .3 - t) / 1.1); m.pano = lim((Q.aviso + .6 - t) / .7);
        const dentro = S.dist > m.s0 && S.dist < m.s1, molha = S.x > m.x + .25; if (dentro && molha && S.y < .3) { if (m.aoLado && S.troca < 1) { if (!S.livra) raspa(); } else if (!S.inv && !S.livra) { impacto({ agua: 1 }); if (S.acabou) return; } } m.aoLado = dentro && !molha;
      }
      if (perigo !== S.perigo) { S.perigo = perigo; $('m-mare').hidden = !perigo; if (perigo) $('m-mare').lastElementChild.textContent = perigo.f === 1 ? 'Vá para a esquerda ou suba a passarela' : 'Saia do lado do mar'; }
      // conchas
      for (const c of S.conchas) {
        const d = c.s - S.dist; if (d > 16) continue; const ch = S.y + (S.rola > 0 ? .4 : .75);
        if (S.brisa > 0 && d < 13 && d > -1.5 && abs(c.x - S.x) < 3.2) { const k = min(1, dt * 11); c.x += (S.x - c.x) * k; c.y += (ch - c.y) * k; c.s += (S.dist - c.s) * k * .7; }
        if (abs(c.s - S.dist) < .85 && abs(c.x - S.x) < .95 && abs(c.y - ch) < 1) pega(c); else if (c.s < S.dist - 1.6) { c.fim = true; if (c.fila) c.fila.falhou = c.fila.n < 10; }
      }
      for (const i of S.itens) if (abs(i.s - S.dist) < .9 && abs(i.x - S.x) < 1.1 && S.y < 1.9) { i.fim = 1; HK.som.poder(); W.solta(i.x, 1, 0, '#ffffff', 14, 5); if (i.tipo === 'mEscudo') { S.escudo = true; aviso('Escudo de espuma!', 'Segura um impacto'); } else { S.brisa = Q.brisa; aviso('Brisa do litoral!', 'As conchas vêm até você'); } }
      const larga = l => l.filter(o => { const some = o.fim === 1 || (o.fim > 1 ? o.fim < S.dist - 6 : o.s < S.dist - 8) || (o.voa && o.o.position.y < -5); if (some) W.larga(o.o); return !some; });
      S.obs = larga(S.obs); S.itens = larga(S.itens); S.cenas = larga(S.cenas); S.conchas = S.conchas.filter(c => !c.fim); S.rampas = S.rampas.filter(r => r.s1 > S.dist - 3); S.mares = S.mares.filter(m => m.s1 > S.dist - 3); S.filas = S.filas.filter(g => !g.falhou && g.n < 10); S.trechos = S.trechos.filter(t => t.fim > S.dist - 20);
      // aula, selos e recorde
      { const o = S.obs.find(o => o.aula && !o.visto && o.s > S.dist && o.s - S.dist < S.vel * 1.35); if (o) { for (const q of S.obs) if (q.s === o.s) q.visto = 1; S.aula = o.aula; S.aulaFim = o.s + 2; $('m-dica').textContent = AULA[o.aula][ctx.toque ? 0 : 1]; $('m-dica').hidden = false; } if (S.aula && S.dist > S.aulaFim) fimAula(); }
      { const f = meta(), p = P(), d = feito(); if (f) for (const [k, txt] of MISSAO) if (!S.avisados.includes(k) && p[k] < f[k] && p[k] + d[k] >= f[k]) { S.avisados.push(k); aviso('Selo conquistado!', txt(f[k])); HK.som.festa(); } }
      if (!S.passouRec && S.recAntes > 100 && S.dist > S.recAntes) { S.passouRec = true; aviso('Novo recorde!', 'Agora cada metro é seu'); HK.som.festa(); }
      HK.som.ritmo(1 + max(0, S.vel - 14) * .022);
    }

    // ---------- tela ----------
    let hudAntes = '';
    function hud(ja) { const v = floor(S.dist) + '|' + carteira(S.comuns, S.douradas); if (ja || v !== hudAntes) { hudAntes = v; $('m-dist').textContent = mil(S.dist) + ' m'; $('m-con').textContent = carteira(S.comuns, S.douradas); } const p = S.brisa > 0 ? ['Brisa', S.brisa / Q.brisa] : S.escudo ? ['Escudo', 1] : null; $('m-poder').hidden = !p; if (p) { $('m-poder').firstElementChild.textContent = p[0] + (S.escudo && S.brisa > 0 ? ' + escudo' : ''); $('m-barra').style.transform = `scaleX(${p[1]})`; } }
    function selosHTML(p, f) { return MISSAO.map(([k, t]) => { const ok = p[k] >= f[k]; return `<li class="${ok ? 'ok' : ''}"><b aria-hidden="true">${ok ? '★' : ''}</b><span>${t(f[k])}<i><u style="width:${p[k] / f[k] * 100}%"></u></i></span><small>${mil(min(p[k], f[k]))}/${mil(f[k])}</small></li>`; }).join(''); }
    function mostraFim() {
      if (S.contado) return; S.contado = true; guarda(); HK.mede(salvo.id, 'mare_fim', undefined, S.dist); const p = P(), pt = pontos(S.dist, S.comuns, S.douradas, S.seqs), f = S.acendeu || meta();
      $('n-t').textContent = S.acendeu ? 'Farol aceso!' : S.recD ? 'Novo recorde!' : S.selos.length ? 'Selo novo!' : 'Boa corrida!'; S.acendeu || S.recD || S.selos.length ? HK.som.festa() : HK.som.fim();
      $('n-d').textContent = mil(S.dist) + ' m'; $('n-p').textContent = mil(pt); $('n-c').textContent = carteira(S.comuns, S.douradas); const i = S.acendeu && HK.item(S.acendeu.premio);
      $('n-x').textContent = [S.acendeu ? `Você ganhou a camiseta UV ${i.nome}. Vista no Armário.` : `Seu recorde: ${mil(p.dist)} m e ${mil(p.pontos)} pontos.`, S.novos.length ? 'Novo no armário: ' + S.novos.join(', ') + '.' : ''].filter(Boolean).join(' ');
      $('n-f').textContent = f ? f.nome : 'Todos os faróis estão acesos'; $('n-l').innerHTML = f ? selosHTML(S.acendeu ? f : p, f) : '';
      if (i) { S.veste = { ...salvo.usa, camiseta: i.id }; armario().veste(S.veste); }
      // o palco do resultado: pista limpa e o farol ao fundo
      for (const l of [S.obs, S.itens, S.cenas]) for (const o of l) W.larga(o.o); Object.assign(S, { obs: [], itens: [], cenas: [], conchas: [], rampas: [], mares: [], y: 0, rola: 0, ar: 0, cai: 0, escudo: false, brisa: 0, inv: 0, tf: 0 });
      farol = W.pega('mFarol'); modo('mare-fim'); limpaTela();
    }
    const resumo = () => { const p = P(), f = meta(); return { dist: p.dist, texto: f ? `${f.nome}: ${MISSAO.filter(([k]) => p[k] >= f[k]).length} de 3 selos` : 'Todos os faróis acesos' }; };

    // ---------- desenho ----------
    function desenha(dt) {
      const t = volta += dt, fim = ctx.modoAtual() === 'mare-fim', r = retrato(), calmo = ctx.calmo(), s = 1 - exp(-dt * 12);
      for (const o of S.obs) { const g = o.o; if (o.voa) { o.voa.vy -= 26 * dt; g.position.x += o.voa.vx * dt; g.position.y += o.voa.vy * dt; g.position.z += o.voa.vz * dt; g.rotation.x += o.voa.g * dt; } else { g.position.x = o.x; if (o.vem) g.rotation.z = abs(o.x - o.alvo) > .05 ? .06 * sin(t * 22) : 0; } }
      for (const m of S.mares) { m.a.o.position.x = m.x + (1 - m.sobe) * 11 + .1 * sin(t * 3); m.a.o.visible = m.sobe > 0; m.a.o.position.y = .1 + .03 * sin(t * 2.4); m.e.o.userData.o.material.opacity = .55 + .35 * sin(t * 7); m.e.o.visible = m.sobe < .98; for (const b of m.b) { const f = b.o.userData.pano; f.position.y = .9 + 2.8 * (m.pano || 0); f.rotation.y = .25 * sin(t * 5) + (b.o.position.x > 0 ? PI : 0); } }
      for (const i of S.itens) { i.o.position.set(i.x, 1.1 + .13 * sin(t * 3 + i.s), -i.s); i.tipo === 'mBrisa' ? i.o.rotation.z = -t * 3 : i.o.rotation.y = t; i.o.scale.setScalar(1.25); }
      const n = { comum: 0, fila: 0, ouro: 0 }; for (const c of S.conchas) { if (c.s > S.dist + 125 || n[c.tipo] >= maxC) continue; q4.setFromAxisAngle(Y, .5 * sin(t * 2.6 + c.s * .2)); m4.compose(v3.set(c.x, c.y + .05 * sin(t * 3 + c.s), -c.s), q4, e3.setScalar(c.tipo === 'ouro' ? 1.35 : c.tipo === 'fila' ? 1.05 : .85)); INST[c.tipo].setMatrixAt(n[c.tipo]++, m4); } for (const k in INST) { INST[k].count = n[k]; INST[k].instanceMatrix.needsUpdate = true; } W.moedas.count = 0;
      W.clima(S.dist, clima, 0); W.atualiza(S.dist, t, dt, ctx.praia);

      let clipe = 'correr', f; S.fase += (S.acabou || S.conta ? 0 : S.vel) * dt * .125; f = S.fase; if (S.ar) { clipe = 'pulo'; f = max(.28, min(.72, .5 - S.vy * .025)); } if (S.rola > 0) { clipe = 'deslizar'; f = .5; } if (S.cai > 0 || (S.acabou && !fim)) { clipe = 'cair'; f = .02 + .97 * (1 - S.cai) * .6; }
      if (fim) { S.tf += dt; const c = t % (S.acendeu || S.recD ? 2.6 : 6); clipe = c < 2.2 ? 'aceno' : 'parado'; f = c < 2.2 ? c / 2.2 : (t / 3) % 1; }
      M.anima(clipe, f, dt, t / 3); M.rosto(fim ? (S.acendeu || S.recD || S.selos.length ? 'alegre' : 'normal') : S.susto > 0 || S.acabou ? 'susto' : 'foco', s);
      vira += ((fim ? .12 * sin(t * .7) : PI) - vira) * s; M.pivo.rotation.y = vira; armario().anima(t, fim ? .06 : min(1, S.vel / 22));
      inclina += ((fim ? 0 : (F[S.faixa] - S.x) * .16) - inclina) * s; deita += ((S.rola > 0 ? 1.05 : 0) - deita) * (1 - exp(-dt * 22)); if (fim) S.x *= 1 - s * .3;
      M.grupo.position.set(S.x, S.y - deita * .53 + (fim && S.acendeu ? .25 * abs(sin(t * 5)) : 0), 0); M.grupo.rotation.set(0, -inclina * 1.4, -inclina); M.gira.rotation.x = -deita; M.grupo.visible = !(S.inv > 0 && !S.acabou && floor(t * 12) % 2);
      bolha.visible = S.escudo; bolha.rotation.y = t * .8; bolha.scale.setScalar(1 + .03 * sin(t * 5)); vento.visible = S.brisa > 0 && !(S.brisa < 1.5 && floor(t * 8) % 2); vento.rotation.y = -t * 7; M.mat.emissive.setRGB(0, 0, 0);
      if (!fim && S.vel > 22 && !S.ar && !S.acabou && random() < dt * S.vel) W.solta(S.x + (random() - .5) * .7, S.y + .1, .5, '#ffffff', 1, 2.5);
      if (farol) { const on = S.acendeu ? S.tf > 1.1 : P().farol > 0; if (on && S.acendeu && !S.brilhou) { S.brilhou = true; HK.som.poder(); aviso('O farol acendeu!', S.acendeu.nome); for (const c of ['#ffce34', '#ffffff', '#ff5a3c', '#0046dc']) W.solta(0, 2.5, 0, c, 16, 8); } farol.position.set(r ? -5.6 : 5.4, 0, -S.dist - (r ? 27 : 14)); farol.userData.luz.material.color.set(on ? '#fff6c0' : '#4a5468'); farol.userData.facho.visible = on; farol.userData.facho.rotation.y = calmo ? .5 : t * .9; }

      let fov; if (fim) { fov = r ? 48 : 44; const l = r ? 0 : 1.45; pos.set(-l, r ? 1.7 : 1.3, r ? 7.4 : 5.4); alvo.set(-l, r ? .15 : 1.2, 0); }
      else { fov = (r ? 70 : 56) + (calmo ? 0 : min(13, max(0, S.vel - 18))); pos.set(S.x * (calmo ? .5 : .72), (r ? 4.5 : 3.8) + S.y * .55, r ? 6.1 : 6.3); alvo.set(S.x * (calmo ? .45 : .62), (r ? 2.35 : 1.3) + S.y * .5, -5.4); }
      const k = corte ? 1 : 1 - exp(-dt * (fim ? 4 : 9)); corte = false; cam.position.lerp(pos, k); olha.lerp(alvo, k); cam.fov += (fov - cam.fov) * k; cam.updateProjectionMatrix(); S.treme = max(0, S.treme - dt); cam.lookAt(olha); if (S.treme && !calmo) cam.rotation.z += sin(t * 70) * S.treme * .05; render();
    }

    return { get S() { return S; }, cmd, comeca, limpa, passo, desenha, hud, guarda, resumo, pontos, carteira, velEm, faseEm, conta() { S.conta = 3; $('m-conta').textContent = 3; $('m-conta').hidden = false; }, ativo: () => S && !S.acabou, sai() { if (S && !S.contado) { S.contado = true; guarda(); } } };
  };
}
