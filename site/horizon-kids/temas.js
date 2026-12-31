// Corrida da Maré: o que muda de praia para praia. A programação dos desafios é a mesma; aqui trocam só os objetos.
// Papéis: baixo = saltar · vela = rolar por baixo · alto = desviar · lado = atravessa a pista · vindo = vem de frente · sobe = dá para correr em cima
{
  const T = THREE, { Molde, malha, tela } = HK.base, { min, sin, cos, PI } = Math, AZ = '#0046dc', OU = '#ffce34', BR = '#ffffff', CO = '#ff5a3c', ES = '#0a2a8a';

  // Placa com a marca (uma textura por texto, feita só na primeira vez, com a fonte já carregada)
  const feitas = {}, placa = HK.placa = (txt, w, h, x, y, z, fundo = AZ, cor = BR) => {
    const k = txt + fundo + (w / h).toFixed(1); let mat = feitas[k];
    if (!mat) { const map = tela(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = fundo; c.fillRect(0, 0, W, H); c.fillStyle = OU; c.fillRect(0, 0, W, H * .08); c.fillRect(0, H * .92, W, H * .08); c.fillStyle = cor; c.font = `${H * .72}px 'Lilita One','Arial Black',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, H * .54, W * .92); }); mat = feitas[k] = new T.MeshLambertMaterial({ side: T.DoubleSide, map, emissive: '#555555', emissiveMap: map }); }
    const o = new T.Mesh(new T.PlaneGeometry(w, h), mat); o.position.set(x, y, z); return o;
  };
  const junta = (...l) => { const g = new T.Group(); g.add(...l); return g; };
  const letraH = (m, x, y, z, e, cor) => { for (const s of [-1, 1]) m.cx(.09 * e, .4 * e, .03, cor, x + .13 * e * s, y, z); m.cx(.26 * e, .09 * e, .03, cor, x, y, z); };
  const camisa = (m, x, y, z, c, d) => { m.cx(.42, .55, .1, c, x, y, z); for (const s of [-1, 1]) m.cx(.24, .18, .1, d, x + .29 * s, y + .16, z, 0, 0, -.55 * s); letraH(m, x, y, z + .06, .5, d); };
  const postes = (m, cor = '#8f5226') => { for (const x of [-1.02, 1.02]) { m.cil(.07, .09, 3.1, 7, cor, x, 1.55, 0); m.esf(.12, OU, x, 3.15, 0, 7); } };
  const pano = (c1, c2) => { const m = new Molde(), n = 8; postes(m); for (let i = 0; i < n; i++) { const a = -1 + i * 2 / n, b = a + 2 / n, z = x => .22 * cos(x * PI / 2), c = i % 2 ? c1 : c2, y = 1.02; m.tri([[a, y, z(a)], [b, y, z(b)], [b, 2.95, 0]], c); m.tri([[a, y, z(a)], [b, 2.95, 0], [a, 2.95, 0]], c); } m.cil(.05, .05, 2.1, 6, AZ, 0, 1, .1, 0, 0, PI / 2); return junta(malha(m), placa('HORIZONTAL', 2, .58, 0, 1.95, .2)); };
  const roda = (m, x, y, z, r) => { m.cil(r, r, .28, 12, '#1d232c', x, y, z, 0, 0, PI / 2); m.cil(r * .5, r * .5, .3, 10, '#dfe8ee', x, y, z, 0, 0, PI / 2); };

  Object.assign(HK.MODELOS, {
    // ---------- baixos: saltar ----------
    mCesto() { const m = new Molde(); m.add(new T.CylinderGeometry(.82, .62, .42, 14, 1).scale(1, 1, .62), '#d9934a', 0, .22, 0); for (const y of [.1, .24, .38]) m.add(new T.TorusGeometry(.7 + y * .3, .045, 5, 18).scale(1, .62, 1), y > .3 ? CO : '#a8652c', 0, y, 0, PI / 2); for (const [x, z, r] of [[-.4, .1, .4], [.05, -.12, -.5], [.42, .12, .9]]) { m.add(new T.SphereGeometry(.2, 8, 6).scale(1.5, .6, .6), '#7fd0e8', x, .48, z, 0, r, .2); m.cil(.001, .15, .2, 4, '#4aa9c9', x - .32, .47, z, 0, 0, -PI / 2); } return malha(m); },
    mPacote() { const m = new Molde(); m.cx(1.7, .6, .95, '#d9a05c', 0, .3, 0); m.cx(1.72, .14, .97, AZ, 0, .3, 0); m.cx(.16, .62, .97, AZ, -.5, .3, 0); letraH(m, .3, .32, .49, .95, BR); m.cx(.8, .2, .6, OU, .2, .68, 0); return malha(m); }, // encomendas da Horizontal
    mTronco() { const m = new Molde(); m.cil(.26, .3, 2.05, 9, '#946640', 0, .28, 0, 0, 0, PI / 2); for (let i = 0; i < 5; i++) m.cil(.3, .3, .06, 9, '#7a5232', -.85 + i * .42, .28, 0, 0, 0, PI / 2); for (const x of [-.4, .3]) m.esf(.2, '#43b649', x, .3, .4, 7); return malha(m); },
    mBoia() { const m = new Molde(); for (let i = 0; i < 12; i++) { const a = i * PI / 6; m.add(new T.SphereGeometry(.27, 7, 6), i % 3 ? BR : CO, cos(a) * .7, .26, sin(a) * .42); } m.cx(.5, .05, .3, AZ, 0, .2, 0); return malha(m); },
    // ---------- no alto: rolar ----------
    mVela: () => pano(BR, CO), mVelaMar: () => pano('#7fe3f5', BR), mRede: () => pano('#e8c48a', '#c08a52'),
    mVaral() { const m = new Molde(); postes(m, '#dfe8ee'); m.cil(.025, .025, 2.1, 5, BR, 0, 2.85, 0, 0, 0, PI / 2); for (const [x, a, b] of [[-.62, OU, AZ], [0, AZ, BR], [.62, CO, BR]]) camisa(m, x, 2.35, .02, a, b); return junta(malha(m), placa('HORIZONTAL', 2, .5, 0, 1.4, .06)); }, // varal de camisas
    mFesta() { const m = new Molde(); postes(m); for (const y of [2.8, 2.2, 1.6]) { m.cil(.02, .02, 2.05, 4, BR, 0, y, 0, 0, 0, PI / 2); for (let i = 0; i < 6; i++) { const x = -.84 + i * .335, c = [CO, OU, AZ, '#43b649', '#ff5fa8', BR][(i + y * 5 | 0) % 6]; m.tri([[x - .15, y, .02], [x + .15, y, .02], [x + .15, y - .46, .02]], c); m.tri([[x - .15, y, .02], [x + .15, y - .46, .02], [x, y - .3, .02]], c); m.tri([[x - .15, y, .02], [x, y - .3, .02], [x - .15, y - .46, .02]], c); } } return junta(malha(m), placa('HORIZONTAL', 1.9, .36, 0, 3.05, .04)); },
    mGalho() { const m = new Molde(); for (const s of [-1, 1]) m.cil(.16, .24, 1.5, 7, '#946640', s * .95, .7, 0, 0, 0, s * .12); m.cil(.26, .3, 2.3, 9, '#a9794c', 0, 1.5, 0, 0, 0, PI / 2 + .06); for (let i = 0; i < 9; i++) { const x = -1 + i * .25; m.tri([[x, 1.6, .1], [x + .3, 1.55, .1], [x + .1 * sin(i), 2.75, .25 * sin(i * 2)]], i % 2 ? '#1f9e4a' : '#36b757'); m.tri([[x, 1.35, .15], [x + .2, 1.35, .15], [x + .1, 1.0, .3]], '#168a4a'); } return malha(m); },
    mArco() { const m = new Molde(); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.add(new T.DodecahedronGeometry(.36 - i * .03), ['#c9552f', '#e8794a', '#f3b27a'][i], s * .98, .25 + i * .5, 0); for (let i = 0; i < 5; i++) m.add(new T.DodecahedronGeometry(.5), ['#e8794a', '#f3b27a', '#c9552f'][i % 3], -1 + i * .5, 1.75 + .12 * sin(i * 1.6), 0); m.cx(2.1, .7, .5, '#f3b27a', 0, 2.2, 0); return junta(malha(m), placa('HORIZONTAL', 1.8, .42, 0, 2.2, .52)); },
    // ---------- altos: desviar ----------
    mJangada() { const m = new Molde(); for (let i = 0; i < 5; i++) m.cil(.22, .22, 2.1, 8, i % 2 ? '#e8b877' : '#c98a4b', 0, .24, -.5 + i * .25, 0, 0, PI / 2); m.cx(2.12, .62, .95, AZ, 0, .75, 0); m.cx(2.16, .14, 1, BR, 0, .98, 0); m.cil(.06, .07, 2.6, 6, '#8f5226', .3, 2.2, 0); m.tri([[.3, 3.45, 0], [.3, 1.3, 0], [-.95, 1.4, .1]], OU); letraH(m, -.05, 1.95, .1, .85, AZ); return junta(malha(m), placa('HORIZONTAL', 1.9, .4, 0, .74, .49)); },
    mProvador() { const m = new Molde(); m.cx(2, 2.5, .9, BR, 0, 1.25, -.05); for (let i = 0; i < 7; i++) m.cx(.27, 2, .1, i % 2 ? AZ : '#2a6cf0', -.81 + i * .27, 1.05, .44); m.cx(2.12, .14, 1.1, OU, 0, 2.55, 0); m.cil(.03, .03, 2, 5, OU, 0, 2.08, .5, 0, 0, PI / 2); return junta(malha(m), placa('HORIZONTAL', 2, .5, 0, 2.88, .3)); }, // provador da loja
    mPedra() { const m = new Molde(); for (const [x, y, z, r, c] of [[-.5, .6, 0, .75, '#c9552f'], [.5, .6, .1, .75, '#e8794a'], [0, 1.4, 0, .75, '#f3b27a'], [.15, 2.1, 0, .5, '#c9552f'], [0, .3, .4, .5, '#a8432a']]) m.add(new T.DodecahedronGeometry(r), c, x, y, z, r); return malha(m); },
    // ---------- veículos de 8 m: frente em z = 0, corpo para trás ----------
    mOnibus() {
      const m = new Molde(), v = '#12336e'; m.cx(2.1, 1.75, 7.8, AZ, 0, 1.3, -4); m.cx(2.12, .3, 7.82, OU, 0, .72, -4); m.cx(2.06, .12, 7.7, BR, 0, 2.24, -4); m.cx(1.8, .8, .06, '#bfe8f7', 0, 1.62, -.08); m.cx(2.13, .62, 5.8, v, 0, 1.68, -4.6); for (let i = 0; i < 5; i++) m.cx(2.15, .64, .1, AZ, 0, 1.68, -2 - i * 1.2);
      for (const s of [-1, 1]) { m.cil(.16, .16, .08, 9, '#fff6c0', s * .75, .78, -.04, PI / 2); m.cx(.1, .4, .2, '#1d232c', s * 1.1, 1.8, -.1); for (const z of [-1.6, -6.2]) roda(m, s * .95, .38, z, .38); } m.cx(1.9, .16, .1, '#dfe8ee', 0, .5, -.04);
      const a = placa('HORIZONTAL', 1.9, .34, 0, 2.02, -.02, ES, OU), b = placa('HORIZONTAL', 5, .5, 1.085, 1.15, -4), c = placa('HORIZONTAL', 5, .5, -1.085, 1.15, -4); b.rotation.y = PI / 2; c.rotation.y = -PI / 2; const d = placa('HORIZONTAL', 5.4, 1.2, 0, 2.31, -4.2); d.rotation.set(-PI / 2, 0, PI / 2); return junta(malha(m), a, b, c, d);
    },
    mCaminhao() {
      const m = new Molde(); m.cx(2, 1.35, 1.7, CO, 0, 1.15, -.95); m.cx(1.75, .55, .06, '#bfe8f7', 0, 1.4, -.08); m.cx(2.1, 1.25, 5.9, '#e8ac63', 0, 1.2, -4.95); for (let i = 0; i < 6; i++) m.cx(2.14, 1.27, .1, '#8f5226', 0, 1.2, -2.2 - i * 1.1); m.cx(2.06, .1, 7.8, '#f3d083', 0, 1.83, -4); m.cx(2, .2, 7.6, '#4a3020', 0, .5, -4);
      for (const s of [-1, 1]) { m.cil(.15, .15, .08, 9, '#fff6c0', s * .72, .8, -.07, PI / 2); for (const z of [-1.2, -5, -6.6]) roda(m, s * .95, .38, z, .38); } m.cx(1.8, .16, .1, '#dfe8ee', 0, .52, -.05); const a = placa('HORIZONTAL', 1.7, .3, 0, 1.06, -.06), b = placa('HORIZONTAL', 4.4, .6, 1.1, 1.2, -5), c = placa('HORIZONTAL', 4.4, .6, -1.1, 1.2, -5); b.rotation.y = PI / 2; c.rotation.y = -PI / 2; return junta(malha(m), a, b, c);
    },
    mBarco() {
      const m = new Molde(); for (const s of [-1, 1]) { m.add(new T.CylinderGeometry(.34, .34, 7, 9).rotateX(PI / 2), BR, s * .72, .34, -4.3); m.add(new T.ConeGeometry(.34, .9, 9).rotateX(PI / 2), CO, s * .72, .34, -.35); } m.cx(2.1, .3, 7.4, AZ, 0, .85, -4.2); for (const x of [-.98, .98]) for (let i = 0; i < 4; i++) m.cil(.05, .05, .6, 5, BR, x, 1.2, -.9 - i * 2.1); m.cx(2.1, .12, 7.8, OU, 0, 1.44, -4); for (let i = 0; i < 6; i++) m.cx(2.12, .125, .5, i % 2 ? BR : AZ, 0, 1.442, -.9 - i * 1.3);
      const b = placa('HORIZONTAL', 4.6, .42, 1.07, 1.12, -4), c = placa('HORIZONTAL', 4.6, .42, -1.07, 1.12, -4), a = placa('HORIZONTAL', 1.8, .3, 0, 1.12, -.45); b.rotation.y = PI / 2; c.rotation.y = -PI / 2; return junta(malha(m), a, b, c);
    },
    mRocha() { const m = new Molde(), c = ['#c9552f', '#e8794a', '#f3b27a', '#ffd9a8']; for (let k = 0; k < 4; k++) m.cx(2.1 - (k % 2) * .08, .44, 8, c[k], 0, .22 + k * .44, -4); for (let i = 0; i < 6; i++) m.add(new T.DodecahedronGeometry(.3), c[i % 3], i % 2 ? 1 : -1, .2 + (i % 3) * .3, -.7 - i * 1.25); return malha(m); },
    mDeck() { const m = new Molde(), H = 1.5; for (let i = 0; i < 14; i++) m.cx(2.1, .12, 8 / 14 - .05, i % 2 ? '#e8ac63' : '#d9924f', 0, H - .06, -(i + .5) * 8 / 14); for (const x of [-1.02, 1.02]) { m.cx(.1, .26, 8, '#8f5226', x, H - .08, -4); m.cx(.06, .5, 8, '#c27a3a', x, H * .42, -4); for (const z of [-.2, -4]) m.cil(.09, .1, H, 6, '#6d3f1d', x, H / 2, z); } return malha(m); },
    mRampa() { const m = new Molde(), H = 1.5, a = Math.atan2(H, 4), l = Math.hypot(H, 4); for (let i = 0; i < 9; i++) { const k = (i + .5) / 9; m.cx(2.1, .12, l / 9 - .04, i % 2 ? '#e8ac63' : '#d9924f', 0, H * k - .05, -4 * k, 0, a); } for (const x of [-1.02, 1.02]) { m.cx(.1, .22, l, '#8f5226', x, H / 2 - .04, -2, 0, a); m.cil(.06, .06, H, 5, '#8f5226', x, H / 2, -3.9); } for (const k of [.25, .6]) for (const s of [-1, 1]) m.cx(.62, .03, .16, BR, s * .24, H * k + .05, -4 * k, s * .6, a); return malha(m); },
    // ---------- marca na paisagem ----------
    mVento() { const m = new Molde(); m.cil(.03, .05, 3.9, 6, BR, 0, 1.95, 0); m.cil(.3, .36, .14, 9, ES, 0, .07, 0); const p = placa('HORIZONTAL', 2.9, .62, .34, 2.4, 0); p.rotation.z = PI / 2; return junta(malha(m), p); },
    mLoja() {
      const m = new Molde(); m.cx(3.2, 2.6, 3, BR, .3, 1.3, 0); m.cx(3.8, .22, 3.6, AZ, .1, 2.75, 0); m.cx(.2, .95, 3.02, OU, -1.3, .48, 0); for (let i = 0; i < 7; i++) m.cx(.9, .06, .5, i % 2 ? BR : AZ, -1.75, 2.45, -1.5 + i * .5, 0, 0, .4); m.cx(.06, 1.1, 2.7, '#12336e', -1.32, 1.55, 0);
      const r = new Molde(); [[OU, AZ], [AZ, BR], [CO, BR]].forEach(([a, b], i) => camisa(r, -.85 + i * .85, 0, 0, a, b)); const cab = malha(r, false); cab.position.set(-1.42, 1.6, 0); cab.rotation.y = -PI / 2; const p = placa('HORIZONTAL', 3.5, .85, -1.85, 3.3, 0), q = placa('HORIZONTAL', 3.5, .85, .1, 3.3, 1.75); p.rotation.y = -PI / 2; return junta(malha(m, false), cab, p, q);
    },
    // ---------- itens da Horizontal ----------
    mSacola() { const m = new Molde(); m.cx(.85, .72, .3, OU, 0, -.05, 0); m.cx(.87, .12, .32, AZ, 0, -.35, 0); for (const z of [-.12, .12]) m.add(new T.TorusGeometry(.22, .03, 5, 12, PI), BR, 0, .3, z); for (const q of [-1, 1]) letraH(m, 0, .03, .16 * q, .95, AZ); return malha(m); },
    mPrancha() { const m = new Molde(), f = new T.SphereGeometry(1, 16, 8).scale(.42, .06, 1.15); m.add(f, OU, 0, 0, 0); m.cx(.12, .125, 2.1, AZ, 0, 0, 0); for (const s of [-1, 1]) m.cx(.09, .13, .42, AZ, .19 * s, 0, -.1); m.cx(.36, .13, .1, AZ, 0, 0, -.1); m.tri([[0, -.02, 1], [0, -.32, 1.05], [0, -.02, .65]], CO); const o = malha(m); return junta(o); },
    mTenis() { const m = new Molde(); for (const s of [-1, 1]) { m.cx(.28, .2, .62, AZ, .2 * s, 0, 0); m.cx(.3, .1, .68, BR, .2 * s, -.13, .02); m.cx(.24, .2, .28, AZ, .2 * s, .16, -.16); m.cx(.3, .06, .2, OU, .2 * s, .04, .1); for (let i = 0; i < 3; i++) m.add(new T.TorusGeometry(.12, .025, 5, 10), '#dfe8ee', .2 * s, -.24 - i * .08, 0, PI / 2); } return malha(m); }
  });

  // Peças de cada paisagem. h = altura de quem dá para subir; roda = vem andando ao encontro
  HK.TEMAS = {
    orla:      { baixo: 'mPacote', vela: 'mVaral',   alto: 'mProvador', lado: 'carrinho', vindo: 'mOnibus',   sobe: ['mOnibus', 2.3, 1] },
    dunas:     { baixo: 'mCesto',  vela: 'mVela',    alto: 'palhoca',   lado: 'bugue',    vindo: 'mCaminhao', sobe: ['mCaminhao', 1.9, 1] },
    vila:      { baixo: 'mPacote', vela: 'mFesta',   alto: 'barraca',   lado: 'bike',     vindo: 'mOnibus',   sobe: ['mOnibus', 2.3, 1] },
    mangue:    { baixo: 'mCesto',  vela: 'mRede',    alto: 'mJangada',  lado: 'mJangada', vindo: 'mBarco',    sobe: ['mBarco', 1.5, 1] },
    falesia:   { baixo: 'rochinha',vela: 'mArco',    alto: 'mPedra',    lado: 'bugue',    vindo: 'mCaminhao', sobe: ['mRocha', 1.76, 0] },
    coqueiral: { baixo: 'mTronco', vela: 'mGalho',   alto: 'palhoca',   lado: 'bugue',    vindo: 'mCaminhao', sobe: ['mDeck', 1.5, 0] },
    piscina:   { baixo: 'mBoia',   vela: 'mVelaMar', alto: 'veleiro',   lado: 'mJangada', vindo: 'mBarco',    sobe: ['mBarco', 1.5, 1] }
  };
}
