// Corrida de jet ski: Passeio das 9 Ilhas, na Lagoa Mundaú. Três raias; pular, mergulhar, atirar água e fazer manobras no ar.
// Cada ilha é um ponto salvo. Na nona, um tubarão gigante guarda a chegada no Pontal da Barra.
{
  const T = THREE, { sin, cos, PI, min, max, abs, floor, random, exp } = Math, $ = id => document.getElementById(id), mil = n => floor(n).toLocaleString('pt-BR'), lim = v => max(0, min(1, v));
  const sorteia = l => l[floor(random() * l.length)];
  // salto = velocidade para cima; atira = segundos entre jatos; turbo = [manobras para encher, segundos]
  const Q = { trecho: 230, raia: 2.4, vel: [15, 27], g: 24, pulo: 9.6, rampa: 16, mergulho: .75, atira: .3, tanque: 6, enche: .85, turbo: [5, 4.5], vidas: 5, protege: 2, chefe: 7 };
  const ILHAS = ['Ilha dos Coqueiros', 'Ilha do Mangue', 'Ilha das Garças', 'Ilha do Pescador', 'Ilha das Rendeiras', 'Ilha do Sururu', 'Ilha dos Golfinhos', 'Ilha da Barra', 'Ilha do Pôr do Sol'];
  // altura em que cada obstáculo bate: [de, até]; tiro = o que o jato d'água faz; r = meia largura
  const OBS = { boia: { y: [-1, 1], tiro: 2 }, tronco: { y: [-1, .75] }, barco: { y: [-3, 3] }, pedra: { y: [-3, 1.9] }, rede: { y: [-.5, 2.5] }, viva: { y: [-1, .9], tiro: 3 }, tubarao: { y: [-3, 1.55], tiro: 5 }, peixe: { y: [.1, 1.9], tiro: 3 } };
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
      const moedas = new T.InstancedMesh(W.moedas.geometry, W.moedas.material, 90); moedas.frustumCulled = false; moedas.castShadow = true; G.add(moedas);
      const rasto = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false }), 40); rasto.frustumCulled = false; G.add(rasto);
      const arcos = [0, 1].map(() => { const o = W.faz.portal(); G.add(o); return o; });
      pecas = { u, mat, jet, ilhas, pier, moedas, rasto, arcos, espuma: [], chefe: null };
    }
    const ponto = k => (k + 1) * Q.trecho; // fim de cada ilha
    function limpa() { if (!S) return; for (const o of [...S.obs, ...S.itens, ...S.tiros]) larga(o.o); for (const o of S.obs) if (o.alvo) larga(o.alvo); for (const a of S.amigos) larga(a.o); if (S.chefe) G.remove(S.chefe.o); cena.remove(G); S = null; W.mundo.visible = true; W.sol.target.position.set(0, 0, -7); M.grupo.rotation.set(0, 0, 0); M.grupo.position.set(0, 0, 0); M.grupo.visible = true; M.mat.emissive.setRGB(0, 0, 0); M.gira.rotation.x = 0; }

    function comeca(ilha = 0, antes = null) {
      limpa(); if (!G) monta(); cena.add(G); W.mundo.visible = false; ctx.armario().veste(salvo.usa); corte = true; const d = ilha * Q.trecho;
      S = { t: 0, dist: d, faixa: 1, x: 0, x0: 0, troca: 1, y: 0, vy: 0, ar: false, alto: false, fundo: 0, querMergulho: false, vel: Q.vel[0], vidas: Q.vidas, inv: ilha ? 2 : 0, susto: 0, treme: 0, obs: [], itens: [], moedas: [], tiros: [], amigos: [], prox: d + 46, proxItem: d + 260, ilha, fim: 9 * Q.trecho + 1e6, recarga: 0, tanque: Q.tanque, man: null, manobras: 0, seguidas: 0, carga: 0, turbo: 0, ganhas: 0, pts: 0, acertos: 0, golpes: 0, cont: 0, acabou: 0, tf: 0, chefe: null, vistas: {}, inclina: 0, ...(antes || {}) };
      pecas.ilhas.forEach((q, i) => poeIlha(q, d - 20 + i * 15, i)); pecas.espuma = []; aulas = salvo.jet && salvo.jet.e ? [] : ['lado', 'cima', 'baixo', 'tiro', 'ar'];
      modo('jet'); hud(true); aviso(ILHAS[ilha], ilha ? `Ilha ${ilha + 1} de 9` : 'Passeio das 9 Ilhas'); HK.som.abre(); HK.som.ritmo(1.06); HK.som.musica(true); $('k-dica').hidden = true; document.activeElement.blur();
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
      atira() { if (!vivo() || S.recarga > 0) return; if (S.tanque < 1) { S.recarga = .2; HK.som.desliza(); return; } S.tanque--; S.recarga = Q.atira; HK.som.jato(); const o = pega('tiro'); S.tiros.push({ o, s: S.dist + 2, x: S.x, y: max(.85, S.y + .85), de: S.dist }); po(S.x, S.y + .9, -2, '#bff0ff', 3, 3); feita('tiro'); hud(); }
    };
    function mergulha() { S.fundo = Q.mergulho; HK.som.agua(); po(S.x, .3, -.3, '#ffffff', 12, 5); po(S.x, .3, -.3, '#9fe8ff', 8, 4); }

    // ---------- obstáculos ----------
    const nivel = () => min(8, floor(S.prox / Q.trecho));
    function poe(tipo, f, s, mais = {}) { const o = pega(tipo), q = { o, tipo, x: F[f], f, s, ...mais }; if (tipo === 'peixe') { q.lado = f === 0 ? 1 : f === 2 ? -1 : random() < .5 ? 1 : -1; q.alvo = pega('alvo'); q.alvo.visible = false; } if (tipo === 'tubarao') q.vem = 3 + nivel() * .5; S.obs.push(q); return q; }
    const fila = (f, s, n = 6, y = .9, passo = 1.7) => { for (let i = 0; i < n; i++) S.moedas.push({ s: s + i * passo, x: F[f], y: typeof y === 'function' ? y(i * passo) : y }); };
    function gera() {
      while (S.prox < S.dist + L && S.prox < 9 * Q.trecho - 190 - 30 && !S.chefe) {
        const n = nivel(), v = velEm(S.prox), s = S.prox, l = [0, 1, 2].sort(() => random() - .5), cedo = S.dist < 60 && n === 0 && s < 130; let folga = v * (1.5 - n * .045);
        // perto do arco de cada ilha a água fica livre
        if (s % Q.trecho > Q.trecho - 12 || s % Q.trecho < 12) { S.prox += 14; continue; }
        const r = random();
        if (!cedo && r < .17) { // rampa: voo alto com arco de moedas, e espaço livre para pousar
          const d = v * (2 * Q.rampa / Q.g), y = k => { const q = k / v; return .9 + 1.1 + Q.rampa * q - Q.g * q * q / 2; }; const o = pega('rampa'); S.obs.push({ o, tipo: 'rampa', x: F[l[0]], f: l[0], s }); if (n > 1) poe(sorteia(['pedra', 'barco']), l[1], s + 2); for (let i = 1; i < 9; i++) S.moedas.push({ s: s + i * d / 10, x: F[l[0]], y: y(i * d / 10) }); folga = d + v * .7;
        } else if (n > 0 && r < .26) { // golfinho amigo: salta ao lado e deixa moedas
          const o = pega('golfinho'), o2 = pega('golfinho'); S.amigos.push({ o, x: l[0] === 1 ? 3.7 : F[l[0]] * 1.6, s: s + 8, f: 0 }, { o: o2, x: l[0] === 1 ? -3.7 : F[l[0]] * 1.6, s: s + 13, f: .5 }); fila(l[0], s - 2, 9, k => 1 + 1.1 * abs(sin(k * .42)));
          if (n > 2) poe('boia', l[1], s + 6);
        } else {
          const t1 = ['boia', 'tronco', 'boia', ...(n > 0 ? ['viva', 'pedra', 'barco'] : []), ...(n > 1 ? ['rede', 'viva'] : []), ...(n > 2 ? ['tubarao', 'tubarao'] : []), ...(n > 3 ? ['peixe', 'peixe'] : [])];
          if (cedo) poe(s < 80 ? 'boia' : 'tronco', 1, s);
          else {
            // sempre sobra um caminho: raia livre, ou obstáculo que dá para pular ou mergulhar
            const q = random(), cheia = n > 1 && q < .22, dois = n > 0 && q < .78, a = sorteia(t1); poe(a, l[0], s); if (dois || cheia) poe(a === 'peixe' || a === 'tubarao' ? sorteia(['boia', 'pedra', 'barco']) : sorteia(t1), l[1], s + (a === 'peixe' ? 0 : random() * 1.5)); if (cheia) poe(sorteia(['tronco', 'boia', 'viva', 'rede']), l[2], s);
            else if (random() < .75) fila(l[2], s - 4, 6);
            if (cheia || a === 'tubarao') folga *= 1.12;
          }
        }
        if (s > S.proxItem) { S.proxItem = s + 330 + random() * 120; const k = S.vidas < 3 || random() < .45 ? 'coracao' : 'raio', o = pega(k); S.itens.push({ o, k, s: s + folga * .5, x: F[floor(random() * 3)] }); }
        S.prox += folga;
      }
    }
    const velEm = s => Q.vel[0] + (Q.vel[1] - Q.vel[0]) * Math.pow(lim(s / (9 * Q.trecho)), .8);

    // ---------- batidas, tiros e prêmios ----------
    function bate(o) {
      if (S.turbo > 0) { estoura(o, true); return; } if (S.inv > 0) return;
      S.vidas--; S.inv = Q.protege; S.susto = 1; S.treme = .45; S.golpes++; S.seguidas = 0; HK.som.bate(); ctx.vibra(90); po(S.x, 1, 0, '#ffffff', 16, 7); po(S.x, 1, 0, '#9fe8ff', 12, 6); o.ok = true; if (OBS[o.tipo].tiro) arremessa(o); hud(); if (S.vidas <= 0) acaba(false);
    }
    const arremessa = o => { o.voa = { vx: (random() - .5) * 9, vy: 10, vz: -S.vel * .55 - 4, g: 5 + random() * 5 }; if (o.alvo) { larga(o.alvo); o.alvo = null; } };
    function estoura(o, turbo) { const k = OBS[o.tipo].tiro || 2; o.ok = true; arremessa(o); S.ganhas += k; S.acertos++; S.pts += 30; HK.som.quebra(); const z = S.dist - o.s; for (const c of ['#ffffff', '#9fe8ff', o.tipo === 'viva' ? '#ff8fd0' : '#ffce34']) po(o.x, 1, z, c, 8, 6); if (!turbo && o.tipo === 'tubarao') aviso('Xô, tubarão!', '+' + k); hud(); }
    function completa() { const m = S.man; S.man = null; S.manobras++; S.seguidas++; S.pts += 50 * S.seguidas; S.ganhas += 2 + S.seguidas; HK.som.sequencia(); aviso(S.seguidas > 1 ? `${MANOBRA[m.n]} ×${S.seguidas}` : MANOBRA[m.n], '+' + (2 + S.seguidas)); for (const c of ['#ffce34', '#0046dc', '#ffffff']) po(S.x, S.y + 1.4, 0, c, 5, 5); if (S.turbo <= 0 && ++S.carga >= Q.turbo[0]) ligaTurbo(); hud(); }
    function ligaTurbo() { S.turbo = Q.turbo[1]; S.carga = 0; HK.som.fogo(); HK.som.poder(); aviso('TURBO!', 'Nada segura você'); }

    // ---------- tubarão gigante ----------
    function chamaChefe() { const o = HK.JET.M.tubarao('#3f5f86', '#eaf2fb'); o.scale.setScalar(2.7); G.add(o); S.chefe = { o, hp: Q.chefe, x: 0, f: 1, longe: 60, t: 0, prox: 2.4, tonto: 0, fora: 0 }; HK.som.trovao(); HK.som.ritmo(1.22); S.treme = .5; aviso('Tubarão gigante!', 'Atire água nele!'); if (!aulas.includes('tiro') && !S.acertos) aulas.unshift('tiro'); }
    function chefe(dt) {
      const c = S.chefe; c.t += dt; c.tonto = max(0, c.tonto - dt);
      if (c.fora) { c.fora += dt; return; }
      c.longe += (22 - c.longe) * min(1, dt * 1.6); if ((c.troca = (c.troca || 1.5) - dt) <= 0) { c.troca = 1.5 + random(); c.f = sorteia([0, 1, 2].filter(f => f !== c.f)); } c.x += (F[c.f] - c.x) * min(1, dt * 3.4);
      if (c.longe < 32 && (c.prox -= dt) <= 0) { c.prox = 1.55; const l = [0, 1, 2].sort(() => random() - .5), dois = c.hp < 5; for (const f of l.slice(0, dois ? 2 : 1)) { const q = poe('boia', f, S.dist + c.longe - 3); q.vem = 7; q.pulou = .01; q.x0 = c.x; } if (random() < .5) fila(l[2], S.dist + c.longe, 4); HK.som.agua(); }
      if (c.t > 45) fogeChefe('O tubarão cansou!');
    }
    function fogeChefe(txt) { const c = S.chefe; c.fora = .01; S.fim = S.dist + 105; S.ganhas += 40; S.pts += 500; HK.som.festa(); aviso(txt, '+40 moedas'); for (const q of S.obs) if (q.tipo !== 'rampa' && !q.ok) { q.ok = true; arremessa(q); } for (const k of ['#ffce34', '#ffffff', '#9fe8ff', '#0046dc']) po(c.x, 2, -c.longe, k, 14, 9); hud(); }

    // ---------- física ----------
    function passo(dt) {
      t += dt; S.t += dt; for (const k of ['inv', 'susto', 'treme', 'recarga', 'turbo']) S[k] = max(0, S[k] - dt); if (S.acabou) { S.acabou += dt; S.vel *= exp(-dt * 1.6); S.dist += S.vel * dt; if (S.acabou > 1.5) mostraFim(); return; }
      S.vel += (velEm(S.dist) * (S.turbo > 0 ? 1.4 : 1) * (S.susto > .4 ? .7 : 1) - S.vel) * min(1, dt * 3); S.dist += S.vel * dt; S.tanque = min(Q.tanque, S.tanque + dt / Q.enche);
      S.troca = min(1, S.troca + dt / .2); { const k = S.troca, e = 1 - (1 - k) * (1 - k); S.x = S.x0 + (F[S.faixa] - S.x0) * e; }
      if (S.ar) { S.vy -= Q.g * dt; S.y += S.vy * dt; if (S.y <= 0 && S.vy < 0) { S.y = 0; S.ar = S.alto = false; if (S.man && S.man.t / .55 > .6) completa(); S.man = null; HK.som.agua(); po(S.x, .3, .2, '#ffffff', 14, 6); po(S.x, .3, .2, '#9fe8ff', 8, 5); if (S.querMergulho) mergulha(); S.querMergulho = false; } } else { S.seguidas = 0; if (S.fundo > 0) S.fundo = max(0, S.fundo - dt); }
      if (S.man && (S.man.t += dt) >= .55) completa();
      const baixo = S.fundo > .08, y = baixo ? -1.25 : S.y;
      // arcos das ilhas
      const k = min(8, floor(S.dist / Q.trecho)); if (k > S.ilha) { S.ilha = k; S.pts += 100; const j = salvo.jet = salvo.jet || { e: 0, pts: 0, ilha: 0 }; j.ilha = max(j.ilha, k); HK.som.letra(); aviso(ILHAS[k], `Ilha ${k + 1} de 9`); for (const c of ['#0046dc', '#ffce34', '#ffffff']) po(S.x, 2, -2, c, 10, 7); hud(); }
      if (!S.chefe && S.dist > 9 * Q.trecho - 190) chamaChefe(); if (S.chefe) chefe(dt);
      gera();
      // obstáculos
      for (const o of S.obs) {
        if (o.voa || o.ok) continue; const d = o.s - S.dist; if (o.vem && d < (o.pulou ? 99 : 75)) o.s -= o.vem * dt;
        if (o.tipo === 'rampa') { if (abs(d) < 1.3 && abs(o.x - S.x) < 1.15 && !S.ar && !baixo) { S.ar = S.alto = true; S.y = 1.1; S.vy = Q.rampa; o.ok = true; HK.som.heroi(); po(S.x, 1, .5, '#ffce34', 12, 6); if (!S.vistas.rampa) { S.vistas.rampa = 1; aviso('Voou!', 'Faça manobras no ar'); } } continue; }
        if (abs(d) < 1.05 && abs(o.x - S.x) < 1.25) { const [a, b] = OBS[o.tipo].y; if (y + 1.3 > a && y < b && !(baixo && a > -1)) bate(o); }
        if (S && !o.raspou && d < -1 && abs(o.x - S.x) < 1.25) { o.raspou = true; S.pts += 10; }
      }
      if (!vivo()) return;
      // jatos
      for (const q of S.tiros) { const s0 = q.s; q.s += (S.vel + 46) * dt; if (q.s - q.de > 75) q.fim = true; const a = S.obs.find(o => !o.ok && !o.voa && o.tipo !== 'rampa' && abs(o.x - q.x) < 1.2 && o.s > s0 - 1 && o.s < q.s + 1 && q.y < OBS[o.tipo].y[1] + 1.4); if (a) { q.fim = true; if (OBS[a.tipo].tiro) estoura(a); else po(q.x, q.y, S.dist - a.s, '#bff0ff', 8, 4); }
        const c = S.chefe; if (!q.fim && c && !c.fora && c.longe < 34 && q.s > S.dist + c.longe - 2 && abs(q.x - c.x) < 1.9) { q.fim = true; c.hp--; c.tonto = .5; S.pts += 60; S.acertos++; HK.som.bate(); po(c.x, 2, -c.longe, '#bff0ff', 14, 7); if (c.hp <= 0) fogeChefe('Você venceu o tubarão!'); hud(); } }
      for (const m of S.moedas) { const d = m.s - S.dist; if (!m.ok && abs(d) < 1 && abs(m.x - S.x) < 1.15 && abs(m.y - 1 - S.y) < 1.5 && !baixo) { m.ok = true; S.ganhas++; S.pts += 5; S.sq = (S.sq || 0) + 1; HK.som.moeda(S.sq % 9); po(m.x, m.y, 0, '#ffce34', 3, 3); } }
      for (const i of S.itens) if (!i.ok && abs(i.s - S.dist) < 1.2 && abs(i.x - S.x) < 1.2) { i.ok = true; if (i.k === 'coracao') { S.vidas = min(6, S.vidas + 1); HK.som.poder(); aviso('+1 vida'); } else ligaTurbo(); hud(); }
      for (const a of S.amigos) if (!a.oi && a.s - S.dist < 6) { a.oi = 1; if (!S.vistas.golfinho) { S.vistas.golfinho = 1; aviso('Golfinhos amigos!', 'Siga as moedas'); } HK.som.golfinho(); }
      // recolhe o que ficou para trás
      const tira = (l, f) => l.filter(o => { if (f(o)) { larga(o.o); if (o.alvo) larga(o.alvo); return false; } return true; }), z = S.dist - 9; S.obs = tira(S.obs, o => o.s < z || (o.voa && o.o.position.y < -3)); S.itens = tira(S.itens, o => o.ok || o.s < z); S.tiros = tira(S.tiros, o => o.fim); S.amigos = tira(S.amigos, o => o.s < z - 4); S.moedas = S.moedas.filter(m => !m.ok && m.s > z);
      if (S.dist > S.fim) return acaba(true);
      // dicas da primeira vez
      if (aulas.length && !aula && S.t > 1.2) { const n = aulas[0]; if (n !== 'ar' || S.alto) { aulas.shift(); aula = n; S.aulaT = S.t; $('k-dica').textContent = AULA[n][ctx.toque ? 0 : 1]; $('k-dica').hidden = false; } } else if (aula && S.t - S.aulaT > 6) feita(aula);
    }

    // ---------- resultado ----------
    function acaba(venceu) { S.acabou = .01; S.venceu = venceu; HK.som.musica(false); $('k-dica').hidden = true; aula = null; if (venceu) { HK.som.festa(); aviso('Chegou!', 'Pontal da Barra'); for (const c of ['#0046dc', '#ffce34', '#ffffff', '#ff5a3c']) po(S.x, 3, -3, c, 18, 9); } else HK.som.fim(); }
    const ESTRELA = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>`;
    function mostraFim() {
      if (S.contado) return; S.contado = true; const j = salvo.jet = salvo.jet || { e: 0, pts: 0, ilha: 0 }, e = S.venceu ? 1 + (S.manobras >= 10 ? 1 : 0) + (S.cont ? 0 : 1) : 0, rec = S.pts > (j.pts || 0); j.e = max(j.e || 0, e); j.pts = max(j.pts || 0, S.pts); salvo.moedas += S.ganhas; salvo.metros += floor(S.dist - (S.de || 0)); const r = ctx.liberaRaros(); salva(); HK.mede(salvo.id, 'fase', 9, S.t);
      $('w-t').textContent = S.venceu ? 'Passeio completo!' : 'Quase lá!'; $('w-e').innerHTML = [1, 2, 3].map(i => ESTRELA(i <= e)).join(''); $('w-e').setAttribute('aria-label', e + ' de 3 estrelas'); $('w-i').textContent = S.venceu ? '9/9' : S.ilha + 1 + '/9'; $('w-m').textContent = S.manobras; $('w-p').textContent = mil(S.pts);
      $('w-x').textContent = [rec ? 'Novo recorde de pontos!' : `Recorde: ${mil(j.pts)} pontos.`, `Você ganhou ${S.ganhas} moedas.`, r.length ? 'Raro liberado: ' + r.map(i => i.nome).join(', ') + '.' : S.venceu && e < 3 ? [S.manobras < 10 && 'faça 10 manobras', S.cont && 'complete sem parar'].filter(Boolean).join(' e ').replace(/^./, c => c.toUpperCase()) + ' para mais estrelas.' : ''].filter(Boolean).join(' ');
      const seg = !S.venceu && S.ilha > 0; $('w-vai').textContent = seg ? `Continuar da ilha ${S.ilha + 1}` : 'Correr de novo'; $('w-zero').hidden = !seg;
      $('w-vai').onclick = () => seg ? comeca(S.ilha, { cont: S.cont + 1, manobras: S.manobras, pts: S.pts, de: S.ilha * Q.trecho, proxItem: S.ilha * Q.trecho + 60 }) : comeca(0); $('w-zero').onclick = () => comeca(0);
      M.grupo.visible = true; for (const o of S.obs) { larga(o.o); if (o.alvo) larga(o.alvo); } S.obs = []; for (const o of S.itens) larga(o.o); S.itens = []; S.moedas = []; for (const o of [...S.tiros, ...S.amigos]) larga(o.o); S.tiros = []; S.amigos = []; S.y = 0; S.fundo = 0; S.ar = false; S.man = null; S.x0 = S.x; if (S.venceu) { M.roteiro = 'festa'; } modo('jet-fim'); ctx.limpaTela(); corte = true;
    }

    // ---------- tela ----------
    const CORA = on => `<svg viewBox="0 0 24 22" class="${on ? 'on' : ''}"><path d="M12 21 2.6 11.6A6 6 0 0 1 11 3l1 1 1-1a6 6 0 0 1 8.4 8.6z"/></svg>`; let antes = '';
    function hud(f) {
      const c = S.chefe, v = [S.vidas, S.ganhas, S.ilha, floor(S.tanque), S.carga, S.turbo > 0 ? floor(S.turbo * 10) : 0, c ? c.hp + (c.fora ? 'f' : '') : ''].join(); if (!f && v === antes) return; antes = v;
      $('k-vidas').innerHTML = Array.from({ length: max(Q.vidas, S.vidas) }, (_, i) => CORA(i < S.vidas)).join(''); $('k-vidas').setAttribute('aria-label', S.vidas + ' vidas'); $('k-moe').textContent = S.ganhas; $('k-ilha').textContent = `Ilha ${S.ilha + 1}/9`; $('k-trilha').style.setProperty('--p', lim(S.dist / (9 * Q.trecho)) * 100 + '%');
      $('k-turbo').className = S.turbo > 0 ? 'on' : ''; $('k-turbo').innerHTML = (S.turbo > 0 ? 'TURBO' : 'Turbo') + `<i><u style="width:${(S.turbo > 0 ? S.turbo / Q.turbo[1] : S.carga / Q.turbo[0]) * 100}%"></u></i>`; $('k-gotas').innerHTML = Array.from({ length: Q.tanque }, (_, i) => `<i class="${i < floor(S.tanque) ? 'on' : ''}"></i>`).join(''); $('k-chefe').hidden = !(c && !c.fora); if (c) $('k-chefe').innerHTML = `Tubarão gigante<i><u style="width:${c.hp / Q.chefe * 100}%"></u></i>`;
    }

    // ---------- desenho ----------
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), e3 = new T.Vector3(1, 1, 1), Y = new T.Vector3(0, 1, 0), pos = new T.Vector3(), alvo = new T.Vector3(), olha = new T.Vector3(), eu = new T.Euler(), piv = new T.Vector3(); let vira = PI;
    const CEUS = ['manha', 'manha', 'dia', 'dia', 'dia', 'tarde', 'tarde', 'por', 'por'].map((c, i) => ({ ...HK.CFG.ceus[c], ate: (i + 1) * Q.trecho })); CEUS[8].ate = 1e9;
    function desenha(dt, larg, alt) {
      const fim = !!S.contado; if (fim) { t += dt; S.tf += dt; S.vel *= exp(-dt); S.dist += S.vel * dt; } const r = larg < alt, z = s => S.dist - s, s = 1 - exp(-dt * 12), calmo = ctx.calmo(), P = pecas; W.clima(S.dist, CEUS, -1, 90); W.fundo(t, dt); P.mat.color.copy(W.matMarFase.color); P.u.uT.value = t; P.u.uD.value = S.dist; P.mat.map.offset.set(t * .006, -S.dist * 40 / 230 % 1); W.sol.target.position.set(S.x * .5, 0, -6);
      for (const q of P.ilhas) { if (q.s < S.dist - 26) poeIlha(q, q.s + 150 + random() * 10, q.i + floor(S.dist)); q.o.position.set(q.x, -.1, z(q.s)); }
      const fimS = S.fim < 1e6 ? S.fim : S.venceu ? S.dist : 9 * Q.trecho + 400; P.pier.visible = S.fim < 1e6; P.pier.position.set(0, 0, z(fimS + 30));
      { let i = 0; for (const o of P.arcos) { const k = floor((S.dist + 8) / Q.trecho) + 1 + i, final = S.fim < 1e6; const ss = final ? (i ? 1e5 : fimS) : k > 8 ? 1e5 : k * Q.trecho; o.visible = ss - S.dist < 170; if (o.visible) { const nome = final ? 'Pontal da Barra' : `Ilha ${k + 1}`; if (o.userData.nome !== nome) { o.userData.nome = nome; W.vestePortal(o, nome); } o.position.set(0, -.3 + onda(0, ss), z(ss)); } i++; } }
      for (const o of S.obs) {
        const g = o.o, d = o.s - S.dist; if (o.voa) { o.voa.vy -= 24 * dt; g.position.x += o.voa.vx * dt; g.position.y += o.voa.vy * dt; g.position.z += o.voa.vz * dt; g.rotation.x += o.voa.g * dt; g.rotation.z += o.voa.g * .6 * dt; continue; }
        const h = onda(o.x, o.s); g.position.set(o.x, h, z(o.s));
        if (o.tipo === 'boia' || o.tipo === 'barco') g.rotation.z = .09 * sin(t * 2.3 + o.s); else if (o.tipo === 'tronco') g.rotation.set(.06 * sin(t * 2 + o.s), 0, .06 * sin(t * 1.6 + o.s)); else if (o.tipo === 'viva') { const k = .5 + .5 * sin(t * 5 + o.s); g.scale.set(1 + .1 * k, 1 - .14 * k, 1 + .1 * k); g.position.y += .12 * k; }
        if (o.pulou) { o.pulou += dt; const k = min(1, o.pulou / .7); g.position.x = o.x0 + (o.x - o.x0) * k; g.position.y += 3 * sin(PI * k); }
        if (o.tipo === 'tubarao') { const k = lim(1 - (d - 5) / 14), q = sin(PI * .5 * k); g.position.y = h - .95 + 1.15 * q; g.rotation.x = -.22 * sin(PI * k); g.userData.cauda.rotation.y = .5 * sin(t * 11); g.rotation.y = .1 * sin(t * 5.5); if (k > 0 && !o.surgiu) { o.surgiu = 1; HK.som.agua(); po(o.x, .4, z(o.s), '#ffffff', 10, 5); } if (random() < dt * 14) po(o.x, .2, z(o.s) + .6, '#ffffff', 1, 2); }
        if (o.tipo === 'peixe') { const T0 = S.vel * 1.15, k = d / T0; g.visible = k < 1 && k > -1; if (g.visible) { g.position.x = o.x + o.lado * k * 9; g.position.y = 1.15 + 1.5 * (1 - (k * 1.05) ** 2) - 1.5 + (k > .3 ? -.2 : 0); g.position.y = max(-.5, 1.1 + 1.1 * (1 - k * k) - 1.1 - 1.9 * k * k); g.rotation.set(0, -o.lado * PI / 2, 0); g.rotateX(-.9 * k); } const a = o.alvo; if (a) { a.visible = d < S.vel * 1.5 && d > 0; a.position.set(o.x, h + .16, z(o.s)); a.scale.setScalar(1 + .18 * sin(t * 15)); a.material.opacity = .9; } }
      }
      for (const a of S.amigos) { const k = ((t * .62 + a.f) % 1), q = k * 2 * PI; a.s += S.vel * .45 * dt; a.o.position.set(a.x, -.9 + 2.9 * max(0, sin(q)) - (sin(q) < 0 ? .9 : 0), z(a.s)); a.o.rotation.set(.95 * cos(q), PI, 0); if (abs(sin(q)) < .12 && random() < dt * 40) po(a.x, .3, z(a.s), '#ffffff', 2, 4); }
      for (const i of S.itens) { i.o.position.set(i.x, 1.15 + .14 * sin(t * 3), z(i.s)); i.o.rotation.y = t * 2.2; i.o.scale.setScalar(i.k === 'raio' ? 1 : 1.25); } for (const q of S.tiros) { q.o.position.set(q.x, q.y, z(q.s)); q.o.rotation.z = t * 9; }
      { let n = 0; for (const m of S.moedas) { if (n >= 90) break; q4.setFromAxisAngle(Y, t * 3 + m.s * .2); m4.compose(v3.set(m.x, m.y + .05 * sin(t * 3 + m.s), z(m.s)), q4, e3.setScalar(1)); P.moedas.setMatrixAt(n++, m4); } P.moedas.count = n; P.moedas.instanceMatrix.needsUpdate = true; }
      if (S.chefe) { const c = S.chefe, g = c.o; if (c.fora) { const k = c.fora; g.position.set(c.x + k * 9, 4 * sin(min(PI, k * 2)) - k * 1.6, -(c.longe + k * 14)); g.rotation.set(-k * 2, k * 6, 0); g.visible = k < 2.4; } else { g.position.set(c.x, -.5 + .35 * sin(c.t * 2.4) + (c.tonto ? .5 : 0), -c.longe); g.rotation.set(.1 * sin(c.t * 2.4), .2 * sin(c.t * 3) + (c.tonto ? sin(t * 40) * .25 : 0), 0); g.userData.cauda.rotation.y = .5 * sin(t * 8); if (random() < dt * 20) po(c.x + (random() - .5) * 3, .3, -c.longe + 1, '#ffffff', 1, 4); } }

      // jet e mascote: mesmo movimento, girando em torno do centro
      const sob = S.fundo > 0 ? sin(PI * lim(S.fundo / Q.mergulho)) : 0, chao = S.ar || fim ? 0 : onda(S.x, S.dist), ang = { x: 0, y: 0, z: 0 }; S.inclina += ((fim ? 0 : (F[S.faixa] - S.x) * -.26) - S.inclina) * s; ang.z = S.inclina; ang.y = S.inclina * .7; ang.x = S.ar ? max(-.5, min(.55, S.vy * .035)) : .05 * sin(t * 3.1) - (S.turbo > 0 ? -.12 : 0) - sob * .28;
      if (fim) ang.y = (PI + .62) * (1 - Math.pow(1 - lim(S.tf / 1.1), 3)); // vira de frente para a câmera
      if (S.man) { const k = lim(S.man.t / .55), q = k * k * (3 - 2 * k) * PI * 2; if (S.man.n === 'mortal') ang.x += q; else if (S.man.n === 'parafuso') ang.z -= q * S.man.lado; else ang.y -= q * S.man.lado; }
      eu.set(ang.x, ang.y, ang.z, 'YXZ'); q4.setFromEuler(eu); piv.set(0, 1, 0).applyQuaternion(q4); const px = S.x - piv.x, py = (fim ? .1 * sin(t * 1.8) : S.y + chao) + 1 - piv.y - 1.3 * min(1, sob * 1.6), pz = -piv.z;
      const g = M.grupo, base = .46; P.jet.position.set(px, py - .08, pz); P.jet.quaternion.copy(q4); g.quaternion.copy(q4); v3.set(0, base, .18).applyQuaternion(q4); g.position.set(px + v3.x, py + v3.y, pz + v3.z); g.scale.setScalar(1);
      vira = fim ? PI - .62 * lim(S.tf / 1.1) : PI; M.roteiro = fim ? (S.venceu ? (calmo ? 'calmo' : 'festa') : calmo ? 'calmo' : 'casa') : 'jet'; M.gestos.golpe = 0; M.anima('parado', (t / 3) % 1, dt, t / 3); M.rosto(fim ? (S.venceu ? 'alegre' : 'normal') : S.susto > 0 ? 'susto' : S.man || S.turbo > 0 ? 'alegre' : 'foco', s); M.pivo.rotation.y = vira; M.gira.rotation.x = 0; ctx.armario().anima(t, fim ? .1 : .8);
      const pisca = !fim && S.inv > 0 && !S.acabou && floor(t * 12) % 2; g.visible = P.jet.visible = !pisca; M.mat.emissive.setRGB(S.turbo > 0 ? .22 : 0, S.turbo > 0 ? .12 : 0, 0); M.mat.color.setRGB(1, 1, 1);
      ctx.carona(P.jet, t, dt, !pisca, !fim && S.obs.some(o => o.tipo === 'tubarao' && !o.ok && abs(o.x - S.x) < 1 && o.s - S.dist < 30 && o.s > S.dist), fim && S.venceu);
      // espuma e respingos
      const anda = !S.ar && !fim; if (anda && random() < dt * 38) for (const q of [-1, 1]) po(S.x + q * .6, .1, 1 + random(), '#ffffff', 1, S.turbo > 0 ? 6 : 3); if (S.turbo > 0 && random() < dt * 60) po(S.x + (random() - .5) * .6, S.y + .4, 1.7, sorteia(['#ff9d1c', '#ffce34', '#ff5a3c']), 1, 4); if (sob > .3 && random() < dt * 50) po(S.x + (random() - .5), .2, 0, '#bff0ff', 1, 3);
      if (anda && !sob) { const u = P.espuma[P.espuma.length - 1]; if (!u || S.dist - u.s > .9) P.espuma.push({ s: S.dist - .9, x: S.x }); } while (P.espuma.length > 20) P.espuma.shift();
      { let n = 0; for (const q of P.espuma) { const a = (S.dist - q.s) / 18; if (a > 1) continue; for (const l of [-1, 1]) { m4.compose(v3.set(q.x + l * (.35 + a * 2.2), onda(q.x, q.s) + .05, z(q.s)), q4.identity(), e3.set(.34 * (1 - a) + .04, 1, .78)); P.rasto.setMatrixAt(n++, m4); } } P.rasto.count = n; P.rasto.instanceMatrix.needsUpdate = true; }

      let fov; if (fim) { fov = r ? 48 : 44; const l = r ? 0 : 1.6; pos.set(S.x - l, 2, r ? 6.8 : 5.4); alvo.set(S.x - l, r ? .15 : 1.2, 0); } else { fov = (r ? 68 : 56) + (S.turbo > 0 && !calmo ? 9 : 0); pos.set(S.x * .74, 3.9 + S.y * .5, r ? 7.4 : 6.9); alvo.set(S.x * .62, 1.2 + S.y * .55, -6); }
      const k = corte ? 1 : 1 - exp(-dt * 7); corte = false; cam.position.lerp(pos, k); olha.lerp(alvo, k); cam.fov += (fov - cam.fov) * k; cam.updateProjectionMatrix(); cam.lookAt(olha); if (S.treme && !calmo) cam.rotation.z += sin(t * 70) * S.treme * .05; render();
    }

    return { cmd, comeca, passo, desenha, hud, limpa, get S() { return S; }, ativo: () => vivo(), ILHAS, Q };
  };
}
