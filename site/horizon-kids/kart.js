// Horizon Kart: corrida em circuito com 5 rivais. Direção livre, derrapagem que vira turbo, caixas de item, rampas e 3 voltas.
// Cada kart guarda: i/f = ponto da pista e fração, d = distância do centro, h = rumo, m = rumo do movimento, v = velocidade.
{
  const T = THREE, { sin, cos, PI, min, max, abs, floor, random, hypot, exp, atan2 } = Math, $ = id => document.getElementById(id), lim = v => max(0, min(1, v)), sorteia = l => l[floor(random() * l.length)], ang = a => atan2(sin(a), cos(a));
  const AZ = '#0046dc', OU = '#ffce34', BR = '#ffffff', CO = '#ff5a3c', ROXO = '#8b4dff', VOLTAS = 3;
  // vmax = velocidade; rival = fração da velocidade do jogador; ajuda = direção assistida; caca = quanto os rivais usam itens
  const MODOS = [
    { nome: 'Fácil', vmax: 23, rival: [.77, .87], ajuda: .9, caca: .45, premio: 1 },
    { nome: 'Intermediário', vmax: 28, rival: [.835, .94], ajuda: .4, caca: .8, premio: 1.5, novo: 'Mais velocidade e rivais espertos' },
    { nome: 'Difícil', vmax: 33, rival: [.91, .99], ajuda: .15, caca: 1.15, premio: 2, novo: 'Velocidade máxima, e o Rei Tubarão entra na pista' }
  ];
  const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
  // HORIZONTAL: cada letra é um poder (os dois O têm cores e poderes próprios)
  const ITENS = {
    super: { l: 'H', nome: 'Horizontal Gigante', curto: 'Gigante', faz: 'Gigante e invencível', c: '#0046dc', t: BR, i: svg('<path d="M4 2h6v7h4V2h6v20h-6v-7h-4v7H4z"/>') },
    onda: { l: 'O', nome: 'Onda', curto: 'Onda', faz: 'Derruba quem está na frente', c: '#12b5e8', t: BR, i: svg('<path d="M1 21V13C2 5 8 1 15 2c5 1 8 5 7 9-1 3-5 4-7 1 3 0 3-4 0-4-4 0-5 5-3 8 2 4 7 5 11 5z"/>') },
    preco: { l: 'R', nome: 'Raio Preço Baixo', curto: 'Raio', faz: 'Encolhe os rivais da frente', c: '#ffce34', t: AZ, i: svg('<path d="M13 0 3 14h7l-2 10 12-15h-8z"/>') },
    ima: { l: 'I', nome: 'Ímã', curto: 'Ímã', faz: 'Puxa moedas e cola no rival', c: '#ff4b5c', t: BR, i: svg('<path d="M3 2h6v10a3 3 0 0 0 6 0V2h6v10a9 9 0 0 1-18 0zM3 4h6v3H3zM15 4h6v3h-6z" fill-rule="evenodd"/>') },
    acai: { l: 'Z', nome: 'Zum', curto: 'Turbo', faz: 'Turbo de açaí', c: '#8b2fc9', t: BR, i: svg('<path d="M4 9h16l-2 11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM3 5q9-7 18 0v3H3z"/>') },
    bolha: { l: 'O', nome: 'Proteção UV', curto: 'Proteção', faz: 'Escudo contra um golpe', c: BR, t: AZ, i: svg('<path d="M12 1 21 4v8c0 6-4 9-9 11-5-2-9-5-9-11V4z"/>') },
    nevasca: { l: 'N', nome: 'Nevasca', curto: 'Nevasca', faz: 'Congela quem está perto', c: '#9be7ff', t: '#0a2a8a', i: svg('<path d="M11 0h2v5l3-2 1 2-4 3v3l3-2 1-4 2 1v3l4-2 1 2-4 2 3 2-1 2-4-1-3 2 3 2 4-1 1 2-3 2 4 2-1 2-4-2v3l-2 1-1-4-3-2v3l4 3-1 2-3-2v4h-2v-4l-3 2-1-2 4-3v-3l-3 2-1 4-2-1v-3l-4 2-1-2 4-2-3-2 1-2 4 1 3-2-3-2-4 1-1-2 3-2-4-2 1-2 4 2V6l2-1 1 4 3 2V8L7 5l1-2 3 2z"/>') },
    trio: { l: 'T', nome: 'Três Cocos', curto: 'Cocos', faz: 'Atire nos rivais', c: '#2f9e44', t: BR, i: svg('<circle cx="7" cy="8" r="5.500"/><circle cx="17" cy="8" r="5.500"/><circle cx="12" cy="17" r="5.500"/>') },
    poca: { l: 'A', nome: 'Armadilha', curto: 'Armadilha', faz: 'Protetor escorregadio para trás', c: '#ff8f1f', t: BR, i: svg('<path d="M9 1h6v4h2v6l2 3q4 1 4 4c0 3-5 5-11 5S1 21 1 18q0-3 4-4l2-3V5h2z"/>') },
    missil: { l: 'L', nome: 'Lança-míssil', curto: 'Míssil', faz: 'Persegue o rival da frente', c: '#14213f', t: OU, i: svg('<path d="M12 0c4 3 5 7 5 11v4l4 4v3l-6-2h-6l-6 2v-3l4-4v-4c0-4 1-8 5-11z"/>') }
  }, NOME = Object.keys(ITENS), TODAS = 1023;
  const ELENCO = [{ k: 'theo', nome: 'Theo', c: ['#ff8f3c', '#ffffff'] }, { k: 'pingo', nome: 'Pingo', c: ['#22263a', '#ff5a3c'] }, { k: 'siri', nome: 'Siri Zangado', c: ['#d9261c', '#ffce34'] }, { k: 'gaivota', nome: 'Capitã Gaivota', c: ['#5fb7ff', '#ffffff'] }, { k: 'polvo', nome: 'Polvo Batuqueiro', c: ['#8b4dff', '#ffce34'] }, { k: 'tubarao', nome: 'Rei Tubarão', c: ['#2f4f78', '#ffce34'] }];

  HK.criaKart = ctx => {
    const { cena, cam, W, M, salvo, salva, modo, aviso } = ctx, V = HK.KARTV.criaVisual({ R: ctx.R, cena, cam, W, salvo, ajusta: ctx.resolucao }); let S = null, G = null, t = 0, corte = true, pecas = null, g = 0, vendo = 0; const po = (x, y, z, c, n, f = 4) => W.solta(x, y, z, c, n, f), pistasFeitas = {};
    const fs = () => (salvo.kart && salvo.kart.f) || {}, NP = HK.KART.PISTAS.length, feitas = m => HK.KART.PISTAS.filter((_, i) => fs()[m * 10 + i]).length, aberto = m => m === 0 || feitas(m - 1) === NP, livre = (n, m = g) => aberto(m) && (n === 0 || !!fs()[m * 10 + n - 1]);

    // ---------- montagem ----------
    function piloto(q) { const o = q.k === 'theo' ? HK.caes.lulu() : q.k === 'pingo' ? HK.caes.salsicha() : HK.JET.chefe(q.k, { siri: .42, gaivota: .5, polvo: .46, tubarao: .62 }[q.k]); if (/theo|pingo/.test(q.k)) { o.scale.setScalar(.92); o.position.set(0, .48, .28); } else o.position.set(0, { siri: .42, gaivota: .3, polvo: .5, tubarao: .35 }[q.k], .3); o.rotation.y = PI; return o; }
    function prepara() {
      if (G) return; G = new T.Group();
      const eu = HK.KART.kart(); G.add(eu); const rivais = ELENCO.map((q, i) => { const o = HK.KART.kart(q.c[0], q.c[1], String(i + 2)), pil = piloto(q); o.userData.corpo.add(pil); o.visible = false; G.add(o); return { o, pil, q }; });
      const faz = (n, f) => Array.from({ length: n }, () => { const o = f(); o.visible = false; G.add(o); return o; }), caixas = Array.from({ length: 4 }, () => NOME.map(k => { const o = HK.KART.letra(ITENS[k].l, ITENS[k].c, ITENS[k].t); o.visible = false; G.add(o); return o; })).flat(), ondas = faz(3, HK.KART.onda), gelos = faz(6, HK.KART.gelo), cocos = faz(8, () => { const o = HK.JET.M.coco(); o.scale.setScalar(1.15); return o; }), pocas = faz(10, HK.KART.poca), misseis = faz(4, HK.missilModelo), siris = faz(4, () => { const o = W.faz.siri(); o.scale.setScalar(1.5); return o; });
      const moedas = new T.InstancedMesh(W.moedas.geometry, W.moedas.material, 80); moedas.frustumCulled = false; moedas.castShadow = true; G.add(moedas);
      const bolhas = faz(7, () => { const o = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshLambertMaterial({ color: '#ffe48a', emissive: '#7a5200', transparent: true, opacity: .28, depthWrite: false })); o.frustumCulled = false; return o; });
      pecas = { eu, rivais, caixas, cocos, pocas, misseis, siris, moedas, bolhas, ondas, gelos };
    }
    function limpa() { if (!S) return; V.desliga(); if (S.P) G.remove(S.P.g); cena.remove(G); S = null; HK.som.motor(0); W.mundo.visible = true; W.sol.target.position.set(0, 0, -7); M.grupo.rotation.set(0, 0, 0); M.grupo.quaternion.identity(); M.grupo.position.set(0, 0, 0); M.grupo.scale.setScalar(1); M.grupo.visible = true; M.mat.emissive.setRGB(0, 0, 0); M.gira.rotation.x = 0; if (nev) { cena.fog.near = nev[0]; cena.fog.far = nev[1]; } }
    let nev = null;

    function comeca(n = 0, m = g) {
      limpa(); prepara(); g = m; cena.add(G); W.mundo.visible = false; ctx.armario().veste(salvo.usa); corte = true; const def = HK.KART.PISTAS[n], P = pistasFeitas[n] = pistasFeitas[n] || HK.KART.monta(def, W), D = MODOS[g]; G.add(P.g); nev = nev || [cena.fog.near, cena.fog.far];
      const el = [0, 1, 2, 3, g > 1 ? 5 : 4], ordem = el.slice().sort(() => random() - .5), karts = [];
      const novo = (nome, o, k, vaga) => { const i = P.N - 5 - floor(vaga / 2) * 4 - (vaga % 2) * 2, d = (vaga % 2 ? 1 : -1) * P.w * .42, q = P.P[i], h = atan2(q.tx, -q.tz); return { nome, o, k, x: q.x + q.nx * d, z: q.z + q.nz * d, y: q.y, alt: 0, vy: 0, h, m: h, v: 0, i, f: 0, d, volta: -1, st: 0, der: 0, carga: 0, turbo: 0, forca: 1, roda: 0, gira: 0, inv: 0, mini: 0, sup: 0, bolha: 0, item: null, reserva: null, gelo: 0, ima: 0, usos: 0, pos: 1, fim: 0, moedas: 0, raio: 1, giroT: 0, tq: 0, pula: 0 }; };
      karts.push({ ...novo('Você', pecas.eu, 'eu', 5), eu: true }); ordem.forEach((e, v) => { const r = pecas.rivais[e]; karts.push({ ...novo(r.q.nome, r.o, r.q.k, v), pil: r.pil, cor: r.q.c[0], alvo: 0, alvoT: 0, base: D.rival[0] + (D.rival[1] - D.rival[0]) * (1 - v / 4) + (r.q.k === 'tubarao' ? .01 : 0), usaT: 0 }); }); pecas.rivais.forEach(r => r.o.visible = false); karts.forEach(k => k.o.visible = true);
      S = { n, g, D, P, def, karts, eu: karts[0], t: 0, tempo: 0, conta: 3.6, acabou: 0, tf: 0, itens: [], pocas: [], tiros: [], ondas: [], moedas: [], siris: [], ganhas: 0, treme: 0, melhor: 0, inicioV: 0, chegada: [], solo: 0, largou: 0, cont: 0 };
      for (const c of def.caixas) for (let j = 0; j < 10; j++) { const u = j / 4.5 - 1; S.itens.push({ i: floor(c * P.N) + (1 - u * u) * .9, d: u * P.w * .91, some: 0, k: NOME[j], j }); }
      for (let s = 20; s < P.N - 8; s += 34) { const d = sin(s * 1.7) * P.w * .6; for (let j = 0; j < 5; j++) S.moedas.push({ i: s + j * 1, d, some: 0 }); } S.moedas = S.moedas.slice(0, 80);
      def.siris.forEach((c, j) => S.siris.push({ i: floor(c * P.N), f: j * 2, d: 0 })); for (const k of ['caixas', 'cocos', 'pocas', 'misseis', 'siris', 'bolhas', 'ondas', 'gelos']) pecas[k].forEach(o => o.visible = false);
      V.liga(S); mapaBase(); modo('kart'); hud(true); HK.som.abre(); HK.som.ritmo(1.1); $('q-dica').hidden = false; $('q-dica').textContent = ctx.toque ? 'Arraste o dedo para os lados para dirigir. Segure Derrapar nas curvas e solte para o turbo!' : 'Setas dirigem. Segure espaço na curva e solte para o turbo. X usa o item.'; cmd.st = 0; cmd.der = false; document.activeElement.blur();
    }

    // ---------- pista ----------
    const pt = i => S.P.P[((i % S.P.N) + S.P.N) % S.P.N], prog = k => k.volta * S.P.N + k.i + k.f, chaoEm = k => { const a = pt(k.i), b = pt(k.i + 1); return a.y + (b.y - a.y) * k.f; };
    const mundoDe = (i, d) => { const a = pt(floor(i)), b = pt(floor(i) + 1), f = i - floor(i), x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f; return { x: x + a.nx * d, z: z + a.nz * d, y: a.y + (b.y - a.y) * f }; };
    function localiza(k) {
      const N = S.P.N; let m = 1e9, mi = k.i; for (let j = -5; j <= 7; j++) { const q = pt(k.i + j), e = (q.x - k.x) ** 2 + (q.z - k.z) ** 2; if (e < m) { m = e; mi = k.i + j; } }
      const q = pt(mi); let f = ((k.x - q.x) * q.tx + (k.z - q.z) * q.tz) / S.P.ds; if (f < 0) { mi--; f += 1; } f = lim(f); if (mi >= N) { mi -= N; k.volta++; passouVolta(k); } else if (mi < 0) { mi += N; k.volta--; } k.i = mi; k.f = min(.999, f); const a = pt(mi); k.d = (k.x - a.x) * a.nx + (k.z - a.z) * a.nz;
    }
    function passouVolta(k) {
      if (k.volta >= VOLTAS && !k.fim) { k.fim = S.tempo; S.chegada.push(k); if (k.eu) termina(); return; } if (!k.eu || k.volta < 1 || k.volta <= (k.maxV || 0)) return; k.maxV = k.volta; const tv = S.tempo - S.inicioV; S.inicioV = S.tempo; if (!S.melhor || tv < S.melhor) S.melhor = tv; HK.som.letra(); aviso(k.volta === VOLTAS - 1 ? 'Última volta!' : `Volta ${k.volta + 1}`, relogio(tv)); if (k.volta === VOLTAS - 1) HK.som.ritmo(1.28);
    }
    const relogio = s => `${floor(s / 60)}:${String((s % 60).toFixed(1)).padStart(4, '0').replace('.', ',')}`;

    // ---------- comandos ----------
    const cmd = { st: 0, tecla: 0, der: false, lado(d) { cmd.tecla = d; }, derrapa(on) { if (S && S.conta > 0 && on) S.cedo = S.conta; cmd.der = on; }, item() { if (S && !S.acabou && S.conta <= 0) usa(S.eu); } };

    // ---------- itens ----------
    const pegaLivre = l => l.find(o => !o.visible);
    function usa(k) {
      if (!k.item || k.gira > 0 || k.gelo > 0) return; const it = k.item, eu = k.eu, mostra = eu || abs(prog(k) - prog(S.eu)) < 30; if (eu) ctx.vibra(40);
      if (it === 'acai') { impulso(k, 1.5, 1.45); if (mostra) HK.som.fogo(); } if (it === 'bolha') { k.bolha = 9; if (mostra) HK.som.poder(); }
      if (it === 'coco' || it === 'trio') { S.tiros.push({ tipo: 'coco', dono: k, i: k.i + k.f + 1.4, d: k.d, vd: sin(ang(k.h - rumo(k))) * 26, v: max(24, k.v) + 17, t: 0, o: null }); if (mostra) HK.som.jato(); }
      if (it === 'missil') { const al = S.karts.filter(o => o !== k && !o.fim && prog(o) > prog(k)).sort((a, b) => prog(a) - prog(b))[0]; S.tiros.push({ tipo: 'missil', dono: k, alvo: al, i: k.i + k.f + 1.4, d: k.d, vd: 0, v: max(24, k.v) + 22, t: 0, o: null }); if (mostra) HK.som.fogo(); if (al && al.eu) { aviso('Míssil atrás de você!', 'Use um item ou derrape'); HK.som.buzina(); } }
      if (it === 'poca') { const o = pegaLivre(pecas.pocas); if (o) S.pocas.push({ o, i: k.i + k.f - 2.2, d: k.d, t: 0, dono: k }); if (mostra) HK.som.agua(); }
      if (it === 'preco') { HK.som.trovao(); S.treme = .3; for (const o of S.karts) if (o !== k && prog(o) > prog(k) && !o.sup && !(o.bolha > 0)) { o.mini = 4.5; po(o.x, o.y + 1, o.z, OU, 8, 5); } if (eu) aviso('Raio Preço Baixo!', 'Os rivais da frente encolheram'); else if (S.eu.mini > 4) aviso('Raio Preço Baixo!', k.nome + ' encolheu você'); }
      if (it === 'super') { k.sup = k.pos === 1 ? 4.5 : 7; impulso(k, .6, 1.3); if (mostra) HK.som.heroi(); if (eu) aviso('Horizontal Gigante!', 'Ninguém segura você'); }
      if (it === 'onda') { const o = pegaLivre(pecas.ondas); if (o) { o.visible = true; S.ondas.push({ o, dono: k, p: prog(k) + 2, v: max(24, k.v) + 15, t: 0, pegou: new Set([k]) }); } if (mostra) { HK.som.mare(); HK.som.agua(); } if (eu) aviso('Onda Horizontal!', ''); }
      if (it === 'ima') { k.ima = 8; if (mostra) HK.som.poder(); if (eu) aviso('Ímã!', 'As moedas vêm até você'); }
      if (it === 'nevasca') { if (mostra) HK.som.gelo(); let n = 0; for (const o of S.karts) if (o !== k && !o.fim && abs(prog(o) - prog(k)) * S.P.ds < 32 && !(o.sup > 0) && !(o.inv > 0)) { if (o.bolha > 0) { o.bolha = 0; o.inv = 1; continue; } o.gelo = 2.3; o.inv = 3.4; o.turbo = o.der = o.carga = 0; n++; if (o.eu) { aviso('Congelou!', k.nome + ' usou a Nevasca'); ctx.vibra(80); } } for (let i = 0; i < 26; i++) { const a = random() * 6.3; V.solta.n(k.x, k.y + 1, k.z, cos(a) * 22, random() * 4, sin(a) * 22, 1.1, .5, [.8, .95, 1.05], 1); } if (eu) aviso('Nevasca!', n ? `${n} ${n > 1 ? 'rivais congelados' : 'rival congelado'}` : 'Ninguém por perto'); }
      if (it === 'trio' && ++k.usos < 3) { if (eu) hud(); return; } k.usos = 0; k.item = k.reserva; k.reserva = null; if (eu) hud();
    }
    const rumo = k => { const q = pt(k.i); return atan2(q.tx, -q.tz); };
    function impulso(k, s, f) { k.turbo = max(k.turbo, s); k.forca = f; if (k.eu) { HK.som.desliza(); } }
    function bateu(k, de) { // perde o controle
      if (k.gira > 0 || k.inv > 0 || k.sup > 0) return false; if (k.bolha > 0) { k.bolha = 0; k.inv = 1; HK.som.quebra(); po(k.x, k.y + 1, k.z, OU, 14, 6); return true; }
      k.gira = 1.15; k.inv = 2.6; k.v *= .25; k.turbo = 0; k.der = k.carga = 0; for (const c of [OU, BR, CO]) po(k.x, k.y + 1, k.z, c, 6, 6); if (k.eu) { HK.som.bate(); ctx.vibra(100); S.treme = .4; const p = min(3, S.ganhas); S.ganhas -= p; } else if (de && de.eu) { HK.som.quebra(); aviso('Acertou!', k.nome); } return true;
    }

    // ---------- física ----------
    function anda(k, dt) {
      const D = S.D, livreK = S.conta <= 0; for (const c of ['turbo', 'gira', 'inv', 'mini', 'sup', 'bolha', 'pula', 'gelo', 'ima']) k[c] = max(0, k[c] - dt); 
      const off = abs(k.d) > S.P.w + .6 && k.alt < .2, lento = off && !(k.turbo > 0 || k.sup > 0) ? .52 : 1, V = D.vmax * (k.eu ? (S.acabou || S.t - max(k.mexeu || 0, 3.6) < 5 ? 1 : .7) * (1 + min(10, S.ganhas) * .004) : k.fator || 1) * lento * (k.mini > 0 ? .68 : 1) * (k.sup > 0 ? 1.16 : 1) * (k.turbo > 0 ? k.forca : 1) * (k.gelo > 0 ? .22 : 1) * (k.ima > 0 && S.karts.some(o => o !== k && prog(o) > prog(k) && prog(o) - prog(k) < 24) ? 1.13 : 1);
      if (!livreK) { k.v = 0; } else if (k.gira > 0) k.v += (0 - k.v) * (1 - exp(-dt * 1.2)); else k.v += (V - k.v) * (1 - exp(-dt * (k.gelo > 0 ? 7 : V > k.v ? (k.turbo > 0 ? 5 : 1.15 + .9 * (1 - k.v / V)) : 2.2)));
      // direção
      const st = k.gira > 0 ? 0 : k.st, pega = lim(k.v / 9); k.stv = (k.stv || 0) + (st - (k.stv || 0)) * (1 - exp(-dt * 11)); let giro = k.stv * 1.95 * pega;
      if (k.der) { giro = (k.der * 1.14 + k.stv * .96) * pega; if (k.alt < .1) { k.carga += dt * (.75 + .6 * max(0, k.stv * k.der)); } }
      k.h += giro * dt; const grip = k.alt > .1 ? 1.2 : k.der ? 2.7 : off ? 5 : 9; k.m += ang(k.h - k.m) * (1 - exp(-dt * grip));
      k.x += sin(k.m) * k.v * dt; k.z -= cos(k.m) * k.v * dt; localiza(k);
      // barreira: desliza na borda e perde um pouco de velocidade
      const B = S.P.w + S.P.borda - (S.P.def.cerca ? .7 : 1); if (abs(k.d) > B) { const s = k.d > 0 ? 1 : -1, q = pt(k.i), e = abs(k.d) - B; k.x -= q.nx * s * e; k.z -= q.nz * s * e; k.d = s * B; const r = rumo(k), a = ang(k.m - r); if (a * s > 0) { k.v *= 1 - min(.5, abs(sin(a)) * .55); k.raspou = S.t; k.m = r - s * .06; k.h = r + ang(k.h - r) * .45 - s * .05; if (k.eu && !(k.bt > S.t - .4)) { k.bt = S.t; HK.som.raspa(); S.treme = .15; } } }
      // altura, rampas e turbos da pista
      const ch = chaoEm(k); if (k.alt > 0 || k.vy > 0) { k.vy -= 27 * dt; k.alt += k.vy * dt; if (k.alt <= 0) { k.alt = 0; k.vy = 0; if (k.truque) { k.truque = 0; impulso(k, .8, 1.32); if (k.eu) { HK.som.sequencia(); aviso('Manobra!', 'Turbo na descida'); } } k.caiu = S.t; } } k.y = ch + k.alt;
      for (const r of S.P.rampas) if (k.alt < .2 && k.vy <= 0 && abs(k.i - r.i) < 2 && hypot(k.x - r.x, k.z - r.z) < 2.6 && abs(k.d - r.d) < r.r && k.v > 8) { k.vy = 7.5 + k.v * .13; k.alt = .9; k.giroT = 0; if (k.eu) { HK.som.pulo(1); S.noAr = S.t; } else if (random() < .6) k.truque = 1; }
      for (const r of S.P.turbos) if (k.alt < .3 && hypot(k.x - r.x, k.z - r.z) < 2.6 && k.turbo < .8) { impulso(k, 1, 1.38); if (k.eu) HK.som.fogo(); }
      if (k.truque) k.giroT += dt;
    }
    function dirige(dt) { // jogador
      const k = S.eu, D = S.D; let st = cmd.tecla || cmd.st; const r = rumo(pegaAdiante(k, 5)), parado = S.t - (k.mexeu || 0); if (st || cmd.der) k.mexeu = S.t; const ajuda = D.ajuda * (parado < 2 ? 1 : max(.12, 1 - (parado - 2) * .5)); // a ajuda é para quem dirige
      if (abs(st) < .12 && !k.der) st = max(-1, min(1, (ang(r - k.h) * 2.4 - k.d / S.P.w * .5) * ajuda)); else if (abs(k.d) > S.P.w * .8 && st * k.d > 0) st *= 1 - ajuda * .75; k.st = max(-1, min(1, st));
      if (cmd.der && !k.der && k.alt < .1 && abs(k.st) > .25 && k.v > 9 && k.gira <= 0) { k.der = k.st > 0 ? 1 : -1; k.carga = 0; k.vy = 3.2; k.alt = .01; HK.som.lado(); } if (cmd.der && k.alt > .5 && !k.truque && S.t - (S.noAr || -9) < 1.2 && !k.der) { k.truque = 1; k.giroT = 0; HK.som.espada(); }
      if (k.der && (!cmd.der || k.v < 7 || k.gira > 0)) { const n = nivel(k); if (n && k.gira <= 0) { impulso(k, [0, .7, 1.15, 1.8][n], [0, 1.3, 1.36, 1.44][n]); HK.som.fogo(); if (n > 1) ctx.vibra(40); } k.der = 0; k.carga = 0; }
    }
    const nivel = k => k.carga > 2.7 ? 3 : k.carga > 1.6 ? 2 : k.carga > .75 ? 1 : 0, pegaAdiante = (k, n) => ({ i: k.i + n });
    function pensa(k, dt) { // rivais (e o jogador depois da chegada)
      const N = S.P.N; if ((k.alvoT = (k.alvoT || 0) - dt) <= 0) { k.alvoT = 1.2 + random() * 2; k.alvo = (random() * 2 - 1) * S.P.w * .62; if (!k.reserva && random() < .6) { const c = S.itens.filter(c => !c.some && ((c.i - k.i + N) % N) < 26 && ((c.i - k.i + N) % N) > 3); if (c.length) k.alvo = sorteia(c).d; } }
      let al = k.alvo || 0; for (const p of S.pocas) { const e = (p.i - k.i - k.f + N) % N; if (e < 9 && abs(p.d - k.d) < 1.8) al = p.d > 0 ? p.d - 3.4 : p.d + 3.4; } for (const o of S.karts) if (o !== k) { const e = prog(o) - prog(k); if (e > 0 && e < 4 && abs(o.d - k.d) < 1.8) al = o.d > 0 ? o.d - 3 : o.d + 3; }
      const ad = 3 + k.v * .17, cv = pt(floor(k.i + ad * 1.4)).curva; al += cv * 55; al = max(-S.P.w * .85, min(S.P.w * .85, al)); const q = mundoDe(k.i + k.f + ad, al), a = ang(atan2(q.x - k.x, -(q.z - k.z)) - k.h); k.st = max(-1, min(1, a * 2.6));
      if (k.eu) return; const dif = (prog(S.eu) - prog(k)) * S.P.ds; let f = k.base; f += dif > 0 ? min(.13, dif * .0016) : max(-.19, dif * .0021); k.fator = k.fim ? .8 : f * (1 - min(.1, abs(cv) * 1.3) * (1 - S.g * .3)); // perto do jogador, sempre
      if (k.item && !k.fim && (k.usaT -= dt) <= 0) { const fr = S.karts.some(o => o !== k && prog(o) - prog(k) > 2 && prog(o) - prog(k) < 22 && abs(o.d - k.d) < 3.5); const perto = S.karts.some(o => o !== k && abs(prog(o) - prog(k)) < 14); if ((/trio|onda/.test(k.item) && !fr && random() < .9) || (k.item === 'nevasca' && !perto)) k.usaT = .5; else { usa(k); k.usaT = .8; } }
    }
    // A letra vira poder na hora; com um já na mão, a segunda fica de reserva. O nome completo vale prêmio, e continua de uma corrida para outra
    function pegaLetra(k, c) {
      const it = ITENS[c.k]; if (!k.item) { k.item = c.k; k.usos = 0; if (!k.eu) k.usaT = 1.2 + random() * 4 / S.D.caca; } else if (!k.reserva) k.reserva = c.k; if (!k.eu) return;
      HK.som.letra(); const s = salvo.kart = salvo.kart || {}; s.l = (s.l || 0) | 1 << c.j; if (s.l === TODAS) { s.l = 0; S.cheio = 2.2; S.ganhas += 100; k.sup = 9; impulso(k, 2, 1.35); HK.som.festa(); HK.som.heroi(); ctx.vibra(150); aviso('HORIZONTAL!', 'Nome completo: gigante e +100 moedas'); for (const e of [AZ, OU, BR, CO]) po(k.x, k.y + 2, k.z, e, 14, 8); } else aviso(`${it.l}: ${it.curto}!`, it.faz); ctx.grava(); hud(true);
    }
    function passo(dt) {
      t += dt; S.t += dt; S.treme = max(0, S.treme - dt); if (S.conta > 0) { const a = Math.ceil(S.conta - .6); S.conta -= dt; const b = Math.ceil(S.conta - .6); if (b !== a && b >= 0) { const c = $('q-conta'); c.hidden = false; c.textContent = b > 0 ? b : 'Já!'; c.className = 'num' + (b ? '' : ' vai'); b > 0 ? HK.som.lado() : HK.som.festa(); if (!b) S.conta = 0; } if (S.conta <= 0 && !S.largou) { S.largou = 1; HK.som.musica(true); setTimeout(() => $('q-conta').hidden = true, 700); if (S.cedo && S.cedo < 1.6 && S.cedo > .6 && cmd.der) { impulso(S.eu, 1.3, 1.4); aviso('Largada perfeita!', ''); } cmd.der = false; } } else if (!S.acabou) S.tempo += dt; else S.tempo += dt;
      if (S.largou && S.tempo > 9 && !$('q-dica').hidden) $('q-dica').hidden = true;
      if (S.acabou || ctx.auto) pensa(S.eu, dt); else dirige(dt); for (const k of S.karts) { if (!k.eu) pensa(k, dt); anda(k, dt); }
      // encontrões
      for (let a = 0; a < S.karts.length; a++) for (let b = a + 1; b < S.karts.length; b++) { const p = S.karts[a], q = S.karts[b], dx = q.x - p.x, dz = q.z - p.z, e = hypot(dx, dz), r = (p.sup > 0 ? 2.1 : p.mini > 0 ? .8 : 1.15) + (q.sup > 0 ? 2.1 : q.mini > 0 ? .8 : 1.15); if (e < r && e > .01 && abs(p.alt - q.alt) < 1.4) { if (p.sup > 0 && !q.sup) bateu(q, p); if (q.sup > 0 && !p.sup) bateu(p, q); const s = (r - e) / 2 / e, wp = p.mini > 0 ? 1.5 : 1, wq = q.mini > 0 ? 1.5 : 1; p.x -= dx * s * wp; p.z -= dz * s * wp; q.x += dx * s * wq; q.z += dz * s * wq; if ((p.eu || q.eu) && !(S.enc > S.t - .5)) { S.enc = S.t; HK.som.raspa(); po((p.x + q.x) / 2, p.y + .6, (p.z + q.z) / 2, OU, 4, 3); } } }
      // caixas, moedas, siris, poças
      for (const c of S.itens) { if (c.some > 0) { c.some -= dt; continue; } const q = mundoDe(c.i, c.d); for (const k of S.karts) if (hypot(k.x - q.x, k.z - q.z) < 1.5 && k.alt < 1.8 && !(k.pegou > S.t - .5) && !S.itens.some(e => e !== c && !(e.some > 0) && abs(e.i - c.i) < 3 && abs(e.d - k.d) < abs(c.d - k.d))) { k.pegou = S.t; c.some = 4; if (k.eu || abs(prog(k) - prog(S.eu)) < 20) { HK.som.quebra(); for (const e of [ITENS[c.k].c, ITENS[c.k].t]) po(q.x, q.y + 1.2, q.z, e, 8, 6); } if (!k.fim) pegaLetra(k, c); break; } }
      for (const m of S.moedas) { if (m.some > 0) { m.some -= dt; continue; } const q = mundoDe(m.i, m.d), k = S.eu; if (hypot(k.x - q.x, k.z - q.z) < (k.ima > 0 ? 8 : 1.5) && k.alt < 1.5) { m.some = 12; S.ganhas++; HK.som.moeda(S.ganhas % 9); po(q.x, q.y + 1, q.z, OU, 3, 3); } }
      for (const s of S.siris) { s.d = sin(S.t * .8 + s.f) * S.P.w * .75; const q = mundoDe(s.i, s.d); if (s.voa) { s.voa -= dt; continue; } for (const k of S.karts) if (hypot(k.x - q.x, k.z - q.z) < 1.5 && k.alt < .8) { s.voa = 3; po(q.x, q.y + 1, q.z, CO, 10, 6); bateu(k); break; } }
      S.pocas = S.pocas.filter(p => { p.t += dt; const q = mundoDe(p.i, p.d); let some = p.t > 40; for (const k of S.karts) if (!(k === p.dono && p.t < 1.2) && hypot(k.x - q.x, k.z - q.z) < 1.5 && k.alt < .4) { if (bateu(k, p.dono) || k.sup > 0) some = true; break; } if (some) p.o.visible = false; return !some; });
      for (const s of S.tiros) { s.t += dt; if (!s.o) { s.o = pegaLivre(s.tipo === 'coco' ? pecas.cocos : pecas.misseis); if (!s.o) { s.fim = true; continue; } s.o.visible = true; } s.i += s.v * dt / S.P.ds; if (s.tipo === 'coco') { s.d += s.vd * dt; const B = S.P.w + .4; if (abs(s.d) > B) { s.d = B * (s.d > 0 ? 1 : -1); s.vd *= -.8; HK.som.lado(); } } else if (s.alvo) { const e = prog(s.alvo) - s.i - (s.dono.volta0 || 0); s.d += (s.alvo.d - s.d) * (1 - exp(-dt * 3)); }
        const q = mundoDe(s.i, s.d); s.x = q.x; s.y = q.y; s.z = q.z; for (const k of S.karts) if (!(k === s.dono && s.t < .6) && hypot(k.x - q.x, k.z - q.z) < 1.7 && k.alt < 1.6) { bateu(k, s.dono); s.fim = true; po(q.x, q.y + 1, q.z, CO, 12, 7); break; } for (const p of S.pocas) if (!s.fim && hypot(mundoDe(p.i, p.d).x - q.x, mundoDe(p.i, p.d).z - q.z) < 1.3) { s.fim = true; p.t = 99; } if (s.t > (s.tipo === 'coco' ? 5 : 7)) s.fim = true; }
      S.ondas = S.ondas.filter(q => { q.t += dt; q.p += q.v * dt / S.P.ds; for (const k of S.karts) if (!q.pegou.has(k) && !k.fim && abs(prog(k) - q.p) < 2.2) { q.pegou.add(k); bateu(k, q.dono); } if (q.t > 2.6) q.o.visible = false; return q.t <= 2.6; }); if (S.cheio > 0) S.cheio -= dt;
      S.tiros = S.tiros.filter(s => { if (s.fim && s.o) s.o.visible = false; return !s.fim; });
      // classificação
      S.karts.slice().sort((a, b) => (b.fim ? 1e9 - b.fim : prog(b)) - (a.fim ? 1e9 - a.fim : prog(a))).forEach((k, i) => k.pos = i + 1); if (S.posA && S.posA !== S.eu.pos && !S.acabou && S.tempo > 4) { S.eu.pos < S.posA ? HK.som.sequencia() : HK.som.raspa(); } S.posA = S.eu.pos;
      HK.som.motor(S.acabou > 2 ? 0 : S.eu.v / S.D.vmax, S.eu.der && S.eu.alt < .1);
      if (S.acabou) { S.acabou += dt; if (S.acabou > 3.2 && !S.contado) mostraFim(); }
      // contramão
      if (!S.acabou && S.tempo > 3 && cos(ang(S.eu.m - rumo(S.eu))) < -.4 && S.eu.v > 5) { S.cont += dt; if (S.cont > 1) { S.cont = -2; aviso('Contramão!', 'Vire para o outro lado'); } } else if (S.cont > 0) S.cont = 0;
    }

    // ---------- resultado ----------
    function termina() { S.acabou = .01; S.lugar = S.chegada.length; cmd.der = false; S.eu.item = null; HK.som.ritmo(1); S.lugar <= 3 ? HK.som.festa() : HK.som.fim(); aviso(S.lugar === 1 ? 'Vitória!' : `${S.lugar}º lugar`, relogio(S.tempo)); S.tempoF = S.tempo; if (S.lugar <= 3) for (const c of [AZ, OU, BR, CO]) po(S.eu.x, S.eu.y + 3, S.eu.z, c, 16, 9); }
    const ESTRELA = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>`;
    function mostraFim() {
      S.contado = true; HK.som.musica(false); HK.som.motor(0); const e = max(0, 4 - S.lugar), id = g * 10 + S.n, k = salvo.kart = salvo.kart || {}, f = k.f = k.f || {}, a = f[id] || { e: 0, p: 0 }, tc = Math.round(S.tempoF * 10), rec = !a.t || tc < a.t; if (e) { f[id] = { e: max(e, a.e), p: 0, t: rec ? tc : a.t }; HK.marca('k', id, e); } const premio = Math.round([60, 40, 25, 12, 8, 5][S.lugar - 1] * S.D.premio), ganha = S.ganhas + premio; salvo.moedas += ganha; salvo.metros += floor(S.P.comp * VOLTAS); const r = ctx.liberaRaros();
      const tudo = feitas(g) === NP && e && S.n === NP - 1, it = ['capacete', 'capaceteouro', 'capacetefogo'][g], ganhou = feitas(g) === NP && !salvo.itens.includes(it); if (ganhou) salvo.itens.push(it); salva(); HK.mede(salvo.id, 'fase', 40 + id % 10 + g * 10, S.tempoF);
      $('y-t').textContent = S.lugar === 1 ? 'Vitória!' : S.lugar <= 3 ? 'Subiu no pódio!' : 'Quase lá!'; $('y-e').innerHTML = [1, 2, 3].map(i => ESTRELA(i <= e)).join(''); $('y-e').setAttribute('aria-label', e + ' de 3 estrelas'); const l = S.karts.slice().sort((a, b) => a.pos - b.pos); $('y-l').innerHTML = l.map(k => `<li class="${k.eu ? 'eu' : ''}"><b>${k.pos}º</b><span>${k.nome}</span></li>`).join('');
      $('y-x').textContent = [`Tempo ${relogio(S.tempoF)}, melhor volta ${relogio(S.melhor)}.`, rec && e ? 'Seu recorde nesta pista!' : '', `+${ganha} moedas.`, ganhou ? `Você ganhou: ${HK.item(it).nome}!${g < 2 ? ` Modo ${MODOS[g + 1].nome} liberado.` : ''}` : e ? '' : 'Chegue entre os 3 primeiros para abrir a próxima pista.', r.length ? 'Raro liberado: ' + r.map(i => i.nome).join(', ') + '.' : ''].filter(Boolean).join(' ');
      const px = e && S.n + 1 < NP; $('y-vai').textContent = px ? 'Próxima pista' : tudo && g < 2 ? `Ir para o ${MODOS[g + 1].nome}` : 'Correr de novo'; const n = S.n; $('y-vai').onclick = () => px ? comeca(n + 1) : tudo && g < 2 ? pistas(g + 1) : comeca(n); $('y-zero').hidden = !px; $('y-zero').onclick = () => comeca(n); modo('kart-fim'); ctx.limpaTela();
    }

    // ---------- escolha da pista ----------
    const CADEADO = '<svg viewBox="0 0 20 22" class="cad"><path d="M4 9V6.5a6 6 0 0 1 12 0V9h1.5v12h-15V9zm3 0h6V6.5a3 3 0 0 0-6 0z"/></svg>';
    function pistas(m) { limpa(); ctx.casa(); modo('kart-pistas'); vendo = m !== undefined ? m : aberto(g) ? g : 0; lista(); }
    const desenhoPista = p => { const c = new T.CatmullRomCurve3(p.pontos.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'centripetal').getPoints(60), xs = c.map(q => q.x), zs = c.map(q => q.z), a = min(...xs), b = min(...zs), e = 40 / max(max(...xs) - a, max(...zs) - b); return `<svg viewBox="-4 -4 48 48" class="tr"><path d="M${c.map(q => `${((q.x - a) * e).toFixed(1)} ${((q.z - b) * e).toFixed(1)}`).join('L')}Z"/></svg>`; };
    function lista() { const ab = aberto(vendo); $('q-modos').innerHTML = MODOS.map((d, i) => `<button data-m="${i}" aria-pressed="${i === vendo}">${aberto(i) ? '' : CADEADO}${d.nome}</button>`).join(''); $('q-sobre').textContent = ab ? MODOS[vendo].novo || '3 voltas contra 5 rivais. Chegue entre os 3 primeiros para abrir a próxima pista.' : `Complete as ${NP} pistas no ${MODOS[vendo - 1].nome} para abrir.`; $('q-pistas').innerHTML = HK.KART.PISTAS.map((p, i) => { const ok = livre(i, vendo), q = fs()[vendo * 10 + i]; return `<button data-i="${i}" ${ok ? '' : 'disabled'}>${desenhoPista(p)}<span>${p.nome}<small>${!ok ? ab ? 'Suba no pódio da pista anterior' : 'Fechada' : q && q.t ? 'Seu tempo: ' + relogio(q.t / 10) : p.lugar}</small></span><i>${[1, 2, 3].map(k => ESTRELA(q && q.e >= k)).join('')}</i></button>`; }).join(''); }
    $('q-modos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { vendo = +b.dataset.m; lista(); } }); $('q-letras').innerHTML = NOME.map(k => { const q = ITENS[k]; return `<div><b style="background:${q.c};color:${q.t}">${q.l}</b><span>${q.curto}<small>${q.faz}</small></span></div>`; }).join(''); $('q-pistas').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { ctx.casa(); comeca(+b.dataset.i, vendo); } });

    // ---------- toque ----------
    { const area = $('q-area'); let dedo = null, x0 = 0; area.onpointerdown = e => { if (dedo !== null) return; dedo = e.pointerId; area.setPointerCapture(dedo); x0 = e.clientX; cmd.st = 0; }; area.onpointermove = e => { if (e.pointerId !== dedo) return; const d = e.clientX - x0; cmd.st = max(-1, min(1, d / 62)); if (abs(d) > 78) x0 = e.clientX - 78 * (d > 0 ? 1 : -1); }; area.onpointerup = area.onpointercancel = e => { if (e.pointerId === dedo) { dedo = null; cmd.st = 0; } };
      const b = $('q-der'); b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); cmd.derrapa(true); }; b.onpointerup = b.onpointercancel = () => cmd.derrapa(false); $('q-item').onpointerdown = e => { e.preventDefault(); cmd.item(); }; }

    // ---------- tela ----------
    let antes = '', mapa = null; const mc = $('q-mapa').getContext('2d');
    function mapaBase() { const P = S.P.P, xs = P.map(q => q.x), zs = P.map(q => q.z), a = min(...xs), b = min(...zs), T0 = 168, e = (T0 - 26) / max(max(...xs) - a, max(...zs) - b); const c = document.createElement('canvas'); c.width = c.height = T0; const x = c.getContext('2d'); x.beginPath(); P.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](13 + (q.x - a) * e, 13 + (q.z - b) * e)); x.closePath(); x.lineJoin = 'round'; x.strokeStyle = '#0a2a8a'; x.lineWidth = 15; x.stroke(); x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.stroke(); mapa = { c, a, b, e }; }
    function hud(f) {
      const k = S.eu, v = [k.pos, min(VOLTAS, max(1, k.volta + 1)), S.ganhas, k.item, k.reserva, k.usos, (salvo.kart || {}).l, S.cheio > 0].join(); if (f || v !== antes) { antes = v; $('q-pos').innerHTML = `${k.pos}<small>º</small>`; $('q-pos').dataset.p = k.pos; $('q-volta').textContent = `Volta ${min(VOLTAS, max(1, k.volta + 1))}/${VOLTAS}`; $('q-moe').textContent = S.ganhas; const b = $('q-item'), it = k.item, q = it && ITENS[it]; b.className = 'acao' + (q ? ' tem' : ''); b.style.background = q ? q.c : ''; b.style.color = q ? q.t : ''; b.innerHTML = q ? q.i + `<span>${q.curto}</span>` + (it === 'trio' ? `<b>${3 - k.usos}</b>` : '') + (k.reserva ? `<i style="background:${ITENS[k.reserva].c};color:${ITENS[k.reserva].t}">${ITENS[k.reserva].l}</i>` : '') : '<span>Pegue uma letra</span>'; const l = (salvo.kart || {}).l || 0; $('q-nome').innerHTML = NOME.map((n, i) => { const on = S.cheio > 0 || l >> i & 1; return `<i class="${on ? 'on' : ''}"${on ? ` style="background:${ITENS[n].c};color:${ITENS[n].t}"` : ''}>${ITENS[n].l}</i>`; }).join(''); b.setAttribute('aria-label', k.item ? 'Usar ' + ITENS[k.item].nome : 'Sem item'); }
      if (f || floor(t * 8) !== S.vt) { S.vt = floor(t * 8); $('q-vel').textContent = Math.round(k.v * 8.6) + ' km/h'; }
      if (f || floor(t * 20) !== S.mp) { S.mp = floor(t * 20); mc.clearRect(0, 0, 168, 168); mc.drawImage(mapa.c, 0, 0); for (const k of S.karts.slice().reverse()) { mc.beginPath(); mc.arc(13 + (k.x - mapa.a) * mapa.e, 13 + (k.z - mapa.b) * mapa.e, k.eu ? 10 : 7, 0, 7); mc.fillStyle = k.eu ? OU : k.cor; mc.fill(); mc.lineWidth = 3; mc.strokeStyle = k.eu ? AZ : BR; mc.stroke(); } }
      $('q-der').style.setProperty('--e', lim(k.carga / 2.7) * 360 + 'deg'); $('q-der').dataset.n = k.der ? nivel(k) : 0;
    }

    // ---------- desenho ----------
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), e3 = new T.Vector3(1, 1, 1), Y = new T.Vector3(0, 1, 0), pos = new T.Vector3(), olha = new T.Vector3(), alvo = new T.Vector3(), eul = new T.Euler(); let camH = 0;
    function poeKart(k, dt) {
      const o = k.o, c = o.userData.corpo, q = pt(k.i), inc = k.alt > .2 ? max(-.35, min(.4, k.vy * .035)) : atan2(q.inc * cos(ang(k.h - rumo(k))), 1), s = 1 - exp(-dt * 12), tam = k.sup > 0 ? 1.75 : k.mini > 0 ? .5 : 1; k.tam = (k.tam || 1) + (tam - (k.tam || 1)) * s; k.incX = (k.incX || 0) + (inc - (k.incX || 0)) * s; k.incZ = (k.incZ || 0) + ((k.der ? k.der * -.1 : 0) - (k.stv || 0) * .06 - (k.incZ || 0)) * s; k.vira = (k.vira || 0) + ((k.der ? k.der * .32 : 0) - (k.vira || 0)) * s;
      o.position.set(k.x, k.y, k.z); eul.set(k.incX, -(k.h + k.vira) + (k.gira > 0 ? k.gira / 1.15 * PI * 4 : 0), k.incZ, 'YXZ'); o.quaternion.setFromEuler(eul); o.scale.setScalar(k.tam); const tr = k.truque ? lim(k.giroT / .6) : 0; c.rotation.set(0, tr * PI * 2, 0); c.position.y = k.alt < .1 && k.v > 3 ? .025 * sin(t * 40 + k.i) * (abs(k.d) > S.P.w ? 3 : 1) : 0;
      for (const r of o.userData.rodas) { r.o.rotation.x -= k.v * dt / r.r; if (r.frente) r.e.rotation.y = -(k.stv || 0) * .45; }
      if (k.pil) { if (k.pil.userData.mexe) k.pil.userData.mexe(t + k.i * .01, 0); else HK.caes.mexe(k.pil, { t, sentado: true }); }
      const perto = k.eu || hypot(k.x - S.eu.x, k.z - S.eu.z) < 45; if (!perto) return; const cx = cos(k.h), cz = sin(k.h), bx = -sin(k.h), bz = cos(k.h);
      // freio em brasa, fogo do turbo, faíscas, água, poeira
      const a = V.atual || {}, q0 = o.userData, seco = a.molh < .35, vx = sin(k.m) * k.v, vz = -cos(k.m) * k.v, no = (x, z) => [k.x + (cx * x + bx * z) * k.tam, k.z + (cz * x + bz * z) * k.tam], ou = q => (random() - .5) * q; k.calor = max(0, min(1, (k.calor || 0) + dt * (k.der || k.gira > 0 ? 1.3 : -.45))); q0.brasa.color.setRGB(k.calor * 3.2, k.calor * k.calor * .95, k.calor * k.calor * .12); q0.so.visible = k.alt < 1.5; q0.so.material.opacity = (.62 - .2 * (a.molh || 0)) * max(0, 1 - k.alt / 1.5); q0.so.position.y = .035 - k.alt / k.tam;
      const f = V.solta, chance = r => random() < dt * r; if (k.turbo > 0) for (const l of [-.34, .34]) for (let i = 0; i < 2; i++) if (chance(70)) { const [x, z] = no(l, 1.75); f.f(x, k.y + .6, z, vx * .55 + bx * 7 + ou(2), ou(2) + .6, vz * .55 + bz * 7 + ou(2), .22, i ? [3.4, 1.5, .25] : [1, 1.5, 3.4]); }
      const n = k.der ? nivel(k) : 0; if (k.der && k.alt < .1) for (const l of [-.86, .86]) for (let i = 0; i < 2; i++) if (chance(60)) { const [x, z] = no(l, 1.1); f.f(x, k.y + .08, z, vx * .35 + ou(5) + cx * l * 2.5, 1.5 + random() * 3.5, vz * .35 + ou(5) + cz * l * 2.5, .5, [[2.6, 2.2, 1.6], [3.4, 2.2, .5], [3.6, 1.1, .2], [1, 1.7, 3.8]][n]); }
      if (k.raspou > S.t - .18 || (k.caiu > S.t - .12)) for (let i = 0; i < 5; i++) if (chance(80)) { const l = k.d > 0 ? .9 : -.9, [x, z] = no(k.caiu > S.t - .12 ? ou(1.4) : l, ou(2)); f.f(x, k.y + .25, z, vx * .5 + ou(6), 1 + random() * 4, vz * .5 + ou(6), .6); }
      if (k.v > 21 && k.alt < .1 && chance(k.eu ? 9 : 3)) for (let i = 0; i < 4; i++) { const [x, z] = no(ou(.9), 1.3); f.f(x, k.y + .06, z, vx * .5 + ou(2), 1 + random() * 2, vz * .5 + ou(2), .4); }
      const fora = abs(k.d) > S.P.w + .6; if (k.v > 6 && k.alt < .2) { if (!seco) { for (const l of [-.86, .86]) if (chance(26 * lim(k.v / 24))) { const [x, z] = no(l, 1.5), b = .8 - .5 * a.noite; f.n(x, k.y + .3, z, vx * .55 + ou(1.5), 1.6 + random() * 1.6, vz * .55 + ou(1.5), .55, k.eu ? .22 : .4, [b * .92, b * .97, b * 1.05], .8); } } else if (fora && !S.P.def.cerca || (S.P.def.enfeite === 'dunas' && chance(20))) { if (chance(34)) { const [x, z] = no(ou(1.8), 1.3), b = 1 - .7 * a.noite; f.n(x, k.y + .25, z, vx * .3 + ou(2), 1 + random(), vz * .3 + ou(2), .6, .34, [b, b * .84, b * .58], .8); } } else if (k.der && chance(28)) { const [x, z] = no(k.der * -.86, 1.2), b = .95 - .65 * a.noite; f.n(x, k.y + .2, z, vx * .2 + ou(1), .8, vz * .2 + ou(1), .5, .2, [b, b, b], .7); } }
      if (k.sup > 0 && random() < dt * 40) po(k.x + (random() - .5) * 2, k.y + random() * 3, k.z + (random() - .5) * 2, sorteia([OU, AZ, BR]), 1, 3);
    }
    function desenha(dt, larg, alt, real) {
      if (S.contado) passo(min(dt, 1 / 30)); const k = S.eu, r = larg < alt, calmo = ctx.calmo(), fim = S.acabou > 0, s = 1 - exp(-dt * 12); W.sol.target.position.set(k.x + sin(k.h) * 7, k.y, k.z - cos(k.h) * 7); W.sol.target.updateMatrixWorld(); W.fundo(t, dt);
      for (const q of S.karts) poeKart(q, dt);
      // mascote ao volante
      const o = k.o; o.updateMatrixWorld(true); v3.set(0, .38, .34); o.userData.corpo.localToWorld(v3); M.grupo.position.copy(v3); M.grupo.quaternion.copy(o.quaternion).multiply(q4.setFromEuler(eul.set(0, o.userData.corpo.rotation.y, 0))); M.grupo.scale.setScalar(.86 * k.tam); M.roteiro = fim && S.lugar <= 3 ? calmo ? 'calmo' : 'festa' : 'volante'; M.gestos.golpe = k.stv || 0; M.anima('parado', (t / 3) % 1, dt, t / 3); M.rosto(k.gira > 0 ? 'susto' : fim ? S.lugar <= 3 ? 'alegre' : 'normal' : k.turbo > 0 || k.sup > 0 ? 'alegre' : 'foco', s); M.pivo.rotation.y = PI; M.gira.rotation.x = 0; ctx.armario().anima(t, lim(k.v / 30)); const pisca = k.inv > 0 && k.gira <= 0 && !fim && floor(t * 12) % 2; M.grupo.visible = o.visible = !pisca; M.mat.color.setRGB(1, 1, 1); M.mat.emissive.setRGB(k.sup > 0 ? .25 : 0, k.sup > 0 ? .18 : 0, 0);
      S.karts.forEach((q, i) => { const b = pecas.bolhas[i]; b.visible = q.bolha > 0; if (b.visible) { b.position.set(q.x, q.y + 1, q.z); b.scale.setScalar(1.9 + .07 * sin(t * 7)); } });
      S.itens.forEach((c, i) => { const q = pecas.caixas[i]; q.visible = c.some <= 0 && !fim; if (q.visible) { const p = mundoDe(c.i, c.d); q.position.set(p.x, p.y + 1.25 + .15 * sin(t * 3 + i), p.z); q.rotation.set(.1 * sin(t * 2 + i), -rumo({ i: floor(c.i) }) + .22 * sin(t * 1.7 + c.j * .6), 0); q.visible = hypot(p.x - k.x, p.z - k.z) < 95; } });
      for (const q of S.ondas) { const i = ((q.p % S.P.N) + S.P.N) % S.P.N, p = mundoDe(i, 0), e = min(1, q.t * 4) * min(1, (2.6 - q.t) * 3); q.o.position.set(p.x, p.y, p.z); q.o.rotation.set(0, -rumo({ i: floor(i) }), 0); q.o.scale.set(S.P.w / 5.4, max(.05, e), 1); if (random() < dt * 70) V.solta.n(p.x + (random() - .5) * 8, p.y + 1.6, p.z + (random() - .5) * 3, 0, 3, 0, .9, .35, [.85, .95, 1.05]); }
      S.karts.forEach((q, i) => { const b = pecas.gelos[i]; b.visible = q.gelo > 0; if (b.visible) { b.position.set(q.x, q.y, q.z); b.rotation.y = -(q.h + (q.vira || 0)); b.scale.setScalar(min(1, (2.3 - q.gelo) * 8 + .2) * q.tam); } });
      { let n = 0; for (const m of S.moedas) { if (m.some > 0) continue; const p = mundoDe(m.i, m.d); q4.setFromAxisAngle(Y, t * 3 + m.i); m4.compose(v3.set(p.x, p.y + .85, p.z), q4, e3.setScalar(1)); pecas.moedas.setMatrixAt(n++, m4); } pecas.moedas.count = n; pecas.moedas.instanceMatrix.needsUpdate = true; }
      S.siris.forEach((q, i) => { const b = pecas.siris[i], p = mundoDe(q.i, q.d); b.visible = true; b.position.set(p.x, p.y + .08 * abs(sin(t * 16)) + (q.voa > 0 ? 6 * sin(PI * lim((3 - q.voa) / .9)) : 0), p.z); b.rotation.y = -rumo({ i: q.i }); b.rotation.z = q.voa > 2.1 ? t * 14 : .1 * sin(t * 16); });
      for (const p of S.pocas) { const q = mundoDe(p.i, p.d); p.o.visible = true; p.o.position.set(q.x, q.y + .03, q.z); p.o.scale.setScalar(min(1, p.t * 5)); } for (const q of S.tiros) if (q.o && q.x !== undefined) { q.o.position.set(q.x, q.y + (q.tipo === 'coco' ? .1 + abs(sin(q.t * 9)) * .5 : 1.1), q.z); q.o.rotation.set(q.tipo === 'coco' ? -q.t * 12 : 0, -rumo({ i: floor(q.i) }), q.tipo === 'missil' ? q.t * 6 : 0, 'YXZ'); if (random() < dt * 60) po(q.x, q.y + .8, q.z, q.tipo === 'coco' ? '#8ff0a0' : sorteia([CO, OU]), 1, 2); }
      // câmera
      let fov, rumoC = k.h + (k.der ? k.der * -.12 : 0); if (fim) { const a = S.contado ? k.h + PI + .5 : k.h + lim(S.acabou / 2.6) * (PI + .5); rumoC = a; } if (corte) camH = rumoC; camH += ang(rumoC - camH) * (corte ? 1 : 1 - exp(-dt * (fim ? 3 : 5))); const dd = (r ? 6.6 : 6) * (k.sup > 0 ? 1.35 : 1) * (fim ? r ? 1.12 : .95 : 1); pos.set(k.x - sin(camH) * dd, k.y * .75 + chaoEm(k) * .25 + (fim ? 2.1 : 3.15) * (k.sup > 0 ? 1.3 : 1), k.z + cos(camH) * dd); const ad = fim ? 0 : 5, lado = fim && !r ? 1.9 : 0; alvo.set(k.x + sin(camH) * ad - cos(camH) * lado, k.y + (fim ? r ? -1 : 1 : 1.15), k.z - cos(camH) * ad - sin(camH) * lado); fov = (r ? 74 : 58) + (calmo ? 0 : min(14, max(0, k.v / S.D.vmax - .9) * 32)); if (fim) fov = r ? 56 : 48;
      const c = corte ? 1 : 1 - exp(-dt * 14); corte = false; cam.position.lerp(pos, c); olha.lerp(alvo, c); cam.fov += (fov - cam.fov) * (1 - exp(-dt * 5)); cam.updateProjectionMatrix(); cam.lookAt(olha); if (S.treme && !calmo) cam.rotation.z += sin(t * 70) * S.treme * .05; cam.updateMatrixWorld(); for (const q of S.karts) if (!q.eu) q.o.visible = hypot(q.x - cam.position.x, q.z - cam.position.z) > 3.1 * q.tam; V.quadro(dt, k, calmo); V.mede(real || 0); V.desenha();
    }
    const VIS = [['', 'automático'], ['max', 'máximo'], ['leve', 'leve']], botaoVis = () => $('q-visual').textContent = 'Visual: ' + VIS.find(v => v[0] === (salvo.visual || ''))[1]; $('q-visual').onclick = () => { const i = VIS.findIndex(v => v[0] === (salvo.visual || '')); salvo.visual = VIS[(i + 1) % 3][0]; ctx.grava(); botaoVis(); }; botaoVis();
    return { V, comeca, passo, desenha, hud, limpa, pistas, cmd, livre, feitas, aberto, MODOS, ITENS, usa, get S() { return S; }, ativo: () => S && !S.acabou };
  };
}
