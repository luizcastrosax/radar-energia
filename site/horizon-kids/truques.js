// Truques do Theo e do Pingo: o que eles fazem sozinhos de vez em quando. Só enfeite: nenhum truque muda a pista nem atrapalha a jogada.
{
  const T = THREE, { sin, cos, PI, min, max, abs, floor, random } = Math, { Liso, elipse } = HK.caes, lim = v => max(0, min(1, v));
  const liso = m => { const o = new T.Mesh(m.geo(), HK.matCor); o.castShadow = true; o.frustumCulled = false; return o; };
  const sobe = k => sin(PI * lim(k)), liga = (k, a = .18) => lim(min(k, 1 - k) / a);
  // gira o corpo do cachorro em torno de um ponto (altura py, comprimento pz)
  const inclina = (c, a, py, pz) => { const b = c.corpo; b.rotation.x = a; b.position.y = py - (py * cos(a) - pz * sin(a)); b.position.z = pz - (py * sin(a) + pz * cos(a)); };

  HK.criaTruques = ({ W, cena }) => {
    const bola = (() => { const m = new Liso(); m.esf(.13, '#ffce34', 0, 0, 0, 12); m.add(new T.TorusGeometry(.131, .014, 6, 20), '#0046dc', 0, 0, 0, .5); m.add(new T.TorusGeometry(.131, .014, 6, 20), '#0046dc', 0, 0, 0, PI / 2); return liso(m); })();
    const borb = new T.Group(), asas = [-1, 1].map(s => { const m = new Liso(); elipse(m, '#ff5fa8', s * .13, .05, 0, .13, .11, .012); elipse(m, '#ffce34', s * .1, -.08, 0, .09, .08, .012); m.esf(.035, '#ffffff', s * .14, .06, .012, 6); const g = new T.Group(); g.add(liso(m)); borb.add(g); return g; }); { const m = new Liso(); elipse(m, '#3a2340', 0, 0, 0, .022, .11, .022); borb.add(liso(m)); }
    const balao = (() => { const map = HK.base.tela(256, 160, (c, L, A) => { c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(L / 2, A * .43, L * .46, A * .4, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(L * .3, A * .72); c.lineTo(L * .22, A); c.lineTo(L * .5, A * .78); c.fill(); c.fillStyle = '#0046dc'; c.font = "92px 'Lilita One','Arial Black',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AU!', L / 2, A * .46); }), s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, fog: false, depthWrite: false })); return s; })();
    for (const o of [bola, borb, balao]) { o.visible = false; cena.add(o); }
    let at = null, prox = 5, ultimo = '', aviso = 0, doCao = null;

    const po = (c, cores, n, y = .5, f = 3) => { for (let i = 0; i < n; i++) W.solta(c.position.x, c.position.y + y, c.position.z, cores[floor(random() * cores.length)], 1, f); };
    const CORACAO = ['#ff6f91', '#ff9db5', '#ffffff'];
    // cada truque: d = duração; faz(k, c, e, q) com k de 0 a 1
    const L = {
      gira: { d: .75, faz(k, c) { c.rotation.y += k * PI * 2; c.position.y += .45 * sobe(k); } },
      mortal: { d: .8, faz(k, c) { inclina(c, -PI * 2 * k * k * (3 - 2 * k), .42, 0); c.position.y += 1.05 * sobe(k); } },
      danca: { d: 1.9, faz(k, c, e) { const f = liga(k); inclina(c, -1.08 * f, .05, -.24); c.rotation.y += sin(e.t * 9) * .4 * f; c.P.patas[0].rotation.x = -.7 * f + sin(e.t * 16) * .6; c.P.patas[1].rotation.x = -.7 * f - sin(e.t * 16) * .6; c.P.cabeca.rotation.x = .95 * f; } },
      late: { d: .9, ini(c, e) { HK.som.latido(e.fino); }, faz(k, c) { const s = abs(sin(k * PI * 2)); c.P.cabeca.rotation.x -= .45 * s; c.position.y += .1 * s; balao.visible = true; balao.position.set(c.position.x + .1, c.position.y + 1.45, c.position.z); const z = .75 * min(1, liga(k, .12) * 1.1); balao.scale.set(z * 1.6, z, 1); } },
      // corre na frente, busca a bolinha e traz na boca
      bola: { d: 2.5, corre: true, faz(k, c, e, q) {
        const x = c.position.x, z = c.position.z, longe = 6.5, ida = k < .48 ? 1 - Math.pow(1 - k / .48, 1.6) : 1 - lim((k - .52) / .44); c.position.z = z - longe * ida; c.position.x = x; bola.visible = k < .97;
        if (k < .46) { const b = k / .46; bola.position.set(x, .16 + abs(sin(b * PI * 2.5)) * 1.5 * (1 - b), z - .6 - (longe + .1) * Math.pow(b, .75)); bola.rotation.x = -e.t * 12; }
        else { if (!q.pegou) { q.pegou = true; HK.som.latido(e.fino); po(c, ['#ffce34', '#ffffff'], 8); } c.updateMatrixWorld(true); bola.position.set(0, e.fino ? -.02 : 0, e.fino ? .33 : .37); c.P.cabeca.localToWorld(bola.position); }
      }, fim(c, e) { po(c, CORACAO, 10, 1); if (e.premio) e.premio(); } },
      // borboleta passa voando e ele pula atrás
      borboleta: { d: 2.4, faz(k, c, e) { const lado = c.position.x + .35 * sin(k * 9); borb.visible = true; borb.position.set(lado, c.position.y + 1.25 + .3 * sin(k * 14) + 2.2 * max(0, k - .8) * 5 * .6, c.position.z - 1.1 + .3 * cos(k * 7)); borb.rotation.y = .5 * sin(e.t * 3); asas.forEach((a, i) => a.rotation.y = (i ? -1 : 1) * 1.1 * abs(sin(e.t * 22))); const p = max(0, sin(k * PI * 5)); c.position.y += .55 * p * liga(k, .1); c.P.cabeca.rotation.x = -.5 * liga(k); c.P.patas[0].rotation.x = -1.2 * p; c.P.patas[1].rotation.x = -1.2 * p; } },
      // cava e joga areia para trás
      cava: { d: 1.15, faz(k, c, e) { const f = liga(k, .2); c.position.z += .55 * f; inclina(c, .3 * f, .1, -.3); c.P.cabeca.rotation.x = .55 * f; c.P.patas[0].rotation.x = sin(e.t * 38) * .9 * f; c.P.patas[1].rotation.x = -sin(e.t * 38) * .9 * f; if (random() < e.dt * 50) W.solta(c.position.x + (random() - .5) * .3, c.position.y + .15, c.position.z + .2, random() < .6 ? '#e8c27c' : '#c98a4b', 1, 3.5); } },
      // sacode a água do mar
      sacode: { d: 1, faz(k, c, e) { const f = liga(k, .15); c.corpo.rotation.z = sin(e.t * 46) * .32 * f; c.P.cabeca.rotation.z = -sin(e.t * 46 + .8) * .5 * f; if (random() < e.dt * 60) po(c, ['#bff0ff', '#ffffff', '#5fcfff'], 1, .6, 4); } },
      festa: { d: 1.7, ini(c, e) { HK.som.latido(e.fino); }, faz(k, c, e) { const p = abs(sin(k * PI * 4)); c.position.y += .6 * p; c.rotation.y += k * PI * 4; if (random() < e.dt * 30) po(c, CORACAO, 1, 1, 3.5); } },
      // só parado (tela inicial e resultado)
      patinha: { d: 2, faz(k, c, e) { const f = liga(k); c.P.patas[0].rotation.x = (-1.5 + .35 * sin(e.t * 11)) * f + .4 * (1 - f); c.P.cabeca.rotation.z = .3 * f; } },
      rabo: { d: 2, pe: true, faz(k, c, e) { const a = k * PI * 6; c.rotation.y += a; c.position.x += .1 * sin(a); c.position.z += .1 * cos(a) - .1; c.P.cabeca.rotation.y = .7 * liga(k); } },
      rola: { d: 1.7, pe: true, faz(k, c) { const a = 2 * PI * k * k * (3 - 2 * k), b = c.corpo; b.rotation.z = a; b.position.y = .3 - .3 * cos(a); b.position.x = .3 * sin(a); } },
      uiva: { d: 2, ini(c, e) { HK.som.latido(e.fino); }, faz(k, c) { c.P.cabeca.rotation.set(-.85 * liga(k), 0, 0); } }
    };
    const CORRENDO = { mLulu: ['gira', 'mortal', 'bola', 'borboleta', 'danca', 'sacode'], mSalsicha: ['gira', 'mortal', 'bola', 'borboleta', 'cava', 'sacode'] };
    const PARADO = { mLulu: ['patinha', 'danca', 'rabo', 'late', 'rola'], mSalsicha: ['patinha', 'rabo', 'cava', 'rola', 'uiva'] };
    const some = () => { bola.visible = borb.visible = balao.visible = false; };
    const comeca = (n, c, e) => { at = { n, t: 0, k: e.tipo }; ultimo = n; if (L[n].ini) L[n].ini(c, e); };
    return {
      // qual está acontecendo agora (a pose de base muda de sentado para em pé em alguns)
      emPe: () => !!(at && (L[at.n].pe || /danca|cava|festa|gira|mortal/.test(at.n))),
      limpa() { some(); at = null; prox = 4 + random() * 4; aviso = 3; },
      // e = { tipo, t, dt, fino, parado, ar, livre: distância até o próximo obstáculo no caminho dele, perigo, premio, pede, quieto }
      aplica(c, e) {
        c.corpo.rotation.z = c.corpo.position.x = c.corpo.position.z = 0; c.corpo.rotation.y = 0; some(); if (doCao !== e.tipo) { doCao = e.tipo; at = null; prox = 3 + random() * 3; }
        aviso -= e.dt; if (!at) prox -= e.dt;
        if (e.pede) comeca(e.pede, c, e);
        else if (!at && e.perigo && aviso <= 0) { aviso = 9 + random() * 5; comeca('late', c, e); }
        else if (!at && prox <= 0 && !e.ar && !e.quieto) { const l = (e.parado ? PARADO : CORRENDO)[e.tipo].filter(n => n !== ultimo && !(L[n].corre && !(e.livre > 45))); prox = (e.parado ? 3 : 5.5) + random() * 4; comeca(l[floor(random() * l.length)], c, e); }
        if (!at) return; at.t += e.dt; const q = L[at.n], k = at.t / q.d; if (k >= 1) { const f = q.fim; at = null; some(); if (f) f(c, e); return; } q.faz(k, c, e, at);
      },
      agora: () => at && at.n,
      carinho(tipo) { const l = ['festa', ...PARADO[tipo]].filter(n => n !== ultimo); return l[floor(random() * l.length)]; }
    };
  };
}
