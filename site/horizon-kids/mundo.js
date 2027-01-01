// Cenário, obstáculos e itens. Tudo é modelado em código, em poucas malhas, para rodar liso no celular.
{
  // Curva o horizonte (só na câmera em perspectiva; a sombra fica reta).
  THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;',
    'if (projectionMatrix[2][3] != 0.0) mvPosition.y -= mvPosition.z * mvPosition.z * 0.0011;\ngl_Position = projectionMatrix * mvPosition;');

  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  const T = THREE, PI = Math.PI;
  let semente = 7; const ale = (a = 1, b) => { semente = (semente * 16807) % 2147483647; const r = semente / 2147483647; return b === undefined ? r * a : a + r * (b - a); };

  // Junta muitas formas coloridas em uma malha só.
  class Molde {
    constructor() { this.p = []; this.c = []; }
    add(g, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
      const h = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m), a = h.attributes.position.array, k = lin(cor);
      for (let i = 0; i < a.length; i++) this.p.push(a[i]);
      for (let i = 0; i < a.length / 3; i++) this.c.push(k.r, k.g, k.b);
      return this;
    }
    cx(w, h, d, cor, x, y, z, ry = 0, rx = 0, rz = 0) { return this.add(new T.BoxGeometry(w, h, d), cor, x, y, z, rx, ry, rz); }
    cil(r1, r2, h, n, cor, x, y, z, rx = 0, ry = 0, rz = 0) { return this.add(new T.CylinderGeometry(r1, r2, h, n), cor, x, y, z, rx, ry, rz); }
    esf(r, cor, x, y, z, n = 8) { return this.add(new T.SphereGeometry(r, n, Math.max(4, n - 2)), cor, x, y, z); }
    tri(pts, cor) { const k = lin(cor); for (const p of pts) { this.p.push(...p); this.c.push(k.r, k.g, k.b); } return this; }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.computeVertexNormals(); return g;
    }
  }
  HK.Molde = Molde;
  const matCor = HK.matCor = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const matLuz = new T.MeshBasicMaterial({ color: '#7fb6d8' });
  const malha = (m, sombra = true) => { const o = new T.Mesh(m.geo(), matCor); o.castShadow = sombra; return o; };

  function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  const FONTE = "'Lilita One','Arial Black',system-ui,sans-serif";

  function guardaSol(m, x, z, r, h, c1, c2) {
    m.cil(.05, .05, h, 5, '#f4efe2', x, h / 2, z);
    for (let i = 0; i < 10; i++) {
      const a = i * PI / 5, b = a + PI / 5, P = (k, y, q) => [x + Math.cos(k) * q, y, z + Math.sin(k) * q];
      m.tri([[x, h + r * .42, z], P(b, h, r), P(a, h, r)], i % 2 ? c1 : c2);
      m.tri([P(a, h, r), P(b, h, r), P((a + b) / 2, h - .2, r)], i % 2 ? c1 : c2);
    }
  }
  function coqueiro(m, x, z, h, incl, chao = 0) {
    let px = x, py = chao; const n = 5;
    for (let i = 0; i < n; i++) { const dx = incl * (i + 1) / n * .5; m.cil(.15 - i * .012, .19 - i * .012, h / n + .06, 6, i % 2 ? '#a9794c' : '#946640', px + dx / 2, py + h / n / 2, z, 0, 0, -dx / (h / n)); px += dx; py += h / n; }
    for (let k = 0; k < 9; k++) {
      const a = k * PI * 2 / 9 + x, L = 2.3 + (k % 3) * .3, V = (r, y, w) => [px + Math.cos(a) * r - Math.sin(a) * w, py + y, z + Math.sin(a) * r + Math.cos(a) * w];
      const c = ['#1f9e4a', '#36b757', '#168a4a'][k % 3], q = [[0, 0, .06], [L * .4, .42, .34], [L * .75, .1, .3], [L, -.75, .02]];
      for (let s = 0; s < 3; s++) for (const w of [-1, 1]) {
        const [r0, y0, w0] = q[s], [r1, y1, w1] = q[s + 1];
        m.tri([V(r0, y0, 0), V(r1, y1, 0), V(r1, y1 - .13, w * w1)], c); m.tri([V(r0, y0, 0), V(r1, y1 - .13, w * w1), V(r0, y0 - .13, w * w0)], c);
      }
    }
    for (let k = 0; k < 4; k++) m.esf(.16, '#7a5a22', px + .2 * Math.cos(k * 1.6), py - .1, z + .2 * Math.sin(k * 1.6), 6);
  }
  function jangada(m, x, y, z, e, ry, vela) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (a, b, d) => [x + (a * c + d * s) * e, y + b * e, z + (d * c - a * s) * e];
    const casco = [[-1.6, .1, -.5], [1.6, .1, -.5], [2.1, .42, 0], [1.6, .1, .5], [-1.6, .1, .5]];
    for (let i = 1; i < 4; i++) m.tri([P(...casco[0]), P(...casco[i]), P(...casco[i + 1])], '#c98a4b');
    for (let i = 0; i < 5; i++) { const a = casco[i], b = casco[(i + 1) % 5]; m.tri([P(...a), P(...b), P(b[0] * .9, -.2, b[2] * .8)], '#2358c9'); m.tri([P(...a), P(b[0] * .9, -.2, b[2] * .8), P(a[0] * .9, -.2, a[2] * .8)], '#2358c9'); }
    m.cil(.05 * e, .06 * e, 4 * e, 5, '#8a5a30', x + .55 * c * e, y + 2 * e, z - .55 * s * e);
    m.tri([P(.55, 4, 0), P(.55, .5, 0), P(-1.9, .7, .15)], vela); m.tri([P(.55, 2.3, .02), P(.55, 1.5, .02), P(-1.0, 1.25, .12)], '#ffce34');
  }

  HK.base = { Molde, malha, tela, ale, matCor, matLuz, COMP: 40 };
  HK.pecas = { coqueiro, jangada, guardaSol };
  const PREDIOS = [['#ffffff', '#5fb0e8'], ['#ffe9c9', '#ef7d57'], ['#dff1f5', '#1f6fd1'], ['#ffd9d0', '#d9566b'], ['#f3f0e6', '#2fa694'], ['#fff3b8', '#f0a020']];
  const COMP = 40; // cada trecho de cenário tem 40 m
  function trecho(v, luzes) {
    const m = new Molde(), L = new Molde();
    const faixa = (x0, x1, y, cor) => { const g = new T.PlaneGeometry(x1 - x0, COMP, 1, 10).rotateX(-PI / 2); m.add(g, cor, (x0 + x1) / 2, y, -COMP / 2); };
    // Lado da cidade (esquerda): canteiro, ciclovia, avenida e prédios
    faixa(-6.6, -4.2, -.02, '#6cc24f'); faixa(-9.2, -6.6, -.05, '#e0664e'); faixa(-17.5, -9.2, -.08, '#5b6472'); faixa(-60, -17.5, -.03, '#d9d2c3');
    m.cx(.3, .16, COMP, '#fbf7ec', -4.2, 0, -COMP / 2); m.cx(.3, .16, COMP, '#fbf7ec', 4.2, 0, -COMP / 2);
    for (let i = 0; i < 10; i++) { m.cx(.16, .02, 1.9, '#ffffff', -13.3, -.06, -i * 4 - 2); if (i % 2) m.cx(.1, .02, 1.6, '#fff', -7.9, -.03, -i * 4 - 2); }
    // Lado do mar (direita): areia, espuma
    faixa(4.2, 10.6, -.04, '#ffe0a0'); faixa(10.6, 12.6, -.05, '#e3bd7c');
    for (let i = 0; i < 20; i++) m.cx(1.1, .05, 2.05, '#ffffff', 12.8 + .5 * Math.sin(i * PI / 5), -.03, -i * 2 - 1);
    for (let k = 0; k < 4; k++) coqueiro(m, -5.4, -(k * 10 + 4 + ale(2)), ale(4.6, 6.2), ale(-.7, .5));
    for (let k = 0; k < 2; k++) coqueiro(m, 5.6 + ale(4.5), -(k * 20 + 6 + ale(9)), ale(4.4, 6), ale(-.4, 1.4));
    for (let k = 0; k < 4; k++) {
      const x = 5.9 + ale(3), z = -(k * 10 + ale(2, 8)), c = [['#0046dc', '#ffffff'], ['#ff6a45', '#fff4d8'], ['#ffce34', '#ffffff'], ['#12a7a0', '#ffffff']][(k + v) % 4];
      guardaSol(m, x, z, 1.35, 2.1, ...c); m.cx(.7, .1, 1.7, c[0], x + 1, .32, z, .2); m.cx(.7, .1, .8, c[0], x + 1.13, .55, z - .95, .2, .8);
    }
    if (v === 0) jangada(m, 8.6, .25, -22, 1.1, .5, '#ffffff');
    if (v === 1) { m.cx(2.6, 2.2, 2.2, '#ffd98a', 8.4, 1.1, -20); m.cx(3, .2, 2.7, '#0046dc', 8.4, 2.35, -20); for (let i = 0; i < 5; i++) m.cx(.55, .05, .9, i % 2 ? '#fff' : '#ff6a45', 6.8, 1.95, -21 + i * .55, 0, 0, .5); m.cx(.1, .9, 1.7, '#6d4a2a', 7.07, 1.3, -20); }
    if (v === 2) { m.cil(.06, .06, 2.6, 5, '#fff', 5.6, 1.3, -14); m.cil(.06, .06, 2.6, 5, '#fff', 10.4, 1.3, -14); m.cx(4.8, .8, .03, '#cfe9f3', 8, 2.1, -14); m.esf(.24, '#ffce34', 7.6, 3.1, -14.4); }
    jangada(m, 24 + v * 8, -.1, -12 - v * 8, 1.5, .6 + v, ['#ffffff', '#ffce34', '#ff7d5c'][v]);
    // Postes
    for (const z of [-10, -30]) { m.cil(.07, .1, 5, 6, '#e8eef5', -4.6, 2.5, z); m.cx(1.2, .1, .16, '#e8eef5', -4.1, 5, z); L.cx(.6, .12, .26, '#fff', -3.7, 4.92, z); }
    // Prédios
    let z = 0, i = 0;
    while (z < COMP - 5) {
      const w = ale(6, 8.4), h = ale(8, 22), d = 8, [a, b] = PREDIOS[(v * 3 + i * 2 + (i > 1 ? 1 : 0)) % 6], cz = -(z + w / 2);
      m.cx(d, h, w - .7, a, -18.6 - d / 2, h / 2, cz); m.cx(d + .5, .4, w - .3, b, -18.6 - d / 2, h, cz); m.cx(2, 1.6, 2.4, b, -21.5, h + .8, cz); m.cx(.3, 2.4, w - .8, b, -18.5, 1.2, cz);
      for (let y = 3.6; y < h - 1; y += 2.1) { m.cx(.7, .16, w - 1.5, b, -18.3, y - .75, cz); for (let k = -1; k <= 1; k++) L.cx(.08, 1.05, w * .19, '#fff', -18.56, y, cz + k * w * .27); }
      z += w; i++;
    }
    // Carros
    const cc = ['#ff5a3c', '#ffce34', '#ffffff'][v], zc = -14 - v * 7;
    m.cx(1.8, .6, 4, cc, -11.2, .55, zc); m.cx(1.6, .55, 2.1, '#bfe2f2', -11.2, 1.1, zc + .2); m.cx(1.62, .1, 1.9, cc, -11.2, 1.42, zc + .2);
    for (const a of [-.85, .85]) for (const b of [-1.2, 1.2]) m.cil(.34, .34, .25, 10, '#222831', -11.2 + a, .3, zc + b, 0, 0, PI / 2);
    const g = new T.Group(), corpo = malha(m, false); corpo.receiveShadow = true;
    const lz = new T.Mesh(L.geo(), matLuz);
    g.add(corpo, lz); return g;
  }

  function calcadao() {
    // Pedra portuguesa com ondas, como nos calçadões de orla.
    const t = tela(512, 512, (c, w, h) => {
      c.fillStyle = '#f6ead2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(150,110,60,${.03 + ale(.05)})`; c.fillRect(ale(w), ale(h), 9, 7); }
      const onda = (x, l, cor) => { c.fillStyle = cor; c.beginPath(); for (let y = 0; y <= h; y += 8) c.lineTo(x + 13 * Math.sin(y / h * PI * 4), y); for (let y = h; y >= 0; y -= 8) c.lineTo(x + l + 13 * Math.sin(y / h * PI * 4), y); c.fill(); };
      onda(18, 26, '#2a6fe0'); onda(468, 26, '#2a6fe0'); onda(158, 20, '#dcc9a4'); onda(334, 20, '#dcc9a4');
    });
    t.wrapT = T.RepeatWrapping; t.repeat.set(1, COMP / 8);
    return new T.MeshLambertMaterial({ map: t });
  }

  HK.criaMundo = function (cena) {
    const mundo = new T.Group(); cena.add(mundo);
    const amb = new T.HemisphereLight('#ffffff', '#e8cfa0', .8), sol = new T.DirectionalLight('#ffffff', .9);
    sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0012; sol.shadow.normalBias = .03;
    Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 22, bottom: -14, near: 1, far: 70 });
    cena.add(amb, sol, sol.target); sol.target.position.set(0, 0, -7);
    cena.fog = new T.Fog('#c9f1ff', 45, 150);

    const ceu = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: false,
      uniforms: { topo: { value: new T.Color() }, hor: { value: new T.Color() }, sol: { value: new T.Color() }, dir: { value: new T.Vector3(0, 1, 0) }, noite: { value: 0 } },
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 topo,hor,sol,dir;uniform float noite;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
        void main(){vec3 n=normalize(d);float y=n.y+.09;vec3 c=mix(hor,topo,smoothstep(0.,.62,y));
        float s=dot(n,normalize(dir));c+=sol*(.16*pow(max(s,0.),12.)*(1.-noite*.6));c=mix(c,mix(sol,vec3(1.),.6),smoothstep(.9945,.9955,s));
        vec2 u=vec2(atan(n.x,n.z)*42.,n.y*64.);vec2 g=floor(u);float r=h(g);c+=noite*step(.955,r)*smoothstep(.16,.02,length(fract(u)-.5))*smoothstep(.02,.3,n.y);
        gl_FragColor=vec4(c,1.);}`
    })); ceu.renderOrder = -10; ceu.frustumCulled = false; cena.add(ceu);

    const matMar = new T.MeshLambertMaterial({ map: tela(256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = ale(w - 60), y = ale(8, h - 8), l = ale(20, 58); c.strokeStyle = i % 3 ? 'rgba(0,60,120,.10)' : 'rgba(0,30,90,.16)'; c.lineWidth = ale(2, 5); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 7, x + l, y); c.stroke(); } }) });
    matMar.map.wrapS = matMar.map.wrapT = T.RepeatWrapping; matMar.map.repeat.set(9, 4);
    const gPiso = new T.PlaneGeometry(8.4, COMP, 1, 10).rotateX(-PI / 2), gMar = new T.PlaneGeometry(110, COMP, 4, 10).rotateX(-PI / 2);
    const gLagoa = new T.PlaneGeometry(140, COMP, 6, 10).rotateX(-PI / 2), feitos = {}, trechos = Array.from({ length: 6 }, () => { const g = new T.Group(); g.userData.cenas = {}; mundo.add(g); return g; });
    function pisoDe(nome) { if (nome === 'orla') return calcadao(); const [cor, pinta] = HK.CENAS[nome].piso, t = tela(512, 512, (c, w, h) => { c.fillStyle = cor; c.fillRect(0, 0, w, h); pinta(c, w, h); }); t.wrapT = T.RepeatWrapping; t.repeat.set(1, COMP / 8); return new T.MeshLambertMaterial({ map: t }); }
    function prepara(nome) { if (!feitos[nome]) feitos[nome] = { piso: pisoDe(nome), v: [0, 1, 2].map(v => nome === 'orla' ? trecho(v) : HK.CENAS[nome].faz(v)) }; return feitos[nome]; }
    function cenaNo(slot, nome) { // troca o cenário de um trecho, criando a cópia só na primeira vez
      const g = trechos[slot], c = g.userData.cenas;
      if (!c[nome]) { const f = prepara(nome), n = c[nome] = f.v[slot % 3].clone(), p = new T.Mesh(gPiso, f.piso); p.position.set(0, 0, -COMP / 2); p.receiveShadow = true; n.add(p); const ag = nome === 'orla' ? 'direita' : HK.CENAS[nome].agua; if (ag) { const a = new T.Mesh(ag === 'ambos' ? gLagoa : gMar, matMar); a.position.set(ag === 'ambos' ? 0 : 67.4, ag === 'ambos' ? HK.CENAS[nome].nivel : -.09, -COMP / 2); n.add(a); } g.add(n); }
      for (const k in c) c[k].visible = k === nome;
    }
    const matMarFase = matMar.clone(); matMarFase.map = matMar.map.clone(); matMarFase.map.needsUpdate = true; matMarFase.map.repeat.set(26, 26);
    // Nuvens
    const nuv = new Molde(); for (let k = 0; k < 9; k++) { const x = -110 + k * 27 + ale(12), y = 38 + ale(26), z = -150 - ale(20); for (let j = 0; j < 4; j++) nuv.esf(ale(3.4, 6), '#ffffff', x + j * 5, y + ale(2.5), z, 8); }
    const matNuv = new T.MeshBasicMaterial({ color: '#fff', fog: false }), nuvens = new T.Mesh(nuv.geo(), matNuv); cena.add(nuvens);

    // ---------- modelos de obstáculos e itens ----------
    let faixaTex; const fazFaixa = () => faixaTex = faixaTex || tela(1024, 128, (c, w, h) => { c.fillStyle = '#0046dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffce34'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); c.fillStyle = '#fff'; c.font = `92px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HORIZONTAL', w / 2, h / 2 + 5, 700); for (const x of [90, w - 90]) { c.fillStyle = '#ffce34'; c.beginPath(); c.arc(x, h / 2, 34, 0, 7); c.fill(); c.fillStyle = '#0046dc'; c.font = `50px ${FONTE}`; c.fillText('H', x, h / 2 + 3); } });
    const faz = {
      caixa() { // caixote de cocos: pular
        const m = new Molde(); m.cx(1.7, .6, 1.1, '#b9713a', 0, .32, 0); for (const y of [.14, .36, .57]) m.cx(1.78, .13, 1.18, '#f0a553', 0, y, 0); for (const a of [-.86, .86]) m.cx(.14, .68, 1.2, '#8f5226', a, .34, 0);
        for (const [x, z] of [[-.5, .2], [0, -.2], [.5, .2], [-.2, .28], [.32, -.22]]) m.esf(.25, '#43b649', x, .72, z, 8); return malha(m);
      },
      carrinho() { // carrinho de picolé: desviar
        const m = new Molde(); m.cx(1.5, .85, 1.1, '#ffffff', 0, .85, 0); m.cx(1.54, .28, 1.14, '#ff5a3c', 0, .62, 0); m.cx(1.6, .1, 1.2, '#ffce34', 0, 1.32, 0); m.cx(.5, .12, .4, '#dfe8ee', -.3, 1.42, 0);
        for (const a of [-.6, .6]) m.cil(.36, .36, .12, 12, '#273043', a, .36, .5, PI / 2); for (const a of [-.6, .6]) m.cil(.15, .15, .14, 8, '#ffce34', a, .36, .5, PI / 2);
        guardaSol(m, .35, 0, 1.15, 2.4, '#ff5a3c', '#ffffff');
        for (const [x, c] of [[-.45, '#ff7db0'], [0, '#43c6e8'], [.45, '#ffce34']]) { m.cx(.2, .32, .05, c, x, .98, .58); m.cx(.05, .14, .04, '#c79a63', x, .76, .58); } return malha(m);
      },
      barra() { // faixa da Horizontal: deslizar por baixo
        const m = new Molde(); for (const x of [-3.9, 3.9]) { m.cil(.11, .13, 2.3, 8, '#ffffff', x, 1.15, 0); m.esf(.2, '#ffce34', x, 2.4, 0); m.cil(.4, .45, .18, 10, '#0a2a8a', x, .09, 0); }
        const g = new T.Group(); g.add(malha(m)); const f = new T.Mesh(new T.BoxGeometry(7.7, .98, .1), new T.MeshLambertMaterial({ map: fazFaixa() })); f.position.y = 1.62; f.castShadow = true; g.add(f); return g;
      },
      siri() { // siri que atravessa a pista: pular
        const m = new Molde(), c = '#ff4b2e'; const e = new T.SphereGeometry(.45, 10, 8); e.scale(1.25, .62, .85); m.add(e, c, 0, .42, 0);
        for (const s of [-1, 1]) { m.cil(.04, .04, .3, 5, c, .17 * s, .78, .15); m.esf(.11, '#fff', .17 * s, .95, .15, 7); m.esf(.055, '#111', .17 * s, .96, .25, 6); m.cil(.07, .09, .4, 5, c, .62 * s, .55, .2, 0, 0, -.8 * s); m.esf(.2, c, .82 * s, .75, .22, 7); m.cx(.09, .26, .12, c, .9 * s, .95, .22, 0, 0, .3 * s); m.cx(.09, .22, .12, c, .72 * s, .95, .22, 0, 0, -.3 * s); for (let k = 0; k < 3; k++) m.cil(.03, .05, .42, 4, '#d6361c', .6 * s, .2, -.25 + k * .2, 0, 0, .9 * s); } return malha(m);
      },
      caixa_surpresa() { const m = new Molde(); m.cx(.8, .62, .8, '#0046dc', 0, 0, 0); m.cx(.9, .2, .9, '#1f63f5', 0, .36, 0); for (const r of [0, PI / 2]) { m.cx(.18, .66, .82, '#ffce34', 0, .01, 0, r); m.cx(.18, .22, .92, '#ffce34', 0, .365, 0, r); } for (const s of [-1, 1]) m.add(new T.TorusGeometry(.14, .05, 6, 10), '#ffce34', .15 * s, .56, 0, 0, 0, 0); return malha(m); },
      bomba() { const m = new Molde(); m.esf(.3, '#3fae46', 0, 0, 0, 10); m.add(new T.CylinderGeometry(.305, .305, .07, 14), '#ffce34', 0, 0, 0); m.cil(.05, .07, .12, 7, '#6d4a2a', 0, .32, 0); m.cil(.02, .02, .16, 5, '#f4efe2', .04, .43, 0, 0, 0, -.5); m.esf(.055, '#ff5a3c', .09, .5, 0, 6); return malha(m); },
      ima() { const m = new Molde(); m.add(new T.TorusGeometry(.34, .14, 8, 14, PI), '#ff3b30', 0, .05, 0); for (const s of [-1, 1]) { m.cil(.14, .14, .3, 10, '#ff3b30', .34 * s, -.1, 0); m.cil(.145, .145, .18, 10, '#eef3f7', .34 * s, -.32, 0); } return malha(m); },
      coco() { const m = new Molde(); m.esf(.42, '#3fb54a', 0, 0, 0, 10); m.cil(.24, .28, .14, 10, '#fff8e4', 0, .37, 0); m.cil(.035, .035, .6, 6, '#ff5a3c', .1, .62, 0, 0, 0, -.3); m.cx(.3, .1, .3, '#ffce34', -.12, .47, 0, .4); return malha(m); },
      camisa() { const m = new Molde(); m.cx(.62, .78, .2, '#0046dc', 0, -.04, 0); for (const s of [-1, 1]) m.cx(.34, .27, .19, '#0046dc', .43 * s, .22, 0, 0, 0, -.55 * s); m.cx(.24, .07, .22, '#ffce34', 0, .35, 0); for (const q of [-1, 1]) { for (const s of [-1, 1]) m.cx(.07, .32, .03, '#ffffff', .1 * s, .02, .11 * q); m.cx(.2, .07, .03, '#ffffff', 0, .02, .11 * q); } return malha(m); }
    };
    Object.assign(faz, HK.MODELOS);
    faz.chegada = () => { const g = faz.portal(), m = new Molde(); for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) m.cx(.7, .02, .7, (i + k) % 2 ? '#ffffff' : '#0a2a8a', -3.85 + i * .7, .02, .7 - k * .7); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.esf(.3, ['#ff5a3c', '#ffce34', '#0046dc', '#ffffff', '#43b649'][i], s * (4.7 + .3 * Math.cos(i * 1.3)), 4.4 + i * .42, .5, 8); g.add(malha(m, false)); vestePortal(g, 'Chegada'); return g; };
    const brilha = map => new T.MeshLambertMaterial({ map, emissive: '#666', emissiveMap: map }); const matLetra = {}, gLetra = new T.BoxGeometry(.85, .85, .85);
    faz.letra = () => { const o = new T.Mesh(gLetra, matCor); o.castShadow = true; return o; };
    const vesteLetra = (o, l) => { o.material = matLetra[l] = matLetra[l] || brilha(tela(128, 128, (c) => { c.fillStyle = '#ffce34'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#0046dc'; c.fillRect(10, 10, 108, 108); c.fillStyle = '#fff'; c.font = `92px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l, 64, 70); })); };
    faz.portal = () => {
      const m = new Molde(); for (const s of [-1, 1]) { m.cx(.7, 5.4, .7, '#0046dc', 4.7 * s, 2.7, 0); m.cx(.9, .5, .9, '#ffce34', 4.7 * s, .25, 0); m.cx(.76, .3, .76, '#ffffff', 4.7 * s, 3.6, 0); }
      m.cx(10.6, .24, .8, '#ffce34', 0, 6.75, 0); const g = new T.Group(); g.add(malha(m));
      const f = new T.Mesh(new T.BoxGeometry(10.1, 1.5, .6), new T.MeshLambertMaterial()); f.position.y = 5.9; g.add(f); g.userData.placa = f; return g;
    };
    const placas = {};
    const vestePortal = (o, nome) => { o.userData.placa.material = placas[nome] = placas[nome] || brilha(tela(1024, 152, (c, w, h) => { c.fillStyle = '#0046dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `108px ${FONTE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nome.toUpperCase(), w / 2, h / 2 + 6, 960); })); };

    const livres = {};
    const pega = tipo => { const o = (livres[tipo] = livres[tipo] || []).pop() || faz[tipo](); o.visible = true; o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.userData.tipo = tipo; mundo.add(o); return o; };
    const larga = o => { mundo.remove(o); livres[o.userData.tipo].push(o); };

    // Moedas: uma única malha com muitas cópias
    const mm = new Molde(); mm.cil(.38, .38, .1, 20, '#f59a00', 0, 0, 0, PI / 2); mm.cil(.31, .31, .13, 20, '#ffdf3d', 0, 0, 0, PI / 2);
    for (const q of [-1, 1]) { for (const s of [-1, 1]) mm.cx(.075, .34, .03, '#c26a00', .1 * s, 0, .07 * q); mm.cx(.2, .075, .03, '#c26a00', 0, 0, .07 * q); }
    const moedas = new T.InstancedMesh(mm.geo(), new T.MeshLambertMaterial({ vertexColors: true, emissive: '#5a3500' }), 160); moedas.frustumCulled = false; moedas.castShadow = true; mundo.add(moedas);

    // Partículas
    const N = 90, part = new T.InstancedMesh(new T.OctahedronGeometry(.1), new T.MeshBasicMaterial(), N), P = []; part.frustumCulled = false; cena.add(part);
    for (let i = 0; i < N; i++) { P.push({ v: 0 }); part.setColorAt(i, lin('#ffce34')); }
    let ip = 0; const mat4 = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0);
    const solta = (x, y, z, cor, n, f = 4) => { for (let i = 0; i < n; i++) { const p = P[ip], a = Math.random() * 6.3; p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * f * Math.random(); p.vz = Math.sin(a) * f * Math.random(); p.vy = f * (.4 + Math.random()); p.v = 1; part.setColorAt(ip, lin(cor)); ip = (ip + 1) % N; } part.instanceColor.needsUpdate = true; };

    // ---------- clima de cada bairro ----------
    const corA = new T.Color(), corB = new T.Color();
    const mix = (k, a, b, f, alvo) => alvo.copy(corA.copy(lin(a[k]))).lerp(corB.copy(lin(b[k])), f);
    const mixS = (k, a, b, f, alvo) => alvo.set(a[k]).lerp(corB.set(b[k]), f);
    const luzDia = lin('#6fb4dc'), luzNoite = lin('#ffd873'), dir = new T.Vector3();
    // fixo = praia com um clima só
    let passagem = 60;
    function clima(dist, B = HK.CFG.cenarios[0].ceus, fixo = -1, larga = 60) { passagem = larga;
      const d = fixo < 0 ? dist % B[B.length - 1].ate : B[fixo].ate - 99; let i = fixo < 0 ? B.findIndex(b => d < b.ate) : fixo; const a = B[i], n = B[(i + 1) % B.length];
      const f = Math.max(0, Math.min(1, (d - (a.ate - passagem)) / passagem)), u = ceu.material.uniforms, l = k => a[k] + (n[k] - a[k]) * f;
      mixS('topo', a, n, f, u.topo.value); mixS('hor', a, n, f, u.hor.value); mixS('sol', a, n, f, u.sol.value); u.noite.value = l('noite');
      mix('hor', a, n, f, cena.fog.color); mix('mar', a, n, f, matMar.color); mix('sol', a, n, f, sol.color);
      sol.intensity = l('solF'); amb.intensity = l('amb'); amb.color.set('#ffffff').lerp(corB.set('#7f9cff'), l('noite') * .55); amb.groundColor.set('#e8cfa0').lerp(corB.set('#3a4a90'), l('noite') * .7);
      dir.set(...a.dir).lerp(corVet.set(...n.dir), f).normalize(); u.dir.value.copy(dir); sol.position.copy(dir).multiplyScalar(32).add(sol.target.position);
      matLuz.color.copy(luzDia).lerp(luzNoite, Math.min(1, l('noite') * 1.4)); matNuv.color.set('#ffffff').lerp(corB.set('#2a4a96'), l('noite') * .95).lerp(u.sol.value, .18).convertSRGBToLinear();
      return i;
    }
    const corVet = new T.Vector3();
    clima(0);
    return {
      mundo, sol, amb, ceu, nuvens, moedas, faz, matMarFase, pega, larga, vesteLetra, vestePortal, solta, clima,
      fundo(t, dt) { matMarFase.color.copy(matMar.color); matMarFase.map.offset.set(t * .01, t * .016); this.atualiza(0, t, dt); },
      prepara,
      atualiza(dist, t, dt, praia = 0) {
        mundo.position.z = dist; const i0 = Math.floor(dist / COMP) - 1;
        for (let i = i0; i < i0 + 6; i++) { const k = ((i % 6) + 6) % 6; trechos[k].position.z = -i * COMP; if (mundo.visible) cenaNo(k, HK.CFG.cenarios[typeof praia === 'function' ? praia(i * COMP + 1) : praia].cena); }
        matMar.map.offset.set(-t * .012, t * .02); nuvens.position.x = 14 * Math.sin(t * .02);
        for (let i = 0; i < N; i++) { const p = P[i]; if (p.v > 0) { p.v -= dt * 1.7; p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = Math.max(0, p.v) * 1.3; mat4.makeScale(s, s, s); mat4.setPosition(p.x, p.y, p.z); part.setMatrixAt(i, mat4); } else part.setMatrixAt(i, zero); }
        part.instanceMatrix.needsUpdate = true;
      }
    };
  };
}
