// Corrida de jet ski: Passeio das 9 Ilhas, na Lagoa Mundaú. Três raias; pular, mergulhar, atirar água e fazer manobras no ar.
// Nove fases, uma por ilha, cada uma com seu chefão (jetchefes.js). Vencer uma libera a próxima; perder no chefão recomeça nele.
{
  const T = THREE, { sin, cos, PI, min, max, abs, floor, random, exp } = Math, $ = id => document.getElementById(id), mil = n => floor(n).toLocaleString('pt-BR'), lim = v => max(0, min(1, v));
  const sorteia = l => l[floor(random() * l.length)];
  // salto = velocidade para cima; atira = segundos entre jatos; turbo = [manobras para encher, segundos]
  const Q = { comp: [420, 45], raia: 2.4, vel: [14.5, 1.2, 2.5], g: 24, pulo: 9.6, rampa: 16, mergulho: .75, atira: .3, tanque: 6, enche: .85, turbo: [5, 4.5], vidas: 5, protege: 2, manobras: 4 };
  // Modos: vel = soma na velocidade; vao = espaço entre obstáculos; hp e cad = resistência e pressa do chefão; premio = multiplicador de moedas
  const MODOS = [
    { nome: 'Fácil', vel: -.6, vao: 1.08, hp: .9, cad: 1.06, premio: 1, item: 'capitao', vidas: 5 },
    { nome: 'Intermediário', vel: 3.4, vao: .86, hp: 2.6, cad: .78, premio: 1.5, item: 'mascaraouro', vidas: 5, cor: '#ffc07a', novo: 'Novidades: rivais de jet ski, gaivotas e redemoinhos' },
    { nome: 'Difícil', vel: 6.2, vao: .78, hp: 3.4, cad: .64, premio: 2, item: 'coroamar', vidas: 5, cor: '#ff7a86', chuva: true, novo: 'Tempestade: raios, ondas e chefões furiosos' }
  ];
  // ataque que cada chefão aprende no Intermediário e no Difícil
  const APRENDE = { siri: ['onda', 'corre'], rainha: ['bate', 'corre'], gaivota: ['onda', 'corre'], polvo: ['onda', 'rede'], pirata: ['bate', 'corre'], baiacu: ['bate', 'corre'], espada: ['onda', 'bate'], serpente: ['corre', 'rede'], tubarao: ['bate', 'bate'] };
  // Cada chefão vencido entrega um poder. Os nomes brincam com a loja; quem está equipado aparece no botão da esquerda.
  const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`, PODERES = [
    { k: 'raio', nome: 'Desconto Relâmpago', desc: 'Raios caem em tudo o que está na frente.', i: svg('<path d="M14 1 4 14h6l-2 9 11-14h-6z"/>') },
    { k: 'mini', nome: 'Preço Baixo', desc: 'Os perigos encolhem e não machucam.', dur: 7, i: svg('<path d="M9 2h6v9h6l-9 11L3 11h6z"/>') },
    { k: 'turbo', nome: 'Entrega Turbo', desc: 'Dispara e atravessa tudo.', i: svg('<path d="M1 5h13v11H1zM15 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/>') },
    { k: 'triplo', nome: 'Leva 3', desc: 'Três jatos de uma vez, sem gastar água.', dur: 9, i: svg('<path d="M12 1q5 7 5 10a5 5 0 0 1-10 0q0-3 5-10zM5 11q4 5 4 8a4 4 0 0 1-8 0q0-3 4-8zM19 11q4 5 4 8a4 4 0 0 1-8 0q0-3 4-8z"/>') },
    { k: 'ima', nome: 'Cashback', desc: 'As moedas vêm até você e valem o dobro.', dur: 10, i: svg('<path fill-rule="evenodd" d="M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zM7 6v12h3v-4.500h4V18h3V6h-3v4.500h-4V6z"/>') },
    { k: 'escudo', nome: 'Proteção UV', desc: 'Uma bolha segura as próximas 2 batidas.', i: svg('<path d="M12 1 21 4v8c0 6-4 9-9 11-5-2-9-5-9-11V4z"/>') },
    { k: 'fogo', nome: 'Queima de Estoque', desc: 'Uma onda de fogo limpa a pista e rende moedas.', i: svg('<path d="M13 1c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 2-6 3-8 1 2 2 3 3 3 1-3 1-6 3-9z"/>') },
    { k: 'troca', nome: 'Troca Fácil', desc: 'Troca os perigos por moedas e devolve 2 vidas.', i: svg('<path d="M7 2 1 8l6 6v-4h10V6H7zM17 10v4H7v4h10v4l6-6z"/>') },
    { k: 'super', nome: 'Super Horizontal', desc: 'Gigante, invencível e com raios.', dur: 7, i: svg('<path d="M4 2h6v7h4V2h6v20h-6v-7h-4v7H4z"/>') }
  ], DANO = ['Jato d’água', 'Jato de ouro', 'Jato elétrico'];
  const ILHAS = ['Ilha dos Coqueiros', 'Ilha do Mangue', 'Ilha das Garças', 'Ilha do Pescador', 'Ilha das Rendeiras', 'Ilha do Sururu', 'Ilha dos Golfinhos', 'Ilha da Barra', 'Ilha do Pôr do Sol']; HK.JET.ILHAS = ILHAS;
  // altura em que cada obstáculo bate: [de, até]; tiro = o que o jato d'água faz; r = meia largura
  const OBS = { boia: { y: [-1, 1], tiro: 2 }, tronco: { y: [-1, .75] }, barco: { y: [-3, 3] }, pedra: { y: [-3, 1.9] }, rede: { y: [-.5, 2.5] }, viva: { y: [-1, .9], tiro: 3 }, tubarao: { y: [-3, 1.55], tiro: 5 }, peixe: { y: [.1, 1.9], tiro: 3 },
    coco: { y: [-1, 1], tiro: 2 }, bala: { y: [-1, 1.1], tiro: 2 }, ourico: { y: [-1, 1], tiro: 2 }, tentaculo: { y: [-3, 4] }, ovo: { y: [-3, 4] }, onda: { y: [-1, .55], larga: 9 },
    redemoinho: { y: [-3, .45] }, gaivota: { y: [.1, 2.6], tiro: 3 }, rival: { y: [-3, 1.7], tiro: 6 }, trovao: { y: [-3, 9] } };
  const MANOBRA = { mortal: 'Mortal!', parafuso: 'Parafuso!', giro: 'Giro 360!' };

  HK.criaJet = ctx => {
    const { cena, cam, W, M, salvo, salva, modo, aviso, render } = ctx, F = [-Q.raia, 0, Q.raia], L = 120;
    let S = null, G = null, pecas = null, t = 0, corte = true; const livres = {};
    const onda = (x, s) => .13 * sin(s * .35 + t * 1.7) + .07 * sin(x * .8 + t * 2.2), po = (x, y, z, c, n, f = 4) => W.solta(x, y, z, c, n, f);
    const pega = k => { const o = (livres[k] = livres[k] || []).pop() || HK.JET.M[k](); o.visible = true; o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.userData.k = k; G.add(o); return o; }, larga = o => { G.remove(o); livres[o.userData.k].push(o); };

    // ---------- cenário ----------
    function monta() {
      G = new T.Group(); const u = { uT: { value: 0 }, uD: { value: 0 } }, mat = W.matMarFase.clone(); mat.map = W.matMarFase.map.clone(); mat.map.needsUpdate = true; mat.map.repeat.set(30, 40);
      mat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform float uT,uD;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ss=uD-position.z;transformed.y+=.13*sin(ss*.35+uT*1.7)+.07*sin(position.x*.8+uT*2.2);`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float sn=uD-position.z;objectNormal=normalize(vec3(-.056*cos(position.x*.8+uT*2.2)*2.,1.,.0455*cos(sn*.35+uT*1.7)*3.));`); };
      const g = new T.PlaneGeometry(260, 230, 64, 130).rotateX(-PI / 2).translate(0, 0, -95), mar = new T.Mesh(g, mat); mar.frustumCulled = false; mar.receiveShadow = true; G.add(mar);
      const jet = HK.JET.jet(); G.add(jet); const ilhas = Array.from({ length: 10 }, (_, i) => { const o = HK.JET.ilha(i % 4); G.add(o); return { o, s: 0, i }; }), pier = HK.JET.pier(); G.add(pier);
      const azuis = new T.InstancedMesh(HK.moedaH('#0046dc', '#ffce34', '#ffffff'), new T.MeshLambertMaterial({ vertexColors: true, emissive: '#001a55' }), 50); azuis.frustumCulled = false; azuis.castShadow = true; G.add(azuis);
      const moedas = new T.InstancedMesh(W.moedas.geometry, W.moedas.material, 90); moedas.frustumCulled = false; moedas.castShadow = true; G.add(moedas);
      const rasto = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false }), 40); rasto.frustumCulled = false; G.add(rasto);
      const arcos = [0, 1].map(() => { const o = W.faz.portal(); G.add(o); return o; });
      pecas = { u, mat, jet, ilhas, pier, moedas, azuis, rasto, arcos, espuma: [], chefes: [] };
    }
    const comp = n => Q.comp[0] + Q.comp[1] * n; // metros da fase até o chefão
    const LET = [...HK.CFG.palavra]; let g = 0; const fs = () => (salvo.jet && salvo.jet.f) || {}, feitas = m => ILHAS.filter((_, i) => fs()[m * 9 + i]).length; // f guarda cada fase em modo * 9 + ilha
    // força: cada chefão vencido, em qualquer modo, aumenta o tanque; a cada 9 o jato bate mais forte
    const vitorias = () => Object.keys(fs()).length, dano = () => min(3, 1 + floor(vitorias() / 9)), tanqueMax = () => min(10, Q.tanque + floor(vitorias() / 3)), tem = i => [0, 1, 2].some(m => fs()[m * 9 + i]), equipado = () => { const p = (salvo.jet || {}).p; return p !== undefined && tem(p) ? p : PODERES.findIndex((_, i) => tem(i)); };
    const aberto = m => m === 0 || feitas(m - 1) === 9, livre = (n, m = g) => aberto(m) && (n === 0 || !!fs()[m * 9 + n - 1] || (m === 0 && n <= ((salvo.jet || {}).ilha || 0)));
    function limpa() { if (!S) return; ctx.extras().fim(); for (const o of [...S.obs, ...S.itens, ...S.tiros, ...S.efeitos]) larga(o.o); M.grupo.scale.setScalar(1); pecas.jet.scale.setScalar(1); for (const o of S.obs) if (o.alvo) larga(o.alvo); for (const a of S.amigos) larga(a.o); if (S.chefe) { G.remove(S.chefe.o); } if (pecas.bolha) pecas.bolha.visible = false; cena.remove(G); S = null; W.mundo.visible = true; W.sol.target.position.set(0, 0, -7); M.grupo.rotation.set(0, 0, 0); M.grupo.position.set(0, 0, 0); M.grupo.visible = true; M.mat.emissive.setRGB(0, 0, 0); M.gira.rotation.x = 0; }

    // n = fase (0 a 8); noChefe = recomeça já na luta
    function comeca(n = 0, noChefe = false, modoG = g) {
      g = modoG;
      limpa(); if (!G) monta(); cena.add(G); W.mundo.visible = false; ctx.armario().veste(salvo.usa); corte = true; const d = noChefe ? comp(n) - 30 : 0, c = HK.JET.CHEFES[n], D = MODOS[g];
      S = { n, g, D, comp: comp(n), t: 0, dist: d, faixa: 1, x: 0, x0: 0, troca: 1, y: 0, vy: 0, ar: false, alto: false, fundo: 0, querMergulho: false, vel: velEm(d, n), vidas: D.vidas, raio: 7, letras: (salvo.jet && salvo.jet.l) || 0, proxLetra: d + 60, inv: noChefe ? 2 : 0, susto: 0, treme: 0, obs: [], itens: [], moedas: [], tiros: [], amigos: [], prox: d + 46, proxItem: d + 190, fim: 1e6, recarga: 0, tq: tanqueMax(), tanque: tanqueMax(), dano: dano(), pd: equipado(), energia: noChefe ? .6 : .35, mini: 0, triplo: 0, ima: 0, super: 0, bolha: 0, efeitos: [], tam: 1, man: null, manobras: 0, seguidas: 0, carga: noChefe ? 2 : 0, turbo: 0, ganhas: 0, pts: 0, acertos: 0, cont: noChefe, de: d, acabou: 0, tf: 0, chefe: null, vistas: {}, inclina: 0 };
      for (const o of pecas.chefes) if (o) o.visible = false;
      pecas.ilhas.forEach((q, i) => poeIlha(q, d - 20 + i * 15, i)); pecas.espuma = []; aulas = n || g || noChefe || (salvo.jet && salvo.jet.e) ? [] : ['lado', 'cima', 'baixo', 'tiro', 'ar'];
      modo('jet'); hud(true); aviso(ILHAS[n], noChefe ? c.nome + ' de novo!' : n === 0 && D.novo ? D.novo : `Fase ${n + 1} de 9 · ${D.nome}`); HK.som.abre(); HK.som.ritmo(1.06); HK.som.musica(true); $('k-dica').hidden = true; document.activeElement.blur();
    }
    function poeIlha(q, s, i) { q.s = s; q.x = (i % 2 ? 1 : -1) * (15 + random() * 15); q.o.rotation.y = random() * 6; q.o.scale.setScalar(.85 + random() * .55); }

    // ---------- comandos ----------
    let aulas = [], aula = null; const AULA = { lado: ['Arraste para os lados para desviar', 'Setas ← → para desviar'], cima: ['Arraste para cima para pular', 'Seta ↑ para pular'], baixo: ['Arraste para baixo para mergulhar', 'Seta ↓ para mergulhar'], tiro: ['Toque na tela para atirar água!', 'Espaço para atirar água!'], ar: ['No ar, arraste de novo e faça manobras!', 'No ar, use as setas e faça manobras!'] };
    const feita = n => { if (aula === n) { aula = null; $('k-dica').hidden = true; } };
    const vivo = () => S && !S.acabou;
    function manobra(n, lado = 1) { if (S.man) return false; S.man = { n, t: 0, lado }; HK.som.espada(); return true; }
    const cmd = {
      lado(d) { if (!vivo()) return; const n = max(0, min(2, S.faixa + d)); if (S.ar && (S.alto || n === S.faixa)) { if (manobra(n === S.faixa ? 'giro' : 'parafuso', d)) feita('ar'); } if (n !== S.faixa) { S.faixa = n; S.x0 = S.x; S.troca = 0; HK.som.lado(); } feita('lado'); },
      cima() { if (!vivo()) return; if (S.ar) { if (manobra('mortal')) feita('ar'); return; } S.fundo = 0; S.ar = true; S.vy = Q.pulo; HK.som.pulo(); po(S.x, .3, .8, '#ffffff', 10, 5); feita('cima'); },
      baixo() { if (!vivo()) return; if (S.ar) { S.vy = min(S.vy, -15); S.querMergulho = true; } else mergulha(); feita('baixo'); },
      atira() { if (!vivo() || S.recarga > 0) return; const tres = S.triplo > 0 || S.super > 0; if (S.tanque < 1 && !tres) { S.recarga = .2; HK.som.desliza(); return; } if (!tres) S.tanque--; S.recarga = Q.atira; HK.som.jato(); for (const x of tres ? F : [S.x]) { const o = pega(['tiro', 'tiroouro', 'tiroraio'][S.dano - 1]); S.tiros.push({ o, s: S.dist + 2, x, y: max(.85, S.y + .85), de: S.dist }); } po(S.x, S.y + .9, -2, '#bff0ff', 3, 3); feita('tiro'); hud(); }
    };
    // ---------- poderes conquistados ----------
    const alvosNaFrente = m => S.obs.filter(o => !o.ok && !o.voa && o.tipo !== 'rampa' && o.s > S.dist + 1 && o.s < S.dist + m).sort((a, b) => a.s - b.s);
    const efeito = (k, x, s, d) => { const o = pega(k); S.efeitos.push({ o, x, s, t: 0, d }); };
    function usaPoder() {
      if (!vivo() || S.pd < 0 || S.energia < 1) return; S.energia = 0; const p = PODERES[S.pd], c = S.chefe && !S.chefe.fora ? S.chefe : null; HK.som.poder(); aviso(p.nome + '!', p.desc); ctx.vibra(60); S.treme = max(S.treme, .25);
      if (p.k === 'raio') raios(7); if (p.k === 'mini') S.mini = p.dur; if (p.k === 'turbo') { ligaTurbo(true); if (c) fere(2); } if (p.k === 'triplo') S.triplo = p.dur; if (p.k === 'ima') S.ima = p.dur; if (p.k === 'escudo') S.bolha = 2;
      if (p.k === 'fogo') { HK.som.fogo(); S.onda = { s: S.dist, t: 0 }; if (c) fere(4); } if (p.k === 'super') { S.super = p.dur; HK.som.heroi(); raios(3); }
      if (p.k === 'troca') { S.vidas = min(6, S.vidas + 2); for (const o of alvosNaFrente(75)) { o.ok = true; for (let i = 0; i < 3; i++) S.moedas.push({ s: o.s - 1.6 + i * 1.6, x: o.larga ? 0 : o.x, y: .9 }); po(o.x, 1, S.dist - o.s, '#ffce34', 8, 5); if (o.alvo) { larga(o.alvo); o.alvo = null; } o.some = true; } if (c) fere(2); }
      for (const k of ['#ffce34', '#0046dc', '#ffffff']) po(S.x, S.y + 1.4, 0, k, 8, 7); hud();
    }
    function raios(n) { HK.som.trovao(); clarao = 1; for (const o of alvosNaFrente(80).slice(0, n)) { efeito('trovao', o.x, o.s, .32); estoura(o, true); } const c = S.chefe; if (c && !c.fora) { efeito('trovao', c.x, S.dist + c.longe, .32); fere(3); } }
    // tira força do chefão; n multiplica a força do jato
    function fere(n) { const c = S.chefe; if (!c || c.fora) return; const antes = c.hp; c.hp = max(0, c.hp - n * S.dano); c.tonto = .85; if (antes > c.d.hp / 2 && c.hp <= c.d.hp / 2 && c.hp > 0 && S.vidas < S.D.vidas) { const i = pega('coracao'); S.itens.push({ o: i, k: 'coracao', s: S.dist + c.longe + 4, x: F[sorteia([0, 1, 2])] }); } S.pts += 60; HK.som.bate(); po(c.x, 2, -c.longe, ['#bff0ff', '#ffce34', '#d9b3ff'][S.dano - 1], 14, 7); if (c.hp <= 0) fogeChefe('Você venceu!'); hud(); }
    cmd.poder = usaPoder;
    function mergulha() { S.fundo = Q.mergulho; HK.som.agua(); po(S.x, .3, -.3, '#ffffff', 12, 5); po(S.x, .3, -.3, '#9fe8ff', 8, 4); }

    // ---------- obstáculos ----------
    const nivel = () => S.n;
    function poe(tipo, f, s, mais = {}) { const o = pega(tipo), q = { o, tipo, x: F[f], f, s, ...mais }; if (tipo === 'peixe') { q.lado = f === 0 ? 1 : f === 2 ? -1 : random() < .5 ? 1 : -1; q.alvo = pega('alvo'); q.alvo.visible = false; } if (tipo === 'tubarao') q.vem = 3 + nivel() * .5; if (tipo === 'onda') q.x = 0; if (tipo === 'rival') { q.vem = -S.vel * .3; q.s += S.vel * .2; } S.obs.push(q); return q; }
    const fila = (f, s, n = 6, y = .9, passo = 1.7, azul = false) => { for (let i = 0; i < n; i++) S.moedas.push({ s: s + i * passo, x: F[f], y: typeof y === 'function' ? y(i * passo) : y, azul }); };
    function gera() {
      while (S.prox < S.dist + L && S.prox < S.comp - 30 && !S.chefe) {
        const n = nivel(), v = velEm(S.prox, n), s = S.prox, l = [0, 1, 2].sort(() => random() - .5), cedo = n === 0 && s < 130; let folga = v * (1.5 - n * .045) * S.D.vao;
        const r = random();
        if (!cedo && r < .17) { // rampa: voo alto com arco de moedas, e espaço livre para pousar
          const d = v * (2 * Q.rampa / Q.g), y = k => { const q = k / v; return .9 + 1.1 + Q.rampa * q - Q.g * q * q / 2; }; const o = pega('rampa'); S.obs.push({ o, tipo: 'rampa', x: F[l[0]], f: l[0], s }); if (n > 1) poe(sorteia(['pedra', 'barco']), l[1], s + 2); for (let i = 1; i < 9; i++) S.moedas.push({ s: s + i * d / 10, x: F[l[0]], y: y(i * d / 10) }); folga = d + v * .7;
        } else if (n > 0 && r < .26) { // golfinho amigo: salta ao lado e deixa moedas
          const o = pega('golfinho'), o2 = pega('golfinho'); S.amigos.push({ o, x: l[0] === 1 ? 3.7 : F[l[0]] * 1.6, s: s + 8, f: 0 }, { o: o2, x: l[0] === 1 ? -3.7 : F[l[0]] * 1.6, s: s + 13, f: .5 }); fila(l[0], s - 2, 9, k => 1 + 1.1 * abs(sin(k * .42)));
          if (n > 2) poe('boia', l[1], s + 6);
        } else {
          const t1 = ['boia', 'tronco', 'boia', ...(n > 0 ? ['viva', 'pedra', 'barco'] : []), ...(n > 1 ? ['rede', 'viva'] : []), ...(n > 2 ? ['tubarao', 'tubarao'] : []), ...(n > 3 ? ['peixe', 'peixe'] : []), ...(g > 0 ? ['redemoinho', 'rival', 'gaivota', ...(n > 1 ? ['rival', 'gaivota'] : [])] : [])];
          if (g > 1 && !cedo && random() < .1) { poe('onda', 1, s); fila(l[0], s - 3, 5, k => .9 + 1.5 * max(0, sin(k * .45))); S.prox += folga * 1.05; continue; } // onda de tempestade: pular
          if (cedo) poe(s < 80 ? 'boia' : 'tronco', 1, s);
          else {
            // sempre sobra um caminho: raia livre, ou obstáculo que dá para pular ou mergulhar
            const q = random(), cheia = n > 1 && q < .22, dois = n > 0 && q < .78, a = sorteia(t1); poe(a, l[0], s); if (dois || cheia) poe(a === 'peixe' || a === 'tubarao' ? sorteia(['boia', 'pedra', 'barco']) : sorteia(t1.filter(k => k !== 'rival' || a !== 'rival')), l[1], s + (a === 'peixe' ? 0 : random() * 1.5)); if (cheia) poe(sorteia(['tronco', 'boia', 'viva', 'rede']), l[2], s);
            else if (random() < .75) { const azul = random() < .42; fila(l[2], s - 4, azul ? 5 : 6, .9, 1.7, azul); }
            if (cheia || a === 'tubarao') folga *= 1.12;
          }
        }
        if (s > S.proxItem) { S.proxItem = s + 260 + random() * 100; const k = S.vidas < 3 || random() < .45 ? 'coracao' : 'raio', o = pega(k); S.itens.push({ o, k, s: s + folga * .5, x: F[floor(random() * 3)] }); }
        if (s > S.proxLetra) { S.proxLetra = s + 88 + random() * 24; const o = pega('letra'); W.vesteLetra(o, LET[S.letras]); S.itens.push({ o, k: 'letra', s: s + folga * .5, x: F[floor(random() * 3)] }); }
        S.prox += folga;
      }
    }
    const velEm = (s, n) => MODOS[g].vel + Q.vel[0] + Q.vel[1] * n + Q.vel[2] * lim(s / comp(n));

    // ---------- batidas, tiros e prêmios ----------
    function bate(o) {
      if (ctx.extras().firme()) { ctx.extras().segura(); if (o.tipo) estoura(o, true); return; } if (S.turbo > 0 || S.super > 0) { if (o.tipo) estoura(o, true); return; } if (S.inv > 0) return; if (S.bolha > 0) { S.bolha--; S.inv = 1.2; HK.som.quebra(); po(S.x, 1.2, 0, '#ffce34', 16, 7); aviso(S.bolha ? 'A proteção segurou!' : 'A bolha estourou!'); if (o.tipo) estoura(o, true); return; }
      S.vidas--; S.inv = Q.protege; S.susto = 1; S.treme = .45; S.seguidas = 0; HK.som.bate(); ctx.vibra(90); po(S.x, 1, 0, '#ffffff', 16, 7); po(S.x, 1, 0, '#9fe8ff', 12, 6); o.ok = true; if (o.tipo && OBS[o.tipo].tiro) arremessa(o); hud(); if (S.vidas <= 0) acaba(false);
    }
    const arremessa = o => { o.voa = { vx: (random() - .5) * 9, vy: 10, vz: -S.vel * .55 - 4, g: 5 + random() * 5 }; if (o.alvo) { larga(o.alvo); o.alvo = null; } };
    function estoura(o, turbo) { const k = OBS[o.tipo].tiro || 2; o.ok = true; arremessa(o); S.ganhas += k; S.acertos++; S.energia = min(1, S.energia + .05 - g * .012); S.pts += 30; HK.som.quebra(); const z = S.dist - o.s; for (const c of ['#ffffff', '#9fe8ff', o.tipo === 'viva' ? '#ff8fd0' : '#ffce34']) po(o.x, 1, z, c, 8, 6); if (!turbo && o.tipo === 'tubarao') aviso('Xô, tubarão!', '+' + k); hud(); }
    function completa() { const m = S.man; S.man = null; S.manobras++; S.seguidas++; S.pts += 50 * S.seguidas; S.ganhas += 2 + S.seguidas; HK.som.sequencia(); aviso(S.seguidas > 1 ? `${MANOBRA[m.n]} ×${S.seguidas}` : MANOBRA[m.n], '+' + (2 + S.seguidas)); for (const c of ['#ffce34', '#0046dc', '#ffffff']) po(S.x, S.y + 1.4, 0, c, 5, 5); if (S.turbo <= 0 && ++S.carga >= Q.turbo[0]) ligaTurbo(); hud(); }
    function ligaTurbo(mudo) { S.turbo = Q.turbo[1]; S.carga = 0; HK.som.fogo(); HK.som.poder(); if (!mudo) aviso('TURBO!', 'Nada segura você'); }

    // ---------- chefões ----------
    function chamaChefe() {
      const b0 = HK.JET.CHEFES[S.n], apr = APRENDE[b0.k].slice(0, g), d = { ...b0, hp: Math.round(b0.hp * S.D.hp), cad: b0.cad * S.D.cad, ataques: [...b0.ataques, ...apr], golpe: b0.golpe || (g > 1 ? 'trovao' : 'ovo'), escudo: b0.escudo || (g > 1 ? [1.5, 4.5] : null), nome: g > 1 ? b0.nome + ' furioso'.replace(/o$/, /^(Rainha|Capitã|Serpente)/.test(b0.nome) ? 'a' : 'o') : b0.nome }; pecas.chefes[S.n] = pecas.chefes[S.n] || HK.JET.chefe(d.k, d.e); const o = pecas.chefes[S.n]; o.visible = true; o.rotation.set(0, 0, 0); o.scale.setScalar(d.e); G.add(o); { const m = matChefe[g] = matChefe[g] || (g ? Object.assign(HK.matCor.clone(), { color: new T.Color(S.D.cor) }) : HK.matCor); o.traverse(q => { if (q.isMesh && !q.material.map) q.material = m; }); }
      if (!pecas.bolha) { pecas.bolha = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshLambertMaterial({ color: '#bff0ff', emissive: '#2a6f8f', transparent: true, opacity: .42, depthWrite: false })); pecas.bolha.frustumCulled = false; } G.add(pecas.bolha); pecas.bolha.visible = false; if (!pecas.mira) { pecas.mira = HK.JET.M.alvo(); pecas.mira.visible = false; G.add(pecas.mira); }
      S.chefe = { d, o, hp: d.hp, x: 0, f: 1, longe: 62, t: 0, prox: 2.6, tonto: 0, fora: 0, ataca: 0, corre: null, escudo: false, escT: d.escudo ? d.escudo[1] : 0, ult: '' }; HK.som.trovao(); HK.som.ritmo(1.2 + S.n * .01); S.treme = .5; aviso(d.nome, d.dica); if (!S.acertos && !aulas.includes('tiro') && !aula && S.n < 2) aulas.unshift('tiro'); hud();
    }
    const matChefe = [], perto = () => min(33, max(18, S.vel * 1.15)); // distância da luta: dá sempre cerca de 1 segundo para reagir
    function chefe(dt) {
      const c = S.chefe, d = c.d; c.t += dt; c.tonto = max(0, c.tonto - dt); c.ataca = max(0, c.ataca - dt); if (c.fora) { c.fora += dt; return; }
      if (d.escudo && !c.corre && c.t > 2) { c.escT -= dt; if (c.escT <= 0) { c.escudo = !c.escudo; c.escT = d.escudo[c.escudo ? 0 : 1]; if (c.escudo) HK.som.relogio(); else { HK.som.quebra(); po(c.x, 2, -c.longe, '#bff0ff', 16, 6); } hud(); } }
      if (c.corre) { // investida: mira, dispara pela raia e volta lá na frente
        const q = c.corre; q.t += dt; if (q.t < 1.05) { c.x += (F[q.f] - c.x) * min(1, dt * 9); c.longe += (perto() + 2 - c.longe) * min(1, dt * 3); } else { if (!q.foi) { q.foi = true; HK.som.desliza(); HK.som.agua(); } c.longe -= (S.vel * .5 + 24) * dt; if (!q.ok && abs(c.longe) < 2 && abs(c.x - S.x) < 1.35 && S.y < 2.1) { q.ok = true; bate({}); if (!vivo()) return; } if (c.longe < -14) { c.corre = null; c.longe = 58; c.prox = max(c.prox, 1.5); } }
        return;
      }
      c.longe += (perto() - c.longe) * min(1, dt * 1.7); if ((c.troca = (c.troca || 1.5) - dt) <= 0) { c.troca = 1.5 + random(); c.f = sorteia([0, 1, 2].filter(f => f !== c.f)); } c.x += (F[c.f] - c.x) * min(1, dt * 3.2);
      if (c.longe < perto() + 6 && (c.prox -= dt) <= 0) {
        const fraco = c.hp <= d.hp / 2, a = sorteia(d.ataques.filter(a => a !== c.ult || d.ataques.length === 1 || random() < .35)) || d.ataques[0], l = [0, 1, 2].sort(() => random() - .5); c.ult = a; c.prox = d.cad * (fraco ? .88 : 1) * (S.mini > 0 ? 1.5 : 1); c.ataca = .7;
        if (a === 'joga') { for (const f of l.slice(0, fraco || S.n > 4 || g > 1 ? 2 : 1)) { const q = poe(d.bala, f, S.dist + c.longe - 2); q.vem = 2; q.pulou = .01; q.x0 = c.x; } if (random() < .5) fila(l[2], S.dist + c.longe - 2, 4); HK.som.agua(); }
        else if (a === 'bate') { const alvos = [S.faixa, ...(fraco || S.n > 6 || g > 1 ? [l.find(f => f !== S.faixa)] : [])]; for (const f of alvos) { const q = poe(d.golpe, f, S.dist + S.vel * 1.2); q.golpe = d.golpe === 'tentaculo' ? 'sobe' : 'cai'; q.alvo = pega('alvo'); } HK.som.lado(); c.prox += .25; }
        else if (a === 'onda') { const q = poe('onda', 1, S.dist + c.longe - 1); q.vem = 1; HK.som.mare(); c.prox += .3; if (!S.vistas.onda) { S.vistas.onda = 1; aviso('Onda!', 'Pule!'); } }
        else if (a === 'rede') { for (const f of [0, 1, 2]) poe('rede', f, S.dist + c.longe - 1); HK.som.lado(); c.prox += .3; if (!S.vistas.rede) { S.vistas.rede = 1; aviso('Redes!', 'Mergulhe!'); } }
        else if (a === 'corre') { c.corre = { t: 0, f: S.faixa, ok: false }; HK.som.buzina(); }
      }
      if (c.t > 120) fogeChefe(d.nome + ' cansou!');
    }
    function fogeChefe(txt) { const c = S.chefe, n = Math.round((20 + S.n * 5) * S.D.premio); c.fora = .01; c.corre = null; c.escudo = false; S.fim = S.dist + 95; S.ganhas += n; S.pts += 500 + S.n * 100; HK.som.festa(); aviso(txt, `+${n} moedas`); for (const q of S.obs) if (q.tipo !== 'rampa' && !q.ok) { q.ok = true; arremessa(q); } for (const k of ['#ffce34', '#ffffff', '#9fe8ff', '#0046dc']) po(c.x, 2, -c.longe, k, 14, 9); hud(); }

    // ---------- física ----------
    function passo(dt) {
      t += dt; S.t += dt; for (const k of ['inv', 'susto', 'treme', 'recarga', 'turbo', 'mini', 'triplo', 'ima', 'super']) S[k] = max(0, S[k] - dt); if (S.acabou) { S.acabou += dt; S.vel *= exp(-dt * 1.6); S.dist += S.vel * dt; if (S.acabou > 1.5) mostraFim(); return; }
      S.vel += (velEm(S.dist, S.n) * (S.turbo > 0 ? 1.4 : 1) * (S.susto > .4 ? .7 : 1) - S.vel) * min(1, dt * 3); S.dist += S.vel * dt; S.tanque = min(S.tq, S.tanque + dt / Q.enche); if (S.pd >= 0) S.energia = min(1, S.energia + dt / (17 + g * 5));
      if (S.onda) { const w = S.onda; w.t += dt; w.s += (S.vel + 60) * dt; for (const o of S.obs) if (!o.ok && !o.voa && o.tipo !== 'rampa' && o.s > S.dist && o.s < w.s) { estoura(o, true); S.ganhas += 2; } for (let i = 0; i < 4; i++) po((random() - .5) * 8, .5, S.dist - w.s, sorteia(['#ff9d1c', '#ffce34', '#ff5a3c']), 1, 6); if (w.t > 1.1) S.onda = null; }
      for (const e of S.efeitos) e.t += dt;
      S.troca = min(1, S.troca + dt / .2); { const k = S.troca, e = 1 - (1 - k) * (1 - k); S.x = S.x0 + (F[S.faixa] - S.x0) * e; }
      if (S.ar) { S.vy -= Q.g * dt; S.y += S.vy * dt; if (S.y <= 0 && S.vy < 0) { S.y = 0; S.ar = S.alto = false; if (S.man && S.man.t / .55 > .6) completa(); S.man = null; HK.som.agua(); po(S.x, .3, .2, '#ffffff', 14, 6); po(S.x, .3, .2, '#9fe8ff', 8, 5); if (S.querMergulho) mergulha(); S.querMergulho = false; } } else { S.seguidas = 0; if (S.fundo > 0) S.fundo = max(0, S.fundo - dt); }
      if (S.man && (S.man.t += dt) >= .55) completa();
      const baixo = S.fundo > .08, y = baixo ? -1.25 : S.y;
      if (!S.chefe && S.dist > S.comp) chamaChefe(); if (S.chefe) chefe(dt); if (!vivo()) return;
      if (S.D.chuva && !S.chefe && S.t > 4 && (S.raio -= dt) <= 0) { S.raio = 5 + random() * 4; const s1 = S.dist + S.vel * 1.25; if (!S.obs.some(o => !o.ok && o.tipo !== 'rampa' && abs(o.s - s1) < S.vel * .45)) { const q = poe('trovao', S.faixa, s1); q.golpe = 'cai'; q.alvo = pega('alvo'); HK.som.lado(); } else S.raio = .6; }
      gera();
      // obstáculos
      for (const o of S.obs) {
        if (o.voa || o.ok) continue; const d = o.s - S.dist; if (o.vem && d < (o.pulou ? 99 : o.tipo === 'rival' ? 45 : 75)) o.s -= o.vem * dt;
        if (o.tipo === 'rival' && !o.virou && d < S.vel * 1.5) { o.virou = 1; const l = [o.f - 1, o.f + 1].filter(f => f >= 0 && f < 3 && !S.obs.some(q => q !== o && !q.ok && abs(q.x - F[f]) < 1 && abs(q.s - o.s) < 16)); if (l.length && random() < .6) { o.f = sorteia(l); HK.som.buzina(); } } if (o.tipo === 'rival') o.x += (F[o.f] - o.x) * min(1, dt * 4);
        if (o.tipo === 'rampa') { if (abs(d) < 1.3 && abs(o.x - S.x) < 1.15 && !S.ar && !baixo) { S.ar = S.alto = true; S.y = 1.1; S.vy = Q.rampa; o.ok = true; HK.som.heroi(); po(S.x, 1, .5, '#ffce34', 12, 6); if (!S.vistas.rampa) { S.vistas.rampa = 1; aviso('Voou!', 'Faça manobras no ar'); } } continue; }
        if (abs(d) < (o.golpe ? 1.3 : 1.05) && abs(o.x - S.x) < (OBS[o.tipo].larga || 1.25)) { const [a, b] = OBS[o.tipo].y; if (y + 1.3 > a && y < b && !(baixo && a > -1)) { if (S.mini > 0 && !o.golpe) { o.ok = true; arremessa(o); S.ganhas++; HK.som.moeda(3); } else bate(o); } }
        if (S && !o.raspou && d < -1 && abs(o.x - S.x) < 1.25) { o.raspou = true; S.pts += 10; }
      }
      if (!vivo()) return;
      // jatos
      for (const q of S.tiros) { const s0 = q.s; q.s += (S.vel + 46) * dt; if (q.s - q.de > 75) q.fim = true; const a = S.obs.find(o => !o.ok && !o.voa && o.tipo !== 'rampa' && o.tipo !== 'onda' && !o.golpe && abs(o.x - q.x) < 1.2 && o.s > s0 - 1 && o.s < q.s + 1 && q.y < OBS[o.tipo].y[1] + 1.4); if (a) { q.fim = true; if (OBS[a.tipo].tiro) estoura(a); else po(q.x, q.y, S.dist - a.s, '#bff0ff', 8, 4); }
        const c = S.chefe; if (!q.fim && c && !c.fora && c.longe > 2 && c.longe < 42 && q.s > S.dist + c.longe - 2 && abs(q.x - c.x) < 1.9) { q.fim = true; if (c.escudo) { HK.som.lado(); po(q.x, 2, 2.5 - c.longe, '#ffffff', 8, 5); if (!S.vistas.escudo) { S.vistas.escudo = 1; aviso('Ele está protegido!', 'Espere abrir'); } continue; } if (c.tonto > 0 || c.t < 2.4) { po(q.x, 2, 2 - c.longe, '#bff0ff', 5, 4); continue; } S.acertos++; S.energia = min(1, S.energia + .04); fere(S.mini > 0 ? 2 : 1); } }
      for (const m of S.moedas) { if (S.ima > 0 && !m.ok && m.s - S.dist < 22 && m.s > S.dist - 2) { const k = min(1, dt * 10); m.x += (S.x - m.x) * k; m.y += (S.y + 1 - m.y) * k; m.s += (S.dist - m.s) * k * .6; } const d = m.s - S.dist; if (!m.ok && abs(d) < 1 && abs(m.x - S.x) < 1.15 && abs(m.y - 1 - S.y) < 1.5 && !baixo) { m.ok = true; S.ganhas += S.ima > 0 ? 2 : 1; S.energia = min(1, S.energia + .006); if (m.azul) ctx.extras().azul(); S.pts += 5; S.sq = (S.sq || 0) + 1; HK.som.moeda(S.sq % 9); po(m.x, m.y, 0, '#ffce34', 3, 3); } }
      for (const i of S.itens) if (!i.ok && abs(i.s - S.dist) < 1.2 && abs(i.x - S.x) < 1.2) { i.ok = true; if (i.k === 'letra') { S.letras++; HK.som.letra(); po(i.x, 1.2, 0, '#ffce34', 10, 5); if (S.letras === LET.length) { S.letras = 0; salvo.palavras = (salvo.palavras || 0) + 1; S.ganhas += 50; S.vidas = min(6, S.vidas + 1); HK.som.festa(); aviso('HORIZONTAL!', '+50 moedas e +1 vida'); ctx.extras().completou(); } (salvo.jet = salvo.jet || {}).l = S.letras; for (const q of S.itens) if (q.k === 'letra' && !q.ok) W.vesteLetra(q.o, LET[S.letras]); } else if (i.k === 'coracao') { S.vidas = min(6, S.vidas + 1); HK.som.poder(); aviso('+1 vida'); } else ligaTurbo(); hud(); }
      for (const a of S.amigos) if (!a.oi && a.s - S.dist < 6) { a.oi = 1; if (!S.vistas.golfinho) { S.vistas.golfinho = 1; aviso('Golfinhos amigos!', 'Siga as moedas'); } HK.som.golfinho(); }
      // recolhe o que ficou para trás
      const tira = (l, f) => l.filter(o => { if (f(o)) { larga(o.o); if (o.alvo) larga(o.alvo); return false; } return true; }), z = S.dist - 9; S.efeitos = tira(S.efeitos, o => o.t > o.d); S.obs = tira(S.obs, o => o.some || o.s < z || (o.voa && o.o.position.y < -3)); S.itens = tira(S.itens, o => o.ok || o.s < z); S.tiros = tira(S.tiros, o => o.fim); S.amigos = tira(S.amigos, o => o.s < z - 4); S.moedas = S.moedas.filter(m => !m.ok && m.s > z);
      if (S.dist > S.fim) return acaba(true);
      // dicas da primeira vez
      if (aulas.length && !aula && S.t > 1.2) { const n = aulas[0]; if (n !== 'ar' || S.alto) { aulas.shift(); aula = n; S.aulaT = S.t; $('k-dica').textContent = AULA[n][ctx.toque ? 0 : 1]; $('k-dica').hidden = false; } } else if (aula && S.t - S.aulaT > 6) feita(aula);
    }

    // ---------- resultado ----------
    function acaba(venceu) { S.acabou = .01; S.venceu = venceu; HK.som.musica(false); $('k-dica').hidden = true; aula = null; if (venceu) { HK.som.festa(); aviso('Fase vencida!', ILHAS[S.n]); for (const c of ['#0046dc', '#ffce34', '#ffffff', '#ff5a3c']) po(S.x, 3, -3, c, 18, 9); } else HK.som.fim(); }
    const ESTRELA = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>`;
    function mostraFim() {
      if (S.contado) return; S.contado = true; const n = S.n, id = g * 9 + n, D = S.D, c = S.chefe ? S.chefe.d : HK.JET.CHEFES[n], j = salvo.jet = salvo.jet || {}, f = j.f = j.f || {}, a = f[id] || { e: 0, p: 0 }, e = S.venceu ? 1 + (!S.cont && S.vidas >= 3 ? 1 : 0) + (S.manobras >= Q.manobras ? 1 : 0) : 0, rec = S.venceu && S.pts > a.p; const fAntes = dano(), novoP = S.venceu && !tem(n); if (novoP) j.p = n; if (S.venceu) { f[id] = { e: max(e, a.e), p: max(a.p, S.pts) }; HK.marca('j', id, e); }
      j.e = max(0, ...Object.values(f).map(q => q.e)); j.pts = Object.values(f).reduce((t, q) => t + q.p, 0); const ultima = S.venceu && n === 8, todas = S.venceu && feitas(g) === 9, premio = todas && !salvo.itens.includes(D.item); if (premio) salvo.itens.push(D.item);
      salvo.moedas += S.ganhas; salvo.metros += floor(S.dist - S.de); const r = ctx.liberaRaros(); salva(); if (S.venceu) HK.mede(salvo.id, 'fase', 10 + id, S.t);
      { const P = PODERES[n], forte = dano() > fAntes, b = $('w-poder'); b.hidden = !novoP && !forte; b.innerHTML = novoP ? `${P.i}<span><small>Poder conquistado</small>${P.nome}</span>` : forte ? `${PODERES[0].i}<span><small>Horizon Kids mais forte</small>${DANO[dano() - 1]}</span>` : ''; if (!b.hidden) HK.som.heroi(); }
      $('w-t').textContent = ultima ? g < 2 ? D.nome + ' completo!' : 'Lenda da lagoa!' : S.venceu ? 'Fase vencida!' : 'Quase lá!'; $('w-e').innerHTML = [1, 2, 3].map(i => ESTRELA(i <= e)).join(''); $('w-e').setAttribute('aria-label', e + ' de 3 estrelas'); $('w-i').textContent = max(0, S.vidas); $('w-m').textContent = S.manobras; $('w-p').textContent = mil(S.pts);
      $('w-x').textContent = [S.venceu ? `Você venceu: ${c.nome}!` : S.chefe ? `${c.nome} ainda tinha ${S.chefe.hp} de ${c.hp} de força.` : `Faltavam ${mil(max(1, S.comp - S.dist))} m para o chefão.`, `+${S.ganhas} moedas.`, rec ? 'Recorde da fase!' : '', premio ? `Você ganhou: ${HK.item(D.item).nome}! Está no Armário.${g < 2 ? ` Modo ${MODOS[g + 1].nome} liberado!` : ''}` : r.length ? 'Raro liberado: ' + r.map(i => i.nome).join(', ') + '.' : S.venceu && e < 3 ? 'Mais estrelas: ' + [(S.cont || S.vidas < 3) && 'chegue com 3 vidas', S.manobras < Q.manobras && `faça ${Q.manobras} manobras`].filter(Boolean).join(' e ') + '.' : ''].filter(Boolean).join(' ');
      const noChefe = !S.venceu && !!S.chefe; $('w-vai').textContent = ultima ? g < 2 && aberto(g + 1) ? `Ir para o ${MODOS[g + 1].nome}` : 'Ver as fases' : S.venceu ? `Fase ${n + 2}: ${ILHAS[n + 1]}` : noChefe ? 'Enfrentar de novo' : 'Tentar de novo'; $('w-zero').hidden = !(noChefe || S.venceu); $('w-zero').textContent = S.venceu ? 'Repetir esta fase' : 'Começar a fase do início';
      $('w-vai').onclick = () => ultima ? fases(g < 2 && aberto(g + 1) ? g + 1 : g) : S.venceu ? comeca(n + 1) : comeca(n, noChefe); $('w-zero').onclick = () => comeca(n);
      M.grupo.visible = true; for (const o of S.obs) { larga(o.o); if (o.alvo) larga(o.alvo); } S.obs = []; for (const o of S.itens) larga(o.o); S.itens = []; S.moedas = []; for (const o of [...S.tiros, ...S.amigos, ...S.efeitos]) larga(o.o); S.efeitos = []; S.onda = null; S.super = S.mini = S.triplo = S.ima = S.bolha = 0; if (pecas.uv) pecas.uv.visible = false; S.tiros = []; S.amigos = []; S.y = 0; S.fundo = 0; S.ar = false; S.man = null; S.x0 = S.x; if (S.venceu) { M.roteiro = 'festa'; } if (S.chefe) S.chefe.o.visible = false; if (pecas.bolha) pecas.bolha.visible = false; if (pecas.mira) pecas.mira.visible = false; modo('jet-fim'); ctx.limpaTela(); corte = true;
    }

    // ---------- escolha da fase ----------
    let vendo = 0; const CADEADO = '<svg viewBox="0 0 20 22" class="cad"><path d="M4 9V6.5a6 6 0 0 1 12 0V9h1.5v12h-15V9zm3 0h6V6.5a3 3 0 0 0-6 0z"/></svg>';
    function fases(m) { limpa(); ctx.casa(); modo('jet-fases'); vePoder = -1; vendo = m !== undefined ? m : aberto(g) ? g : 0; lista(); }
    let vePoder = -1;
    function lista() {
      $('k-poderes').innerHTML = PODERES.map((p, i) => `<button data-p="${i}" ${tem(i) ? '' : 'class="no"'} aria-pressed="${i === equipado()}" aria-label="${p.nome}">${p.i}</button>`).join(''); const vp = PODERES[vePoder], eq = equipado();
      $('k-pnome').textContent = vp ? tem(vePoder) ? `${vp.nome}: ${vp.desc}` : `${vp.nome}: vença ${HK.JET.CHEFES[vePoder].nome}.` : eq >= 0 ? `Poder em uso: ${PODERES[eq].nome}. ${DANO[dano() - 1]}, força ${vitorias() + 1}.` : 'Vença um chefão e conquiste o poder dele.';
      const ab = aberto(vendo); $('k-modos').innerHTML = MODOS.map((d, i) => `<button data-m="${i}" aria-pressed="${i === vendo}">${aberto(i) ? '' : CADEADO}${d.nome}</button>`).join(''); $('k-sobre').textContent = ab ? MODOS[vendo].novo || 'Vença o chefão de cada ilha para abrir a próxima.' : `Vença os 9 chefões no ${MODOS[vendo - 1].nome} para abrir. Faltam ${9 - feitas(vendo - 1)}.`;
      $('ilhas').innerHTML = ILHAS.map((nome, i) => { const ok = livre(i, vendo), c = HK.JET.CHEFES[i], q = fs()[vendo * 9 + i]; return `<button data-i="${i}" ${ok ? '' : 'disabled'}><b>${i + 1}</b><span>${nome}<small>${ok ? 'Chefão: ' + c.nome : ab ? 'Vença a fase anterior' : 'Fechado'}</small></span><i>${[1, 2, 3].map(k => ESTRELA(q && q.e >= k)).join('')}</i></button>`; }).join(''); const u = [...$('ilhas').children].filter(b => !b.disabled).pop(); if (u) u.scrollIntoView({ block: 'nearest' }); else $('ilhas').scrollTop = 0;
    }
    $('k-poderes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vePoder = +b.dataset.p; if (tem(vePoder)) { (salvo.jet = salvo.jet || {}).p = vePoder; salva(); HK.som.letra(); } lista(); });
    $('k-modos').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { vendo = +b.dataset.m; lista(); } });
    $('ilhas').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) { ctx.casa(); comeca(+b.dataset.i, false, vendo); } });

    // ---------- tela ----------
    const CORA = on => `<svg viewBox="0 0 24 22" class="${on ? 'on' : ''}"><path d="M12 21 2.6 11.6A6 6 0 0 1 11 3l1 1 1-1a6 6 0 0 1 8.4 8.6z"/></svg>`; let antes = '';
    function hud(f) {
      const c = S.chefe, v = [S.vidas, S.ganhas, floor(S.dist / 6), floor(S.energia * 25), S.letras, floor(S.tanque), S.carga, S.turbo > 0 ? floor(S.turbo * 10) : 0, c ? c.hp + (c.fora ? 'f' : '') + c.escudo : ''].join(); if (!f && v === antes) return; antes = v;
      $('k-vidas').innerHTML = Array.from({ length: max(Q.vidas, S.vidas) }, (_, i) => CORA(i < S.vidas)).join(''); $('k-vidas').setAttribute('aria-label', S.vidas + ' vidas'); $('k-moe').textContent = S.ganhas; $('k-ilha').textContent = `Fase ${S.n + 1}${g ? ' · ' + S.D.nome : ''}`; $('k-trilha').style.setProperty('--p', lim(S.dist / S.comp) * 100 + '%');
      $('k-palavra').innerHTML = LET.map((l, i) => `<i class="${i < S.letras ? 'on' : ''}">${l}</i>`).join(''); $('k-turbo').className = S.turbo > 0 ? 'on' : ''; $('k-turbo').innerHTML = (S.turbo > 0 ? 'TURBO' : 'Turbo') + `<i><u style="width:${(S.turbo > 0 ? S.turbo / Q.turbo[1] : S.carga / Q.turbo[0]) * 100}%"></u></i>`; $('k-gotas').innerHTML = Array.from({ length: S.tq }, (_, i) => `<i class="${i < floor(S.tanque) ? 'on' : ''}"></i>`).join(''); { const b = $('k-poder'), p = PODERES[S.pd]; b.hidden = !p; if (p) { if (b.dataset.k !== p.k) { b.dataset.k = p.k; b.innerHTML = p.i + `<span>${p.nome}</span>`; } b.style.setProperty('--e', S.energia * 360 + 'deg'); b.classList.toggle('pronto', S.energia >= 1); } } $('k-chefe').hidden = !(c && !c.fora); if (c) $('k-chefe').innerHTML = `${c.d.nome}${c.escudo ? ' · protegido' : ''}<i><u style="width:${c.hp / c.d.hp * 100}%"></u></i>`;
    }

    // ---------- desenho ----------
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), e3 = new T.Vector3(1, 1, 1), Y = new T.Vector3(0, 1, 0), pos = new T.Vector3(), alvo = new T.Vector3(), olha = new T.Vector3(), eu = new T.Euler(), piv = new T.Vector3(); let vira = PI;
    const CEUS = [[['amanhece', 'manha'], ['manha', 'dia'], ['dia', 'dia'], ['dia', 'tarde'], ['tarde', 'tarde'], ['manha', 'dia'], ['tarde', 'por'], ['noite', 'noite'], ['por', 'festa']], [['tarde', 'por'], ['por', 'por'], ['amanhece', 'dia'], ['noite', 'amanhece'], ['por', 'noite'], ['amanhece', 'manha'], ['noite', 'noite'], ['tarde', 'tarde'], ['festa', 'festa']], [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => ['tormenta', 'tormenta'])].map(l => l.map((p, i) => p.map((c, k) => ({ ...HK.CFG.ceus[c], ate: k ? 1e9 : comp(i) }))));
    let gotas = null, clarao = 0; function chove(dt, sim) {
      if (!gotas) { const g = new T.BufferGeometry(), p = new Float32Array(150 * 6); for (let i = 0; i < 150; i++) { const x = (random() - .5) * 22, y = random() * 13, z = 4 - random() * 24; p.set([x, y, z, x - .05, y + .62, z - .12], i * 6); } g.setAttribute('position', new T.BufferAttribute(p, 3)); gotas = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#d4ecff', transparent: true, opacity: .55, fog: false })); gotas.frustumCulled = false; }
      if (gotas.parent !== G) G.add(gotas); gotas.visible = !!sim; clarao = max(0, clarao - dt * 3); if (!sim) return; const p = gotas.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { let y = p.getY(i) - 24 * dt; if (y < -.2) y += 13; p.setY(i, y); p.setY(i + 1, y + .62); } p.needsUpdate = true; W.sol.intensity += clarao * 1.6;
    }
    function desenha(dt, larg, alt) {
      const fim = !!S.contado; if (fim) { t += dt; S.tf += dt; S.vel *= exp(-dt); S.dist += S.vel * dt; } const r = larg < alt, z = s => S.dist - s, s = 1 - exp(-dt * 12), calmo = ctx.calmo(), P = pecas; W.clima(S.dist, CEUS[S.g][S.n], -1, 120); chove(dt, S.D.chuva); W.fundo(t, dt); P.mat.color.copy(W.matMarFase.color); P.u.uT.value = t; P.u.uD.value = S.dist; P.mat.map.offset.set(t * .006, -S.dist * 40 / 230 % 1); W.sol.target.position.set(S.x * .5, 0, -6);
      for (const q of P.ilhas) { if (q.s < S.dist - 26) poeIlha(q, q.s + 150 + random() * 10, q.i + floor(S.dist)); q.o.position.set(q.x, -.1, z(q.s)); }
      const final = S.fim < 1e6; P.pier.visible = final; P.pier.position.set(0, 0, z(S.fim + 30));
      P.arcos.forEach((o, i) => { const ss = i ? S.comp - 24 : S.fim, nome = i ? 'Perigo!' : ILHAS[S.n].replace(/^Ilha d[aeo]s? /, ''); o.visible = (i ? S.dist < ss + 10 && S.de === 0 : final) && ss - S.dist < 170; if (!o.visible) return; if (o.userData.nome !== nome) { o.userData.nome = nome; W.vestePortal(o, nome); } o.position.set(0, -.3 + onda(0, ss), z(ss)); });
      for (const o of S.obs) {
        const g = o.o, d = o.s - S.dist; if (o.voa) { o.voa.vy -= 24 * dt; g.position.x += o.voa.vx * dt; g.position.y += o.voa.vy * dt; g.position.z += o.voa.vz * dt; g.rotation.x += o.voa.g * dt; g.rotation.z += o.voa.g * .6 * dt; continue; }
        const h = onda(o.x, o.s); g.position.set(o.x, h, z(o.s));
        if (o.tipo === 'boia' || o.tipo === 'barco') g.rotation.z = .09 * sin(t * 2.3 + o.s); else if (o.tipo === 'tronco') g.rotation.set(.06 * sin(t * 2 + o.s), 0, .06 * sin(t * 1.6 + o.s)); else if (o.tipo === 'viva') { const k = .5 + .5 * sin(t * 5 + o.s); g.scale.set(1 + .1 * k, 1 - .14 * k, 1 + .1 * k); g.position.y += .12 * k; }
        if (o.tipo !== 'rampa' && o.tipo !== 'viva' && o.tipo !== 'onda') { const b = g.userData.e || 1; o.esc = (o.esc || 1) + ((S.mini > 0 ? .38 : 1) - (o.esc || 1)) * s; g.scale.setScalar(b * o.esc); } else if (S.mini > 0 && o.tipo !== 'rampa') g.scale.multiplyScalar(.4);
        if (o.pulou) { o.pulou += dt; const k = min(1, o.pulou / .7); g.position.x = o.x0 + (o.x - o.x0) * k; g.position.y += 3 * sin(PI * k); }
        if (o.golpe) { const falta = d / S.vel, a = o.alvo; if (a) { a.visible = d > -1; a.position.set(o.x, h + .16, z(o.s)); a.scale.setScalar(1.15 + .2 * sin(t * 18)); } if (o.golpe === 'cai') { g.visible = falta < 1.1; g.position.y = max(h - .2, 14 * max(0, falta - .08)); if (o.tipo === 'trovao') { g.visible = falta < .1 && falta > -.35; g.position.y = h; g.rotation.x = 0; if (g.visible && !o.surgiu) { o.surgiu = 1; clarao = 1; HK.som.trovao(); S.treme = max(S.treme, .25); po(o.x, .5, z(o.s), '#fff27a', 14, 7); } } else g.rotation.x = t * 3; } else { const k = lim(1 - (falta - .05) / .42); g.visible = k > 0; g.position.y = h - 3.6 + 3.5 * sin(PI / 2 * k); g.rotation.z = .25 * sin(t * 9); if (k > 0 && !o.surgiu) { o.surgiu = 1; HK.som.agua(); po(o.x, .4, z(o.s), '#ffffff', 12, 6); } } }
        if (o.tipo === 'onda') { g.position.set(0, h - .1 + .12 * sin(t * 6), z(o.s)); g.scale.y = 1 + .12 * sin(t * 8); if (random() < dt * 40) po((random() - .5) * 9, .9, z(o.s), '#ffffff', 1, 3); }
        if (o.tipo === 'redemoinho') { g.position.y = h + .1; g.rotation.y = t * 4; if (random() < dt * 16) po(o.x + cos(t * 7) * 1.1, .25, z(o.s) + sin(t * 7) * 1.1, '#ffffff', 1, 2); }
        if (o.tipo === 'gaivota') { g.position.y = h + .15 + .3 * sin(t * 4 + o.s) + 2.4 * lim((d - S.vel * .9) / (S.vel * .7)); g.userData.mexe(t + o.s, 1); }
        if (o.tipo === 'rival') { g.position.y = h - .05 + .06 * sin(t * 6); g.rotation.set(.05 * sin(t * 5), (o.x - F[o.f]) * .25, (F[o.f] - o.x) * -.2); if (random() < dt * 30) po(o.x + (random() - .5), .2, z(o.s) + 1.6, '#ffffff', 1, 3); }
        if (o.tipo === 'tubarao') { const k = lim(1 - (d - 5) / 14), q = sin(PI * .5 * k); g.position.y = h - .95 + 1.15 * q; g.rotation.x = -.22 * sin(PI * k); g.userData.cauda.rotation.y = .5 * sin(t * 11); g.rotation.y = .1 * sin(t * 5.5); if (k > 0 && !o.surgiu) { o.surgiu = 1; HK.som.agua(); po(o.x, .4, z(o.s), '#ffffff', 10, 5); } if (random() < dt * 14) po(o.x, .2, z(o.s) + .6, '#ffffff', 1, 2); }
        if (o.tipo === 'peixe') { const T0 = S.vel * 1.15, k = d / T0; g.visible = k < 1 && k > -1; if (g.visible) { g.position.x = o.x + o.lado * k * 9; g.position.y = 1.15 + 1.5 * (1 - (k * 1.05) ** 2) - 1.5 + (k > .3 ? -.2 : 0); g.position.y = max(-.5, 1.1 + 1.1 * (1 - k * k) - 1.1 - 1.9 * k * k); g.rotation.set(0, -o.lado * PI / 2, 0); g.rotateX(-.9 * k); } const a = o.alvo; if (a) { a.visible = d < S.vel * 1.5 && d > 0; a.position.set(o.x, h + .16, z(o.s)); a.scale.setScalar(1 + .18 * sin(t * 15)); a.material.opacity = .9; } }
      }
      for (const a of S.amigos) { const k = ((t * .62 + a.f) % 1), q = k * 2 * PI; a.s += S.vel * .45 * dt; a.o.position.set(a.x, -.9 + 2.9 * max(0, sin(q)) - (sin(q) < 0 ? .9 : 0), z(a.s)); a.o.rotation.set(.95 * cos(q), PI, 0); if (abs(sin(q)) < .12 && random() < dt * 40) po(a.x, .3, z(a.s), '#ffffff', 2, 4); }
      for (const i of S.itens) { i.o.position.set(i.x, 1.15 + .14 * sin(t * 3), z(i.s)); i.o.rotation.y = t * 2.2; i.o.scale.setScalar(i.k === 'raio' || i.k === 'letra' ? 1 : 1.25); if (i.k === 'letra') i.o.rotation.y = .45 * sin(t * 2.2 + i.s); } for (const q of S.tiros) { { const c = S.chefe, k = c && !c.fora ? lim((q.s - q.de) / max(6, c.longe)) : 0; q.o.position.set(q.x, q.y + k * ((c && c.d.alto) || .5), z(q.s)); } q.o.rotation.z = t * 9; }
      { let n = 0, na = 0; for (const m of S.moedas) { if (m.azul ? na >= 50 : n >= 90) continue; q4.setFromAxisAngle(Y, t * 3 + m.s * .2); m4.compose(v3.set(m.x, m.y + .05 * sin(t * 3 + m.s), z(m.s)), q4, e3.setScalar(1)); m.azul ? P.azuis.setMatrixAt(na++, m4) : P.moedas.setMatrixAt(n++, m4); } P.azuis.count = na; P.azuis.instanceMatrix.needsUpdate = true; P.moedas.count = n; P.moedas.instanceMatrix.needsUpdate = true; }
      for (const q of S.efeitos) { q.o.position.set(q.x, 0, z(q.s)); q.o.rotation.y = .5 * sin(q.t * 40); q.o.visible = floor(q.t * 26) % 3 !== 2; q.o.scale.set(1.3, 1, 1.3); }
      if (S.chefe && !fim) { const c = S.chefe, g = c.o, e = c.d.e, B = P.bolha; g.userData.mexe(t, c.tonto > 0 ? 2 : c.ataca > 0 || c.corre ? 1 : 0); g.visible = true; const q = c.corre;
        if (c.fora) { const k = c.fora; g.position.set(c.x + k * 9, 4 * sin(min(PI, k * 2)) - k * 1.6, -(c.longe + k * 14)); g.rotation.set(-k * 2, k * 6, 0); g.visible = k < 2.4; }
        else { c.mini = (c.mini || 1) + ((S.mini > 0 ? .55 : 1) - (c.mini || 1)) * s; const g0 = max(1, perto() / 20) * c.mini; g.scale.setScalar(e * g0); g.position.set(c.x, (c.d.alto || -.35) + .3 * sin(c.t * 2.4) + (c.tonto ? .5 : 0) + (q && q.t > 1.05 ? .25 : 0), -c.longe); g.rotation.set(.08 * sin(c.t * 2.4) + (q && q.t < 1.05 ? -.25 : 0), .16 * sin(c.t * 3) + (c.tonto ? sin(t * 40) * .25 : 0), 0); if (random() < dt * 20) po(c.x + (random() - .5) * 3, .3, -c.longe + 1, '#ffffff', 1, 4); if (c.d.incha) { c.inch = (c.inch || 1) + ((c.escudo ? 1.35 : .82) - (c.inch || 1)) * s; g.scale.setScalar(e * g0 * c.inch); } }
        B.visible = c.escudo && !c.d.incha && !c.fora; if (B.visible) { B.position.set(g.position.x, g.position.y + 1.5 * e, g.position.z); B.scale.setScalar((c.d.k === 'tubarao' ? 2 : 2.6) * e * (1 + .03 * sin(t * 9)) * max(1, perto() / 20)); }
        const m = P.mira; m.visible = !!(q && q.t < 1.15); if (m.visible) { m.position.set(F[q.f], .35, 0); m.scale.setScalar(1.7 + .3 * sin(t * 20)); } }

      // jet e mascote: mesmo movimento, girando em torno do centro
      const sob = S.fundo > 0 ? sin(PI * lim(S.fundo / Q.mergulho)) : 0, chao = S.ar || fim ? 0 : onda(S.x, S.dist), ang = { x: 0, y: 0, z: 0 }; S.inclina += ((fim ? 0 : (F[S.faixa] - S.x) * -.26) - S.inclina) * s; ang.z = S.inclina; ang.y = S.inclina * .7; ang.x = S.ar ? max(-.5, min(.55, S.vy * .035)) : .05 * sin(t * 3.1) - (S.turbo > 0 ? -.12 : 0) - sob * .28;
      if (fim) ang.y = (PI + .62) * (1 - Math.pow(1 - lim(S.tf / 1.1), 3)); // vira de frente para a câmera
      if (S.man) { const k = lim(S.man.t / .55), q = k * k * (3 - 2 * k) * PI * 2; if (S.man.n === 'mortal') ang.x += q; else if (S.man.n === 'parafuso') ang.z -= q * S.man.lado; else ang.y -= q * S.man.lado; }
      eu.set(ang.x, ang.y, ang.z, 'YXZ'); q4.setFromEuler(eu); piv.set(0, 1, 0).applyQuaternion(q4); const px = S.x - piv.x, py = (fim ? .1 * sin(t * 1.8) : S.y + chao) + 1 - piv.y - 1.3 * min(1, sob * 1.6), pz = -piv.z;
      const g = M.grupo, base = .46; P.jet.position.set(px, py - .08, pz); P.jet.quaternion.copy(q4); g.quaternion.copy(q4); v3.set(0, base, .18).applyQuaternion(q4); g.position.set(px + v3.x, py + v3.y, pz + v3.z); S.tam += ((S.super > 0 && !fim ? 1.55 : 1) - S.tam) * s; if (S.tam > 1.002) { v3.multiplyScalar(S.tam); g.position.set(px + v3.x, py + v3.y, pz + v3.z); } g.scale.setScalar(S.tam); P.jet.scale.setScalar(S.tam);
      if (!P.uv) { P.uv = new T.Mesh(new T.SphereGeometry(1, 22, 14), new T.MeshLambertMaterial({ color: '#ffe48a', emissive: '#7a5200', transparent: true, opacity: .24, depthWrite: false })); P.uv.frustumCulled = false; G.add(P.uv); } P.uv.visible = S.bolha > 0 && !fim; if (P.uv.visible) { P.uv.position.set(px, py + 1.1, pz + .1); P.uv.scale.setScalar((1.55 + .05 * sin(t * 6)) * (S.bolha > 1 ? 1.08 : .96)); }
      vira = fim ? PI - .62 * lim(S.tf / 1.1) : PI; M.roteiro = fim ? (S.venceu ? (calmo ? 'calmo' : 'festa') : calmo ? 'calmo' : 'casa') : 'jet'; M.gestos.golpe = 0; M.anima('parado', (t / 3) % 1, dt, t / 3); M.rosto(fim ? (S.venceu ? 'alegre' : 'normal') : S.susto > 0 ? 'susto' : S.man || S.turbo > 0 ? 'alegre' : 'foco', s); M.pivo.rotation.y = vira; M.gira.rotation.x = 0; ctx.armario().anima(t, fim ? .1 : .8);
      const pisca = !fim && S.inv > 0 && !S.acabou && floor(t * 12) % 2; g.visible = P.jet.visible = !pisca; if (S.super > 0) { const k = .5 + .5 * sin(t * 14); M.mat.emissive.setRGB(.3 * k, .22 * k, .05); if (random() < dt * 50) po(S.x + (random() - .5) * 2, S.y + random() * 3, 0, sorteia(['#ffce34', '#0046dc', '#ffffff']), 1, 4); } else M.mat.emissive.setRGB(S.turbo > 0 ? .22 : 0, S.turbo > 0 ? .12 : 0, 0); if (S.ima > 0 && random() < dt * 30) po(S.x + (random() - .5) * 1.6, S.y + 1 + random(), 0, '#ffce34', 1, 2); if (S.triplo > 0 && random() < dt * 24) po(S.x + (random() - .5) * 2, S.y + .9, -1, '#9fe8ff', 1, 3); M.mat.color.setRGB(1, 1, 1);
      ctx.carona(P.jet, t, dt, !pisca, !fim && S.obs.some(o => (o.tipo === 'tubarao' || o.golpe) && !o.ok && abs(o.x - S.x) < 1 && o.s - S.dist < 30 && o.s > S.dist), fim && S.venceu);
      // espuma e respingos
      const anda = !S.ar && !fim; if (anda && random() < dt * 38) for (const q of [-1, 1]) po(S.x + q * .6, .1, 1 + random(), '#ffffff', 1, S.turbo > 0 ? 6 : 3); if (S.turbo > 0 && random() < dt * 60) po(S.x + (random() - .5) * .6, S.y + .4, 1.7, sorteia(['#ff9d1c', '#ffce34', '#ff5a3c']), 1, 4); if (sob > .3 && random() < dt * 50) po(S.x + (random() - .5), .2, 0, '#bff0ff', 1, 3);
      if (anda && !sob) { const u = P.espuma[P.espuma.length - 1]; if (!u || S.dist - u.s > .9) P.espuma.push({ s: S.dist - .9, x: S.x }); } while (P.espuma.length > 20) P.espuma.shift();
      { let n = 0; for (const q of P.espuma) { const a = (S.dist - q.s) / 18; if (a > 1) continue; for (const l of [-1, 1]) { m4.compose(v3.set(q.x + l * (.35 + a * 2.2), onda(q.x, q.s) + .05, z(q.s)), q4.identity(), e3.set(.34 * (1 - a) + .04, 1, .78)); P.rasto.setMatrixAt(n++, m4); } } P.rasto.count = n; P.rasto.instanceMatrix.needsUpdate = true; }

      { const c = S.chefe && !S.chefe.fora && S.chefe.longe > 3 ? S.chefe : null; ctx.extras().passo(dt, { dist: S.dist, x: S.x, y: S.y, vel: S.vel, parado: fim || !!S.acabou, alvos: alvosNaFrente, estoura: o => estoura(o, true), moeda: (x, s) => S.moedas.push({ s, x, y: .9 }), treme: n => S.treme = max(S.treme, n), chefe: c && { x: c.x, longe: c.longe, fere }, acabou: () => S.inv = max(S.inv, 1) }); }
      let fov; if (fim) { fov = r ? 48 : 44; const l = r ? 0 : 1.6; pos.set(S.x - l, 2, r ? 6.8 : 5.4); alvo.set(S.x - l, r ? .15 : 1.2, 0); } else { fov = (r ? 68 : 56) + (S.turbo > 0 && !calmo ? 9 : 0); pos.set(S.x * .74, 3.9 + S.y * .5, r ? 7.4 : 6.9); alvo.set(S.x * .62, 1.2 + S.y * .55, -6); }
      const k = corte ? 1 : 1 - exp(-dt * 7); corte = false; cam.position.lerp(pos, k); olha.lerp(alvo, k); cam.fov += (fov - cam.fov) * k; cam.updateProjectionMatrix(); cam.lookAt(olha); if (S.treme && !calmo) cam.rotation.z += sin(t * 70) * S.treme * .05; render();
    }

    return { fases, livre, feitas, aberto, MODOS, PODERES, usaPoder, tem, get g() { return g; }, cmd, comeca, passo, desenha, hud, limpa, get S() { return S; }, ativo: () => vivo(), ILHAS, Q };
  };
}
