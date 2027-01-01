// Corrida da Maré: companheiros (Theo, o Lulu, e Pingo, o salsicha) e efeitos dos poderes no mascote. As regras ficam em mare.js; aqui é só o que se vê.
{
  const T = THREE, { Molde, malha } = HK.base, { sin, cos, PI, min, max, abs, floor, random, sqrt } = Math, AZ = '#0046dc', OU = '#ffce34', BR = '#ffffff', CO = '#ff5a3c', Y = new T.Vector3(0, 1, 0);
  const junta = (...l) => { const g = new T.Group(); g.add(...l); return g; }, cheia = m => { const o = malha(m); o.frustumCulled = false; return o; };

  // Molde de superfície lisa. centro = o pelo pega a luz como um volume só, macio
  class Liso extends Molde {
    constructor() { super(); this.n = []; this.centro = null; }
    add(g, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { super.add(g, cor, x, y, z, rx, ry, rz); const h = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1))), N = h.attributes.normal, p = h.attributes.position, v = new T.Vector3(), d = new T.Vector3(); for (let i = 0; i < N.count; i++) { v.fromBufferAttribute(N, i); if (this.centro) v.multiplyScalar(.55).add(d.fromBufferAttribute(p, i).sub(this.centro).normalize()); v.normalize(); this.n.push(v.x, v.y, v.z); } return this; }
    geo() { const g = super.geo(); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); return g; }
  }
  // ---------- cachorros (frente para +z, chão em y = 0) ----------
  const elipse = (m, cor, x, y, z, a, b, c, rx = 0, rz = 0) => m.add(new T.SphereGeometry(1, 12, 9).scale(a, b, c), cor, x, y, z, rx, 0, rz);
  // Pelo: tufos em volta de uma elipse, penteados para trás
  function pelo(m, [x, y, z], [a, b, c], n, comp, cores, tras = .6) { m.centro = new T.Vector3(x, y, z); for (let i = 0; i < n; i++) { const v = 1 - 2 * (i + .5) / n, r = sqrt(1 - v * v), k = i * 2.4, d = new T.Vector3(cos(k) * r, v, sin(k) * r), p = [x + d.x * a * .86, y + d.y * b * .86, z + d.z * c * .86]; d.z -= tras; d.normalize(); const g = new T.SphereGeometry(1, 7, 5).scale(comp * .4, comp * .72, comp * .4).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Y, d))); m.add(g, cores(v, sin(k) * r, i), ...p); } m.centro = null; }
  const peca = (pai, m, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.add(cheia(m)); pai.add(g); return g; };
  const olhos = (m, x, y, z, e = 1) => { for (const s of [-1, 1]) { m.esf(.036 * e, '#14100e', x * s, y, z, 8); m.esf(.012 * e, BR, x * s + .012, y + .014, z + .031 * e, 5); } };

  function lulu() { // Lulu da Pomerânia: caramelo, peito creme, rabo em pluma
    const g = new T.Group(), corpo = new T.Group(); g.add(corpo); const C1 = '#c8782f', C2 = '#de9a4e', CR = '#f6dfb9', P = {};
    let m = new Liso(); elipse(m, C1, 0, .44, -.04, .25, .24, .33); pelo(m, [0, .45, -.05], [.27, .25, .36], 96, .15, (v, z, i) => v > -.1 ? (i % 4 ? C1 : '#d68a40') : v > -.55 ? C2 : CR); elipse(m, CR, 0, .42, .2, .2, .22, .16); pelo(m, [0, .45, .2], [.25, .25, .17], 52, .15, (v, z, i) => v > .45 ? C1 : v > .1 ? C2 : i % 4 ? CR : '#ffeed3', .15); corpo.add(cheia(m));
    m = new Liso(); elipse(m, C1, 0, .06, 0, .2, .185, .18); pelo(m, [0, .06, -.03], [.2, .18, .16], 34, .1, (v, z, i) => i % 3 ? C1 : C2, .5); elipse(m, C2, 0, 0, .13, .12, .09, .1); elipse(m, CR, 0, -.035, .17, .085, .062, .09); m.esf(.038, '#14100e', 0, .015, .262, 8); elipse(m, '#ff7f93', 0, -.085, .215, .035, .014, .05, .4); olhos(m, .082, .085, .155); for (const s of [-1, 1]) { m.cil(.001, .068, .15, 4, C1, s * .115, .245, -.01, -.1, 0, -s * .22); m.cil(.001, .04, .1, 4, '#e9b48a', s * .113, .232, .022, -.1, 0, -s * .22); } P.cabeca = peca(corpo, m, 0, .66, .27);
    m = new Liso(); elipse(m, CR, 0, .12, .02, .09, .15, .09); pelo(m, [0, .15, .04], [.13, .17, .14], 36, .16, (v, z, i) => v > .1 ? (i % 4 ? CR : '#ecc792') : C2, -.5); P.rabo = peca(corpo, m, 0, .6, -.33); P.rabo.rotation.x = .25;
    P.patas = []; for (const [x, z] of [[-.12, .17], [.12, .17], [-.12, -.22], [.12, -.22]]) { m = new Liso(); elipse(m, C2, 0, -.08, 0, .075, .12, .08); m.cil(.045, .05, .17, 7, CR, 0, -.2, 0); elipse(m, CR, 0, -.28, .025, .058, .042, .075); P.patas.push(peca(corpo, m, x, .32, z)); }
    m = new Liso(); m.add(new T.TorusGeometry(.2, .026, 6, 18), AZ, 0, .585, .2, PI / 2 - .5); m.cil(.05, .05, .02, 12, OU, 0, .43, .4, PI / 2); corpo.add(cheia(m)); return Object.assign(g, { P, corpo });
  }
  function salsicha() { // Dachshund preto e canela
    const g = new T.Group(), corpo = new T.Group(); g.add(corpo); const PR = '#1c1815', P2 = '#2e2722', CA = '#b8672c', P = {};
    let m = new Liso(); m.add(new T.CylinderGeometry(.165, .175, .72, 14).rotateX(PI / 2), PR, 0, .36, -.08); m.esf(.176, PR, 0, .36, -.44, 12); m.esf(.185, PR, 0, .38, .27, 12); elipse(m, CA, 0, .3, .36, .11, .1, .09); elipse(m, P2, 0, .47, -.08, .07, .055, .38); elipse(m, PR, 0, .5, .36, .1, .17, .11, .55); corpo.add(cheia(m));
    m = new Liso(); m.esf(.14, PR, 0, .05, 0, 12); elipse(m, PR, 0, .01, .15, .075, .068, .16); elipse(m, CA, 0, -.022, .17, .07, .05, .15); m.esf(.036, '#0c0a09', 0, .03, .305, 8); for (const s of [-1, 1]) m.esf(.024, CA, s * .06, .135, .098, 6); olhos(m, .074, .08, .108, .95); elipse(m, '#ff7f93', 0, -.075, .25, .03, .012, .05, .35); P.cabeca = peca(corpo, m, 0, .66, .43);
    P.orelhas = []; for (const s of [-1, 1]) { m = new Liso(); elipse(m, P2, s * .015, -.13, 0, .034, .15, .085); P.orelhas.push(peca(P.cabeca, m, s * .125, .1, -.02)); }
    m = new Liso(); for (let i = 0; i < 6; i++) elipse(m, PR, 0, .04 + i * .055, -.02 - i * .018, .034 - i * .003, .042, .034 - i * .003); P.rabo = peca(corpo, m, 0, .42, -.55); P.rabo.rotation.x = -.5;
    P.patas = []; for (const [x, z] of [[-.1, .26], [.1, .26], [-.1, -.42], [.1, -.42]]) { m = new Liso(); elipse(m, PR, 0, -.04, 0, .062, .1, .075); m.cil(.04, .045, .12, 7, CA, 0, -.13, 0); elipse(m, CA, 0, -.2, .025, .054, .038, .075); P.patas.push(peca(corpo, m, x, .24, z)); }
    m = new Liso(); m.add(new T.TorusGeometry(.125, .024, 6, 18), OU, 0, .535, .37, PI / 2 - .55); m.cil(.045, .045, .02, 12, AZ, 0, .44, .48, PI / 2); corpo.add(cheia(m)); return Object.assign(g, { P, corpo });
  }
  // Movimento: anda = fase da corrida; ar = no alto; t = tempo; sentado = pose do item
  function mexe(c, { anda = 0, ar = 0, t = 0, sentado = false, alegre = 1 }) {
    const { P, corpo } = c, a = sin(anda), b = sin(anda + 2.1); P.rabo.rotation.z = sin(t * 17) * .5 * alegre;
    if (sentado) { corpo.rotation.x = -.42; corpo.position.y = .02; P.patas.forEach((p, i) => p.rotation.x = i < 2 ? .4 : -.75); P.cabeca.rotation.set(.35, 0, sin(t * 2.4) * .22); }
    else { const f = ar ? -.95 : a * .95, h = ar ? .95 : b * .95; P.patas.forEach((p, i) => p.rotation.x = (i < 2 ? f : h) + (i % 2 ? .14 : -.14)); corpo.rotation.x = ar ? -.16 : .13 * sin(anda + 1); corpo.position.y = ar ? .04 : .07 * abs(sin(anda * .5 + .6)); P.cabeca.rotation.set(-corpo.rotation.x * .8 + .05 * sin(anda), 0, .07 * sin(t * 5)); }
    if (P.orelhas) P.orelhas.forEach((o, i) => o.rotation.z = (i ? 1 : -1) * (sentado ? .12 : .35 + .4 * abs(ar ? 1 : sin(anda + .5))));
  }

  HK.caes = { Liso, elipse, lulu, salsicha, mexe };

  // ---------- modelos dos itens ----------
  const letraH = (m, x, y, z, e, cor, f = .03) => { for (const s of [-1, 1]) m.cx(.09 * e, .4 * e, f, cor, x + .13 * e * s, y, z); m.cx(.26 * e, .09 * e, f, cor, x, y, z); };
  function laminaEspada(e = 1) { const m = new Molde(), L = .95 * e, w = .1 * e; for (const s of [-1, 1]) { m.tri([[0, 0, .035 * e * s], [w * s, 0, 0], [w * .85 * s, L * .82, 0]], s > 0 ? '#bfeeff' : '#7fd2ff'); m.tri([[0, 0, .035 * e * s], [w * .85 * s, L * .82, 0], [0, L, 0]], s > 0 ? '#bfeeff' : '#7fd2ff'); m.tri([[0, 0, -.035 * e * s], [w * s, 0, 0], [w * .85 * s, L * .82, 0]], '#9fe0ff'); m.tri([[0, 0, -.035 * e * s], [w * .85 * s, L * .82, 0], [0, L, 0]], '#9fe0ff'); } const o = new T.Mesh(m.geo(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); o.frustumCulled = false; const c = new Molde(); c.cx(.42 * e, .09 * e, .11 * e, OU, 0, -.03 * e, 0); for (const s of [-1, 1]) c.esf(.06 * e, OU, .21 * e * s, -.03 * e, 0, 8); c.cil(.04 * e, .045 * e, .24 * e, 8, AZ, 0, -.18 * e, 0); c.esf(.062 * e, OU, 0, -.32 * e, 0, 8); return junta(o, cheia(c)); }
  function panoCapa(w, h) { const n = 9, k = 8, g = new T.PlaneGeometry(w, h, k, n).translate(0, -h / 2, 0), p = g.attributes.position, base = p.array.slice(), map = HK.base.tela(256, 256, (c, W, H) => { c.fillStyle = AZ; c.fillRect(0, 0, W, H); c.fillStyle = OU; c.fillRect(0, H * .9, W, H * .1); c.font = `${H * .5}px 'Lilita One','Arial Black',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', W / 2, H * .48); }), o = new T.Mesh(g, new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: '#444444', emissiveMap: map })); o.castShadow = true; o.frustumCulled = false;
    o.userData.onda = (t, f) => { for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], u = -y / h; p.setXYZ(i, x * (.62 + .55 * u), y, (.05 + .16 * u) * f * sin(t * 9 - u * 5 + x * 3) * u); } p.needsUpdate = true; g.computeVertexNormals(); }; o.userData.onda(0, 1); return o; }
  Object.assign(HK.MODELOS, {
    mLulu() { const c = lulu(), g = junta(c); c.position.y = -.5; g.userData.cao = c; return g; },
    mSalsicha() { const c = salsicha(), g = junta(c); c.position.y = -.45; g.userData.cao = c; return g; },
    mCapa() { const p = panoCapa(.95, 1.05); p.position.y = .52; const m = new Molde(); m.add(new T.TorusGeometry(.2, .05, 6, 16), OU, 0, .52, 0, PI / 2); const g = junta(p, cheia(m)); g.userData.pano = p; return g; },
    mEspada() { const e = laminaEspada(1.05); e.position.y = -.3; e.rotation.z = -.5; return junta(e); },
    mRaio() { const m = new Molde(), P = [[.12, .62], [-.3, -.05], [-.02, -.05], [-.16, -.62], [.32, .14], [.04, .14]], z = .09; for (const q of [-1, 1]) for (const [a, b, c] of [[0, 1, 5], [1, 2, 5], [2, 4, 5], [2, 3, 4]]) m.tri([[...P[a], z * q], [...P[b], z * q], [...P[c], z * q]], q > 0 ? '#ffe23c' : '#ffc21a'); for (let i = 0; i < 6; i++) { const a = P[i], b = P[(i + 1) % 6]; m.tri([[...a, z], [...b, z], [...b, -z]], '#f59a00'); m.tri([[...a, z], [...b, -z], [...a, -z]], '#f59a00'); } const o = new T.Mesh(m.geo(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#5a4400' })); o.castShadow = true; return junta(o); },
    mTurma() { const m = new Molde(); [[-.42, .72, OU], [.42, .72, CO], [0, 1, AZ]].forEach(([x, e, c], i) => { const z = i === 2 ? .16 : -.08; for (const s of [-1, 1]) { m.cx(.15 * e, .8 * e, .2, i === 2 && s < 0 ? BR : c, x + .2 * e * s, 0, z, 0, 0, -.06 * s); m.esf(.05 * e, BR, x + .08 * e * s, .12 * e, z + .12, 7); m.esf(.026 * e, '#14100e', x + .08 * e * s, .12 * e, z + .16, 6); } m.cx(.3 * e, .16 * e, .19, i === 2 ? BR : c, x, 0, z); }); return cheia(m); },
    mRelogio() { const m = new Molde(); m.cil(.52, .52, .16, 24, AZ, 0, 0, 0, PI / 2); for (const q of [-1, 1]) { m.cil(.43, .43, .02, 24, BR, 0, 0, .085 * q, PI / 2); for (let i = 0; i < 12; i++) m.cx(.03, i % 3 ? .06 : .11, .02, i % 3 ? '#8fa3c8' : CO, sin(i * PI / 6) * .35, cos(i * PI / 6) * .35, .1 * q, 0, 0, -i * PI / 6); m.cx(.05, .3, .02, ES(), .0, .13, .11 * q); m.cx(.05, .22, .02, CO, .1, 0, .115 * q, 0, 0, PI / 2); } for (const s of [-1, 1]) { m.esf(.15, OU, .3 * s, .5, 0, 9); m.cx(.09, .22, .09, OU, .28 * s, -.52, 0, 0, 0, .4 * s); } return cheia(m); }
  });
  function ES() { return '#0a2a8a'; }

  // ---------- efeitos na corrida ----------
  HK.criaPoderes = ({ W, M, cena, usa }) => {
    const caes = { mLulu: lulu(), mSalsicha: salsicha() }; for (const k in caes) { caes[k].visible = false; caes[k].scale.setScalar(k === 'mLulu' ? .9 : .94); cena.add(caes[k]); }
    const roupa = HK.criaRoupeiro(caes); let trilha = [], saindo = null, fase = 0, turma = null;
    // Capa azul com o H, presa às costas (escala do próprio mascote)
    const capa = junta(panoCapa(.42, .66)), pano = capa.children[0]; { const m = new Molde(); m.add(new T.TorusGeometry(.2, .022, 6, 22).scale(1, .55, 1), OU, 0, .02, 0, PI / 2); capa.add(cheia(m)); pano.position.set(0, .26, -.115); } capa.visible = false; M.osso.add(capa);
    // Espada na mão direita e o rastro do golpe
    const espada = laminaEspada(.56); espada.position.set(0, -.085, .03); espada.rotation.set(PI, 0, 0); espada.visible = false; M.gestos.junta('PulsoD').add(espada);
    const corte = new T.Group(), matCorte = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false }); { const m = new Molde(), n = 22; for (let i = 0; i < n; i++) { const P = (k, r) => { const a = PI * (.05 + 1.2 * k / n), l = r ? 2.15 : 2.15 - .85 * sin(PI * k / n); return [cos(a) * l, 0, -sin(a) * l]; }; m.tri([P(i, 0), P(i, 1), P(i + 1, 1)], i % 2 ? BR : '#9fe8ff'); m.tri([P(i, 0), P(i + 1, 1), P(i + 1, 0)], '#5fcfff'); } const o = new T.Mesh(m.geo(), matCorte); o.frustumCulled = false; corte.add(o); } corte.position.y = 1.05; corte.visible = false; M.grupo.add(corte);
    // Ondas no chão (pouso de herói, relógio)
    const ondas = [0, 1, 2].map(() => { const o = new T.Mesh(new T.RingGeometry(.86, 1, 44).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: BR, transparent: true, depthWrite: false, side: T.DoubleSide })); o.visible = false; o.frustumCulled = false; cena.add(o); return { o, k: 1, r: 1, d: 1 }; }); let proxOnda = 0;
    const onda = (x, y, cor, r, d) => { const q = ondas[proxOnda++ % 3]; q.o.position.set(x, y + .12, 0); q.o.material.color.set(cor); Object.assign(q, { k: 0, r, d }); };
    // Raios que caem do céu
    const raios = [0, 1, 2, 3].map(() => { const o = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: '#fff27a', transparent: true, side: T.DoubleSide, depthWrite: false, fog: false })); o.visible = false; o.frustumCulled = false; cena.add(o); return { o, v: 0 }; }); let proxRaio = 0;
    function raio(x, z) { const q = raios[proxRaio++ % 4], pos = []; let ax = x + (random() - .5) * 3, y = 11; const n = 7; for (let i = 0; i < n; i++) { const f = (i + 1) / n, bx = i === n - 1 ? x : x + (random() - .5) * 2.4 * (1 - f * .6), by = 11 * (1 - f), w = .2, w2 = i === n - 1 ? .05 : .2; pos.push(ax - w, y, 0, ax + w, y, 0, bx + w2, by, 0, ax - w, y, 0, bx + w2, by, 0, bx - w2, by, 0); ax = bx; y = by; } q.o.geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.o.geometry.attributes.position.needsUpdate = true; q.o.position.z = z; q.v = .24; q.o.visible = true; }
    // Turma: dois mascotes de luz que copiam cada movimento
    const luz = [['#ffd24a', '#5a3c00'], ['#ff8f78', '#5a1608']].map(([c, e]) => [true, false].map(v => new T.MeshLambertMaterial({ vertexColors: v, color: c, emissive: e, transparent: true, opacity: .8 })));
    function chamaTurma() { soltaTurma(); const base = []; M.pivo.traverse(o => base.push(o)); const dados = base.map(o => o.userData); for (const o of base) o.userData = {}; turma = { base, l: [0, 1].map(i => { const c = M.pivo.clone(true), l = []; c.traverse(o => { l.push(o); if (o.isMesh) { o.material = luz[i][o.geometry.attributes.color ? 0 : 1]; o.castShadow = false; } }); const g = junta(c); cena.add(g); return { g, l, x: 0, novo: true }; }) }; base.forEach((o, i) => o.userData = dados[i]); }
    function soltaTurma() { if (turma) for (const c of turma.l) cena.remove(c.g); turma = null; }

    // ---------- o cachorro correndo ao lado ----------
    const TQ = HK.criaTruques({ W, cena }); let pede = '', feste = false, recorde = false, passos = [], virado = PI; const MEIA = new T.Quaternion().setFromAxisAngle(Y, PI); const visto = () => Object.keys(caes).find(k => caes[k].visible);
    // trilha por distância: o cachorro passa em cada ponto exatamente como o mascote passou (salta e desce junto)
    function rastro(S) { const u = trilha[trilha.length - 1]; if (u && (S.dist < u[0] || S.dist > u[0] + 8)) trilha = []; trilha.push([S.dist, S.x, S.y]); while (trilha.length > 3 && trilha[1][0] < S.dist - 3) trilha.shift(); }
    function corre(c, k, S, t, dt, parado, obs, premio) {
      fase += (parado ? 0 : min(30, 12 + S.vel * .55)) * dt;
      const alvo = S.dist - .8; let i = trilha.length - 1; while (i > 0 && trilha[i][0] > alvo) i--; const a = trilha[i], b = trilha[min(i + 1, trilha.length - 1)], f = b[0] > a[0] ? max(0, min(1, (alvo - a[0]) / (b[0] - a[0]))) : 1, x = a[1] + (b[1] - a[1]) * f, y = a[2] + (b[2] - a[2]) * f, dx = b[1] - a[1], lado = S.x > 1.1 ? -.66 : .66;
      c.userData.lado = (c.userData.lado === undefined ? lado : c.userData.lado) + (lado - (c.userData.lado || 0)) * (1 - Math.exp(-dt * 5)); const chega = S.chegou || 0; S.chegou = min(1, chega + dt * 2.2);
      c.position.set(x + c.userData.lado + (1 - S.chegou) * c.userData.lado * 5, y + (1 - S.chegou) * S.chegou * 2.4, .8 + (1 - S.chegou) * 2); c.rotation.y = PI - max(-.6, min(.6, dx * 6)); mexe(c, { anda: fase, ar: y > .35 && S.ar, t });
      if (!parado && y < .1 && random() < dt * 9) W.solta(c.position.x, .08, c.position.z + .4, '#fff2d0', 1, 1.6);
      let livre = 99, perto = 99; for (const o of obs) { if (o.voa || o.ok || o.passou) continue; const d = o.s - S.dist; if (d < -2) continue; if (abs(o.x - c.position.x) < 1.7) livre = min(livre, d); if (abs(o.x - S.x) < .9 && d > 0) perto = min(perto, d); }
      TQ.aplica(c, { tipo: k, t, dt, fino: k === 'mLulu', ar: S.ar || y > .1, livre, perigo: !parado && !S.ar && perto < S.vel * 1.5 && perto > S.vel * .7, quieto: parado || S.chegou < 1 || S.voo > 0 || S.rola > 0, premio, pede: parado ? '' : pede }); pede = '';
    }

    return {
      onda, raio, chamaTurma,
      limpa() { for (const k in caes) caes[k].visible = false; capa.visible = espada.visible = corte.visible = false; for (const q of ondas) q.o.visible = false, q.k = 1; for (const q of raios) q.o.visible = false, q.v = 0; soltaTurma(); trilha = []; passos = []; saindo = null; feste = recorde = false; pede = ''; TQ.limpa(); },
      cava() { pede = 'cava'; }, festeja() { pede = 'festa'; },
      // O companheiro vai embora feliz (nunca se machuca)
      vaiEmbora(tipo, x, y) { if (caes[tipo]) { if (saindo) caes[saindo.tipo].visible = false; const c = caes[tipo]; saindo = { tipo, k: 0, x: c.position.x, y: c.position.y, z: c.position.z, lado: x > 1 ? 1 : x < -1 ? -1 : random() < .5 ? 1 : -1 }; } },
      item(o, t) { const u = o.userData; if (u.cao) mexe(u.cao, { t, sentado: true }); if (u.pano) u.pano.userData.onda(t, 1); },
      // Fora da corrida: o cachorro escolhido fica ao lado do mascote; no armário vem para a frente e gira
      palco(tipo, t, dt, loja, retrato, x = 0) {
        if (TQ.agora() === 'bola') TQ.limpa();
        roupa(usa()); for (const k in caes) { const c = caes[k]; c.visible = k === tipo; if (!c.visible) continue; const pe = TQ.emPe();
          if (loja) { c.position.set(0, 0, .6); c.rotation.y = .25 + t * .55; } else { c.position.set(x + (retrato ? .68 : 1.1), 0, .2); c.rotation.y = -.35; }
          mexe(c, { t, sentado: !loja && !pe, anda: 0 }); TQ.aplica(c, { tipo: k, t, dt, fino: k === 'mLulu', parado: true, quieto: loja, pede }); pede = ''; }
      },
      // um toque nele: brinca e solta corações
      carinho() { const k = visto(); if (!k) return; pede = TQ.carinho(k); const c = caes[k]; for (const q of ['#ff6f91', '#ff9db5', '#ffffff']) W.solta(c.position.x, c.position.y + 1.1, c.position.z + .3, q, 5, 3.5); HK.som.latido(k === 'mLulu'); },
      onde(v) { const k = visto(); return k ? v.copy(caes[k].position).setY(caes[k].position.y + .55) : null; },
      // Viagem: vai junto só de companhia
      acompanha(S, tipo, t, dt, obs) { roupa(usa()); for (const k in caes) caes[k].visible = k === tipo; if (tipo) { rastro(S); corre(caes[tipo], tipo, S, t, dt, S.parado, obs); } },
      // Jet ski: vai sentado na garupa, preso ao movimento do jet
      carona(tipo, jet, t, dt, ver, perigo, festa) {
        roupa(usa()); for (const k in caes) caes[k].visible = k === tipo && ver; if (!tipo) return; const c = caes[tipo]; if (festa && !c.userData.fj) pede = 'festa'; c.userData.fj = festa; if (perigo && !c.userData.pj) pede = 'late'; c.userData.pj = perigo;
        jet.updateMatrixWorld(true); c.position.set(0, .68, 1.02); jet.localToWorld(c.position); c.quaternion.copy(jet.quaternion).multiply(MEIA); mexe(c, { t, sentado: !TQ.emPe() }); TQ.aplica(c, { tipo, t, dt, fino: tipo === 'mLulu', parado: true, quieto: true, pede }); pede = '';
      },
      // Aventura: segue os passos do mascote pelas plataformas
      segue(S, tipo, t, dt) {
        roupa(usa()); for (const k in caes) caes[k].visible = k === tipo; if (!tipo) return; const c = caes[tipo], u = passos[passos.length - 1], salto = u ? Math.hypot(S.x - u[0], S.y - u[1], S.d - u[2]) : 9;
        if (salto > 3) passos = [[S.x + .01, S.y, S.d - 1.15], [S.x, S.y, S.d]]; else if (salto > .06) passos.push([S.x, S.y, S.d]);
        let falta = 1.15, i = passos.length - 1, p = passos[i]; while (i > 0) { const a = passos[i], b = passos[i - 1], l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (l >= falta) { const f = falta / l; p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; break; } falta -= l; p = b; i--; } if (i > 2) passos.splice(0, i - 2);
        const x0 = c.userData.ax === undefined ? p[0] : c.userData.ax, d0 = c.userData.ad === undefined ? p[2] : c.userData.ad, vx = p[0] - x0, vd = p[2] - d0, v = min(12, Math.hypot(vx, vd) / max(dt, .001)); c.userData.ax = p[0]; c.userData.ad = p[2];
        if (v > .4) { const q = Math.atan2(vx, -vd), d = Math.atan2(sin(q - virado), cos(q - virado)); virado += d * (1 - Math.exp(-dt * 12)); } const parado = v < .4, alto = S.escala || p[1] > S.y + .5 || !S.chao; fase += v * 1.9 * dt;
        c.position.set(p[0], p[1], S.d - p[2]); c.rotation.y = virado; mexe(c, { anda: fase, ar: !parado && alto, t, sentado: parado && !TQ.emPe() }); TQ.aplica(c, { tipo, t, dt, fino: tipo === 'mLulu', parado, ar: alto, quieto: !parado || alto, pede: S.acabou && !S.feste ? (S.feste = 1, 'festa') : '' });
      },
      desenha(S, t, dt, fim, F, premio) {
        roupa(usa()); rastro(S); const parado = S.conta || S.acabou;
        if (S.festa > 0 && !feste) pede = 'festa'; feste = S.festa > 0; if (S.passouRec && !recorde) pede = 'festa'; recorde = !!S.passouRec;
        for (const k in caes) {
          const c = caes[k], meu = S.escudo && S.monta === k && !fim, sai = saindo && saindo.tipo === k && !fim; c.visible = !!(meu || sai); if (!c.visible) continue;
          if (sai && !meu) { const q = saindo; if (!q.k) { TQ.limpa(); c.corpo.position.set(0, 0, 0); c.corpo.rotation.set(0, 0, 0); } q.k += dt; c.position.set(q.x + q.lado * q.k * 7, abs(sin(q.k * 7)) * .55, q.z - q.k * 5); c.rotation.y = q.lado > 0 ? PI * .68 : -PI * .68; mexe(c, { anda: t * 26, ar: abs(sin(q.k * 7)) > .5, t }); if (random() < dt * 14) W.solta(c.position.x, c.position.y + 1, c.position.z, '#ff6f91', 1, 2.5); if (q.k > 1.1) { saindo = null; c.visible = false; } continue; }
          corre(c, k, S, t, dt, parado, S.obs, premio);
        }
        // capa
        capa.visible = S.voo > 0 && S.vooTipo === 'capa' && !fim; if (capa.visible) { pano.userData.onda(t * 1.5, 1.25); pano.rotation.x = .16 + .06 * sin(t * 6); if (random() < dt * 45) W.solta(S.x + (random() - .5) * .9, S.y + 1.2 + random() * .4, 1.2, ['#0046dc', '#ffce34', '#ffffff'][floor(random() * 3)], 1, 1.5); }
        // espada
        espada.visible = S.espada > 0 && !fim && !(S.espada < 1.2 && floor(t * 10) % 2); if (espada.visible && random() < dt * 16) W.solta(S.x + .7, S.y + 1.6, 0, '#9fe8ff', 1, 1.5);
        corte.visible = S.golpe > 0 && !fim; if (corte.visible) { const k = 1 - S.golpe / .34; corte.rotation.set(.28, -k * 3.4 + .8, .22); corte.scale.setScalar(.75 + .45 * k); matCorte.opacity = .95 * (1 - k * k); }
        for (const q of ondas) { if (q.k >= 1) { q.o.visible = false; continue; } q.k = min(1, q.k + dt / q.d); q.o.visible = true; const e = 1 - (1 - q.k) * (1 - q.k); q.o.scale.setScalar(.6 + q.r * e); q.o.material.opacity = .85 * (1 - q.k); }
        for (const q of raios) if (q.v > 0) { q.v -= dt; q.o.position.z += S.vel * dt; q.o.material.opacity = min(1, max(0, q.v) * 6); q.o.visible = q.v > 0; }
        // turma
        if (turma && (S.turma <= 0 || fim)) { for (const c of turma.l) W.solta(c.g.position.x, S.y + 1, 0, '#fff6c0', 14, 5); soltaTurma(); }
        if (turma) { const l = [0, 1, 2].filter(f => f !== S.faixa); turma.l.forEach((c, i) => { const x = F[l[i]]; c.x = c.novo ? S.x : c.x + (x - c.x) * (1 - Math.exp(-dt * 10)); c.novo = false; c.g.position.set(c.x, M.grupo.position.y, 0); c.g.rotation.copy(M.grupo.rotation); c.g.visible = !(S.turma < 1.2 && floor(t * 10) % 2); for (let k = 0; k < turma.base.length; k++) { const a = turma.base[k], b = c.l[k]; b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); b.visible = a.visible; } }); }
      }
    };
  };
}
