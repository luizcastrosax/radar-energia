// Corrida da Maré: corrida sem fim em três faixas. Um impacto encerra; a maré muda o caminho; os selos acendem o farol.
{
  const T = THREE, C = HK.CFG, Q = C.mare, F = C.faixas, { min, max, abs, sin, cos, floor, random, PI, exp } = Math, $ = id => document.getElementById(id);
  const lim = (v, a = 0, b = 1) => max(a, min(b, v)), sorteia = l => l[floor(random() * l.length)], mil = n => floor(n).toLocaleString('pt-BR');
  const G = 8 * Q.altura / Q.salto ** 2, PULO = G * Q.salto / 2, TOPO = 1.5, N = C.cenarios.length; // TOPO = altura da passarela de madeira

  // Placar: 1 ponto por metro inteiro + moedas + sequências (moeda grande = "dourada")
  const pontos = (m, comuns, douradas, seqs) => floor(m) + comuns * Q.concha[1] + douradas * Q.dourada[1] + seqs * Q.bonus;
  const carteira = (comuns, douradas) => comuns * Q.concha[0] + douradas * Q.dourada[0];

  // ---------- modelos ----------
  const { Molde, malha, tela } = HK.base, vidro = (cor, op) => new T.MeshLambertMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false });
  const plano = (w, n) => new T.PlaneGeometry(w, 1, 1, n).rotateX(-PI / 2).translate(0, 0, -.5);
  Object.assign(HK.MODELOS, {
    mBandeira() { const g = new T.Group(), m = new Molde(); m.cil(.08, .1, 4.4, 7, '#ffffff', 0, 2.2, 0); m.esf(.17, '#ffce34', 0, 4.45, 0, 8); m.cil(.4, .48, .3, 10, '#0a2a8a', 0, .15, 0); g.add(malha(m)); const p = new Molde(); for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, z = k => .14 * sin(k * 6), h = k => .62 * (1 - k * .25), c = i % 2 ? '#ffffff' : '#00a7c4'; p.tri([[a * 1.7, h(a), z(a)], [a * 1.7, -h(a), z(a)], [b * 1.7, -h(b), z(b)]], c); p.tri([[a * 1.7, h(a), z(a)], [b * 1.7, -h(b), z(b)], [b * 1.7, h(b), z(b)]], c); } const f = malha(p); f.position.y = .9; g.add(f); g.userData.pano = f; return g; },
    // Áreas da maré: comprimento 1, esticadas depois. Origem na borda esquerda.
    mAgua() { const g = new T.Group(), a = new T.Mesh(plano(12, 28).translate(6, 0, 0), vidro('#12b5cc', .9)); a.receiveShadow = true; g.add(a); const m = new Molde(); for (let i = 0; i < 60; i++) { m.add(new T.SphereGeometry(1, 6, 4).scale(.17 + .1 * (i % 3), .1, .014), i % 4 ? '#ffffff' : '#d5f6fb', .06 + .1 * sin(i * .9), .02, -(i + .5) / 60); if (i % 5 === 0) for (const x of [1.1, 2.6, 4.4, 7]) m.cx(.75, .02, .003, '#c9f4fa', x + sin(i + x) * .5, .02, -(i + .3 * x) / 62); } const e = malha(m, false); g.add(e); return g; },
    mEspuma() { const g = new T.Group(), m = new Molde(); for (let i = 0; i < 30; i++) for (let k = 0; k < 6; k++) m.add(new T.PlaneGeometry(.3, .012).rotateX(-PI / 2), '#ffffff', .25 + k * .72 + .25 * (i % 2), 0, -(i + .5) / 30, 0, 0, 0); const o = new T.Mesh(m.geo(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .9, depthWrite: false })); const f = new T.Mesh(plano(4.4, 28).translate(2.2, -.005, 0), vidro('#4fd6ea', .5)); g.add(f, o); g.userData.o = o; return g; },
    mSeta() { const m = new Molde(); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) m.cx(.9, .02, .2, '#ff3b1c', k * 1.15, .03, s * .28, s * .7); return malha(m, false); },
    mBrisa() { const m = new Molde(); m.cil(.035, .035, .9, 5, '#8f5226', 0, -.5, -.06); for (let i = 0; i < 4; i++) { const a = i * PI / 2, P = (r, b, z) => [cos(a + b) * r, sin(a + b) * r, z]; m.tri([[0, 0, .03], P(.62, .1, .02), P(.5, .85, .12)], ['#ff5fa8', '#ffce34', '#0046dc', '#12b98a'][i]); } m.esf(.08, '#ffffff', 0, 0, .06, 7); return malha(m); },
    mFarol() {
      const g = new T.Group(), m = new Molde(); m.add(new T.DodecahedronGeometry(1.9), '#8a93a8', 0, -.5, 0); m.add(new T.DodecahedronGeometry(1.2), '#a7afc2', 1.3, -.4, .6); for (let i = 0; i < 6; i++) m.cil(.78 - (i + 1) * .055, .78 - i * .055, 1, 14, i % 2 ? '#ffffff' : '#e23b2e', 0, 1.3 + i, 0); m.cil(.75, .7, .18, 14, '#0a2a8a', 0, 6.9, 0); for (let i = 0; i < 8; i++) { const a = i * PI / 4; m.cil(.025, .025, .5, 4, '#ffffff', cos(a) * .7, 7.2, sin(a) * .7); m.cil(.03, .03, 1.1, 4, '#0a2a8a', cos(a + .4) * .42, 7.5, sin(a + .4) * .42); } m.cil(.02, .62, .6, 14, '#e23b2e', 0, 8.35, 0); m.esf(.1, '#ffce34', 0, 8.7, 0, 7); m.cx(.5, .9, .1, '#0046dc', 0, 1.35, .76); g.add(malha(m));
      const luz = new T.Mesh(new T.SphereGeometry(.34, 12, 8), new T.MeshBasicMaterial({ color: '#4a5468' })); luz.position.y = 7.5; const f = new T.Group(), mat = new T.MeshBasicMaterial({ color: '#fff0a8', transparent: true, opacity: .42, side: T.DoubleSide, depthWrite: false, fog: false }); for (const s of [0, PI]) { const c = new T.Mesh(new T.ConeGeometry(1.7, 13, 16, 1, true).translate(0, -6.5, 0).rotateZ(PI / 2), mat); c.rotation.y = s; f.add(c); } f.position.y = 7.5; g.add(luz, f); Object.assign(g.userData, { luz, facho: f }); return g;
    }
  });
  Object.assign(HK.MODELOS, {
    mGelo() { const g = new T.Group(), m = new Molde(); for (let i = 0; i < 3; i++) m.cx(.07, .8, .07, '#ffffff', 0, 0, 0, 0, 0, i * PI / 3); for (let i = 0; i < 6; i++) { const a = i * PI / 3; m.esf(.07, '#bff0ff', cos(a + PI / 2) * .4, sin(a + PI / 2) * .4, 0, 6); } g.add(new T.Mesh(new T.IcosahedronGeometry(.55, 1), new T.MeshPhongMaterial({ color: '#7fdcff', transparent: true, opacity: .5, shininess: 120, flatShading: true, depthWrite: false })), malha(m)); return g; },
    mFogo() { const m = new Molde(); m.add(new T.SphereGeometry(.3, 10, 8).scale(1, 1.2, 1), '#ff3b1c', 0, -.05, 0); m.cil(.001, .3, .75, 9, '#ff3b1c', 0, .45, 0); m.cil(.001, .19, .55, 8, '#ffce34', .02, .22, .16); m.cil(.001, .15, .5, 7, '#ff7a1c', -.26, .1, 0, 0, 0, .4); m.cil(.001, .15, .5, 7, '#ff7a1c', .26, .1, 0, 0, 0, -.4); return malha(m); },
    mOuro() { const g = new T.Group(), m = new Molde(); m.cil(.52, .52, .16, 22, '#ffce34', 0, 0, 0, PI / 2); m.cil(.42, .42, .2, 22, '#0046dc', 0, 0, 0, PI / 2); for (const q of [-1, 1]) { for (const x of [-1, 1]) m.cx(.1, .44, .03, '#ffffff', .14 * x, 0, .11 * q); m.cx(.28, .1, .03, '#ffffff', 0, 0, .11 * q); } g.add(malha(m), HK.placa('2X', .5, .34, .42, -.42, .16, '#ff5a3c')); return g; }
  });
  // Moeda da Horizontal: face, borda e o H
  HK.moedaH = moedaH;
  function moedaH(c, d, h) { const m = new Molde(); m.cil(.38, .38, .1, 20, d, 0, 0, 0, PI / 2); m.cil(.31, .31, .13, 20, c, 0, 0, 0, PI / 2); for (const q of [-1, 1]) { for (const s of [-1, 1]) m.cx(.075, .34, .03, h, .1 * s, 0, .07 * q); m.cx(.2, .075, .03, h, 0, 0, .07 * q); } return m.geo(); }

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
    vindo: { fase: 1, faz: k => { const q = sorteia(TODAS), l = outras(q); k.vindo(l[0]); if (k.fase > 1 && random() < .6) k.vindo(l[1]); else k.obs(sorteia(['mCesto', 'mVela', 'mJangada']), l[1]); k.reta(q, k.s - 6, 8); return { saidas: TODAS, rota: [{ s: k.antes, faixa: q }], fim: k.s + 4 }; } },
    fresta: { fase: 2, faz: k => { const q = sorteia(TODAS), alto = random() < .5; for (const f of outras(q)) k.obs('mJangada', f); k.obs(alto ? 'mCesto' : 'mVela', q); alto ? k.arco(q, k.s) : k.reta(q, k.s - 3, 5, .42); return { saidas: TODAS, rota: [{ s: k.antes, faixa: q }, alto ? pula(k.s, k.v) : rola(k.s, k.v)], fim: k.s }; } }, // só uma faixa passa, e com um gesto
    rajada: { fase: 3, linhas: 3, faz: k => { // três ou quatro desafios seguidos, um gesto em cada
      const n = k.fase > 3 ? 4 : 3, d = k.v * (k.fase > 3 ? .8 : .88), rota = []; let q = k.p, ult = ''; for (let i = 0; i < n; i++) { const s = k.s + i * d, t = sorteia(['salta', 'rola', 'desvia', 'desvia', 'fresta'].filter(x => x !== ult)); ult = t;
        if (t === 'desvia' || t === 'fresta') { const r = perto(q); if (i || q !== r) rota.push({ s: i ? s - k.v * .42 : k.antes, faixa: r }); q = r; for (const f of outras(q)) k.obs('mJangada', f, s); k.reta(q, s - 1.6, 3); }
        if (t === 'salta') { for (const f of TODAS) k.obs('mCesto', f, s); k.arco(q, s); rota.push(pula(s, k.v)); } if (t === 'rola') { for (const f of TODAS) k.obs('mVela', f, s); k.reta(q, s - 1.6, 3, .42); rota.push(rola(s, k.v)); } if (t === 'fresta') { k.obs('mCesto', q, s); rota.push(pula(s, k.v)); } }
      return { saidas: TODAS, rota, fim: k.s + (n - 1) * d, linhas: n }; } },
    ziguezague: { fase: 2, faz: k => { const q = k.p, r = perto(q), b = k.s + k.v * 1; for (const f of outras(q)) k.obs('mJangada', f); for (const f of outras(r)) k.obs('mJangada', f, b); k.reta(q, k.s - 3, 4); k.diagonal(q, r, k.s + k.v * .3, k.s + k.v * .7); k.reta(r, b - 1.5, 3); return { saidas: TODAS, rota: [{ s: k.s + k.v * .35, faixa: r }], fim: b }; } },
    carrinho: { fase: 2, faz: k => { const lado = sorteia([-1, 1]), alvo = sorteia(lado > 0 ? [2, 1] : [0, 1]), q = sorteia(outras(alvo)), o = outras(alvo, q)[0]; k.carrinho(alvo, lado); k.obs(sorteia(['mCesto', 'mJangada', 'mVela']), o); k.reta(q, k.s - 4, 6); return { saidas: TODAS, rota: [{ s: k.antes, faixa: q }], fim: k.s }; } },
    rampa: { fase: 2, faz: k => { // subir é opcional: em cima, a fileira marcada e a dourada; embaixo, um salto ou uma rolagem
      const r = sorteia(TODAS), n = max(2, Math.round((k.v * 1.5 - 4) / 8)), fim = k.s + 4 + n * 8, a = perto(r), m = k.s + (fim - k.s) * .55, sobe = random() < .5, t = sorteia(['mCesto', 'mVela']); k.rampa(r, n); k.fila(r, k.s + 6, fim - 4, () => k.topo + .75); k.ouro(r, fim - 1, k.topo + .75); k.obs(t, a, m); const o = outras(r, a)[0]; k.obs('mJangada', o, m); return { saidas: TODAS, linhas: 2, rota: sobe ? [{ s: k.antes, faixa: r }] : [{ s: k.antes, faixa: a }, t === 'mCesto' ? pula(m, k.v) : rola(m, k.v)], fim: sobe ? fim + k.v * .22 : fim }; } },
    mare: { fase: 2, faz: k => { // a água vem do mar. Larga: some a faixa do mar e a do meio (passarela por cima). Curta: some só a do mar.
      const larga = random() < .6; let L; if (larga) { const n = max(3, Math.round((k.v * 1.9 - 4) / 8)); L = 4 + n * 8; k.rampa(1, n, true); k.fila(1, k.s + 6, k.s + L - 4, () => TOPO + .75); k.ouro(1, k.s + L - 1, TOPO + .75); k.mare(1, k.s + 1, k.s + L - 1); }
      else { L = k.v * 1.9; const a = k.s + L * .3, b = a + k.v * .9; k.mare(2, k.s, k.s + L); k.obs('mCesto', 1, a); k.obs('mVela', 1, b); k.fila(1, a - k.v * .3, b + 2, x => max(.45, k.alturaArco(x - a))); k.ouro(1, k.s + L); } const rota = [{ s: k.antes, faixa: 0 }]; if (k.fase > 2) for (const m of k.fase > 3 ? [.3, .75] : [.55]) { const s = k.s + L * m, alto = random() < .5; k.obs(alto ? 'mCesto' : 'mVela', 0, s); alto ? k.arco(0, s) : k.reta(0, s - 3, 5, .42); rota.push(alto ? pula(s, k.v) : rola(s, k.v)); } else k.reta(0, k.s + L * .3, 4); return { saidas: [0, 1], linhas: 2, rota, fim: k.s + L }; } }
  };

  HK.criaMare = ctx => {
    const { cena, cam, render, W, M, salvo, salva, modo, aviso, liberaRaros, armario, limpaTela } = ctx, retrato = () => innerWidth < innerHeight;
    const maxC = 90; let S = null, volta = 0, vira = PI, deita = 0, inclina = 0, corte = true, farol = null;
    const pos = new T.Vector3(), alvo = new T.Vector3(), olha = new T.Vector3(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), e3 = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
    const matC = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#4a3208' }), matAzul = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#001a55' }), INST = {};
    for (const [n, c] of Object.entries({ comum: ['#ffdf3d', '#f59a00', '#c26a00'], fila: ['#0046dc', '#ffce34', '#ffffff'], ouro: ['#ffce34', '#0046dc', '#0046dc'] })) { const o = INST[n] = new T.InstancedMesh(moedaH(...c), n === 'fila' ? matAzul : matC, maxC); o.count = 0; o.frustumCulled = false; o.castShadow = true; W.mundo.add(o); }
    // Poderes visíveis no próprio mascote
const prancha = new T.Group(), rides = {}; for (const n of ['mPrancha', 'mSkate', 'mPatinete']) prancha.add(rides[n] = W.faz[n]()); rides.mPatinete.position.z = .1; const asa = W.faz.pipa(); prancha.visible = asa.visible = false; asa.scale.setScalar(1.5); asa.position.set(0, 3.25, .1); M.grupo.add(prancha, asa);
    // Efeitos no corpo: bola de gelo que rola, chamas e moedas de ouro em órbita
    const bola = new T.Group(), matGelo = new T.MeshPhongMaterial({ color: '#8fe3ff', transparent: true, opacity: .42, shininess: 140, specular: '#ffffff', flatShading: true, depthWrite: false }); { bola.add(new T.Mesh(new T.IcosahedronGeometry(1.25, 2), matGelo)); const m = new Molde(); for (let i = 0; i < 34; i++) { const a = i * 2.4, y = -1.2 + i * .0727, r = Math.sqrt(max(0, 1.52 - y * y)); m.add(new T.OctahedronGeometry(.08 + .05 * (i % 3)), i % 2 ? '#ffffff' : '#d2f5ff', cos(a) * r, y, sin(a) * r, a); } bola.add(malha(m, false)); bola.position.y = 1.15; }
    const chama = new T.Group(); { for (let k = 0; k < 9; k++) { const a = k * PI * 2 / 9, o = new T.Mesh(new T.ConeGeometry(.26, 1.3, 6).translate(0, .65, 0), new T.MeshBasicMaterial({ color: ['#ff3b1c', '#ff8a1c', '#ffce34'][k % 3], transparent: true, opacity: .8, depthWrite: false })); o.position.set(cos(a) * .55, .1 + (k % 2) * .5, sin(a) * .4 + .1); o.rotation.x = .55; chama.add(o); } }
    const aro = new T.Group(); { const g = moedaH('#ffdf3d', '#f59a00', '#c26a00'), mt = new T.MeshLambertMaterial({ vertexColors: true, emissive: '#6a4a00' }); for (let k = 0; k < 6; k++) { const o = new T.Mesh(g, mt); o.scale.setScalar(.72); aro.add(o); } } aro.position.y = 1.05; // moedas em órbita
    for (const o of [bola, chama, aro]) { o.visible = false; M.grupo.add(o); }
    let tam = 1; const PD = HK.criaPoderes({ W, M, cena, usa: () => armario().usa });
    W.faz.mPortal = () => { const g = W.faz.portal(), p = HK.placa('HORIZONTAL', 6.4, .95, 0, 7.4, .2, '#ffce34', '#0046dc'); g.add(p); return g; };
    const vento = new T.Group(); { const m = new Molde(); for (const [y, r] of [[.45, .95], [1.05, 1.1], [1.6, .9]]) for (let k = 0; k < 2; k++) m.add(new T.TorusGeometry(r, .03, 5, 18, PI * .7), k ? '#ffffff' : '#ffce34', 0, y, 0, PI / 2, 0, k * PI + y); vento.add(malha(m, false)); } vento.visible = false; M.grupo.add(vento);

    // ---------- progresso ----------
    const ZERO = { dist: 0, pontos: 0, farol: 0, m: 0, c: 0, s: 0, jogos: 0, letras: 0, palavras: 0, media: 0, ult: 0 }, P = () => { const p = salvo.mare = salvo.mare || {}; for (const k in ZERO) if (p[k] === undefined) p[k] = 0; if (p.dist === Q.recordeZerado) p.dist = p.pontos = 0; return p; }, meta = () => Q.farois[P().farol];
    const MISSAO = [['m', n => `Correr ${mil(n)} m no total`], ['c', n => `Pegar ${mil(n)} moedas`], ['s', n => `Completar ${n} sequências perfeitas`]];
    const feito = () => ({ m: floor(S.dist) - S.banco.m, c: S.comuns - S.banco.c, s: S.seqs - S.banco.s });
    // Entrega ao progresso só a diferença desde a última vez: nada é contado em dobro
    function guarda() {
      const p = P(), d = feito(), q = ganhas(), f = meta(); p.letras = S.letras; p.ult = floor(S.dist); p.palavras += S.palavras || 0; S.palavras = 0; salvo.moedas += q - S.banco.q; salvo.metros += d.m; S.banco = { m: floor(S.dist), c: S.comuns, s: S.seqs, q };
      if (f) { for (const [k] of MISSAO) { const antes = p[k]; p[k] = min(f[k], p[k] + d[k]); if (antes < f[k] && p[k] >= f[k]) S.selos.push(k); } if (MISSAO.every(([k]) => p[k] >= f[k])) { p.farol++; p.m = p.c = p.s = 0; if (!salvo.itens.includes(f.premio)) salvo.itens.push(f.premio); S.acendeu = f; } }
      HK.marca('c', 0, S.dist); const pt = placar(); if (floor(S.dist) > p.dist) { p.dist = floor(S.dist); S.recD = true; } if (pt > p.pontos) { p.pontos = pt; S.recP = true; }
      for (const r of liberaRaros()) S.novos.push(r.nome + ' (raro)'); salva();
    }

    const ganhas = () => carteira(S.comuns, S.douradas) + S.bonusC, placar = () => pontos(S.dist, S.comuns, S.douradas, S.seqs) + S.bonusP;

    // ---------- montagem ----------
    function limpa() { if (S) for (const l of [S.obs, S.itens, S.cenas]) for (const o of l) W.larga(o.o); if (farol) { W.larga(farol); farol = null; } S = null; for (const n in INST) INST[n].count = 0; prancha.visible = asa.visible = vento.visible = bola.visible = chama.visible = aro.visible = false; tam = 1; M.grupo.scale.setScalar(1); M.mat.color.setRGB(1, 1, 1); M.mat.emissive.setRGB(0, 0, 0); M.rosto('normal', 1); M.gira.rotation.x = 0; M.gestos.golpe = 0; PD.limpa(); ctx.extras().fim(); }
    function comeca() {
      limpa(); armario().veste(salvo.usa); HK.som.abre(); const p = P(); p.jogos++;
      // novato: 1 = começo bem suave, 0 = normal. Sai da média das últimas corridas, e some conforme a pessoa evolui
      if (p.ult) { p.media = p.media ? p.media * .6 + p.ult * .4 : p.ult; p.ult = 0; } const nov = p.farol > 1 ? 0 : lim((Q.novato.ate - p.media) / (Q.novato.ate - Q.novato.pleno));
      S = { t: 0, dist: 0, faixa: 1, de: 1, x: 0, x0: 0, troca: 1, y: 0, vy: 0, ar: 0, rola: 0, querRolar: false, querPular: 0, vel: Q.vel[0][1], obs: [], itens: [], cenas: [], rampas: [], mares: [], conchas: [], filas: [], rota: [], trechos: [], comuns: 0, douradas: 0, seqs: 0, seguidas: 0, escudo: false, brisa: 0, inv: 0, livra: 0, cai: 0, fase: 0, treme: 0, susto: 0, acabou: 0, conta: 0, prox: 30 + 14 * nov, faixaGera: 1, desdeAberto: 0, proxItem: 175, proxLetra: 45, proxCamisa: 330, proxPortal: 14, proxVento: 25, proxLoja: 0, portais: [], vidas: 0, ini: (ctx.praia + p.jogos - 1) % N, voo: 0, vooTipo: '', vooMax: 1, pousa: false, mola: 0, gelo: 0, fogo: 0, gigante: 0, dobro: 0, espada: 0, golpe: 0, raio: 0, raioT: 0, turma: 0, lento: 0, cava: 0, chegou: 0, proxMonta: 95 - 60 * nov, nov, abrigo: false, raspou: 0, monta: '', bonusC: 0, bonusP: 0, letras: p.letras, ultimo: '', selos: [], novos: [], avisados: [], recAntes: p.dist, passouRec: false, banco: { m: 0, c: 0, s: 0, q: 0 },
        aulas: p.jogos <= Q.aulas || nov > .8 ? [['jangada', 'lado'], ['cesto', 'cima'], ['vela', 'baixo']] : [], aula: null };
      // cachorro escolhido no armário: começa junto, e o próximo companheiro da pista demora o intervalo normal
      const meu = salvo.usa.cao && HK.item(salvo.usa.cao); if (meu) { S.escudo = true; S.monta = meu.cao; S.chegou = 1; S.cava = Q.cava; S.proxMonta = S.vel * Q.companheiroCada[0]; HK.som.latido(meu.cao === 'mLulu'); }
      gera(); hud(true); modo('mare'); $('m-dica').hidden = $('m-mare').hidden = $('m-conta').hidden = true; corte = false; HK.som.ritmo(1); HK.som.musica(true); HK.mede(salvo.id, 'mare'); document.activeElement.blur();
    }
    const cedo = t => S.nov * exp(-t / Q.novato.tempo), calma = t => max(0, t - S.nov * Q.novato.tempo * (1 - exp(-t / Q.novato.tempo)));
    const velEm = t0 => { const t = calma(t0), v = velCurva(t); return v - Q.novato.vel * cedo(t0); }, velCurva = t => { const V = Q.vel; for (let i = 1; i < V.length; i++) if (t < V[i][0]) { const [a, x] = V[i - 1], [b, y] = V[i]; return x + (y - x) * (t - a) / (b - a); } const [a, x] = V[V.length - 1]; return min(Q.teto, x + (t - a) * Q.sobe); };
    const faseEm = t => Q.fases.filter(x => calma(t) >= x).length, folgaEm = t0 => folgaCurva(calma(t0)) + Q.novato.folga * cedo(t0), folgaCurva = t => { const V = Q.folga; for (let i = 1; i < V.length; i++) if (t < V[i][0]) return V[i - 1][1] + (V[i][1] - V[i - 1][1]) * (t - V[i - 1][0]) / (V[i][0] - V[i - 1][0]); return V[V.length - 1][1]; };
    function trecho() {
      const s0 = S.prox, tp = S.t + (s0 - S.dist) / S.vel, v = velEm(tp), fase = faseEm(tp), aula = S.aulas.shift();
      if (!aula && ++S.desdeAberto > Q.respiro[fase]) { S.desdeAberto = 0; const q = perto(S.faixaGera), n = 9; reta(S.faixaGera, s0, 4); diagonal(S.faixaGera, q, s0 + 7, s0 + 7 + v * .5); reta(q, s0 + 9 + v * .5, 4); S.rota.push({ s: s0 + 7, faixa: q }); S.faixaGera = q; S.prox = s0 + v * 1.7; return; }
      let nome; if (aula) nome = aula[0]; else { const l = Object.keys(TRECHOS).filter(n => TRECHOS[n].fase <= fase && n !== S.ultimo && !(TRECHOS[n].fase < fase - 1 && random() < .3 * (fase - TRECHOS[n].fase)) && !(TRECHOS[n].fase === 0 && fase > 2)); nome = fase >= 2 && !S.viuMare ? 'mare' : fase > 2 && S.ultimo !== 'rajada' && random() < (fase > 3 ? .4 : .22) ? 'rajada' : sorteia(l.length ? l : ['misto', 'cestos', 'velas'].filter(n => n !== S.ultimo)); } if (nome === 'mare') S.viuMare = true;
      const s = s0 + (nome === 'mare' ? v * .5 : 0), k = { s, v, p: S.faixaGera, fase, antes: s0 - v * .5, reta, diagonal, ouro, obs: (t, f, q = s) => { k.ultimo = t; return poe(t, f, q); }, alturaArco: d => { const t = d / v + Q.salto / 2; return .7 + max(0, PULO * t - G * t * t / 2) * (t > 0 && t < Q.salto ? 1 : 0); }, arco: (f, q) => { for (let i = -2; i <= 2; i++) moeda(f, q + i * v * .13, k.alturaArco(i * v * .13)); }, fila: (f, a, b, h) => { const g = { n: 0, falhou: false }; S.filas.push(g); for (let i = 0; i < 10; i++) { const q = a + (b - a) * i / 9; moeda(f, q, h(q), 'fila', g); } }, carrinho, rampa: (f, n, fixa) => rampa(f, s, n, fixa, k), vindo: f => { const [cl, t] = ['alto', tema(s).vindo]; const o = W.pega(t); o.position.set(F[f], 0, -s + 4); S.obs.push({ o, tipo: 'vindo', cl, fundo: 3.9, s, s0: s, x: F[f], anda: .5, meio: 4 }); }, topo: tema(s).sobe[1], mare };
      const r = TRECHOS[nome].faz(k); if (aula) for (const o of S.obs) if (o.s === s) o.aula = aula[1];
      S.rota.push(...r.rota); const u = r.rota.filter(q => q.faixa !== undefined).pop(); if (u) S.faixaGera = u.faixa; S.trechos.push({ nome, s, v, ...r }); S.ultimo = nome;
      let fim = r.fim + v * .4 + (aula ? v * 1.2 : 0); const folga = v * folgaEm(tp);
      const bota = (t, y) => { const o = W.pega(t), i = { o, tipo: t, s: fim + folga * .3, x: F[S.faixaGera], y }; if (t === 'letra') W.vesteLetra(o, C.palavra[S.letras]); S.itens.push(i); };
      if (fim > S.proxCamisa && S.vidas < Q.vidasMax) { bota('camisa'); S.proxCamisa = fim + v * (1 + tp / 100) * (Q.camisaCada[0] + random() * Q.camisaCada[1]); }
      else if (fim > S.proxMonta) { const l = Object.keys(MONTA).filter(x => x !== S.monta && x !== S.ultMonta); bota(S.ultMonta = sorteia(l)); S.proxMonta = fim + v * (1 + S.t / Q.raro) * (Q.companheiroCada[0] + random() * Q.companheiroCada[1]); }
      else if (fim > S.proxItem) { if (!S.saco || !S.saco.length) S.saco = PODERES.slice().sort(() => random() - .5); bota(S.saco.pop()); S.proxItem = fim + v * (1 + tp / 240) * (Q.itemCada[0] + random() * Q.itemCada[1]); }
      else if (fim > S.proxLetra) { bota('letra'); S.proxLetra = fim + v * (1 + tp / 300) * (Q.letraCada[0] + random() * Q.letraCada[1]); }
      
      S.prox = fim + folga;
    }
    function moeda(f, s, y = .75, tipo = 'comum', fila) { const c = { s, b: s, x: F[f], y, tipo, fila }, r = y > 1.9 && S.rampas.find(r => r.anda && r.f === f && s > r.s0 && s < r.s1); if (r) r.moedas.push(c); S.conchas.push(c); }
    function reta(f, s, n, y = .75) { for (let i = 0; i < n; i++) moeda(f, s + i * 1.6, y); }
    function diagonal(a, b, s0, s1) { for (let i = 0; i < 5; i++) { moeda(a, s0 + (s1 - s0) * i / 4); S.conchas[S.conchas.length - 1].x = F[a] + (F[b] - F[a]) * i / 4; } }
    function ouro(f, s, y = .8) { moeda(f, s, y, 'ouro'); }
    const CLASSE = { mCesto: ['baixo', .45, 'baixo'], mVela: ['vela', .2, 'vela'], mJangada: ['alto', .6, 'alto'], carrinho: ['alto', .7, 'lado'] }; // papel do obstáculo; o modelo vem do tema da praia
    function poe(tipo, f, s, extra) { const [cl, fundo, papel] = CLASSE[tipo], o = W.pega(tema(s)[papel]); o.position.set(F[f], 0, -s); const r = { o, tipo, cl, fundo, s, x: F[f], ...extra }; S.obs.push(r); return r; }
    function cenario(tipo, x, s, y = 0) { const o = W.pega(tipo); o.position.set(x, y, -s); const r = { o, tipo, s, fim: s + 10 }; S.cenas.push(r); return r; }
    function carrinho(f, lado) { const s = S.prox; const c = poe('carrinho', f, s, { vem: lado * 7.5, alvo: F[f] }); if (/^b/.test(c.o.userData.tipo)) c.gira = -lado * PI / 2; const q = cenario('mSeta', lado * 6.2, s); q.o.rotation.y = lado > 0 ? PI : 0; q.o.scale.x = (6.2 - F[f] * lado) / 4.4; }
    function rampa(f, s, n, fixa, k) { // sobre a maré é sempre a passarela; nas outras, o veículo da praia, que vem andando e para quando o mascote chega
      const [mod, h, anda] = fixa ? ['mDeck', TOPO, 0] : tema(s).sobe, r = { f, x: F[f], s0: s, s1: s + 4 + n * 8, h, anda: anda ? .4 : 0, pecas: [], moedas: [] }; k.topo = h; const c = cenario('mRampa', F[f], s); c.o.scale.y = h / TOPO; r.pecas.push(c); for (let i = 0; i < n; i++) r.pecas.push(cenario(mod, F[f], s + 4 + i * 8)); for (const q of r.pecas) q.fim = r.s1 + 6; S.rampas.push(r); }
    const praiaEm = s => (S.ini + max(0, floor(s / Q.portal.cada))) % N, tema = s => HK.TEMAS[C.cenarios[praiaEm(s)].cena];
    // f = primeira faixa tomada; dali até o mar vira água
    function mare(f, s0, s1) { const x = F[f] - 1.1, L = s1 - s0, m = { f, x, s0, s1, sobe: 0, a: cenario('mAgua', x + 12, s0, .1), e: cenario('mEspuma', x, s0, .05), b: [cenario('mBandeira', 4.75, s0 - 1), cenario('mBandeira', -4.75, s0 - 1)] }; for (const c of [m.a, m.e]) { c.o.scale.z = L; c.fim = s1 + 6; } m.e.o.scale.x = (4.2 - x) / 4.4; S.mares.push(m); }
    function gera() {
      while (S.prox < S.dist + 135) trecho();
      while (S.proxVento < S.dist + 130) { for (const x of [-4.75, 4.75]) cenario('mVento', x, S.proxVento + (x > 0 ? 9 : 0)); S.proxVento += 55; }
      while (S.proxLoja < S.dist + 130) { if (C.cenarios[praiaEm(S.proxLoja + 60)].cena === 'orla' && !HK.PONTOS[praiaEm(S.proxLoja + 60)].some(p => p[2] > 5 && abs(p[1] - (S.proxLoja + 60) % Q.portal.cada) < 25)) cenario('mLoja', 8.4, S.proxLoja + 60); S.proxLoja += 120; } // no lugar do quiosque comum da orla
      while (S.proxPortal < S.dist + 135) { const s = S.proxPortal, n = Math.round(s / Q.portal.cada), i = praiaEm(s + 20); W.vestePortal(cenario('mPortal', 0, s).o, C.cenarios[i].nome); S.portais.push({ s, n, i }); for (const [mod, d, x, ry, e = 1] of HK.PONTOS[i]) { const o = cenario(mod, x, n * Q.portal.cada + d).o; o.rotation.y = ry; o.scale.setScalar(e); } S.proxPortal = (n + 1) * Q.portal.cada; }
    }

    // ---------- comandos ----------
    const livre = () => S && !S.acabou && !S.conta;
    const cmd = {
      lado(d) { if (!livre()) return; const n = lim(S.faixa + d, 0, 2); if (n === S.faixa) return; S.de = S.faixa; S.faixa = n; S.x0 = S.x; S.troca = 0; HK.som.lado(); if (S.aula === 'lado') fimAula(); },
      cima() { if (!livre()) return; if (S.voo) return; if (S.ar) { S.querPular = .13; return; } S.vy = PULO * (S.mola > 0 ? Q.mola[1] : 1); S.ar = 1; S.rola = 0; S.querRolar = false; HK.som.pulo(); if (S.escudo && S.monta === 'mSkate') { S.manobra = 1; S.bonusP += 20; } W.solta(S.x, S.y + .1, 0, '#fff2d0', 5, 2); if (S.aula === 'cima') fimAula(); },
      baixo() { if (!livre() || S.voo) return; if (S.ar) { S.vy = min(S.vy, -Q.descida); S.querRolar = true; } else { S.rola = Q.rolagem; HK.som.desliza(); } if (S.aula === 'baixo') fimAula(); }
    };
    const AULA = { lado: ['Arraste para o lado e desvie', 'Setas ← → para desviar'], cima: ['Arraste para cima e salte', 'Seta ↑ para saltar'], baixo: ['Arraste para baixo e role', 'Seta ↓ para rolar'] };
    function fimAula() { S.aula = null; $('m-dica').hidden = true; }

    // ---------- acontecimentos ----------
    function pega(c) {
      if (c.tipo === 'fila') ctx.extras().azul();
      c.fim = true; const z = S.dist - c.s; if (c.tipo === 'ouro') { S.douradas++; HK.som.letra(); W.solta(c.x, c.y, z, '#ffce34', 12, 5); return; }
      if (S.dobro > 0) { S.bonusC++; S.bonusP += Q.concha[1]; }
      S.comuns++; S.seguidas++; HK.som.moeda(c.fila ? c.fila.n : S.seguidas % 4); W.solta(c.x, c.y, z, c.fila ? '#4fe3d4' : '#ffb49f', 4, 3);
      if (c.fila && !c.fila.falhou && ++c.fila.n === 10) { S.seqs++; HK.som.sequencia(); aviso('Sequência perfeita!', `+${Q.bonus} pontos`); for (const k of ['#4fe3d4', '#ffffff', '#ffce34']) W.solta(S.x, S.y + 1, -.5, k, 8, 6); }
    }
    const veste = () => { armario().veste(S.voo > 0 && S.vooTipo === 'capa' ? { ...salvo.usa, pescoco: null } : salvo.usa); if (S.vidas > 0) M.camiseta(Q.roupa); };
    // Companheiros: um por vez, sem prazo, até a primeira batida. [ao pegar, vantagem, ao salvar]
    const MONTA = {
      mPrancha: ['Prancha Horizontal!', 'Surfa por cima da maré', 'A prancha segurou!', 'Prancha'], mSkate: ['Skate Horizontal!', 'Cada salto é uma manobra', 'O skate segurou!', 'Skate'], mPatinete: ['Patinete Horizontal!', 'Puxa as moedas do lado', 'O patinete segurou!', 'Patinete'],
      mLulu: ['O Theo chegou!', 'Corre com você e busca moedas', 'O Theo te salvou!', 'Theo'], mSalsicha: ['O Pingo chegou!', 'Corre com você e cava moedas', 'O Pingo te salvou!', 'Pingo']
    }, CAO = /Lulu|Salsicha/, montado = () => S.escudo && !CAO.test(S.monta);
    const PODERES = ['mCapa', 'mEspada', 'mRaio', 'mTurma', 'mRelogio', 'mGelo', 'mFogo', 'coco', 'mOuro', 'mBrisa', 'mSacola', 'mTenis', 'pipa']; // saem todos antes de repetir
    function voa(tipo, dur) { // moedas no céu e nada derruba
      S.voo = S.vooMax = dur; S.vooTipo = tipo; S.vy = 0; S.ar = 0; S.rola = 0; let k = S.faixa; const ate = S.dist + S.vel * (dur - .4); for (let s = S.dist + S.vel * .9, n = 0; s < ate; s += max(2.4, S.vel * .11), n++) { if (n && n % 6 === 0) { k = perto(k); s += S.vel * .22; } moeda(k, s, ALTO + .75, tipo === 'capa' && n % 12 === 11 ? 'ouro' : 'comum'); }
    }
    function pegaItem(i) {
      i.fim = 1; W.solta(i.x, 1, 0, '#ffffff', 14, 5);
      if (i.tipo === 'letra') {
        S.letras++; HK.som.letra(); W.solta(i.x, 1, 0, '#ffce34', 8, 5);
        if (S.letras === C.palavra.length) {
          S.letras = 0; S.palavras = (S.palavras || 0) + 1; salvo.palavras++; S.bonusC += Q.palavra.conchas; S.bonusP += Q.palavra.pontos; const v = S.vidas < Q.vidasMax; if (v) S.vidas++; veste(); S.festa = 1.6; HK.som.festa(); for (const c of ['#0046dc', '#ffce34', '#ffffff', '#ff5a3c']) W.solta(S.x, S.y + 1.4, -1, c, 16, 7);
          aviso('HORIZONTAL!', `+${Q.palavra.conchas} moedas${v ? ' e uma camisa' : ''}`); ctx.extras().completou();
        }
        for (const q of S.itens) if (q.tipo === 'letra' && q.fim !== 1) W.vesteLetra(q.o, C.palavra[S.letras]); return;
      }
      HK.som.poder();
      if (i.tipo === 'camisa') { S.vidas = min(Q.vidasMax, S.vidas + 1); veste(); aviso('Camisa Horizontal!', 'Vale uma vida'); }
      else if (i.tipo === 'mSacola') { S.bonusC += Q.sacola; aviso('Sacola Horizontal!', `+${Q.sacola} moedas`); }
      else if (MONTA[i.tipo]) { // pegou um, larga o outro
        if (S.escudo) PD.vaiEmbora(S.monta, S.x, S.y); S.escudo = true; S.monta = i.tipo; S.chegou = 0; S.cava = Q.cava; aviso(MONTA[i.tipo][0], MONTA[i.tipo][1]); if (CAO.test(i.tipo)) HK.som.latido(i.tipo === 'mLulu'); for (const c of ['#ff6f91', '#ffffff', '#ffce34']) W.solta(S.x, S.y + 1.2, 0, c, 8, 5);
      }
      else if (i.tipo === 'mCapa') { voa('capa', Q.capa); veste(); HK.som.heroi(); PD.onda(S.x, S.y, '#ffce34', 6, .6); aviso('Capa de herói!', 'Voe e pegue tudo'); }
      else if (i.tipo === 'mEspada') { S.espada = Q.espada; HK.som.espada(); PD.onda(S.x, S.y, '#7fd8ff', 4, .5); aviso('Espada da maré!', 'Corta o que vier pela frente'); }
      else if (i.tipo === 'mRaio') { S.raio = Q.raio; S.raioT = .15; HK.som.trovao(); PD.onda(S.x, S.y, '#ffe23c', 9, .7); aviso('Trovão!', 'Limpa o caminho'); }
      else if (i.tipo === 'mTurma') { S.turma = Q.turma; PD.chamaTurma(); HK.som.sequencia(); aviso('Turma do H!', 'Pegam as moedas das três faixas'); for (const x of F) W.solta(x, 1, 0, '#ffd24a', 12, 5); }
      else if (i.tipo === 'mRelogio') { S.lento = Q.relogio[0]; HK.som.relogio(); PD.onda(S.x, S.y, '#7fb4ff', 12, 1.2); aviso('Relógio da maré!', 'Tudo fica mais devagar'); }
      else if (i.tipo === 'mGelo') { S.gelo = Q.gelo; S.fogo = 0; HK.som.gelo(); aviso('Bola de gelo!', 'Quebra tudo pela frente'); for (let j = 0; j < 3; j++) W.solta(S.x, S.y + 1, 0, ['#ffffff', '#bff0ff', '#7fdcff'][j], 10, 7); }
      else if (i.tipo === 'mFogo') { S.fogo = Q.fogo; S.gelo = 0; HK.som.fogo(); aviso('Turbo de fogo!', 'Mais rápido e nada te para'); for (let j = 0; j < 3; j++) W.solta(S.x, S.y + 1, 0, ['#ff3b1c', '#ff9d1c', '#ffce34'][j], 10, 7); }
      else if (i.tipo === 'coco') { S.gigante = Q.gigante; aviso('Coco gigante!', 'Pise em cestos e velas'); }
      else if (i.tipo === 'mOuro') { S.dobro = Q.dobro; HK.som.sequencia(); aviso('Toque de ouro!', 'Cada moeda vale o dobro'); }
      else if (i.tipo === 'mTenis') { S.mola = Q.mola[0]; aviso('Tênis Horizontal!', 'Saltos bem mais altos'); }
      else if (i.tipo === 'pipa') { voa('pipa', Q.voo); HK.som.festa(); aviso('Voo de pipa!', 'Pegue tudo lá em cima'); }
      else { S.brisa = Q.brisa; aviso('Brisa do litoral!', 'As moedas vêm até você'); }
    }
    const ALTO = 3.5, buzina = () => HK.som.buzina();
    const quebraFilas = () => { S.seguidas = 0; for (const g of S.filas) if (g.n && g.n < 10) g.falhou = true; };
    // Gelo e fogo quebram tudo; gigante quebra o que é baixo ou de pano
    const quebra = o => ctx.extras().firme() || S.gelo > 0 || S.fogo > 0 || S.espada > 0 || (S.gigante > 0 && o.cl !== 'alto');
    function estoura(o) { o.ok = 1; o.voa = { vx: (random() - .5) * 14, vy: 10 + random() * 5, vz: -S.vel * .9 - 8, g: random() * 12 - 6 }; S.treme = .15; S.bonusP += 10; HK.som.quebra(S.gelo > 0); HK.vibra(15); const c = S.gelo > 0 ? ['#ffffff', '#7fdcff'] : S.fogo > 0 ? ['#ff5a1c', '#ffce34'] : S.espada > 0 ? ['#bfeeff', '#ffffff'] : S.raio > 0 ? ['#ffe23c', '#ffffff'] : ['#d9a05c', '#ffffff']; for (const x of c) W.solta(o.x, 1, S.dist - o.s, x, 9, 9); }
    // Pouso de herói: a onda abre o caminho logo à frente
    function pousoHeroi() { PD.onda(S.x, S.y, '#ffffff', 13, .7); PD.onda(S.x, S.y, '#ffce34', 9, .55); S.treme = .35; HK.som.pouso(); HK.vibra(40); for (const o of S.obs) if (!o.voa && !o.ok && o.s - S.dist > -1 && o.s - S.dist < 18) estoura(o); }
    function raspa() { const segundo = S.raspou > 0 && faseEm(S.t) > 1 && !S.inv; S.raspou = segundo ? 0 : Q.raspao; // devolve à última posição segura, sem jogar o mascote em cima de outra coisa
      const v = S.de; S.de = S.faixa; S.faixa = v; S.x0 = S.x; S.troca = 0; S.livra = Q.livra; S.treme = .25; S.susto = .5; quebraFilas(); HK.som.raspa(); HK.vibra(30); W.solta(S.x, S.y + .8, 0, '#ffffff', 6, 4);
      if (segundo) impacto({}); else if (faseEm(S.t) > 1) aviso('Cuidado!', 'Outro raspão agora derruba');
    }
    function impacto(o) {
      W.solta(S.x, S.y + 1, -.6, '#ffffff', 14, 6); HK.som.bate(); HK.vibra(70); S.treme = .5; quebraFilas();
      if (S.escudo) { S.escudo = false; S.inv = Q.protege; S.susto = 1.1; aviso(MONTA[S.monta][2], CAO.test(S.monta) ? 'E foi para casa todo feliz' : ''); if (CAO.test(S.monta)) HK.som.latido(S.monta === 'mLulu'); PD.vaiEmbora(S.monta, S.x, S.y); S.ultMonta = S.monta; S.monta = ''; S.proxMonta = max(S.proxMonta, S.dist + S.vel * Q.volta * (1 + S.t / Q.raro)); for (let i = 0; i < 3; i++) W.solta(S.x, S.y + 1, 0, ['#ffffff', '#ffce34', '#0046dc'][i], 12, 7); if (o.agua) { S.de = S.faixa = 0; S.x0 = S.x; S.troca = 0; } else if (o.o) o.voa = { vx: (random() - .5) * 9, vy: 9, vz: -S.vel * .9, g: random() * 8 - 4 }; return; }
      if (S.vidas > 0) { // a camisa da Horizontal vale uma vida: a corrida continua
        S.vidas--; S.inv = Q.protege + .4; S.susto = 1.1; aviso('Salvo pela camisa!', S.vidas ? `Você ainda tem ${S.vidas}` : 'Pegue outra camisa Horizontal'); HK.som.poder(); for (const c of ['#ffce34', '#0046dc', '#ffffff']) W.solta(S.x, S.y + 1, 0, c, 12, 7); veste();
        if (o.agua) { S.de = S.faixa = 0; S.x0 = S.x; S.troca = 0; } else if (o.o) o.voa = { vx: (random() - .5) * 9, vy: 9, vz: -S.vel * .9, g: random() * 8 - 4 }; return;
      }
      S.acabou = .001; S.cai = 1; S.brisa = 0; fimAula(); $('m-mare').hidden = true; HK.som.musica(false);
    }

    // ---------- um passo da simulação ----------
    // Altura do piso sob o mascote (passarelas)
    const piso = (x, s) => { for (const r of S.rampas) if (abs(x - r.x) < 1.02 && s >= r.s0 && s <= r.s1) return { h: min(r.h, r.h * (s - r.s0) / 4), r }; return { h: 0 }; };
    function passo(dt) {
      if (S.conta > 0) { S.conta = max(0, S.conta - dt); $('m-conta').textContent = Math.ceil(S.conta); if (!S.conta) { $('m-conta').hidden = true; HK.som.musica(true); } return; }
      if (S.acabou) { S.acabou += dt; S.cai = max(0, S.cai - dt * .95); S.y += (piso(S.x, S.dist).h - S.y) * min(1, dt * 10); if (S.acabou > 1.15) mostraFim(); return; }
      S.t += dt; { const k = S.lento > .5 ? Q.relogio[1] : 1; S.ritmoT = (S.ritmoT || 1) + (k - (S.ritmoT || 1)) * min(1, dt * 5); } S.vel = velEm(S.t) * (S.fogo > 0 ? 1.3 : 1) * S.ritmoT; S.dist += S.vel * dt;
      for (const k of ['gelo', 'fogo']) if (S[k] > 0 && S[k] <= dt) { S.inv = max(S.inv, 1); S.abrigo = true; }
      for (const k of ['espada', 'golpe', 'turma', 'lento', 'mola', 'gelo', 'fogo', 'gigante', 'dobro', 'raspou', 'manobra', 'brisa', 'inv', 'livra', 'rola', 'querPular', 'susto']) S[k] = max(0, S[k] - dt);
      S.troca = min(1, S.troca + dt / Q.troca); { const k = S.troca, e = 1 - (1 - k) * (1 - k); S.x = S.x0 + (F[S.faixa] - S.x0) * e; }
      if (S.escudo && S.monta === 'mSalsicha' && S.cava > 1 && S.cava - dt <= 1 && !S.ar && S.voo <= 0) PD.cava(); if (S.escudo && S.monta === 'mSalsicha' && (S.cava -= dt) <= 0) { S.cava = Q.cava; S.bonusC += 5; HK.som.letra(); aviso('Pingo achou moedas!', '+5'); for (const c of ['#ffce34', '#c98a4b']) W.solta(S.x + .6, S.y + .3, 1, c, 9, 5); }
      if (S.raio > 0) { S.raio = max(0, S.raio - dt); if ((S.raioT -= dt) <= 0) { S.raioT = .13; const o = S.obs.filter(o => !o.voa && !o.ok && o.s - S.dist > 3 && o.s - S.dist < 80).sort((a, b) => a.s - b.s)[0]; if (o) { PD.raio(o.x, S.dist - o.s); estoura(o); } } }
      for (const r of S.rampas) if (r.anda && !r.parou) { const d = max(0, r.s0 - S.dist) * r.anda; if (!d) r.parou = true; for (const q of r.pecas) q.o.position.z = -(q.s + d); for (const c of r.moedas) c.s = c.b + d; r.d = d; if (!r.buz && r.s0 - S.dist < S.vel * 1.9) { r.buz = 1; buzina(); } }
      // altura
      const p = piso(S.x, S.dist);
      if (S.voo > 0) { S.voo = max(0, S.voo - dt); S.y += (ALTO - S.y) * min(1, dt * 4.5); S.vy = 0; if (!S.voo) { S.pousa = S.vooTipo === 'capa'; if (S.pousa) veste(); S.ar = 1; S.inv = max(S.inv, Q.protege + .5); S.abrigo = true; } }
      else if (p.h > S.y + .4) { if (!S.livra) { raspa(); if (S.acabou) return; } } // de lado, a passarela é parede
      else { if (S.ar) { S.vy -= G * dt; S.y += S.vy * dt; if (S.y <= p.h && S.vy <= 0) { S.y = p.h; S.vy = 0; S.ar = 0; W.solta(S.x, S.y + .08, 0, '#fff2d0', 4, 2); if (S.pousa) { S.pousa = false; S.pousou = S.t; pousoHeroi(); } if (S.querRolar) { S.querRolar = false; S.rola = Q.rolagem; HK.som.desliza(); } else if (S.querPular) { S.querPular = 0; cmd.cima(); } } else if (S.y < p.h) S.y = p.h; } else if (S.y > p.h + .15) { S.ar = 1; S.vy = 0; } else S.y = p.h; }
      gera();
      // obstáculos
      for (const o of S.obs) {
        if (o.voa) continue; if (o.anda) { o.s = o.s0 + (o.s0 - S.dist) * o.anda; if (!o.buz && o.s - S.dist < S.vel * 2.4) { o.buz = 1; buzina(); } } const d = o.s - S.dist; if (S.voo > 0) continue;
        if (o.vem) { const k = lim((S.vel * 2.5 - d) / (S.vel * 1.35)); o.x = o.vem + (o.alvo - o.vem) * (k * k * (3 - 2 * k)); }
        if (d < -2 - o.fundo) continue; const longo = abs(d) < o.fundo + .3, lado = abs(o.x - S.x) < (o.cl === 'alto' ? 1.02 : .95);
        if (S.espada > 0 && lado && !o.ok && d > -o.fundo && d - o.fundo < 1.5 + S.vel * .06) { S.golpe = .34; HK.som.espada(); estoura(o); continue; }
        if (longo && lado && !o.ok) { const bateu = o.cl === 'vela' ? S.rola <= 0 && S.y < 2.4 : S.y < (o.cl === 'baixo' ? .42 : 1.9); if (bateu && quebra(o)) { if (ctx.extras().firme()) ctx.extras().segura(); estoura(o); continue; } if (bateu) { if (o.aoLado && S.troca < 1) { if (!S.inv && !S.livra) { raspa(); if (S.acabou) return; break; } } else if (!S.inv && !S.livra) { o.ok = 1; impacto(o); if (S.acabou) return; } } }
        o.aoLado = longo && !lado;
      }
      // maré
      let perigo = null;
      for (const m of S.mares) {
        const d = m.s0 - S.dist, t = d / S.vel; if (!m.avisou && t < Q.aviso) { m.avisou = true; HK.som.mare(); } if (t < Q.aviso && S.dist < m.s1) perigo = m; m.sobe = lim((Q.aviso - .3 - t) / 1.1); m.pano = lim((Q.aviso + .6 - t) / .7);
        const dentro = S.dist > m.s0 && S.dist < m.s1, molha = S.x > m.x + .25; if (dentro && molha && (S.gelo > 0 || S.fogo > 0) && !S.ar && random() < dt * 40) W.solta(S.x + random() - .5, .2, .3, S.gelo > 0 ? '#dff8ff' : '#ffffff', 1, 3); if (dentro && molha && S.abrigo) S.inv = max(S.inv, .25);
        if (dentro && molha && S.y < .3 && !S.voo && !S.gelo && !S.fogo && !ctx.extras().firme() && !(S.escudo && S.monta === 'mPrancha')) { if (m.aoLado && S.troca < 1) { if (!S.livra) { raspa(); if (S.acabou) return; } } else if (!S.inv && !S.livra) { impacto({ agua: 1 }); if (S.acabou) return; } } m.aoLado = dentro && !molha;
      }
      if (perigo !== S.perigo) { S.perigo = perigo; $('m-mare').hidden = !perigo; if (perigo) $('m-mare').lastElementChild.textContent = perigo.f === 1 ? 'Vá para a esquerda ou suba a passarela' : 'Saia do lado do mar'; }
      // conchas
      for (const c of S.conchas) {
        const d = c.s - S.dist; if (d > 16) continue; const ch = S.y + (S.rola > 0 ? .4 : .75);
        if ((S.brisa > 0 || (S.escudo && /Patinete|Lulu/.test(S.monta))) && !S.voo && d < 13 && d > -1.5 && abs(c.x - S.x) < 3.2) { const k = min(1, dt * 11); c.x += (S.x - c.x) * k; c.y += (ch - c.y) * k; c.s += (S.dist - c.s) * k * .7; }
        if (abs(c.s - S.dist) < .85 && ((abs(c.x - S.x) < .95 && abs(c.y - ch) < 1) || (S.turma > 0 && (c.y > ALTO) === (S.voo > 0)))) pega(c); else if (c.s < S.dist - 1.6) { c.fim = true; if (c.fila) c.fila.falhou = c.fila.n < 10; }
      }
      for (const i of S.itens) if (abs(i.s - S.dist) < .9 && abs(i.x - S.x) < 1.1 && S.y < 1.9 && !S.voo) pegaItem(i);
      for (const p of S.portais) if (!p.ok && S.dist > p.s) { p.ok = true; S.bonusC += Q.portal.conchas; if (!p.n) S.bonusC -= Q.portal.conchas; HK.som.letra(); aviso(C.cenarios[p.i].nome, p.n ? `${mil(p.n * Q.portal.cada)} m · +${Q.portal.conchas} moedas` : 'A Horizontal corre com você'); S.praia = p.i; $('m-praia').textContent = C.cenarios[p.i].nome; }
      S.festa = max(0, (S.festa || 0) - dt);
      const larga = l => l.filter(o => { const some = o.fim === 1 || (o.fim > 1 ? o.fim < S.dist - 6 : o.s < S.dist - 8) || (o.voa && o.o.position.y < -5); if (some) W.larga(o.o); return !some; });
      S.obs = larga(S.obs); S.itens = larga(S.itens); S.cenas = larga(S.cenas); S.conchas = S.conchas.filter(c => !c.fim); S.rampas = S.rampas.filter(r => r.s1 > S.dist - 3); S.mares = S.mares.filter(m => m.s1 > S.dist - 3); S.portais = S.portais.filter(p => !p.ok); S.filas = S.filas.filter(g => !g.falhou && g.n < 10); S.trechos = S.trechos.filter(t => t.fim > S.dist - 20);
      // aula, selos e recorde
      { const o = S.obs.find(o => o.aula && !o.visto && o.s > S.dist && o.s - S.dist < S.vel * 1.35); if (o) { for (const q of S.obs) if (q.s === o.s) q.visto = 1; S.aula = o.aula; S.aulaFim = o.s + 2; $('m-dica').textContent = AULA[o.aula][ctx.toque ? 0 : 1]; $('m-dica').hidden = false; } if (S.aula && S.dist > S.aulaFim) fimAula(); }
      { const f = meta(), p = P(), d = feito(); if (f) for (const [k, txt] of MISSAO) if (!S.avisados.includes(k) && p[k] < f[k] && p[k] + d[k] >= f[k]) { S.avisados.push(k); aviso('Selo conquistado!', txt(f[k])); HK.som.festa(); } }
      if (!S.passouRec && S.recAntes > 100 && S.dist > S.recAntes) { S.passouRec = true; aviso('Novo recorde!', 'Agora cada metro é seu'); HK.som.festa(); }
      HK.som.ritmo((1 + max(0, S.vel - 14) * .022) * (S.lento > .5 ? .8 : 1));
    }

    // ---------- tela ----------
    const CAMISA = '<svg viewBox="0 0 24 22"><path d="M8 1h8l7 5-3 5-2-1v11H6V10l-2 1-3-5z" fill="#ffce34"/><path d="M9 8h2v3h2V8h2v8h-2v-3h-2v3H9z" fill="#0046dc"/></svg>';
    let hudAntes = '', poderAntes = '';
    function hud(ja) { const v = [floor(S.dist), ganhas(), S.letras, S.vidas, S.festa > 0].join(); if (ja || v !== hudAntes) { hudAntes = v; $('m-dist').textContent = mil(S.dist) + ' m'; $('m-con').textContent = ganhas(); $('m-vidas').hidden = !S.vidas; $('m-vidas').innerHTML = CAMISA.repeat(S.vidas); $('m-vidas').setAttribute('aria-label', S.vidas + (S.vidas === 1 ? ' camisa' : ' camisas')); $('m-palavra').innerHTML = [...C.palavra].map((l, i) => `<i class="${i < S.letras || S.festa > 0 ? 'on' : ''}">${l}</i>`).join(''); } const l = [['Bola de gelo', S.gelo / Q.gelo], ['Turbo de fogo', S.fogo / Q.fogo], ['Gigante', S.gigante / Q.gigante], ['Moedas em dobro', S.dobro / Q.dobro], [S.vooTipo === 'capa' ? 'Voo de herói' : 'Voo de pipa', S.voo / S.vooMax], ['Espada', S.espada / Q.espada], ['Turma do H', S.turma / Q.turma], ['Relógio', S.lento / Q.relogio[0]], ['Tênis', S.mola / Q.mola[0]], ['Brisa', S.brisa / Q.brisa]].filter(x => x[1] > 0), h = (S.escudo ? `<div>♥ ${MONTA[S.monta][3]}</div>` : '') + l.map(([n, k]) => `<div>${n}<i style="width:${Math.round(k * 50) * 2}%"></i></div>`).join(''); if (h !== poderAntes) { poderAntes = h; $('m-poder').hidden = !h; $('m-poder').innerHTML = h; } }
    function selosHTML(p, f) { return MISSAO.map(([k, t]) => { const ok = p[k] >= f[k]; return `<li class="${ok ? 'ok' : ''}"><b aria-hidden="true">${ok ? '★' : ''}</b><span>${t(f[k])}<i><u style="width:${p[k] / f[k] * 100}%"></u></i></span><small>${mil(min(p[k], f[k]))}/${mil(f[k])}</small></li>`; }).join(''); }
    function mostraFim() {
      if (S.contado) return; S.contado = true; guarda(); HK.mede(salvo.id, 'mare_fim', undefined, S.dist); const p = P(), pt = placar(), f = S.acendeu || meta();
      $('n-t').textContent = S.acendeu ? 'Farol aceso!' : S.recD ? 'Novo recorde!' : S.selos.length ? 'Selo novo!' : 'Boa corrida!'; S.acendeu || S.recD || S.selos.length ? HK.som.festa() : HK.som.fim();
      $('n-d').textContent = mil(S.dist) + ' m'; $('n-p').textContent = mil(pt); $('n-c').textContent = ganhas(); const i = S.acendeu && HK.item(S.acendeu.premio);
      $('n-x').textContent = [`Você chegou a ${C.cenarios[praiaEm(S.dist)].nome}.`, S.acendeu ? `Você ganhou a camiseta UV ${i.nome}. Vista no Armário.` : `Recorde: ${mil(p.dist)} m.`, S.letras ? `Suas ${S.letras} letras de HORIZONTAL ficam guardadas.` : '', S.novos.length ? 'Novo no armário: ' + S.novos.join(', ') + '.' : ''].filter(Boolean).join(' ');
      $('n-pos').hidden = true; ctx.registra().then(n => { if (n) { $('n-pos').textContent = n === 1 ? 'Você é o 1º do ranking!' : `Você está em ${n}º no ranking`; $('n-pos').hidden = false; } });
      $('n-f').textContent = f ? f.nome : 'Todos os faróis estão acesos'; $('n-l').innerHTML = f ? selosHTML(S.acendeu ? f : p, f) : '';
      armario().veste(salvo.usa); if (i) { S.veste = { ...salvo.usa, camiseta: i.id }; armario().veste(S.veste); }
      // o palco do resultado: pista limpa e o farol ao fundo
      for (const l of [S.obs, S.itens, S.cenas]) for (const o of l) W.larga(o.o); Object.assign(S, { obs: [], itens: [], cenas: [], conchas: [], rampas: [], mares: [], portais: [], y: 0, rola: 0, ar: 0, cai: 0, escudo: false, monta: '', voo: 0, espada: 0, golpe: 0, turma: 0, lento: 0, raio: 0, mola: 0, gelo: 0, fogo: 0, gigante: 0, dobro: 0, brisa: 0, inv: 0, tf: 0 });
      farol = W.pega('mFarol'); modo('mare-fim'); limpaTela();
    }
    const resumo = () => { const p = P(), f = meta(); return { dist: p.dist, texto: f ? `${f.nome}: ${MISSAO.filter(([k]) => p[k] >= f[k]).length} de 3 selos` : 'Todos os faróis acesos' }; };

    // ---------- desenho ----------
    function desenha(dt) {
      const t = volta += dt, fim = ctx.modoAtual() === 'mare-fim', r = retrato(), calmo = ctx.calmo(), s = 1 - exp(-dt * 12);
      for (const o of S.obs) { const g = o.o; if (o.voa) { o.voa.vy -= 26 * dt; g.position.x += o.voa.vx * dt; g.position.y += o.voa.vy * dt; g.position.z += o.voa.vz * dt; g.rotation.x += o.voa.g * dt; } else { g.position.x = o.x; if (o.anda) g.position.z = -(o.s - o.meio); if (o.gira) g.rotation.y = o.gira; if (o.vem) g.rotation.z = abs(o.x - o.alvo) > .05 ? .06 * sin(t * 22) : 0; } }
      for (const m of S.mares) { m.a.o.position.x = m.x + (1 - m.sobe) * 11 + .1 * sin(t * 3); m.a.o.visible = m.sobe > 0; m.a.o.position.y = .1 + .03 * sin(t * 2.4); m.e.o.userData.o.material.opacity = .55 + .35 * sin(t * 7); m.e.o.visible = m.sobe < .98; for (const b of m.b) { const f = b.o.userData.pano; f.position.y = .9 + 2.8 * (m.pano || 0); f.rotation.y = .25 * sin(t * 5) + (b.o.position.x > 0 ? PI : 0); } }
      for (const i of S.itens) { i.o.position.set(i.x, 1.1 + .13 * sin(t * 3 + i.s), -i.s); i.tipo === 'mBrisa' ? i.o.rotation.z = -t * 3 : i.o.rotation.y = i.tipo === 'letra' ? .4 * sin(t * 2.2 + i.s) : MONTA[i.tipo] && !CAO.test(i.tipo) ? t * 1.6 : .6 * sin(t * 2 + i.s); PD.item(i.o, t); i.o.scale.setScalar(i.tipo === 'letra' || i.tipo === 'pipa' || (MONTA[i.tipo] && !CAO.test(i.tipo)) ? 1 : 1.3); }
      for (const c of S.cenas) if (c.o.userData.roda) c.o.userData.roda.rotation.z = -t * .3;
      const n = { comum: 0, fila: 0, ouro: 0 }; for (const c of S.conchas) { if (c.s > S.dist + 125 || n[c.tipo] >= maxC) continue; q4.setFromAxisAngle(Y, .5 * sin(t * 2.6 + c.s * .2)); m4.compose(v3.set(c.x, c.y + .05 * sin(t * 3 + c.s), -c.s), q4, e3.setScalar(c.tipo === 'ouro' ? 1.35 : c.tipo === 'fila' ? 1.05 : .85)); INST[c.tipo].setMatrixAt(n[c.tipo]++, m4); } for (const k in INST) { INST[k].count = n[k]; INST[k].instanceMatrix.needsUpdate = true; } W.moedas.count = 0;
      { const L = Q.portal.cada, a = C.cenarios[praiaEm(S.dist)], b = C.cenarios[praiaEm(S.dist + L)]; W.clima(S.dist % L, [{ ...C.ceus[a.ceu], ate: L }, { ...C.ceus[b.ceu], ate: 1e9 }], -1, 90); } W.atualiza(S.dist, t, dt, praiaEm);

      let clipe = 'correr', f; S.fase += (S.acabou || S.conta ? 0 : S.vel) * dt * .125; f = S.fase; if (S.ar) { clipe = 'pulo'; f = max(.28, min(.72, .5 - S.vy * .025)); } if (S.rola > 0) { clipe = 'deslizar'; f = .5; } if (S.cai > 0 || (S.acabou && !fim)) { clipe = 'cair'; f = .02 + .97 * (1 - S.cai) * .6; }
      if (S.voo > 0 && !fim) { clipe = 'pulo'; f = .5 + .06 * sin(t * 4); } else if (montado() && !S.ar && S.rola <= 0 && !S.acabou && !fim) { clipe = 'parado'; f = (t / 2) % 1; }
      if (fim) { S.tf += dt; clipe = 'parado'; f = (t / 3) % 1; M.roteiro = calmo ? 'calmo' : S.acendeu || S.recD ? 'festa' : 'casa'; }
      const heroi = S.voo > 0 && S.vooTipo === 'capa' && !fim; if (!fim && !S.acabou) { if (heroi) M.roteiro = 'voa'; else if (S.espada > 0 && S.rola <= 0) M.roteiro = 'espada'; } M.gestos.golpe = S.golpe / .34;
      M.anima(clipe, f, dt, t / 3); M.rosto(fim ? (S.acendeu || S.recD || S.selos.length ? 'alegre' : 'normal') : S.susto > 0 || S.acabou ? 'susto' : 'foco', s);
      const surfa = montado() && !fim && !S.acabou && !S.voo; vira += ((fim ? .12 * sin(t * .7) : surfa && S.monta !== 'mPatinete' ? PI * .68 : PI) - vira) * s; M.pivo.rotation.y = vira + M.corpo.vira; armario().anima(t, fim ? .06 : min(1, S.vel / 22));
      inclina += ((fim ? 0 : (F[S.faixa] - S.x) * .16) - inclina) * s; deita += ((S.rola > 0 ? 1.05 : heroi ? -1.12 : 0) - deita) * (1 - exp(-dt * 22)); if (fim) S.x *= 1 - s * .3;
      M.grupo.position.set(S.x + M.corpo.x, S.y + M.corpo.y - deita * .53 + (montado() && !fim && !heroi ? S.monta === 'mPrancha' ? .13 : .24 : 0), 0); M.grupo.rotation.set(0, -inclina * 1.4, -inclina + M.corpo.incl); M.gira.rotation.x = -deita; M.grupo.visible = !(S.inv > 0 && !S.pousa && !(S.t - (S.pousou || -9) < .8) && !S.acabou && floor(t * 12) % 2);
      prancha.visible = montado() && !fim && !heroi; for (const n in rides) rides[n].visible = n === S.monta; { const agua = S.monta === 'mPrancha'; prancha.rotation.z = agua ? .1 * sin(t * 3) : 0; prancha.position.y = agua ? .06 + .03 * sin(t * 6) : -.04; prancha.rotation.y = S.monta === 'mSkate' && S.manobra > 0 ? S.manobra * PI * 4 : 0; } asa.visible = S.voo > 0 && S.vooTipo === 'pipa'; asa.position.x = .12 * sin(t * 2); asa.rotation.z = .15 * sin(t * 2.3); if (S.mola > 0 && !S.ar && random() < dt * 14) W.solta(S.x, S.y + .1, .2, '#0046dc', 1, 2); vento.visible = S.brisa > 0 && !(S.brisa < 1.5 && floor(t * 8) % 2); vento.rotation.y = -t * 7;
      const acaba = v => v > 0 && !(v < 1.2 && floor(t * 10) % 2); bola.visible = acaba(S.gelo); if (S.gelo > 0) { bola.rotation.x -= S.vel * dt / 1.25; bola.scale.setScalar(1 + .03 * sin(t * 9)); if (random() < dt * 40) W.solta(S.x + (random() - .5), S.y + .15, .8, random() < .5 ? '#ffffff' : '#bff0ff', 1, 3); }
      chama.visible = acaba(S.fogo); if (S.fogo > 0) { chama.children.forEach((o, i) => o.scale.set(1, .7 + .5 * abs(sin(t * 13 + i * 1.7)), 1)); if (random() < dt * 60) W.solta(S.x + (random() - .5) * .8, S.y + .5, .7, sorteia(['#ff3b1c', '#ff9d1c', '#ffce34']), 1, 3); }
      aro.visible = acaba(S.dobro); if (S.dobro > 0) { aro.children.forEach((o, i) => { const a = t * 3.2 + i * PI / 3; o.position.set(cos(a) * 1.15, .35 * sin(a * 2 + i), sin(a) * 1.15); o.rotation.y = t * 5 + i; }); if (random() < dt * 25) W.solta(S.x + (random() - .5), S.y + random() * 1.6, .4, random() < .7 ? '#ffce34' : '#fff6c0', 1, 2.5); }
      S.dobro > 0 && !S.gelo && !S.fogo ? M.mat.color.setRGB(1, .72, .08) : M.mat.color.setRGB(1, 1, 1); // corpo dourado
      if (S.gelo > 0) M.mat.emissive.setRGB(.05, .16, .24); else if (S.fogo > 0) M.mat.emissive.setRGB(.32 + .1 * sin(t * 20), .08, 0); else if (S.dobro > 0) { const k = .8 + .2 * sin(t * 8); M.mat.emissive.setRGB(.5 * k, .3 * k, 0); } else if (S.raio > 0) { M.mat.emissive.setRGB(.2, .15, 0); if (random() < dt * 60) W.solta(S.x + (random() - .5) * 1.4, S.y + random() * 2, 0, '#ffe23c', 1, 4); } else if (S.lento > 0) M.mat.emissive.setRGB(.02, .08, .2); else M.mat.emissive.setRGB(0, 0, 0);
      ctx.extras().passo(dt, { dist: S.dist, x: S.x, y: S.y, vel: S.vel, parado: fim || !!S.conta || !!S.acabou, alvos: m => S.obs.filter(o => !o.voa && !o.ok && o.s - S.dist > .8 && o.s - S.dist < m).sort((a, b) => a.s - b.s), estoura, moeda: (x, s) => S.conchas.push({ s, b: s, x, y: .75, tipo: 'comum' }), treme: n => S.treme = max(S.treme, n), acabou: () => { S.inv = max(S.inv, 1); S.abrigo = true; } });
      if (S.lento > .5 && floor(t * 1.4) !== S.tique) { S.tique = floor(t * 1.4); PD.onda(S.x, S.y, '#9cc6ff', 7, 1.1); }
      PD.desenha(S, t, dt, fim, F, () => { S.bonusC += 3; HK.som.letra(); aviso(`${MONTA[S.monta] ? MONTA[S.monta][3] : 'Ele'} buscou a bolinha!`, '+3'); });
      if (fim && salvo.usa.cao) { PD.palco(HK.item(salvo.usa.cao).cao, t, dt, false, r, S.x); if (!S.caoViu && S.tf > .5) { S.caoViu = 1; if (S.acendeu || S.recD || S.selos.length) PD.festeja(); } }
      tam += ((S.gigante > 0 && !fim ? (S.gigante < 1.2 && floor(t * 8) % 2 ? 1.35 : 1.75) : 1) - tam) * s; M.grupo.scale.setScalar(tam); if (S.gigante > 0 && !S.ar && !S.acabou && floor(S.fase * 2) !== S.pisada) { S.pisada = floor(S.fase * 2); S.treme = max(S.treme, .1); W.solta(S.x, S.y + .1, .2, '#ffe0a0', 4, 3); }
      if (!fim && S.vel > 22 && !S.ar && !S.acabou && random() < dt * S.vel) W.solta(S.x + (random() - .5) * .7, S.y + .1, .5, '#ffffff', 1, 2.5);
      if (farol) { const on = S.acendeu ? S.tf > 1.1 : P().farol > 0; if (on && S.acendeu && !S.brilhou) { S.brilhou = true; HK.som.poder(); aviso('O farol acendeu!', S.acendeu.nome); for (const c of ['#ffce34', '#ffffff', '#ff5a3c', '#0046dc']) W.solta(0, 2.5, 0, c, 16, 8); } farol.position.set(r ? -5.6 : 5.4, 0, -S.dist - (r ? 27 : 14)); farol.userData.luz.material.color.set(on ? '#fff6c0' : '#4a5468'); farol.userData.facho.visible = on; farol.userData.facho.rotation.y = calmo ? .5 : t * .9; }

      let fov; if (fim) { fov = r ? 48 : 44; const l = r ? 0 : 1.45; pos.set(-l, r ? 1.7 : 1.3, r ? 7.4 : 5.4); alvo.set(-l, r ? .15 : 1.2, 0); }
      else { fov = (r ? 70 : 56) + (calmo ? 0 : min(13, max(0, S.vel - 18))); pos.set(S.x * (calmo ? .5 : .72), (r ? 4.5 : 3.8) + S.y * (S.voo > 0 ? .8 : .55), r ? 6.1 : 6.3); alvo.set(S.x * (calmo ? .45 : .62), (r ? 2.35 : 1.3) + S.y * .5, -5.4); }
      const k = corte ? 1 : 1 - exp(-dt * (fim ? 4 : 9)); corte = false; cam.position.lerp(pos, k); olha.lerp(alvo, k); cam.fov += (fov - cam.fov) * k; cam.updateProjectionMatrix(); S.treme = max(0, S.treme - dt); cam.lookAt(olha); if (S.treme && !calmo) cam.rotation.z += sin(t * 70) * S.treme * .05; render();
    }

    return { palco: (...a) => PD.palco(...a), acompanha: (...a) => PD.acompanha(...a), segue: (...a) => PD.segue(...a), carona: (...a) => PD.carona(...a), carinho: () => PD.carinho(), onde: v => PD.onde(v), festejaCao: () => PD.festeja(), faseEm, folgaEm, praiaEm, get S() { return S; }, cmd, comeca, limpa, passo, desenha, hud, guarda, resumo, pontos, carteira, velEm, conta() { S.conta = 3; $('m-conta').textContent = 3; $('m-conta').hidden = false; }, ativo: () => S && !S.acabou, sai() { if (S && !S.contado) { S.contado = true; guarda(); } } };
  };
}
