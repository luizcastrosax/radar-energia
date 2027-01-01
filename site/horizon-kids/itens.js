// Acessórios do mascote: modelos 3D presos ao corpo (medidas na escala do próprio mascote).
{
  const T = THREE, PI = Math.PI;
  const malha = m => { const o = new T.Mesh(m.geo(), HK.matCor); o.castShadow = true; o.frustumCulled = false; return o; };
  const anel = (rx, rz, tubo, n = 26) => new T.TubeGeometry(new (class extends T.Curve { getPoint(t) { const a = t * PI * 2; return new T.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz); } })(), n, tubo, 6, true);
  const cupula = (r, h, p) => new T.SphereGeometry(r, 16, 7, 0, PI * 2, 0, PI / 2).scale(1, h, p);
  // O chapéu veste só uma das pontas do "H".
  const naPonta = o => { const g = new T.Group(); o.position.set(-.15, .432, 0); o.rotation.z = -.13; g.add(o); return g; };
  const solto = (g, m, x, y, z, base) => { const p = new T.Group(); p.position.set(x, y, z); p.add(malha(m)); p.userData.base = base; g.add(p); (g.userData.soltos = g.userData.soltos || []).push(p); };

  const FAZ = {
    bone() { const m = new HK.Molde(); m.add(cupula(.155, .95, .8), '#0046dc'); m.add(new T.CylinderGeometry(.15, .15, .018, 16).scale(.88, 1, .95), '#ffce34', 0, .012, .12); m.esf(.02, '#ffce34', 0, .15, 0, 6); for (const s of [-1, 1]) m.cx(.014, .062, .012, '#ffffff', .021 * s, .07, .116, 0, -.25); m.cx(.04, .014, .012, '#ffffff', 0, .07, .117, 0, -.25); return naPonta(malha(m)); },
    palha() { const m = new HK.Molde(); m.add(new T.CylinderGeometry(.25, .27, .016, 20), '#e9bd62', 0, .01, 0); m.add(new T.CylinderGeometry(.18, .2, .02, 20), '#f3d083', 0, .018, 0); m.add(new T.CylinderGeometry(.115, .15, .13, 16), '#f0c873', 0, .08, 0); m.add(new T.CylinderGeometry(.142, .153, .04, 16), '#ff5a3c', 0, .045, 0); m.add(cupula(.115, .35, 1), '#e9bd62', 0, .143, 0); return naPonta(malha(m)); },
    coroa() { const m = new HK.Molde(); m.add(new T.CylinderGeometry(.155, .145, .07, 16, 1, true), '#ffc21a', 0, .035, 0); m.add(anel(.15, .15, .014), '#ff9d00', 0, .01, 0); for (let i = 0; i < 8; i++) { const a = i * PI / 4, x = Math.sin(a) * .15, z = Math.cos(a) * .15; m.cil(.001, .05, .11, 4, '#ffd23c', x, .11, z, 0, a); m.esf(.018, '#fff3b0', x, .172, z, 6); m.esf(.019, ['#ff3355', '#0046dc', '#12b98a', '#ff5fa8'][i % 4], x * 1.04, .04, z * 1.04, 6); } return naPonta(malha(m)); },
    guerreiro() { // homenagem ao Guerreiro, folguedo alagoano: chapéu em forma de igreja, com espelhos e fitas
      const g = new T.Group(), m = new HK.Molde(); m.add(new T.CylinderGeometry(.16, .155, .06, 16).scale(1, 1, .8), '#d7263d', 0, .03, 0); m.cx(.28, .16, .13, '#0046dc', 0, .14, 0);
      for (const [x, h, c] of [[-.1, .1, '#ff5fa8'], [0, .19, '#ffce34'], [.1, .1, '#12b98a']]) { m.cx(.075, h, .09, c, x, .22 + h / 2, 0); m.cil(.001, .058, .09, 4, '#ffffff', x, .265 + h, 0, 0, PI / 4); m.esf(.014, '#ffce34', x, .315 + h, 0, 6); m.cx(.036, .044, .096, '#dff6ff', x, .25 + h / 2, 0); }
      for (const x of [-.09, 0, .09]) m.cx(.05, .07, .14, '#dff6ff', x, .14, 0, 0, 0, PI / 4); for (let i = 0; i < 9; i++) m.esf(.013, '#ffce34', -.14 + i * .035, .066, .075, 5);
      const corpo = malha(m); g.add(corpo); const f = new HK.Molde(); ['#ff5a3c', '#ffce34', '#12b98a', '#ff5fa8', '#3d9bff', '#ffffff'].forEach((c, i) => f.cx(.034, .4 - .03 * (i % 3), .006, c, -.1 + i * .04, -.2, 0)); solto(g, f, 0, .04, -.125, .1); const s = g.userData.soltos, r = naPonta(g); r.userData.soltos = s; return r;
    },
    taca() { const m = new HK.Molde(), P = [[.02, 0], [.09, 0], [.09, .025], [.03, .045], [.022, .1], [.05, .13], [.115, .19], [.135, .3], [.12, .3], [.1, .2]].map(([x, y]) => new T.Vector2(x, y)); m.cil(.12, .13, .05, 14, '#0a2a8a', 0, .02, 0); m.add(new T.LatheGeometry(P, 18), '#ffc21a', 0, .045, 0); for (const s of [-1, 1]) m.add(new T.TorusGeometry(.055, .014, 6, 12), '#ff9d00', .15 * s, .27, 0); for (const s of [-1, 1]) m.cx(.014, .07, .01, '#0046dc', .02 * s, .27, .128); m.cx(.04, .014, .01, '#0046dc', 0, .27, .129); return naPonta(malha(m)); },
    sol() { const m = new HK.Molde(); for (const s of [-1, 1]) { m.cil(.072, .072, .016, 18, '#0b1020', .068 * s, .232, .128, PI / 2); m.cil(.079, .079, .012, 18, '#ff5a3c', .068 * s, .232, .121, PI / 2); m.cx(.05, .012, .004, '#8fb8ff', .06 * s - .01, .262, .138, 0, 0, .7); } m.cx(.04, .016, .016, '#ff5a3c', 0, .25, .126); m.add(anel(.192, .092, .009), '#ff5a3c', 0, .235, 0); return malha(m); },
    mergulho() { const m = new HK.Molde(); m.add(new T.BoxGeometry(.3, .15, .03), '#ffce34', 0, .232, .115); m.add(new T.BoxGeometry(.262, .114, .036), '#5fd4ff', 0, .232, .118); m.cx(.09, .014, .004, '#ffffff', -.06, .262, .138, 0, 0, .5); m.add(anel(.195, .095, .015), '#1b2547', 0, .235, 0); m.cil(.013, .013, .34, 7, '#ff5a3c', .225, .36, .03); m.cil(.018, .018, .05, 7, '#ffffff', .225, .53, .03); m.cil(.013, .013, .09, 7, '#ff5a3c', .195, .2, .045, 0, 0, 1.1); return malha(m); },
    estrela() { const m = new HK.Molde(), f = (R, z, c, cx) => { const P = k => { const a = PI / 2 + k * PI / 5, r = k % 2 ? R * .52 : R; return [cx + Math.cos(a) * r, .232 + Math.sin(a) * r, z]; }; for (let k = 0; k < 10; k++) m.tri([[cx, .232, z], P(k), P(k + 1)], c); }; for (const s of [-1, 1]) { f(.112, .127, '#ffc21a', .078 * s); f(.082, .131, '#ff3d8b', .078 * s); f(.03, .134, '#ffc6de', .078 * s - .01); } m.cx(.03, .016, .014, '#ffc21a', 0, .24, .122); m.add(anel(.192, .092, .009), '#ffc21a', 0, .235, 0); return malha(m); },
    cachecol() { const g = new T.Group(), m = new HK.Molde(); m.add(anel(.196, .122, .04), '#ff5a3c', 0, -.018, 0); m.add(anel(.2, .126, .034), '#ffce34', 0, .02, 0); m.esf(.05, '#ff5a3c', .1, 0, -.115, 8); g.add(malha(m)); for (const [x, l, b] of [[.08, .34, .2], [.13, .27, .34]]) { const f = new HK.Molde(); for (let i = 0; i < 6; i++) f.cx(.07, l / 6 + .002, .022, i % 2 ? '#ffce34' : '#ff5a3c', 0, -l / 12 - i * l / 6, 0); solto(g, f, x, 0, -.135, b); } return g; },
    colar() { const m = new HK.Molde(), c = ['#ff5fa8', '#ffce34', '#ffffff', '#ff5a3c', '#12c3c4']; for (let i = 0; i < 22; i++) { const a = i * PI / 11, x = Math.cos(a) * .2, z = Math.sin(a) * .132, y = -.012 - .03 * Math.sin(a); for (let k = 0; k < 4; k++) m.esf(.021, c[i % 5], x + Math.cos(k * PI / 2 + a) * .018, y + Math.sin(k * PI / 2 + a) * .018, z, 5); m.esf(.013, '#ffe45c', x * 1.09, y, z * 1.13, 5); } return malha(m); },
    medalha() { const m = new HK.Molde(); m.add(anel(.196, .118, .014), '#0046dc', 0, .0, 0); for (const s of [-1, 1]) m.cx(.034, .13, .008, s > 0 ? '#ffffff' : '#0046dc', .032 * s, -.055, .122, 0, 0, -.42 * s); m.cil(.07, .07, .02, 20, '#f59a00', 0, -.15, .125, PI / 2); m.cil(.057, .057, .026, 20, '#ffdf3d', 0, -.15, .125, PI / 2); for (const s of [-1, 1]) m.cx(.014, .062, .006, '#c26a00', .019 * s, -.15, .14); m.cx(.04, .014, .006, '#c26a00', 0, -.15, .14); return malha(m); },
    capa(c1 = '#e3203c', c2 = '#f03a50', c3 = '#ffce34', c4 = '#ffffff') { const g = new T.Group(), m = new HK.Molde(); m.add(anel(.196, .1, .02), '#ffce34', 0, .02, 0); g.add(malha(m)); const f = new HK.Molde(), L = .56, n = 7; for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const P = (i, k) => { const t = i / n, u = k / 8 - .5; return [u * (.36 + .2 * t), -t * L, -.05 * Math.sin(t * 3) + .018 * Math.cos(k * PI / 2) * t]; }, c = i === n - 1 ? c3 : k % 4 < 2 ? c1 : c2; f.tri([P(i, k), P(i + 1, k), P(i + 1, k + 1)], c); f.tri([P(i, k), P(i + 1, k + 1), P(i, k + 1)], c); } for (const s of [-1, 1]) f.cx(.034, .17, .012, c4, .05 * s, -.24, -.045); f.cx(.1, .034, .012, c4, 0, -.24, -.045); solto(g, f, 0, .3, -.11, .12); return g; },
    capaouro() { return FAZ.capa('#ffbf1a', '#ffd75a', '#0046dc', '#0046dc'); }
  };

  const item = HK.item = id => HK.CFG.itens.find(i => i.id === id);
  // Veste o mascote: usa = {tenis, cabeca, oculos, pescoco}
  HK.criaArmario = M => {
    const pecas = {}, nele = {};
    return {
      usa: {},
      veste(usa) {
        this.usa = usa;
        M.calca(item(usa.tenis) || item('classico')); M.camiseta(usa.camiseta && item(usa.camiseta));
        for (const [slot] of HK.CFG.slots) { if (slot === 'tenis' || slot === 'camiseta' || /^(cao|theo|pingo)$/.test(slot) || nele[slot] === usa[slot]) continue; if (nele[slot]) M.osso.remove(pecas[nele[slot]]); nele[slot] = usa[slot]; if (usa[slot]) M.osso.add(pecas[usa[slot]] = pecas[usa[slot]] || FAZ[usa[slot]]()); }
      },
      anima(t, vento) { for (const s in nele) for (const p of (nele[s] && pecas[nele[s]].userData.soltos) || []) p.rotation.x = p.userData.base + vento * .75 + Math.sin(t * (4 + vento * 9) + p.position.x * 20) * (.05 + vento * .12); }
    };
  };
  // Fotos dos acessórios para os cartões
  HK.fotos = () => {
    const f = {}, R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setSize(150, 112); R.outputEncoding = T.sRGBEncoding;
    const c = new T.Scene(), cam = new T.PerspectiveCamera(28, 150 / 112, .01, 20); c.add(new T.HemisphereLight('#fff', '#c9d6f5', .75)); const l = new T.DirectionalLight('#fff', .7); l.position.set(1, 2, 3); c.add(l);
    for (const i of HK.CFG.itens) if (FAZ[i.id] || i.cao) { const o = i.cao ? HK.fotoCao(i) : FAZ[i.id](); if (/^capa/.test(i.id)) o.rotation.y = PI; c.add(o); const b = new T.Box3().setFromObject(o), m = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), d = i.cao ? Math.max(s.y, s.x * .75) * 1.75 + s.z * .4 : Math.max(s.y, s.x * .75) * 2.35 + s.z * .5; cam.position.set(m.x + d * .22, m.y + d * .2, m.z + d); cam.lookAt(m); R.render(c, cam); f[i.id] = R.domElement.toDataURL(); c.remove(o); }
    R.dispose(); R.forceContextLoss(); return f;
  };
}
