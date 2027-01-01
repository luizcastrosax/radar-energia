// Regras do jogo, controles, câmera e telas.
{
  const C = HK.CFG, $ = id => document.getElementById(id), { min, max, abs, sin, exp, PI, random, floor } = Math;
  let calmo = matchMedia('(prefers-reduced-motion:reduce)').matches; const toque = matchMedia('(pointer:coarse)').matches;

  // ---------- progresso salvo neste aparelho ----------
  const CHAVE = 'horizonkids.v1', salvo = { recorde: 0, moedas: 0, metros: 0, itens: ['classico'], usa: { tenis: 'classico' }, som: true, palavras: 0, nome: '', id: '', fases: {}, etapas: {}, viagem: null, conta: null }, NOVO = JSON.stringify(salvo);
  try { Object.assign(salvo, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) { }
  if (salvo.tenis) { salvo.itens = [...new Set([...salvo.itens, ...salvo.tenis])]; salvo.usa.tenis = salvo.calcado; delete salvo.tenis; delete salvo.calcado; } // quem já jogava não perde nada
  if (!salvo.metros) salvo.metros = salvo.recorde;
  if (!salvo.id) salvo.id = 'j' + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  if (salvo.calma !== undefined) calmo = salvo.calma; HK.vibra = ms => { if (salvo.vibra !== false && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } };
  const grava = () => { try { localStorage.setItem(CHAVE, JSON.stringify(salvo)); } catch (e) { } };
  const salva = () => { if (LG) LG.confere(); if (CT) CT.suja(); grava(); };
  let CT;

  // ---------- 3D ----------
  const cv = $('cena'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .1, 400), W = HK.criaMundo(cena);
  let M, A, AV, MR, JT, KT, XT, LG, vitrine = 'tenis', dpr = min(devicePixelRatio || 1, 2), larg = 1, alt = 1;
  function ajusta() { larg = innerWidth; alt = innerHeight; R.setPixelRatio(dpr); R.setSize(larg, alt, false); cam.aspect = larg / alt; cam.updateProjectionMatrix(); }
  addEventListener('resize', ajusta); ajusta();

  // ---------- estado ----------
  const CASA = C.cenarios.findIndex(c => c.nome === 'Pajuçara'), E = { modo: 'inicio', t: 0, etapa: CASA };
  let obs = [], itens = [], moedas = [], portais = [];
  function zera() {
    for (const l of [obs, itens, portais]) for (const o of l) W.larga(o.o);
    if (E.chefe) W.larga(E.chefe.o); if (E.tiro) W.larga(E.tiro.o);
    obs = []; itens = []; moedas = []; portais = [];
    Object.assign(E, { dist: 0, tempo: 0, faixa: 1, x: 0, y: 0, vy: 0, saltos: 0, desliza: 0, giro: 0, vidas: C.vidas, inv: 0, fator: 1, cai: 0, fase: 0, letras: 0, seq: 0, seqT: 0, ganhas: 0, ima: 0, coco: 0, escudo: false, treme: 0,
      proxLinha: 26, caminho: 1, linha: 0, proxLetra: 40, proxPoder: 95, bombas: 1, proxCaixa: random() < .65 ? 250 + random() * 600 : 1e9, novos: [], maxima: false, retorno: 0, rec: null, chefe: null, venceuChefe: false, tiro: null, voo: 0, proxPipa: random() < .55 ? 300 + random() * 350 : 1e9, proxEspecial: 3, viu: {}, dicas: [], marcos: [], rivais: [], chegou: 0, bateu: 0, banco: 0, andou: 0, volta: 0,  aulas: salvo.recorde ? [] : ['lado', 'cima', 'baixo'], novoRecorde: false, vel: C.velInicial, completas: 0 });
    pintaLetras(); hud();
  }

  // ---------- geração da pista: sempre existe um caminho possível ----------
  const sorteia = l => l[floor(random() * l.length)];
  const velEm = d => { const q = C.velEtapa; const comp = C.cenarios[E.etapa].comp, z = C.disparada, topo = q.topo + q.porEtapa * E.etapa, base = q.base + q.basePorEtapa * E.etapa, extra = E.chefe ? 0 : (z.vel + z.porEtapa * E.etapa - topo) * max(0, min(1, (d / comp - z.de) / (z.ate - z.de))); return min(C.velMax, base + (topo - base) * min(1, d / (comp * q.ate)) + extra + q.porVolta * (E.volta || 0)); };
  const naDisparada = d => !E.chefe && !E.venceuChefe && d > C.cenarios[E.etapa].comp * C.disparada.de;
  function poe(tipo, s, x, extra) { const o = W.pega(tipo); o.position.set(x, 0, -s); const r = Object.assign({ o, tipo, s, x }, extra); obs.push(r); return r; }
  function moeda(s, x, y) { if (moedas.length < 155) moedas.push({ s, x, y }); }
  function linha(s) {
    const F = C.faixas, n = E.linha++, K = C.cenarios[E.etapa], [A1, B1] = C.tipos[K.cena], alto = k => poe(A1, s, F[k], { cl: 'alto' }), baixo = k => poe(B1, s, F[k], { cl: 'baixo' });
    let p = max(0, min(2, E.caminho + sorteia([-1, 0, 1, 1, -1]))), acao = 'corre', tipo, extra = 0;
    const dif = min(1, .15 + E.etapa * .06 + (E.volta || 0) * .3), v = velEm(s), outros = () => [0, 1, 2].filter(k => k !== p);
    if (E.aulas.length && n < 3) tipo = ['meio', 'muro', 'barra'][n];
    else if (--E.proxEspecial <= 0) { tipo = sorteia(s > K.comp / 2 && random() < .45 ? C.extras[K.cena] : K.especial); E.proxEspecial = 2 + floor(random() * 3); }
    else { const r = random(); tipo = r < .30 - .16 * dif ? 'solo' : r < .60 ? 'dupla' : r < .76 ? 'barra' : r < .88 ? 'muro' : 'meio'; }
    const vem = (t, k, cl) => poe(t, s, F[k], { cl, s0: s, gira: 1 });
    if (tipo === 'solo') sorteia([alto, baixo])(sorteia(outros()));
    else if (tipo === 'meio') { p = sorteia([0, 2]); alto(1); }
    else if (tipo === 'dupla') for (const k of outros()) sorteia([baixo, alto, alto])(k);
    else if (tipo === 'muro') { for (let k = 0; k < 3; k++) (k === p || random() < .5 || n < 3 ? baixo : alto)(k); acao = 'pula'; }
    else if (tipo === 'barra') { poe('barra', s, 0, { barra: true }); acao = 'desliza'; }
    else if (tipo === 'siri') { poe('siri', s, 0, { cl: 'siri', fase: random() * 6 }); acao = 'pula'; }
    else if (tipo === 'onda') { poe('onda', s, 0, { cl: 'baixo', larga: true, s0: s, gira: 1 }); acao = 'pula'; }
    else if (tipo === 'rolante') for (const k of random() < .5 + dif * .5 ? outros() : [sorteia(outros())]) vem('rolante', k, 'baixo');
    else if (tipo === 'bike' || tipo === 'bugue') { const l = outros(); vem(tipo, l[0], 'alto'); if (random() < .3 + dif * .5) sorteia([baixo, k => vem(tipo, k, 'alto')])(l[1]); }
    else if (tipo === 'buraco') { const todos = random() < .45; for (let k = 0; k < 3; k++) if (todos || k !== p) poe('buraco', s, F[k], { cl: 'buraco', fixo: true }); if (todos) acao = 'pula'; }
    else if (tipo === 'rocha') for (const k of outros()) poe('rocha', s, F[k], { cl: 'alto', cai: true });
    else if (tipo === 'fogos') { extra = max(14, v * 1.05); for (let q = 0; q < 2; q++) for (let k = 0; k < 3; k++) poe('fogueira', s + q * extra, F[k], { cl: 'baixo' }); acao = 'pula'; }
    if (C.dicas[tipo] && !E.viu[tipo]) { E.viu[tipo] = 1; E.dicas.push({ s: s - v * 2.4, t: C.dicas[tipo] }); }
    E.caminho = p;
    const x = F[p], arco = s => { const h = v * .33; for (let i = -2; i <= 2; i++) moeda(s + i * h / 2, x, .75 + 1.45 * (1 - (i / 2) ** 2 * .8)); };
    if (acao === 'pula') { arco(s); if (extra) arco(s + extra); }
    else if (acao === 'desliza') for (let i = -2; i <= 2; i++) moeda(s + i * 1.5, x, .5);
    else if (random() < .8) for (let i = -2; i <= 3; i++) moeda(s + i * 1.5, x, .75);
    s += extra;
    const vao = max(12, v * (1.28 - .22 * dif - (naDisparada(s) ? C.disparada.aperto[0] + (C.disparada.aperto[1] - C.disparada.aperto[0]) * E.etapa / 13 : 0)) + 3), meio = s + vao / 2;
    if (meio > E.proxLetra) { item('letra', meio, F[p]); E.proxLetra = meio + C.letraCada[0] + random() * C.letraCada[1]; }
    else if (meio > E.proxCaixa) { item('caixa_surpresa', meio, F[p]); E.proxCaixa = 1e9; }
    else if (meio > E.proxPipa && s < K.comp * .7) { item('pipa', meio, F[p]); E.proxPipa = 1e9; }
    else if (meio > E.proxPoder) { item(sorteia(['ima', 'coco', 'camisa', 'bomba', 'bomba']), meio, F[p]); E.proxPoder = meio + 150 + random() * 90; }
    E.proxLinha = s + vao;
  }
  function item(tipo, s, x) { const o = W.pega(tipo); if (tipo === 'letra') W.vesteLetra(o, C.palavra[E.letras % C.palavra.length]); else o.scale.setScalar(1.25); itens.push({ o, tipo, s, x }); }
  function gera() {
    const K = C.cenarios[E.etapa];
    while (E.marcos.length && E.marcos[0].s < E.dist + 135) { const q = E.marcos.shift(), o = W.pega(q.tipo); if (q.tipo === 'portal') W.vestePortal(o, K.nome); o.position.set(0, 0, -q.s); portais.push({ o, ...q }); }
    while (E.proxLinha < E.dist + 125 && E.proxLinha < K.comp - 20) { const b = [1, 2].map(k => K.comp * k / 3).find(b => abs(E.proxLinha - b) < 7); if (b) E.proxLinha = b + 8; linha(E.proxLinha); }
  }

  // ---------- comandos ----------
  const cmd = {
    lado(d) { if (E.modo !== 'jogo' || E.cai > .55) return; const n = max(0, min(2, E.faixa + d)); if (n !== E.faixa) { E.faixa = n; HK.som.lado(); } if (E.aula === 'lado') fimAula(); },
    cima() {
      if (E.modo !== 'jogo' || E.cai > .55 || E.saltos > 1 || E.voo > 0) return;
      E.saltos++; E.desliza = 0; E.vy = E.saltos > 1 ? C.puloDuplo : C.pulo; if (E.saltos > 1) E.giro = 1; HK.som.pulo(E.saltos > 1); W.solta(E.x, .1 + E.y, 0, '#fff2d0', 5, 2); if (E.aula === 'cima') fimAula();
    },
    baixo() { if (E.modo !== 'jogo' || E.cai > .55 || E.voo > 0) return; if (E.y > 0) E.vy = -18; E.desliza = C.tempoDeslize; HK.som.desliza(); if (E.aula === 'baixo') fimAula(); }
  };
  function soltaBomba() {
    if (E.modo !== 'jogo' || !E.bombas) return; E.bombas--; if (E.chefe && !E.chefe.voa) acertaChefe(); E.treme = .3; HK.som.bate();
    for (const o of obs) if (!o.voa && !o.passou && !o.fixo && o.s - E.dist < 34) { arremessa(o); o.voa.vz *= .4; E.ganhas += 2; }
    for (const c of ['#ffce34', '#ff5a3c', '#ffffff', '#43b649']) W.solta(E.x, 1, -5, c, 14, 10);
  }
  $('j-bomba').onpointerdown = e => { e.preventDefault(); soltaBomba(); };
  const TECLA = { KeyB: soltaBomba, KeyK: soltaBomba, ArrowLeft: () => cmd.lado(-1), KeyA: () => cmd.lado(-1), ArrowRight: () => cmd.lado(1), KeyD: () => cmd.lado(1), ArrowUp: cmd.cima, KeyW: cmd.cima, Space: cmd.cima, ArrowDown: cmd.baixo, KeyS: cmd.baixo, ShiftLeft: cmd.baixo };
  const TECLA_J = { ArrowLeft: () => JT.cmd.lado(-1), KeyA: () => JT.cmd.lado(-1), ArrowRight: () => JT.cmd.lado(1), KeyD: () => JT.cmd.lado(1), ArrowUp: () => JT.cmd.cima(), KeyW: () => JT.cmd.cima(), ArrowDown: () => JT.cmd.baixo(), KeyS: () => JT.cmd.baixo(), Space: () => JT.cmd.atira(), KeyX: () => JT.cmd.atira(), KeyB: () => JT.cmd.atira(), KeyE: () => JT.cmd.poder(), Enter: () => JT.cmd.poder(), ShiftLeft: () => JT.cmd.poder() };
  const TECLA_M = { ArrowLeft: () => MR.cmd.lado(-1), KeyA: () => MR.cmd.lado(-1), ArrowRight: () => MR.cmd.lado(1), KeyD: () => MR.cmd.lado(1), ArrowUp: () => MR.cmd.cima(), KeyW: () => MR.cmd.cima(), Space: () => MR.cmd.cima(), ArrowDown: () => MR.cmd.baixo(), KeyS: () => MR.cmd.baixo() };
  const viraK = new Set(), teclaK = (e, on) => { const c = e.code; if (/^(ArrowLeft|KeyA|ArrowRight|KeyD)$/.test(c)) { on ? viraK.add(c) : viraK.delete(c); KT.cmd.lado((viraK.has('ArrowRight') || viraK.has('KeyD') ? 1 : 0) - (viraK.has('ArrowLeft') || viraK.has('KeyA') ? 1 : 0)); return true; } if (/^(Space|ShiftLeft|ShiftRight|ArrowDown|KeyS)$/.test(c)) { KT.cmd.derrapa(on); return true; } if (/^(KeyX|KeyE|Enter|KeyM|ArrowUp|KeyW)$/.test(c)) { if (on && !/^(ArrowUp|KeyW)$/.test(c)) KT.cmd.item(); return true; } return false; };
  addEventListener('keydown', e => {
    if (E.modo === 'fase') { if (e.code === 'KeyP' || e.code === 'Escape') pausa(); else AV.tecla(e, true); return; }
    if (e.repeat) return;
    if (/^(jogo|mare|jet)$/.test(E.modo) && (e.code === 'KeyH' || e.code === 'KeyM')) { e.preventDefault(); e.code === 'KeyH' ? XT.usaSuper() : E.modo !== 'jogo' && XT.usaMissil(); return; }
    if (E.modo === 'kart') { if (teclaK(e, true)) e.preventDefault(); else if (e.code === 'KeyP' || e.code === 'Escape') pausa(); return; }
    if (E.modo === 'jet') { const f = TECLA_J[e.code]; if (f) { e.preventDefault(); f(); } else if (e.code === 'KeyP' || e.code === 'Escape') pausa(); return; }
    if (E.modo === 'mare') { const f = TECLA_M[e.code]; if (f) { e.preventDefault(); f(); } else if (e.code === 'KeyP' || e.code === 'Escape') pausa(); return; }
    if (E.modo === 'jogo') { if (TECLA[e.code]) { e.preventDefault(); TECLA[e.code](); } else if (e.code === 'KeyP' || e.code === 'Escape') pausa(); }
    else if (E.modo === 'pausa' && (e.code === 'KeyP' || e.code === 'Escape')) volta();
    else if (E.modo === 'inicio' && e.code === 'Space' && !/BUTTON|INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); correMare(); }
    else if (E.modo === 'mare-fim' && (e.code === 'Space' || e.code === 'Enter') && !/BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); correMare(); }
  });
  addEventListener('keyup', e => { if (KT) teclaK(e, false); if (AV) AV.tecla(e, false); });
  let ini = null; const pCao = new THREE.Vector3(), tocouCao = e => { const p = MR.onde(pCao); if (!p) return false; const d = cam.position.distanceTo(p); p.project(cam); const r = alt / d * .85; return Math.hypot((p.x + 1) / 2 * larg - e.clientX, (1 - p.y) / 2 * alt - e.clientY) < max(44, r * .75); };
  cv.addEventListener('pointerdown', e => { if ((E.modo === 'inicio' || E.modo === 'loja' || E.modo === 'mare-fim') && M && tocouCao(e)) { HK.som.abre(); MR.carinho(); } else if (E.modo === 'inicio' && M) { M.gestos.proximo(); HK.som.abre(); HK.som.pulo(); } ini = { x: e.clientX, y: e.clientY, t: performance.now() }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!ini || ini.feito) return; const dx = e.clientX - ini.x, dy = e.clientY - ini.y; if (max(abs(dx), abs(dy)) < (E.modo === 'mare' || E.modo === 'jet' ? 18 : 24)) return;
    const c = E.modo === 'mare' ? MR.cmd : E.modo === 'jet' ? JT.cmd : cmd; ini.feito = true; abs(dx) > abs(dy) ? c.lado(dx > 0 ? 1 : -1) : dy < 0 ? c.cima() : c.baixo();
  });
  cv.addEventListener('pointerup', () => { if (ini && !ini.feito && performance.now() - ini.t < 260) E.modo === 'jet' ? JT.cmd.atira() : cmd.cima(); ini = null; });
  cv.addEventListener('pointercancel', () => ini = null);

  // ---------- aula rápida da primeira corrida ----------
  const AULA = { lado: ['Arraste o dedo para o lado', 'Setas ← → para desviar'], cima: ['Arraste para cima para pular', 'Seta ↑ ou espaço para pular'], baixo: ['Arraste para baixo para deslizar', 'Seta ↓ para deslizar'] };
  function fimAula() { E.aula = null; $('dica').hidden = true; }
  function aulas() { const o = obs.find(o => !o.passou && o.s > E.dist && o.s - E.dist < 15); if (E.aulas.length && !E.aula && o && !o.aula) { for (const q of obs) if (q.s === o.s) q.aula = 1; E.aula = E.aulas.shift(); $('dica').textContent = AULA[E.aula][toque ? 0 : 1]; $('dica').hidden = false; E.aulaFim = o.s + 2; } if (E.aula && E.dist > E.aulaFim) fimAula(); }

  // ---------- textos na tela ----------
  let avisoT;
  function aviso(txt, sub = '') { const a = $('aviso'); a.innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = txt; s.textContent = sub; a.append(b, s); a.classList.remove('vai'); void a.offsetWidth; a.classList.add('vai'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('vai'), 1900); }
  function pintaLetras() { $('palavra').innerHTML = [...C.palavra].map((l, i) => `<i class="${i < E.letras ? 'on' : ''}">${l}</i>`).join(''); }
  let hudAntes = '';
  function hud() {
    const v = [E.vidas, E.ganhas, floor(E.dist), E.bombas].join(); if (v !== hudAntes) { hudAntes = v; $('vidas').innerHTML = Array.from({ length: max(C.vidas, E.vidas) }, (_, i) => `<svg viewBox="0 0 24 22" class="${i < E.vidas ? 'on' : ''}"><path d="M12 21 2.6 11.6A6 6 0 0 1 11 3l1 1 1-1a6 6 0 0 1 8.4 8.6z"/></svg>`).join(''); $('vidas').setAttribute('aria-label', E.vidas + ' vidas'); $('nmoedas').textContent = E.ganhas; $('metros').textContent = floor(E.dist) + ' m'; $('j-bn').textContent = E.bombas; $('j-bomba').hidden = !E.bombas; $('nivel').textContent = E.treino ? 'Treino' : `Praia ${E.etapa + 1}/${C.cenarios.length}`; $('trilha-i').style.left = min(100, E.dist / C.cenarios[E.etapa].comp * 100) + '%'; }
    const p = E.coco > 0 ? ['Turbo de coco', E.coco / C.poderes.coco] : E.ima > 0 ? ['Ímã de moedas', E.ima / C.poderes.ima] : E.escudo ? ['Camisa protetora', 1] : null;
    $('poder').hidden = !p; if (p) { $('poder').firstElementChild.textContent = p[0]; $('barra').style.transform = `scaleX(${max(0, p[1])})`; }
  }

  // ---------- acontecimentos ----------
  const zMundo = s => E.dist - s;
  function pegaMoeda(m) { m.fim = true; E.ganhas++; E.seq = E.seqT > 0 ? E.seq + 1 : 0; E.seqT = .7; HK.som.moeda(E.seq); W.solta(m.x, m.y, zMundo(m.s), '#ffce34', 4, 3); }
  function pegaItem(i) {
    i.fim = true; W.solta(i.x, 1, 0, '#ffffff', 14, 5);
    if (i.tipo === 'letra') {
      E.letras++; pintaLetras(); HK.som.letra();
      if (E.letras === C.palavra.length) { E.letras = 0; E.completas++; salvo.palavras++; E.ganhas += C.premioPalavra; const v = E.vidas < C.vidasMax; if (v) E.vidas++; HK.som.festa(); for (const c of ['#0046dc', '#ffce34', '#ffffff', '#ff5a3c']) W.solta(E.x, 1.4, -1, c, 16, 7); aviso('HORIZONTAL!', `+${C.premioPalavra} moedas${v ? ' e +1 vida' : ''}`); XT.completou(); setTimeout(pintaLetras, 1200); $('palavra').querySelectorAll('i').forEach(x => x.className = 'on'); }
      for (const q of itens) if (q.tipo === 'letra' && !q.fim) W.vesteLetra(q.o, C.palavra[E.letras]);
    } else if (i.tipo === 'coco_ouro') { HK.som.poder(); if (E.chefe && !E.tiro) E.tiro = { t: 0, x: i.x, o: W.pega('coco_ouro') };
    } else if (i.tipo === 'pipa') {
      HK.som.festa(); E.voo = 8; E.vy = 0; aviso('Voo de pipa!', 'Pegue tudo: aqui nada te derruba'); mede('bonus'); let k = E.faixa; const ate = E.dist + E.vel * 7.4; for (let s = E.dist + E.vel * .9, n = 0; s < ate; s += 2.3, n++) { if (n && n % 7 === 0) { k = max(0, min(2, k + sorteia([-1, 1]))); s += E.vel * .22; } moeda(s, C.faixas[k], 4.4); }
    } else if (i.tipo === 'caixa_surpresa') {
      HK.som.festa(); for (const c of ['#0046dc', '#ffce34', '#ff5a3c']) W.solta(i.x, 1.2, -.5, c, 12, 6);
      const faltam = C.itens.filter(x => x.preco && !salvo.itens.includes(x.id));
      if (faltam.length && random() < C.caixa.chanceItem) { const g = sorteia(faltam); salvo.itens.push(g.id); E.novos.push(g.nome); salva(); aviso(g.nome + '!', 'Item novo no seu armário'); }
      else { E.ganhas += C.caixa.moedas; aviso('Caixa surpresa!', `+${C.caixa.moedas} moedas`); }
    } else {
      HK.som.poder();
      if (i.tipo === 'ima') { E.ima = C.poderes.ima; aviso('Ímã!', 'As moedas vêm até você'); }
      if (i.tipo === 'coco') { E.coco = C.poderes.coco; aviso('Água de coco!', 'Turbo: nada te para'); }
      if (i.tipo === 'bomba') { E.bombas = min(3, E.bombas + 1); aviso('Bomba de coco!', toque ? 'Toque no botão para limpar a pista' : 'Tecla B limpa a pista'); }
      if (i.tipo === 'camisa') { E.escudo = true; aviso('Camisa Horizontal!', 'Protege de uma batida'); }
    }
  }
  function arremessa(o) { o.voa = { vx: (random() - .5) * 9, vy: 8 + random() * 3, vz: -E.vel * .9 - 5, g: random() * 8 - 4 }; }
  function bate(o) {
    for (const q of obs) if (q.s === o.s && !q.fixo && (q === o || o.barra)) arremessa(q);
    W.solta(E.x, 1, -.6, '#ffffff', 12, 5);
    if (XT.firme()) { XT.segura(); if (!o.voa) arremessa(o); E.ganhas += 2; E.treme = .15; return; }
    if (E.coco > 0) { HK.som.desliza(); E.treme = .2; return; }
    HK.som.bate(); E.treme = .5; HK.vibra(60);
    if (E.escudo) { E.escudo = false; E.inv = 1.2; aviso('A camisa segurou!'); return; }
    E.vidas--; E.bateu++; if (!E.treino && salvo.viagem) { salvo.viagem.vidas = max(1, E.vidas); salvo.viagem.b = E.bateu; if (!E.vidas) recomecaPraia(); salva(); }
    if (E.vidas > 0 && E.rec && naDisparada(E.dist)) { E.retorno = 1; aviso('Quase!', `De volta à bandeira. ${E.vidas === 1 ? 'Última vida' : E.vidas + ' vidas'}`); mede('voltou', E.dist); } E.inv = C.invencivel; E.cai = 1; E.fator = .25; E.desliza = 0; E.fase = 0;
    if (E.vidas <= 0) acaba();
  }

  // ---------- chefe ----------
  function comecaChefe(K, B) {
    E.chefe = { ...B, resta: B.vida, x: 0, faixa: 1, longe: 70, t: 2.4, n: 0, tonto: 0, o: W.pega(B.modelo) }; E.voo = 0;
    salvaPonto(E.etapa, K.comp - 34, E.volta); guarda(); aviso(B.nome + '!', 'Pegue os cocos dourados para acertar'); HK.som.festa(); $('chefe').hidden = false; $('chefe-n').textContent = B.nome; vidaChefe();
  }
  const vidaChefe = () => { $('chefe-v').innerHTML = Array.from({ length: E.chefe.vida }, (_, i) => `<i class="${i < E.chefe.resta ? 'on' : ''}"></i>`).join(''); };
  function acertaChefe() {
    const c = E.chefe; if (!c || c.resta <= 0) return; c.resta--; c.tonto = .8; vidaChefe(); HK.som.bate(); E.treme = .3; for (const k of ['#ffce34', '#ffffff', '#ff5a3c']) W.solta(c.x, 2, -c.longe, k, 12, 8);
    if (c.resta) { aviso('Acertou!', c.resta === 1 ? 'Falta 1' : `Faltam ${c.resta}`); return; }
    for (const o of obs) if (!o.voa) arremessa(o); for (const i of itens) if (i.tipo === 'coco_ouro') i.fim = true;
    c.voa = { vy: 13 }; E.venceuChefe = true; E.ganhas += 100; E.marcos.push({ tipo: 'chegada', s: E.dist + 85 }); $('chefe').hidden = true; HK.som.festa(); aviso('Venceu!', `${c.nome} fugiu. +100 moedas`); mede('chefe');
  }
  function passoChefe(dt) {
    const c = E.chefe, F = C.faixas; if (c.voa) { c.voa.vy -= 14 * dt; return; }
    const perto = E.vel * 1.15 * 1.38; c.longe += (perto - c.longe) * min(1, dt * 2.2); c.x += (F[c.faixa] - c.x) * min(1, dt * 5); c.tonto = max(0, c.tonto - dt); c.t -= dt;
    if (E.tiro) { E.tiro.t += dt / .45; if (E.tiro.t >= 1) { W.larga(E.tiro.o); E.tiro = null; acertaChefe(); if (c.voa) return; } }
    if (c.t > 0 || c.tonto) return;
    c.n++; c.t = c.ritmo - .1 * (c.vida - c.resta); const tipo = sorteia(c.ataques), s0 = E.dist + E.vel * 1.15, vem = (t, k, extra) => poe(t, s0, k === null ? 0 : F[k], { cl: 'baixo', s0, gira: 1, ...extra }); HK.som.lado();
    if (tipo === 'onda') vem('onda', null, { larga: true }); else { const livre = floor(random() * 3), l = tipo === 'um' ? [E.faixa] : [0, 1, 2].filter(k => k !== livre); for (const k of l) vem(c.joga, k); c.faixa = l[0]; }
    if (c.n % 2 === 0 && !itens.some(i => i.tipo === 'coco_ouro' && i.s > E.dist)) item('coco_ouro', E.dist + E.vel * (1.15 + c.ritmo / 2), F[floor(random() * 3)]);
  }

  // ---------- um passo da simulação ----------
  function passo(dt) {
    E.tempo += dt; E.fator = min(1, E.fator + dt * .8);
    E.vel = velEm(E.dist) * E.fator * (E.coco > 0 ? 1.35 : 1);
    if (E.chegou) { E.chegou += dt; E.vel = max(0, E.vel * (1 - E.chegou / 1.1)); E.y = max(0, E.y - 6 * dt); E.dist += E.vel * dt; E.faixa = 1; E.x -= E.x * min(1, dt * 4); if (random() < .35) W.solta((random() - .5) * 6, 4, -1, sorteia(['#ff5a3c', '#ffce34', '#0046dc', '#ffffff', '#43b649']), 2, 3); if (E.chegou > 2.6) venceEtapa(); return; }
    E.dist += E.vel * dt;
    if (E.retorno > 0) { E.retorno -= dt; E.inv = 1; if (E.retorno <= 0) { comeca(E.etapa, E.treino, { ...E.rec, vidas: E.vidas, b: E.bateu }); return; } }
    if (!E.maxima && !E.chefe && !E.venceuChefe && E.dist > C.cenarios[E.etapa].comp * C.disparada.ate - 60) { E.maxima = true; aviso('Velocidade máxima!', 'Segure firme até a chegada'); HK.som.poder(); }
    if (E.dicas.length && E.dist > E.dicas[0].s) aviso(...E.dicas.shift().t);
    if (E.rivais.length && metrosViagem() > E.rivais[0].recorde) { aviso('Você passou', String(E.rivais.shift().nome).slice(0, 14) + ' no ranking!'); HK.som.festa(); }
    for (const k of ['inv', 'ima', 'coco', 'desliza', 'seqT']) E[k] = max(0, E[k] - dt);
    if (E.coco > 0) E.inv = max(E.inv, .6);
    E.cai = max(0, E.cai - dt * .95); E.giro = max(0, E.giro - dt * 2);
    E.x += (C.faixas[E.faixa] - E.x) * (1 - exp(-dt * 15));
    if (E.voo > 0) { E.voo -= dt; E.y += (3.6 - E.y) * min(1, dt * 4); E.vy = 0; E.saltos = 0; E.desliza = 0; if (E.voo <= 0) { E.voo = 0; E.inv = max(E.inv, 2); } }
    else { E.vy -= C.gravidade * dt; E.y += E.vy * dt; }
    if (E.y <= 0) { if (E.vy < -6) W.solta(E.x, .08, 0, '#fff2d0', 5, 2); E.y = 0; E.vy = 0; E.saltos = 0; }
    gera();
    { const K = C.cenarios[E.etapa], B = HK.CHEFES[E.etapa]; if (B && !E.chefe && !E.venceuChefe && E.dist > K.comp - 30) comecaChefe(K, B); if (E.chefe) passoChefe(dt); }
    for (const o of obs) {
      if (o.tipo === 'siri' && !o.voa) o.x = 2.4 * sin(E.tempo * 1.9 + o.fase);
      if (o.gira && !o.voa) o.s = o.s0 + (o.s0 - E.dist) * .38; // vem ao encontro e cruza o jogador exatamente em s0
      if (o.voa || o.passou) continue; const d = o.s - E.dist;
      if (d < -1) { o.passou = true; continue; }
      if (d > .75 || E.voo > 0 || (E.inv > 0 && E.coco <= 0)) continue;
      const dentro = o.barra ? E.desliza <= 0 && E.y < 2 : (o.larga || abs(o.x - E.x) < (o.cl === 'siri' ? .95 : o.cl === 'buraco' ? 1 : 1.2)) && E.y < { baixo: .62, siri: .5, alto: 2.4, buraco: .12 }[o.cl];
      if (dentro) { bate(o); if (E.modo !== 'jogo') return; }
    }
    for (const m of moedas) {
      const d = m.s - E.dist;
      if (E.ima > 0 && d < 13 && d > -1) { const k = min(1, dt * 9); m.x += (E.x - m.x) * k; m.y += (E.y + .8 - m.y) * k; m.s += (E.dist - m.s) * k * .8; }
      if (abs(m.s - E.dist) < .8 && abs(m.x - E.x) < .95 && abs(m.y - E.y - (E.desliza > 0 ? .45 : .8)) < 1.05) pegaMoeda(m);
    }
    for (const i of itens) if (abs(i.s - E.dist) < .9 && abs(i.x - E.x) < 1.15 && E.y < 1.9) pegaItem(i);
    for (const p of portais) if (!p.ok && E.dist > p.s) {
      p.ok = true; const K = C.cenarios[E.etapa];
      if (p.tipo === 'chegada') { E.chegou = .001; E.coco = E.ima = E.inv = E.desliza = E.giro = E.voo = 0; fimAula(); HK.som.musica(false); HK.som.festa(); aviso('Chegou!', K.nome); return; }
      if (p.tipo === 'ponto') { E.rec = { ponto: floor(p.s), g: E.ganhas, letras: E.letras, volta: E.volta }; salvaPonto(E.etapa, floor(p.s), E.volta); guarda(); mede('bandeira', p.s); if (p.s > K.comp * .5) { HK.som.poder(); aviso('Disparada final!', 'Bateu, volta para esta bandeira'); } else { HK.som.letra(); aviso('Ponto salvo!', `Faltam ${mil(K.comp - E.dist)} m`); } }
      else aviso(K.nome, HK.CHEFES[E.etapa] ? `${HK.CHEFES[E.etapa].nome} espera no fim` : `Chegada em ${K.comp - floor(E.dist - 14)} m`);
    }
    const fora = o => o.fim || o.s < E.dist - 9 || (o.voa && o.o.position.y < -5);
    const limpa = l => l.filter(o => { if (fora(o)) { W.larga(o.o); return false; } return true; });
    for (const o of obs) if (!o.voa && o.s < E.dist - 3) o.fim = true;
    obs = limpa(obs); itens = limpa(itens); portais = limpa(portais); moedas = moedas.filter(m => !m.fim && m.s > E.dist - 6);
    aulas(); HK.som.ritmo(1 + .02 * E.etapa + max(0, E.vel - 22) * .022 + (E.coco > 0 ? .12 : 0));
    if (E.vel > 24 && !E.y && random() < dt * E.vel) W.solta(E.x + (random() - .5) * .7, .1, .5, '#ffffff', 1, 2.5);
  }

  // ---------- desenho ----------
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1), eixoY = new THREE.Vector3(0, 1, 0);
  const alvoPos = new THREE.Vector3(), alvoOlha = new THREE.Vector3(), olha = new THREE.Vector3(0, 1, 0); let corte = true, inclina = 0, deita = 0, vira = 0, pipaV = 0, pipa;
  const CAO = { chegou: 1, obs: [] }; // o que o cachorro precisa saber da Viagem para correr junto
  function desenha(dt) {
    const t = E.t, retrato = larg / alt < 1, jogando = E.modo === 'jogo' || E.modo === 'pausa', caido = E.modo === 'fim' || (E.modo === 'ranking' && telaDe === 'fim');
    for (const o of obs) { const g = o.o; if (o.voa) { o.voa.vy -= 26 * dt; g.position.x += o.voa.vx * dt; g.position.y += o.voa.vy * dt; g.position.z += o.voa.vz * dt; g.rotation.x += o.voa.g * dt; g.rotation.z += o.voa.g * dt; } else if (o.tipo === 'siri') { g.position.x = o.x; g.position.y = .06 * abs(sin(t * 18)); g.rotation.z = .1 * sin(t * 18); } const u = g.userData; if (o.gira && !o.voa) { g.position.z = -o.s; if (u.rola) u.rola.rotation.x = o.s * 1.8; else if (o.larga) g.scale.y = 1 + .12 * sin(t * 6); } if (o.cai && !o.voa) { const h = max(0, min(13, (o.s - E.dist - E.vel * .85) * .75)); u.cai.position.y = h; u.cai.visible = o.s - E.dist < 52; u.alvo.visible = h > .1; u.alvo.scale.setScalar(1 + .12 * sin(t * 12)); if (!h && !o.pousou) { o.pousou = 1; if (o.s > E.dist) { W.solta(o.x, .2, zMundo(o.s), '#ffd9a8', 8, 4); E.treme = max(E.treme, .15); } } } if (u.chama) u.chama.scale.set(1 + .1 * sin(t * 17 + o.x), 1 + .22 * sin(t * 13 + o.x), 1); }
    for (const i of itens) { i.o.position.set(i.x, 1.05 + .13 * sin(t * 3 + i.s), -i.s); i.o.rotation.y = i.tipo === 'letra' || i.tipo === 'caixa_surpresa' ? .45 * sin(t * 2.2 + i.s) : t * 2.4; }
    let n = 0; for (const m of moedas) { q4.setFromAxisAngle(eixoY, t * 3.4 + m.s * .25); m4.compose(v3.set(m.x, m.y, -m.s), q4, um); W.moedas.setMatrixAt(n++, m4); } W.moedas.count = n; W.moedas.instanceMatrix.needsUpdate = true;
    W.clima(E.dist, C.cenarios[E.etapa].ceus, -1, 260); W.atualiza(E.dist, t, dt, E.etapa);

    // mascote
    const s = 1 - exp(-dt * 12);
    let clipe = 'parado', fase = (t / 3) % 1;
    if (E.modo === 'inicio' || E.modo === 'ranking' || E.modo === 'mapa' || E.modo === 'jet-fases' || E.modo === 'kart-pistas' || E.modo === 'etapas') M.roteiro = calmo ? 'calmo' : 'casa';
    else if (caido) { clipe = 'parado'; }
    if (jogando) { if (E.modo === 'jogo') E.fase += E.vel * dt * .125; clipe = 'correr'; fase = E.fase; if (E.y > .02) { clipe = E.saltos > 1 ? 'duplo' : 'pulo'; fase = E.voo > 0 ? .5 + .06 * sin(t * 4) : max(.28, min(.72, .5 - E.vy * .02)); } if (E.desliza > 0) { clipe = 'deslizar'; fase = .5; } if (E.cai > 0) { clipe = 'cair'; fase = .02 + .97 * (1 - E.cai); } if (E.chegou > .9) { clipe = 'aceno'; fase = min(.99, (E.chegou - .9) / 1.7); } }
    if (E.modo === 'loja') clipe = 'parado';
    M.anima(clipe, fase, dt, t / 3); const corpo = M.corpo; if (!jogando) M.rosto(corpo.rosto, s); else if (E.modo === 'jogo') M.rosto('normal', s);
    const viraAlvo = jogando ? (E.chegou > .8 ? 0 : PI) : E.modo === 'loja' && vitrine === 'pescoco' ? vira : E.modo === 'loja' ? .55 + .5 * sin(t * .8) : .12 * sin(t * .7); vira += (viraAlvo - vira) * s;
    if (E.modo === 'loja' && vitrine === 'pescoco') vira = (vira + dt * .9 + PI) % (PI * 2) - PI;
    { const loja = E.modo === 'loja' && /^(cao|theo|pingo)$/.test(vitrine), i = loja ? HK.item(vendo) : !jogando && salvo.usa.cao && HK.item(salvo.usa.cao); if (jogando) { const q = salvo.usa.cao && HK.item(salvo.usa.cao); CAO.dist = E.dist; CAO.x = E.x; CAO.y = E.y; CAO.vel = E.vel; CAO.ar = E.y > .02; CAO.voo = E.voo; CAO.rola = E.desliza; CAO.parado = E.cai > 0 || E.chegou > .8; if (E.chegou && !CAO.fest) MR.festejaCao(); CAO.fest = E.chegou > 0; MR.acompanha(CAO, q ? q.cao : '', t, dt, obs); } else MR.palco(i ? i.cao : '', t, dt, loja, retrato, caido ? E.x : 0); M.sombraCao = loja; }
    if (jogando) XT.passo(dt, { dist: E.dist, x: E.x, y: E.y, vel: E.vel, parado: E.chegou > 0 || E.cai > 0 || E.retorno > 0, alvos: m => obs.filter(o => { if (o.x === undefined) o.x = 0; return !o.voa && !o.passou && !o.fixo && o.s - E.dist > .8 && o.s - E.dist < m; }).sort((a, b) => a.s - b.s), estoura: o => { arremessa(o); E.ganhas += 2; HK.som.quebra(); }, moeda: (x, s) => moeda(s, x, .75), treme: n => E.treme = max(E.treme, n), chefe: E.chefe && !E.chefe.voa ? { x: E.chefe.x, longe: E.chefe.longe, fere: () => { if (t - (E.feriu || -9) > 2.5) { E.feriu = t; acertaChefe(); } } } : null, acabou: () => E.inv = max(E.inv, 1) });
    M.pivo.rotation.y = vira + corpo.vira; A.anima(t, jogando ? min(1, E.vel / 22) : .06);
    inclina += ((jogando ? (C.faixas[E.faixa] - E.x) * .16 : 0) - inclina) * s; deita += ((jogando && E.desliza > 0 ? 1.05 : 0) - deita) * (1 - exp(-dt * 18));
    M.grupo.position.set(E.x + corpo.x, E.y - deita * .53 + corpo.y, 0); M.grupo.rotation.set(0, -inclina * 1.4, -inclina + corpo.incl);
    M.gira.rotation.x = -deita + (E.giro > 0 ? (1 - E.giro) * PI * 2 : 0);
    M.grupo.visible = !M.sombraCao && !(jogando && E.inv > 0 && E.coco <= 0 && floor(t * 12) % 2);
    M.mat.emissive.setRGB(E.coco > 0 ? .16 + .1 * sin(t * 20) : 0, E.coco > 0 ? .13 : 0, E.escudo ? .16 : 0);
    if (E.coco > 0 && jogando && random() < .5) W.solta(E.x, .4, .5, random() < .5 ? '#8ff0a0' : '#ffffff', 1, 2);

    if (E.chefe) { const c = E.chefe, g = c.o; if (c.voa) { g.position.y += c.voa.vy * dt; g.position.z -= 12 * dt; g.rotation.x -= 5 * dt; g.visible = g.position.y > -4; } else { const inf = c.modelo === 'chefe2' ? 1 + .1 * sin(t * 9) : 1; g.position.set(c.x, .25 * abs(sin(t * 7)), -(E.dist + c.longe)); g.rotation.set(0, .12 * sin(t * 5) + (c.tonto ? t * 14 : 0), .07 * sin(t * 7)); g.scale.setScalar((c.tonto ? 1.35 : 1.65) * inf); } }
    if (E.tiro) { const q = E.tiro, k = q.t, c = E.chefe; q.o.position.set(q.x + (c.x - q.x) * k, 1.2 + 4 * k * (1 - k) + k, -(E.dist + c.longe * k)); q.o.rotation.x = -t * 16; }
    pipaV += ((jogando && E.voo > 0 ? 1 : 0) - pipaV) * s; pipa.visible = pipaV > .03; pipa.scale.setScalar(1.5 * pipaV); pipa.position.set(.12 * sin(t * 2), 3.25 + .1 * sin(t * 3), .1); pipa.rotation.z = .15 * sin(t * 2.3);
    // câmera
    let fov;
    if (jogando) { fov = (retrato ? 70 : 56) + (E.coco > 0 ? 7 : 0) + (calmo ? 0 : min(15, max(0, E.vel - 20) * 1.05)); alvoPos.set(E.x * .72, 3.7 + E.y * (E.voo > 0 ? .75 : .25), retrato ? 6.6 : 6.3); alvoOlha.set(E.x * .62, 1.25 + E.y * (E.voo > 0 ? .7 : .2), -5); }
    else if (E.modo === 'loja') { fov = 42; const l = retrato ? 0 : 1.0; const pe = vitrine === 'tenis' || M.sombraCao, d = M.sombraCao ? (retrato ? 4.9 : 4.3) : pe ? (retrato ? 4.4 : 3.5) : (retrato ? 5.4 : 4.4); alvoPos.set(-l, pe ? .95 : 1.35, d); alvoOlha.set(-l, retrato ? (pe ? .2 : .42) : (pe ? .5 : .95), 0); }
    else { fov = retrato ? 48 : 44; const l = retrato ? 0 : 1.45; alvoPos.set(-l, retrato && !caido ? 1.35 : 1.15, retrato ? (caido ? 5.3 : 6) : 4.5); alvoOlha.set(-l, retrato ? (caido ? .3 : .3) : .95, 0); if (caido) alvoPos.x += E.x, alvoOlha.x += E.x; }
    const k = corte ? 1 : 1 - exp(-dt * (jogando ? 7 : 4)); corte = false;
    cam.position.lerp(alvoPos, k); olha.lerp(alvoOlha, k); cam.fov += (fov - cam.fov) * k; cam.updateProjectionMatrix();
    E.treme = max(0, E.treme - dt); cam.lookAt(olha); if (E.treme && !calmo) cam.rotation.z += sin(t * 70) * E.treme * .05;
    R.render(cena, cam);
  }

  // ---------- telas ----------
  const TELAS = ['inicio', 'jogo', 'pausa', 'fim', 'loja', 'ranking', 'mapa', 'etapas', 'conta', 'fase', 'fase-fim', 'mare', 'mare-fim', 'jet', 'jet-fim', 'jet-fases', 'kart', 'kart-fim', 'kart-pistas'];
  function modo(m) { E.modo = m; for (const t of TELAS) $('t-' + t).hidden = t !== m && !(m === 'pausa' && t === pausado); if (LG) LG.mostra(m); }
  let pausado = 'jogo';
  function pausa() { if (E.modo === 'jogo' || (E.modo === 'mare' && MR.ativo()) || (E.modo === 'jet' && JT.ativo()) || (E.modo === 'kart' && KT.ativo()) || (E.modo === 'fase' && !AV.S.acabou)) { pausado = E.modo; viraK.clear(); KT.cmd.lado(0); KT.cmd.st = 0; KT.cmd.der = false; HK.som.motor(0); modo('pausa'); $('sair').textContent = pausado === 'fase' ? 'Sair da fase' : pausado === 'kart' ? 'Sair da corrida' : pausado === 'jet' ? 'Sair do passeio' : pausado === 'mare' ? 'Encerrar corrida' : 'Parar por agora'; $('p-txt').hidden = pausado !== 'jogo' || E.treino; $('p-txt').textContent = salvo.viagem && salvo.viagem.ponto ? 'Ponto salvo na bandeira desta praia. Você volta dali com as vidas que tem.' : 'Você volta do começo desta praia com as vidas que tem.'; HK.som.musica(false); $('continuar').focus(); } }
  const correMare = () => { zera(); MR.comeca(); };
  function volta() { HK.som.abre(); modo(pausado); if (pausado === 'mare') MR.conta(); else if (pausado !== 'kart' || KT.S.largou) HK.som.musica(true); document.activeElement.blur(); }
  // ---------- viagem: progresso, ponto salvo e chegada ----------
  const ESTRELA = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>`;
  const mil = n => floor(n).toLocaleString('pt-BR'), metrosViagem = (d = E.dist) => floor((E.volta || 0) * C.total + C.cenarios[E.etapa].inicio + min(d, C.cenarios[E.etapa].comp)), praiaEm = m => { const r = m % C.total; return C.cenarios.find(c => r < c.inicio + c.comp); };
  function liberaRaros() { const r = C.itens.filter(i => i.raro && salvo.metros >= i.raro * 1000 && !salvo.itens.includes(i.id)); for (const i of r) salvo.itens.push(i.id); return r; }
  // Guarda moedas, quilômetros e recorde já conquistados (só a diferença desde a última vez)
  function guarda() {
    salvo.moedas += E.ganhas - E.banco; E.banco = E.ganhas; const d = floor(min(E.dist, C.cenarios[E.etapa].comp)); salvo.metros += max(0, d - E.andou); E.andou = max(E.andou, d);
    if (!E.treino && metrosViagem() > salvo.recorde) { salvo.recorde = metrosViagem(); E.novoRecorde = true; }
    for (const r of liberaRaros()) E.novos.push(r.nome + ' (raro)'); salva(); if (salvo.nome && salvo.enviado !== salvo.recorde) registra();
  }
  function salvaPonto(etapa, ponto, volta) { if (E.treino) return; const zero = !ponto; salvo.viagem = { etapa, ponto, volta, vidas: E.vidas, letras: E.letras, g: zero ? 0 : E.ganhas, b: zero ? 0 : E.bateu }; }
  // Sem vidas, a viagem não acaba: volta ao começo da mesma praia, com as vidas cheias
  function recomecaPraia() { salvo.viagem = { etapa: E.etapa, ponto: 0, volta: E.volta, vidas: C.vidas, letras: E.letras, g: 0, b: 0 }; }
  function comeca(etapa, treino, rec) {
    HK.som.abre(); W.prepara(C.cenarios[etapa].cena); E.etapa = etapa; E.treino = !!treino; zera();
    const v = rec || (treino ? null : salvo.viagem); if (v) { E.volta = v.volta; E.vidas = v.vidas; E.dist = E.andou = v.ponto; if (v.ponto) E.rec = { ponto: v.ponto, g: v.g, letras: v.letras, volta: v.volta }; E.ganhas = E.banco = v.g; E.bateu = v.b; E.letras = v.letras || 0; }
    const K = C.cenarios[etapa], d = E.dist; E.marcos = [{ tipo: 'portal', s: d + 14 }, { tipo: 'ponto', s: K.comp / 3 }, { tipo: 'ponto', s: K.comp * 2 / 3 }, { tipo: 'chegada', s: K.comp }].filter(q => !(q.tipo === 'chegada' && HK.CHEFES[etapa]) && !(q.tipo === 'portal' && d > K.comp * .9)).filter(q => q.tipo !== 'ponto' || q.s > d + 5);
    E.proxLinha = d + max(d ? 42 : 26, velEm(d) * 1.9); E.proxLetra += d; E.proxPoder += d * .5; if (d) E.proxCaixa = 1e9; if (d || Object.keys(salvo.etapas).length) E.aulas = [];
    E.rivais = []; if (!treino) HK.ranking.lista(salvo.id).then(l => { E.rivais = l.filter(p => p.id !== salvo.id && p.recorde > metrosViagem()).sort((a, b) => a.recorde - b.recorde); }, () => { });
    pintaLetras(); hudAntes = ''; hud(); gera(); modo('jogo'); $('chefe').hidden = true; if (!rec) mede('comecou', d); corte = false; if (rec) aviso('Vai de novo!', 'Disparada final'); HK.som.ritmo(1); HK.som.musica(true); document.activeElement.blur();
  }
  function segueViagem() { if (!salvo.viagem) { salvo.viagem = { etapa: 0, ponto: 0, volta: 0, vidas: C.vidas, letras: 0, g: 0, b: 0 }; salva(); } comeca(salvo.viagem.etapa); }
  const mede = (t, v) => HK.mede(salvo.id, t, E.etapa, v);
  let certeza = false;
  function etapas() {
    modo('etapas'); certeza = false; const v = salvo.viagem;
    $('viagem').innerHTML = v ? `<b>▶</b><span>Continuar viagem<small></small></span>` : `<b>▶</b><span>Começar viagem<small>Do Pontal do Peba até Maragogi</small></span>`;
    if (v) $('viagem').querySelector('small').textContent = `${C.cenarios[v.etapa].nome}${v.ponto ? ', na bandeira' : ''} · ${v.vidas} ${v.vidas === 1 ? 'vida' : 'vidas'}${v.volta ? ` · volta ${v.volta + 1}` : ''}`;
    $('recomeca').hidden = !v || !(v.etapa || v.ponto || v.volta); $('recomeca').textContent = 'Recomeçar do Pontal do Peba';
    $('lista-e').innerHTML = C.cenarios.map((c, i) => { const s = salvo.etapas[i]; return `<button data-e="${i}" ${s ? '' : 'disabled'} class="${v && v.etapa === i ? 'aqui' : ''}"><b>${i + 1}</b><span>${c.nome}<small>${s ? 'Treinar esta praia' : v && v.etapa === i ? 'Você está aqui' : 'Chegue aqui na viagem'}</small></span><i>${[1, 2, 3].map(k => ESTRELA(s && s.e >= k)).join('')}</i></button>`; }).join('');
    const a = $('lista-e').querySelector('.aqui'); if (a) $('lista-e').scrollTop = a.offsetTop - $('lista-e').offsetTop - 70;
  }
  $('viagem').onclick = segueViagem; $('recomeca').onclick = () => { if (!certeza) { certeza = true; $('recomeca').textContent = 'Toque de novo para confirmar'; return; } salvo.viagem = null; salva(); segueViagem(); };
  $('lista-e').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) comeca(+b.dataset.e, true); });
  const metaMoedas = K => Math.ceil(K.comp * .1);
  function venceEtapa() {
    const i = E.etapa, K = C.cenarios[i], e = 1 + (E.bateu === 0 ? 1 : 0) + (E.ganhas >= metaMoedas(K) ? 1 : 0), falta = [E.bateu ? 'não bater' : '', E.ganhas < metaMoedas(K) ? `juntar ${metaMoedas(K)} moedas` : ''].filter(Boolean).join(' e ');
    mede('venceu', E.tempo); salvo.etapas[i] = { e: max(e, (salvo.etapas[i] || { e: 0 }).e) }; HK.marca('v', i, e); const ultima = i === C.cenarios.length - 1; let premio = '';
    if (!E.treino) { if (E.vidas < C.vidasMax) E.vidas++; if (ultima && !salvo.itens.includes('taca')) { salvo.itens.push('taca'); premio = 'Você cruzou Alagoas e ganhou a Taça! '; } salvaPonto(ultima ? 0 : i + 1, 0, ultima ? E.volta + 1 : E.volta); }
    guarda();
    fim(ultima && !E.treino ? 'Você cruzou Alagoas!' : 'Chegou!', e, premio + (E.treino ? '' : '+1 vida. ') + (falta ? `Para mais estrelas: ${falta}.` : 'Praia perfeita!') + (ultima && !E.treino ? ' A próxima volta é mais rápida.' : ''),
      E.treino ? ['Correr de novo', () => comeca(i, true)] : [ultima ? 'Começar outra volta' : `Seguir: ${C.cenarios[i + 1].nome}`, segueViagem]);
  }
  function acaba() {
    const K = C.cenarios[E.etapa], i = E.etapa; mede('perdeu', E.dist); guarda(); if (!E.treino) { recomecaPraia(); salva(); } HK.som.musica(false); E.novoRecorde ? HK.som.festa() : HK.som.fim();
    fim(E.treino ? 'Quase lá!' : E.novoRecorde ? 'Novo recorde!' : 'Quase lá!', 0, `${E.chefe ? `Faltou vencer: ${E.chefe.nome}.` : `Faltaram ${max(1, floor(K.comp - E.dist))} m para a chegada.`}${E.treino ? '' : ' Você volta ao começo desta praia com 5 vidas.'}`, E.treino ? ['Tentar de novo', () => comeca(i, true)] : ['Tentar de novo', segueViagem]);
  }
  function fim(titulo, estrelas, texto, [rotulo, acao]) {
    $('fim-t').textContent = titulo; $('f-m').textContent = mil(E.treino ? E.dist : metrosViagem()) + ' m'; $('f-c').textContent = E.ganhas; $('f-r').textContent = mil(salvo.recorde) + ' m'; $('f-p').textContent = E.novos.length ? 'Novo no armário: ' + E.novos.join(', ') + '. ' + texto : texto;
    $('f-e').hidden = !estrelas; $('f-e').innerHTML = [1, 2, 3].map(k => ESTRELA(k <= estrelas)).join(''); $('f-e').setAttribute('aria-label', estrelas + ' de 3 estrelas'); $('denovo').textContent = rotulo; $('denovo').onclick = acao;
    $('f-nick').hidden = CT.pode || !!salvo.nome || E.treino; $('f-conta').hidden = !CT.pode || !!CT.nome; $('f-nick').querySelector('output').textContent = '';
    for (const l of [obs, itens]) for (const o of l) if (abs(o.s - E.dist) < 14) o.o.visible = false; if (E.chefe) E.chefe.o.visible = false; if (E.tiro) E.tiro.o.visible = false; $('chefe').hidden = true; moedas = moedas.filter(m => abs(m.s - E.dist) > 9); for (const p of portais) if (abs(p.s - E.dist) < 14) p.o.visible = false;
    E.y = 0; E.vy = 0; E.giro = 0; E.desliza = 0; E.coco = 0; E.escudo = false; E.inv = 0; fimAula(); modo('fim'); $('aviso').classList.remove('vai');
  }
  function inicio() { setTimeout(atualiza, 1500); if (XT) XT.fim(); if (JT) JT.limpa(); if (KT) KT.limpa(); if (AV) AV.limpa(); if (MR) { if (MR.S && !MR.S.contado) MR.sai(); MR.limpa(); A.veste(salvo.usa); const q = MR.resumo(); if (q.dist && q.dist !== salvo.mareEnviado) registraMare(); $('i-mare').textContent = q.dist ? `Recorde: ${mil(q.dist)} m · ${q.texto}` : 'Escape da maré e acenda o farol da vila'; } E.etapa = CASA; zera(); E.modo = 'inicio'; if (LG) { const q = LG.resumo(); $('i-liga').textContent = q.total ? `${q.patente.nome} · ${mil(q.total)} pontos` : 'Some pontos em tudo'; } $('abre-conta').hidden = !CT.pode; $('abre-conta').textContent = CT.nome || 'Entrar'; $('oficial').hidden = CT.pode; $('i-rec').textContent = salvo.recorde ? `Viagem: ${mil(salvo.recorde)} m, ${praiaEm(salvo.recorde).nome}` : ''; $('i-moe').textContent = salvo.moedas; HK.som.musica(false); modo('inicio'); }
  // ---------- armário ----------
  let fotos, aba = 'tenis', vendo = 'classico', prova = {};
  const tem = id => salvo.itens.includes(id), kmTotal = () => salvo.metros / 1000, km = v => v.toFixed(v < 10 ? 1 : 0).replace('.', ',');
  const svgTenis = t => `<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M8 6h22l5 12 17 5q9 3 9 12H6z" fill="${t.a}"/><path d="M44 20l8 3q9 3 9 12H42q-3-9 2-15z" fill="${t.b}"/><path d="M4 33h57v5H4z" fill="${t.b}"/><path d="M4 38h57v4H4z" fill="${t.d}"/><path d="M14 30l9-16 5 2-7 15z" fill="${t.c}"/></svg>`;
  const svgUV = t => `<svg viewBox="0 0 64 50" aria-hidden="true"><path d="M20 5h24l17 27-10 6-6-9H19l-6 9-10-6z" fill="${t.b}"/><path d="M22 5h20l4 12v29H18V17z" fill="${t.a}"/><path d="M24 5h16q-8 10-16 0z" fill="${t.b}"/></svg>`;
  function abreLoja() { fotos = fotos || HK.fotos(); prova = { ...salvo.usa }; vendo = prova[aba] || C.itens.find(i => i.slot === aba).id; loja(); }
  function loja() {
    modo('loja'); $('l-moe').textContent = salvo.moedas; $('l-km').textContent = km(kmTotal()) + ' km corridos'; vitrine = aba;
    $('abas').innerHTML = C.slots.map(([s, n]) => `<button data-s="${s}" aria-pressed="${s === aba}">${n}</button>`).join('');
    $('lista').innerHTML = C.itens.filter(i => i.slot === aba).map(i => `<button data-t="${i.id}" aria-pressed="${i.id === vendo}" class="${i.raro || i.premio || i.farol ? 'raro' : ''}${tem(i.id) ? ' meu' : ''}">${aba === 'tenis' ? svgTenis(i) : aba === 'camiseta' ? svgUV(i) : `<img alt="" src="${fotos[i.id]}">`}<span>${i.nome}</span><small>${salvo.usa[aba] === i.id ? 'Em uso' : tem(i.id) ? 'É seu' : i.premio || i.farol ? 'Prêmio' : i.raro ? 'Raro · ' + i.raro + ' km' : i.preco + ' moedas'}</small></button>`).join('');
    const t = HK.item(vendo), meu = tem(vendo), uso = salvo.usa[aba] === vendo, b = $('comprar'); A.veste({ ...salvo.usa, [aba]: vendo });
    b.disabled = (uso && aba === 'tenis') || (!meu && (t.raro || t.premio || t.farol || salvo.moedas < t.preco));
    b.textContent = uso ? (aba === 'tenis' ? 'Em uso' : 'Tirar') : meu ? 'Usar' : t.farol ? `Acenda o ${t.farol}` : t.premio ? t.premio > 9 ? `Liga: chegue a ${HK.LIGA.PATENTES[t.premio - 9].nome}` : t.premio > 1 ? (t.premio > 4 ? 'Kart: 4 pódios no ' : 'Jet ski: vença o ') + ['Fácil', 'Intermediário', 'Difícil'][(t.premio - 2) % 3] : 'Cruze Alagoas inteira' : t.raro ? `Faltam ${km(max(.1, t.raro - kmTotal()))} km` : salvo.moedas < t.preco ? `Faltam ${t.preco - salvo.moedas} moedas` : `Comprar por ${t.preco}`;
  }
  $('abas').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { aba = b.dataset.s; vendo = salvo.usa[aba] || C.itens.find(i => i.slot === aba).id; loja(); $('lista').scrollLeft = 0; $('abas').querySelector(`[data-s=${aba}]`).focus(); } });
  $('lista').addEventListener('click', e => { const b = e.target.closest('button'), r = $('lista').scrollLeft; if (b) { vendo = b.dataset.t; loja(); $('lista').scrollLeft = r; $('lista').querySelector(`[data-t=${vendo}]`).focus({ preventScroll: true }); } });
  $('comprar').onclick = () => {
    const t = HK.item(vendo); if (salvo.usa[aba] === vendo) { if (aba === 'tenis') return; salvo.usa[aba] = null; salva(); loja(); A.veste(salvo.usa); return; }
    if (!tem(vendo)) { if (t.raro || t.premio || t.farol || salvo.moedas < t.preco) return; salvo.moedas -= t.preco; salvo.itens.push(vendo); HK.som.abre(); HK.som.poder(); }
    salvo.usa[aba] = vendo; salva(); loja();
  };
  const saiLoja = () => { A.veste(salvo.usa); inicio(); };

  // ---------- cadastro ----------
  let contaDe = 'inicio', criando = true;
  CT = HK.criaConta({ salvo, grava, ocupado: () => /^(mare|jet|kart)/.test(E.modo) || E.modo === 'jogo' || E.modo === 'fase' || E.modo === 'pausa' || E.modo === 'fim', mudou: () => { hudAntes = ''; if (A) A.veste(salvo.usa); if (E.modo === 'inicio') inicio(); if (E.modo === 'etapas') etapas(); } });
  const ERRO = { em_uso: 'Esse apelido já tem dono. Se é seu, toque em "Já tenho cadastro".', nome: 'Escolha outro apelido.', senha: 'A senha precisa de pelo menos 4 letras ou números.', dados: 'Apelido ou senha não conferem.', espere: 'Muitas tentativas. Espere 10 minutos e tente de novo.', ja_entrou: 'Este aparelho já tem um cadastro.' };
  function pintaConta() {
    const n = CT.nome; $('c-form').hidden = !!n; $('c-dentro').hidden = !n; $('c-erro').textContent = ''; $('c-t').textContent = n ? 'Seu cadastro' : criando ? 'Criar cadastro' : 'Entrar';
    if (n) { $('c-ola').textContent = n; $('c-sair').textContent = 'Sair deste aparelho'; saindo = false; return; }
    $('c-vai').textContent = criando ? 'Criar e salvar' : 'Entrar'; $('c-troca').textContent = criando ? 'Já tenho cadastro' : 'Quero criar um cadastro'; $('c-info').textContent = criando ? 'Seu jogo fica guardado. Em qualquer aparelho, entre e continue de onde parou.' : 'Digite o apelido e a senha que você criou.';
    $('c-senha').autocomplete = criando ? 'new-password' : 'current-password'; $('c-aviso').hidden = !criando;
  }
  function abreConta(entrar) { contaDe = E.modo; criando = entrar === undefined ? true : !entrar; modo('conta'); if (!CT.nome) { $('c-nome').value = salvo.nome || ''; $('c-senha').value = ''; } pintaConta(); }
  const saiConta = () => contaDe === 'fim' ? (modo('fim'), $('f-conta').hidden = !!CT.nome) : contaDe === 'ranking' ? abreRanking() : inicio();
  $('c-troca').onclick = () => { criando = !criando; pintaConta(); };
  $('c-ver').onclick = () => { const v = $('c-senha').type === 'password'; $('c-senha').type = v ? 'text' : 'password'; $('c-ver').textContent = v ? 'Esconder' : 'Ver'; };
  $('c-form').onsubmit = async e => {
    e.preventDefault(); const c = HK.ranking.confere($('c-nome').value), s = $('c-senha').value, erro = t => { $('c-erro').textContent = t; };
    if (c.erro) return erro(c.erro); if (s.length < 4) return erro(ERRO.senha);
    $('c-vai').disabled = true; erro('Um instante…'); let r; try { r = await (criando ? CT.cria(c.nome, s) : CT.entra(c.nome, s)); } catch (x) { r = 'falha'; } $('c-vai').disabled = false;
    if (r !== 'ok') return erro(ERRO[r] || 'Não consegui conectar. Confira a internet e tente de novo.');
    $('c-senha').value = ''; document.activeElement.blur(); LG.confere(); grava(); await Promise.all([registra(), registraMare(), LG.envia()]); if (E.modo === 'conta') pintaConta();
  };
  let saindo = false;
  const pendente = () => { if (LG) { LG.confere(); grava(); } if (MR && MR.resumo().dist !== (salvo.mareEnviado || 0)) registraMare(); if (salvo.nome && salvo.recorde && salvo.enviado !== salvo.recorde) registra(); }; // recorde batido sem internet
  $('c-sair').onclick = async () => {
    if (!saindo) { saindo = true; $('c-sair').textContent = 'Toque de novo para sair'; return; }
    const ok = await CT.sai(); if (!ok) { $('c-sair').textContent = 'Sem internet: seu jogo ainda não foi salvo'; saindo = false; return; }
    for (const k in salvo) delete salvo[k]; Object.assign(salvo, JSON.parse(NOVO), { id: CT.novaChave(), som: HK.som.ligado }); grava(); A.veste(salvo.usa); contaDe = 'inicio'; inicio();
  };

  // ---------- apelido e ranking ----------
  let telaDe = 'inicio', aoVivo; const fimMare = () => telaDe === 'mare-fim' && (E.modo === 'ranking' || (E.modo === 'conta' && contaDe === 'ranking')); // o farol segue ao fundo
  function registra() { if (!salvo.nome || !salvo.recorde) return Promise.resolve(); return HK.ranking.envia({ id: salvo.id, nome: salvo.nome, recorde: salvo.recorde, km: Math.round(salvo.metros / 100) / 10 }).then(() => { salvo.enviado = salvo.recorde; grava(); return 'ok'; }, e => e.message); }
  for (const f of document.querySelectorAll('.apelido')) f.onsubmit = async e => {
    e.preventDefault(); const inp = f.querySelector('input'), r = f.querySelector('output'), c = HK.ranking.confere(inp.value);
    if (c.erro) { r.textContent = c.erro; inp.focus(); return; }
    const antes = salvo.nome; salvo.nome = c.nome; inp.blur(); r.textContent = 'Salvando…'; const ok = await registra(); if (ok === 'em_uso' || ok === 'nome') { salvo.nome = antes; salva(); r.textContent = ok === 'nome' ? 'Escolha outro apelido.' : 'Esse apelido já tem dono. Escolha outro.'; return; } salva(); r.textContent = !salvo.recorde ? `Pronto, ${c.nome}! Agora é correr.` : ok === 'ok' ? `Pronto, ${c.nome}! Seu recorde está no ranking.` : `Apelido salvo, ${c.nome}. O ranking não respondeu; tento de novo na próxima corrida.`; if (E.modo === 'ranking') pintaRanking();
  };
  const registraMare = () => { const d = MR ? MR.resumo().dist : 0; return d ? HK.ranking.mareEnvia(salvo.id, d).then(pos => { salvo.mareEnviado = d; grava(); return pos; }, () => 0) : Promise.resolve(0); };
  let abaRank = 'geral', visto = null;
  const ABAS = ['geral', 'semana', 'mare', 'viagem'];
  async function pintaLiga(aba) {
    const l = $('tabela'), r = LG.resumo(); let d = null, aviso = ''; $('liga').hidden = aba !== 'geral'; if (aba === 'geral') $('liga').innerHTML = LG.painel();
    if (!l.children.length) $('r-aviso').textContent = 'Carregando…';
    if (CT.pode) try { visto = d = await LG.ver(); } catch (e) { d = visto; } if (abaRank !== aba || E.modo !== 'ranking') return;
    const eu = aba === 'geral' ? r.total : LG.semanaPontos(), lista = d ? d[aba] || [] : eu ? [{ pos: 1, nome: salvo.nome || 'Você', pontos: eu, eu: true }] : [];
    if (!d) aviso = CT.pode ? 'O ranking não respondeu agora. Estes são os pontos deste aparelho.' : 'O ranking de todos fica em horizontalmodapraia.com/horizon-kids.';
    if (aba === 'semana') { const p = d && d.passada; aviso = (d ? `Todos começam do zero na segunda-feira. Termina em ${LG.prazo(d.fim)}.` : aviso) + (p && p.length ? ` Pódio da semana passada: ${p.map(q => `${q.pos}º ${q.nome}`).join(', ')}.` : ''); if (!lista.length) aviso += ' Ninguém pontuou ainda. Seja o primeiro!'; } else if (!lista.length && !aviso) aviso = 'Ninguém na Liga ainda. Seja o primeiro!';
    poeLista(lista.map(p => ({ pos: p.pos, nome: p.nome, v: mil(+p.pontos || 0), eu: p.eu, sub: '' })), aviso);
  }
  function poeLista(linhas, aviso) { const l = $('tabela'); l.textContent = ''; for (const p of linhas) { const li = document.createElement('li'); if (p.eu) li.className = 'eu'; for (const [t, v] of [['b', p.pos + 'º'], ['span', String(p.nome || '?').slice(0, 14)], ['strong', p.v]]) { const x = document.createElement(t); x.textContent = v; if (t === 'span' && p.sub) { const y = document.createElement('small'); y.textContent = p.sub; x.append(y); } li.append(x); } l.append(li); } $('r-aviso').textContent = aviso; $('r-aviso').hidden = !aviso; }
  async function pintaRanking() {
    for (const a of ABAS) $('r-' + a).setAttribute('aria-pressed', a === abaRank); if (abaRank === 'geral' || abaRank === 'semana') return pintaLiga(abaRank); $('liga').hidden = true;
    const l = $('tabela'), daMare = abaRank === 'mare', eu = { id: salvo.id, nome: salvo.nome || 'Você', recorde: daMare ? MR.resumo().dist : salvo.recorde, km: salvo.metros / 1000 }; let todos = [], aviso = '';
    if (!l.children.length) $('r-aviso').textContent = 'Carregando…';
    try { todos = await (daMare ? HK.ranking.mareLista(salvo.id) : HK.ranking.lista(salvo.id)); } catch (e) { aviso = 'O ranking não respondeu agora. Este é o recorde guardado neste aparelho.'; if (eu.recorde) todos = [eu]; }
    if (abaRank !== (daMare ? 'mare' : 'viagem')) return;
    if (!aviso && !todos.length) aviso = 'Ninguém no ranking ainda. Seja o primeiro!';
    l.textContent = ''; todos.forEach((p, i) => { const li = document.createElement('li'); if (p.id === salvo.id) li.className = 'eu'; for (const [t, v] of [['b', (p.pos || i + 1) + 'º'], ['span', String(p.nome || '?').slice(0, 14)], ['strong', mil(+p.recorde || 0) + ' m']]) { const x = document.createElement(t); x.textContent = v; if (t === 'span' && !daMare) { const y = document.createElement('small'); y.textContent = praiaEm(+p.recorde || 0).nome; x.append(y); } li.append(x); } l.append(li); });
    $('r-aviso').textContent = aviso; $('r-aviso').hidden = !aviso;
  }
  function abreRanking() { if (E.modo !== 'conta') { telaDe = E.modo; abaRank = telaDe === 'fim' ? 'viagem' : telaDe === 'mare-fim' ? 'mare' : 'geral'; } $('tabela').textContent = ''; modo('ranking'); $('r-nome').value = salvo.nome || ''; $('t-ranking').querySelector('output').textContent = ''; $('r-form').hidden = CT.pode; $('r-conta').hidden = !CT.pode || !!CT.nome; Promise.all([salvo.nome && salvo.enviado !== salvo.recorde ? registra() : 0, MR.resumo().dist !== (salvo.mareEnviado || 0) ? registraMare() : 0]).then(pintaRanking); clearInterval(aoVivo); aoVivo = setInterval(() => { if (E.modo !== 'ranking') return clearInterval(aoVivo); if (!document.hidden) pintaRanking(); }, 8000); }
  $('jogar').onclick = () => { HK.som.abre(); etapas(); }; $('fecha-etapas').onclick = inicio; $('f-etapas').onclick = () => { inicio(); etapas(); }; $('pausar').onclick = pausa; $('continuar').onclick = volta; $('sair').onclick = () => { if (pausado === 'jogo') { mede('saiu', E.dist); guarda(); } inicio(); }; $('casa').onclick = $('n-casa').onclick = inicio; $('correr').onclick = $('n-denovo').onclick = correMare; $('m-pausa').onclick = pausa; $('n-loja').onclick = () => { inicio(); abreLoja(); }; $('abre-loja').onclick = $('f-loja').onclick = () => { zera(); abreLoja(); }; $('aventura').onclick = () => { HK.som.abre(); AV.mapa(); }; $('fecha-mapa').onclick = inicio; $('v-mapa').onclick = () => { inicio(); AV.mapa(); }; $('v-casa').onclick = inicio; $('k-pausa').onclick = pausa; $('x-super').onpointerdown = e => { e.preventDefault(); XT.usaSuper(); }; $('x-missil').onpointerdown = e => { e.preventDefault(); XT.usaMissil(); }; $('k-poder').onpointerdown = e => { e.preventDefault(); JT.cmd.poder(); }; $('k-atira').onpointerdown = e => { e.preventDefault(); JT.cmd.atira(); }; $('w-casa').onclick = inicio; $('w-mapa').onclick = () => JT.fases(); $('fecha-ilhas').onclick = () => { inicio(); AV.mapa(); }; $('a-pausa').onclick = pausa; $('q-pausa').onclick = pausa; $('y-casa').onclick = inicio; $('y-mapa').onclick = () => KT.pistas(); $('fecha-pistas').onclick = () => { inicio(); AV.mapa(); };
  // Versão nova no site: recarrega sozinho, só na tela inicial. Alguns navegadores reabrem a aba com a cópia antiga guardada.
  const MINHA = +((document.querySelector('script[src*="jogo.js?v="]') || { src: '' }).src.split('v=')[1] || 0); let olhou = 0;
  async function atualiza() {
    if (window.claude || !MINHA || !/^http/.test(location.protocol) || E.modo !== 'inicio' || Date.now() - olhou < 60000) return; olhou = Date.now();
    try { const r = await fetch('sw.js?agora=' + olhou, { cache: 'no-store' }); if (!r.ok) return; const n = +((await r.text()).match(/horizonkids-v(\d+)/) || [0, 0])[1]; if (n > MINHA && E.modo === 'inicio' && sessionStorage.getItem('hk.v') !== String(n)) { sessionStorage.setItem('hk.v', n); location.reload(); } } catch (e) { }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) atualiza(); });
  $('abre-conta').onclick = $('f-conta').onclick = $('r-conta').onclick = () => abreConta(); $('fecha-conta').onclick = saiConta;
  $('abre-rank').onclick = $('f-rank').onclick = $('n-rank').onclick = abreRanking; for (const a of ABAS) $('r-' + a).onclick = () => { abaRank = a; $('tabela').textContent = ''; pintaRanking(); }; $('liga').onclick = e => { const b = e.target.closest('button'); if (!b) return; HK.som.abre(); const k = b.dataset.p; inicio(); k === 'c' ? correMare() : k === 'v' ? etapas() : k === 'a' ? AV.mapa() : k === 'j' ? JT.fases() : KT.pistas(); }; $('fecha-rank').onclick = () => /^(fim|mare-fim)$/.test(telaDe) ? modo(telaDe) : inicio(); $('fecha-loja').onclick = saiLoja;
  function botaoSom() { for (const b of document.querySelectorAll('.som')) { b.textContent = HK.som.ligado ? 'Som ligado' : 'Som desligado'; b.setAttribute('aria-pressed', HK.som.ligado); } }
  for (const b of document.querySelectorAll('.som')) b.onclick = () => { HK.som.abre(); HK.som.liga(!HK.som.ligado); salvo.som = HK.som.ligado; salva(); botaoSom(); };
  HK.som.liga(salvo.som); botaoSom();
  function ajustes() { const v = salvo.volume === undefined ? 100 : salvo.volume; $('a-vol').value = v; HK.som.volume(v / 100); for (const [id, on, t] of [['a-vibra', salvo.vibra !== false, 'Vibração'], ['a-calma', calmo, 'Câmera calma']]) { $(id).textContent = `${t}: ${on ? 'sim' : 'não'}`; $(id).setAttribute('aria-pressed', on); } $('a-vibra').hidden = !navigator.vibrate; }
  $('a-vol').oninput = () => { salvo.volume = +$('a-vol').value; grava(); ajustes(); }; $('a-vol').onchange = () => HK.som.moeda(3); $('a-vibra').onclick = () => { salvo.vibra = salvo.vibra === false; grava(); ajustes(); HK.vibra(40); }; $('a-calma').onclick = () => { salvo.calma = calmo = !calmo; grava(); ajustes(); }; ajustes();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(); if (MR && MR.S && !MR.S.contado) MR.guarda(); CT.envia(); HK.medeJa(salvo.id); } else CT.abre(); }); addEventListener('blur', pausa);
  if (toque) $('teclas').hidden = true;

  // ---------- laço principal ----------
  let antes = 0, soma = 0, quadros = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const real = (agora - antes) / 1000; antes = agora; let dt = min(.06, max(0, real));
    if (XT) XT.pinta(E.modo); if (E.modo === 'pausa') return;
    if (/^(jogo|mare|jet)$/.test(E.modo) && real < .3 && !HK.teste) { soma += real; if (++quadros === 90) { const m = soma / 90; if (m > .024 && dpr > 1) { dpr = max(1, dpr - .5); ajusta(); } else if (m > .03 && R.shadowMap.enabled && !HK.teste) { W.sol.castShadow = false; } soma = quadros = 0; } }
    if (AV.S && /^fase/.test(E.modo)) { const q = salvo.usa.cao && HK.item(salvo.usa.cao); let r = dt; while (r > 0 && E.modo === 'fase') { const p = min(r, 1 / 90); AV.passo(p); r -= p; } if (E.modo !== 'fase') AV.S.t += dt; MR.segue(AV.S, q ? q.cao : '', AV.S.t, dt); AV.desenha(dt, larg, alt); return; }
    if (KT.S && /^kart(-fim)?$/.test(E.modo)) { let r = dt; while (r > 0 && E.modo === 'kart') { const p = min(r, 1 / 60); KT.passo(p); r -= p; } if (E.modo === 'kart') KT.hud(); KT.desenha(dt, larg, alt, real); return; }
    if (JT.S && /^jet/.test(E.modo)) { let r = dt; while (r > 0 && E.modo === 'jet') { const p = min(r, 1 / 90); JT.passo(p); r -= p; } if (E.modo === 'jet') JT.hud(); JT.desenha(dt, larg, alt); return; }
    if (MR.S && (/^mare/.test(E.modo) || fimMare())) { let r = dt; while (r > 0 && E.modo === 'mare') { const p = min(r, 1 / 90); MR.passo(p); r -= p; } if (E.modo === 'mare') MR.hud(); MR.desenha(dt); return; }
    E.t += dt; if (E.modo === 'jogo') { let r = dt; while (r > 0 && E.modo === 'jogo') { const p = min(r, 1 / 90); passo(p); r -= p; } hud(); }
    desenha(dt);
  }
  const fontes = document.fonts ? Promise.race([document.fonts.load("60px 'Lilita One'"), new Promise(r => setTimeout(r, 2500))]).catch(() => 0) : 0;
  Promise.all([HK.criaMascote(), fontes]).then(([m]) => {
    M = m; cena.add(M.grupo); pipa = W.faz.pipa(); M.grupo.add(pipa); A = HK.criaArmario(M); A.veste(salvo.usa); grava(); HK.ranking.abre(); AV = HK.criaAventura({ cena, cam, W, M, salvo, salva, modo, aviso, calmo, liberaRaros, armario: () => A, jet: () => JT.fases(), kart: () => KT.pistas(), render: () => R.render(cena, cam) }); XT = HK.criaExtras({ W, cena, salvo, salva, aviso, palavra: C.palavra, calmo: () => calmo }); JT = HK.criaJet({ extras: () => XT, cena, cam, W, M, salvo, salva, modo, aviso, toque, casa: () => { inicio(); MR.palco(''); }, calmo: () => calmo, liberaRaros, vibra: n => HK.vibra(n), armario: () => A, limpaTela: () => $('aviso').classList.remove('vai'), carona: (...a) => { const q = salvo.usa.cao && HK.item(salvo.usa.cao); MR.carona(q ? q.cao : '', ...a); }, render: () => R.render(cena, cam) }); KT = HK.criaKart({ cena, cam, W, M, salvo, salva, modo, aviso, toque, casa: () => { inicio(); MR.palco(''); }, calmo: () => calmo, liberaRaros, vibra: n => HK.vibra(n), armario: () => A, limpaTela: () => $('aviso').classList.remove('vai'), R, grava, resolucao: v => { dpr = v; ajusta(); } }); MR = HK.criaMare({ extras: () => XT, cena, cam, W, M, salvo, salva, modo, aviso, liberaRaros, registra: () => registraMare(), toque, praia: CASA, calmo: () => calmo, modoAtual: () => fimMare() ? 'mare-fim' : E.modo, armario: () => A, limpaTela: () => $('aviso').classList.remove('vai'), render: () => R.render(cena, cam) }); LG = HK.criaLiga({ salvo, grava, pode: CT.pode, corrida: () => MR.resumo().dist, ir: () => abreRanking() }); LG.confere(); grava(); zera(); inicio(); atualiza(); { let i = 0; const l = ['dunas', 'vila', 'mangue', 'falesia', 'coqueiral', 'piscina'], prox = () => { if (E.modo === 'jogo' || E.modo === 'fase' || E.modo === 'mare' || E.modo === 'kart') return setTimeout(prox, 1500); W.prepara(l[i++]); if (i < l.length) setTimeout(prox, 350); }; setTimeout(prox, 900); } $('carrega').remove(); HK.mede(salvo.id, 'abriu'); CT.abre().then(pendente); addEventListener('online', pendente);
    HK.jogo = { E, AV, MR, JT, KT, XT, get LG() { return LG; }, cmd, pausa, volta, comeca, passo, desenha, salvo, ver: () => ({ obs, itens, moedas }) };
    requestAnimationFrame(t => { antes = t; quadro(t); });
  }).catch(e => { console.error(e); $('carrega').textContent = 'Não foi possível abrir o jogo neste navegador.'; });
}
