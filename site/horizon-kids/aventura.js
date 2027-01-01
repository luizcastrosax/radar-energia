// Modo Aventura: movimento livre, pulo duplo, giro (pião), escalada, bombas de coco e fases com começo, meio e fim.
{
  const T = THREE, PI = Math.PI, { min, max, abs, sin, cos, hypot, exp, floor, random } = Math, $ = id => document.getElementById(id);
  const VEL = 6.4, G = 30, PULO = 11.2, DUPLO = 10, R = .34, ALT = 1.35, MAR = -1.5;

  HK.criaAventura = ctx => {
    const { cena, cam, render, W, M, salvo, salva, modo, aviso } = ctx, X = HK.pecas;
    let S = null; const teclas = {}, anal = { x: 0, y: 0 };

    // ---------- montagem da fase ----------
    function monta(n) {
      const def = HK.FASES[n], g = new T.Group(), fixo = new HK.Molde(), s = { n, def, g, plats: [], caixas: [], bichos: [], moedas: [], bandeiras: [], pedras: [], bombas: [], fim: 0 };
      let z = 0, y = 0, ult = null, escada = 0;
      const obj = (m, x, yy, d) => { const o = new T.Mesh(m.geo(), HK.matCor); o.castShadow = o.receiveShadow = true; o.position.set(x, yy, -d); g.add(o); return o; };
      const desenhaPlat = (m, w, c, tipo, x, topo, d) => { // d = início
        const cz = -(d + c / 2);
        if (tipo === 'deque' || tipo === 'tabua') { const q = max(2, Math.round(c / .55)); for (let i = 0; i < q; i++) m.cx(w, .16, c / q - .05, i % 2 ? '#d9924f' : '#c98040', x, topo - .08, -(d + (i + .5) * c / q)); for (const k of [-1, 1]) m.cx(.16, .2, c, '#8f5226', x + k * (w / 2 - .25), topo - .25, cz); if (tipo === 'deque') for (const k of [-1, 1]) for (const e of [.5, c - .5]) { m.cil(.13, .15, 3.4, 7, '#7d4a26', x + k * (w / 2 - .1), topo - 1.3, -(d + e)); m.esf(.17, '#ffffff', x + k * (w / 2 - .1), topo + .42, -(d + e), 7); } }
        else if (tipo === 'jangada') { for (let i = 0; i < 6; i++) m.cil(.22, .22, c, 8, i % 2 ? '#e8b877' : '#d9a05c', x - w / 2 + (i + .5) * w / 6, topo - .22, cz, PI / 2); for (const e of [.5, c - .5]) m.cx(w, .1, .18, '#2358c9', x, topo - .03, -(d + e)); }
        else {
          const cor = { areia: ['#ffe0a0', '#efc67f', '#dba65c'], coral: ['#f0d9a8', '#c98d6b', '#8d5f57'], falesia: ['#f6d9a2', '#e0693c', '#f3e2c4', '#c9472e'], pedra: ['#aeb9d6', '#7485b3', '#54639a', '#7485b3'] }[tipo], fundo = topo - MAR + .6;
          m.cx(w, .3, c, cor[0], x, topo - .15, cz); let yy = topo - .3, k = 0; while (yy > MAR - .6) { const h = min(yy - (MAR - .7), .9 + (k % 3) * .4), f = .12 + .1 * sin(k * 2.4 + d); m.cx(w - f, h + .01, c - f, cor[1 + k % (cor.length - 1)], x, yy - h / 2, cz); yy -= h; k++; }
          if (tipo === 'coral') for (let i = 0; i < 5; i++) m.esf(.2 + .12 * (i % 3), ['#ff7d6a', '#ff9fc4', '#ffce6a'][i % 3], x + (i % 2 ? 1 : -1) * (w / 2 + .05), topo - .55, -(d + (i + .5) * c / 5), 7);
          if (tipo === 'pedra') for (let i = 0; i < 4; i++) m.cx(.5, .06, .7, '#c3cce4', x + (i % 2 ? .9 : -1.1), topo + .005, -(d + (i + .5) * c / 4));
        }
      };
      const f = {
        chao(c, o = {}) {
          const w = o.larg || 3.4, x = o.x || 0, tipo = o.tipo || 'deque', p = { x, y, d: z + c / 2, w, c, base: tipo === 'jangada' || tipo === 'tabua' || tipo === 'deque' ? .35 : 99, tipo, mov: o.mov, amp: o.amp || 0, ox: x, oy: y, od: z + c / 2, vx: 0, vy: 0, vd: 0, escada, principal: true };
          if (o.mov || tipo === 'jangada') { const m = new HK.Molde(); desenhaPlat(m, w, c, tipo, 0, 0, -c / 2); p.malha = obj(m, x, y, p.d); } else desenhaPlat(fixo, w, c, tipo, x, y, z);
          if (escada) { const h = escada; for (const k of [-.45, .45]) fixo.cil(.06, .06, h + .5, 6, '#8f5226', x + k, y - h / 2 + .2, -(z - .1)); for (let i = .3; i < h + .2; i += .42) fixo.cil(.05, .05, .95, 6, '#ffce34', x, y - h + i, -(z - .12), 0, 0, PI / 2); }
          escada = 0; s.plats.push(p); ult = p; z += c; return f;
        },
        jangada(o = {}) { const yy = y; if (y <= .1) y = -.25; f.chao(3.2, { larg: 2.8, tipo: 'jangada', ...o }); y = yy; return f; },
        vao(c) { z += c; return f; }, degrau(h) { y += h; return f; }, sobe(h) { y += h; escada = h; return f; },
        moedas(x, d, q) { for (let i = 0; i < q; i++) s.moedas.push({ p: ult, x: x - ult.ox, d: ult.od - ult.c / 2 + d + i * 1.15 - ult.od, y: .75 }); return f; },
        caixa(x, d, tem) { const dd = ult.od - ult.c / 2 + d, m = new HK.Molde(), cor = tem === 'vida' ? '#ff5a3c' : tem === 'bomba' ? '#2f9e44' : '#0046dc'; m.cx(1, .8, 1, '#f7fbff', 0, .4, 0); m.cx(1.08, .2, 1.08, cor, 0, .84, 0); m.cx(1.02, .12, 1.02, cor, 0, .3, 0); if (tem) for (const k of [-1, 1]) m.esf(.17, tem === 'vida' ? '#ff5a3c' : '#43b649', 0, .58, .47 * k, 8); s.caixas.push({ x, y, d: dd, w: 1, c: 1, base: .95, topo: .95, tem, o: obj(m, x, y, dd) }); return f; },
        pedra(x, d) { const dd = ult.od - ult.c / 2 + d, m = new HK.Molde(); for (const [a, b, c, r] of [[0, .55, 0, .8], [.35, 1.05, .1, .5], [-.4, .95, -.1, .5], [0, .3, .35, .6]]) m.esf(r, r > .55 ? '#8b93a8' : '#a3abbf', a, b, c, 6); m.cx(.06, .7, .05, '#3c4358', .1, .75, .82, 0, 0, .4); m.cx(.05, .45, .05, '#3c4358', -.12, .9, .8, 0, 0, -.6); s.pedras.push({ x, y, d: dd, w: 1.5, c: 1.4, base: 1.6, topo: 1.6, rocha: true, o: obj(m, x, y, dd) }); return f; },
        siri(d) { const o = W.faz.siri(); o.position.y = y; g.add(o); s.bichos.push({ tipo: 'siri', p: ult, d: ult.od - ult.c / 2 + d, x: ult.x, y, o, fase: d }); return f; },
        ourico(x, d) { const m = new HK.Molde(); m.esf(.34, '#3b1f5e', 0, .32, 0, 9); for (let i = 0; i < 34; i++) { const a = i * 2.4, b = Math.acos(1 - 1.35 * (i + .5) / 34), v = new T.Vector3(sin(b) * cos(a), cos(b), sin(b) * sin(a)), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v)); m.cil(.004, .035, .36, 4, i % 3 ? '#7b3fb8' : '#b56bff', v.x * .46, .32 + v.y * .46, v.z * .46, e.x, e.y, e.z); } for (const k of [-1, 1]) { m.esf(.085, '#fff', .12 * k, .42, .3, 7); m.esf(.042, '#111', .12 * k, .42, .375, 6); } const dd = ult.od - ult.c / 2 + d; s.bichos.push({ tipo: 'ourico', x, d: dd, y, o: obj(m, x, y, dd) }); return f; },
        bandeira(d) { const dd = ult.od - ult.c / 2 + d, m = new HK.Molde(), x = ult.x - ult.w / 2 + .35; m.cil(.05, .06, 2.3, 6, '#fff', 0, 1.15, 0); m.esf(.1, '#ffce34', 0, 2.35, 0, 7); const o = obj(m, x, y, dd), b = new HK.Molde(); b.tri([[0, 0, 0], [0, -.7, 0], [1, -.35, 0]], '#ffffff'); const pano = new T.Mesh(b.geo(), new T.MeshLambertMaterial({ color: '#9aa8cc', side: T.DoubleSide })); pano.position.y = 2.2; o.add(pano); s.bandeiras.push({ x: ult.x, y, d: dd, pano, on: false }); return f; },
        palmeira(x, d) { X.coqueiro(fixo, x, -(ult.od - ult.c / 2 + d), 4.6, x > 0 ? .6 : -.6, y); return f; },
        chegada(d) { s.fim = ult.od - ult.c / 2 + d; s.fimY = y; const o = W.faz.portal(); W.vestePortal(o, 'Chegada'); o.scale.set(.62, .62, .62); o.position.set(ult.x, y, -s.fim); g.add(o); return f; }
      };
      def.faz(f); s.comp = z;
      // Paisagem: mar, ilhas, jangadas e, no farol, a torre no fim
      const mar = new T.Mesh(new T.PlaneGeometry(320, z + 240, 20, floor((z + 240) / 5)).rotateX(-PI / 2), W.matMarFase); mar.position.set(0, MAR, -z / 2 - 40); mar.receiveShadow = true; g.add(mar);
      for (let i = 0; i < z / 17; i++) { const l = i % 2 ? 1 : -1, d = i * 17 + 6, x = l * (13 + (i * 7) % 9); if (i % 3 === 1) X.jangada(fixo, x, MAR + .25, -d, 1.5, i, ['#ffffff', '#ffce34', '#ff7d5c'][i % 3]); else { const h = n === 0 ? .9 : n === 1 ? 4 + (i * 3) % 6 : 1.8, w = 7 + (i * 5) % 5; const tipo = n === 0 ? 'areia' : n === 1 ? 'falesia' : 'coral'; desenhaPlat(fixo, w, w, tipo, x + l * 3, MAR + h, d); X.coqueiro(fixo, x + l * 3, -(d + w / 2), 4.4, l * .7, MAR + h); if (w > 8) X.coqueiro(fixo, x + l * 4.6, -(d + w / 2 - 2), 5.2, -l * .5, MAR + h); } }
      if (n === 2) { const d = z + 4; for (let i = 0; i < 7; i++) fixo.cil(2.1 - i * .16, 2.26 - i * .16, 2.4, 16, i % 2 ? '#ffffff' : '#ff4b3a', 0, y + 1.2 + i * 2.4, -d); fixo.cil(1.7, 1.7, .3, 16, '#22336b', 0, y + 17, -d); fixo.cil(.001, 1.3, 1.3, 12, '#ff4b3a', 0, y + 19.6, -d); const luz = new T.Mesh(new T.CylinderGeometry(.9, .9, 1.8, 12), new T.MeshBasicMaterial({ color: '#fff2a0', fog: false })); luz.position.set(0, y + 18, -d); g.add(luz); const facho = new T.Mesh(new T.ConeGeometry(3.4, 46, 16, 1, true).translate(0, -23, 0).rotateZ(PI / 2), new T.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide, fog: false })); facho.position.copy(luz.position); g.add(facho); s.facho = facho; const ch = s.plats[s.plats.length - 1]; desenhaPlat(fixo, 8, 9, 'pedra', 0, y, ch.od + ch.c / 2); }
      const base = new T.Mesh(fixo.geo(), HK.matCor); base.castShadow = base.receiveShadow = true; g.add(base);
      s.inst = new T.InstancedMesh(W.moedas.geometry, W.moedas.material, s.moedas.length); s.inst.frustumCulled = false; s.inst.castShadow = true; g.add(s.inst);
      return s;
    }
    function solta(s) { cena.remove(s.g); s.g.traverse(o => { if (o.geometry && o.geometry !== W.moedas.geometry) o.geometry.dispose(); }); }

    function comeca(n) {
      if (S) solta(S); S = monta(n); cena.add(S.g); W.mundo.visible = false;
      Object.assign(S, { x: 0, y: 0, d: 1.5, vx: 0, vy: 0, vd: 0, chao: null, saltos: 0, face: PI, giro: 0, rec: 0, cambalhota: 0, vidas: 5, inv: 1, bombasN: 2, ganhas: 0, quebradas: 0, tempo: 0, volta: { x: 0, y: 0, d: 1.5 }, escala: false, fase: 0, cai: 0, passos: 0, treme: 0, cx: 0, cy: 0, longe: 1.5, t: 0, acabou: 0 });
      S.totalM = S.moedas.length; S.totalC = S.caixas.length; for (const k in teclas) teclas[k] = 0; anal.x = anal.y = 0;
      modo('fase'); hud(true); aviso(S.def.nome, S.def.lugar); HK.som.abre(); HK.som.ritmo(1); HK.som.musica(true); document.activeElement.blur();
    }

    // ---------- comandos ----------
    function pula() { if (!S || S.acabou || S.cai > .5) return; if (S.escala) { S.escala = false; S.vy = 7; S.vd = -4; S.saltos = 1; return; } if (S.saltos > 1) return; S.saltos++; S.vy = S.saltos > 1 ? DUPLO : PULO; if (S.saltos > 1) S.cambalhota = 1; S.chao = null; HK.som.pulo(S.saltos > 1); po('#fff2d0', 5, 2); }
    function gira() { if (!S || S.acabou || S.rec > 0 || S.escala) return; S.giro = .42; S.rec = .62; HK.som.desliza(); }
    function bomba() { if (!S || S.acabou || S.escala) return; if (!S.bombasN) { aviso('Sem bombas', 'Procure nas caixas verdes'); return; } S.bombasN--; HK.som.lado(); const o = W.faz.bomba(); S.g.add(o); S.bombas.push({ x: S.x, y: S.y + 1, d: S.d + cos(S.face - PI) * .5, vx: sin(S.face) * 8, vd: -cos(S.face) * 8, vy: 6.5, t: .95, o }); hud(); }
    const po = (c, n, f, dx = 0, dy = 0, dd = 0) => W.solta(S.x + dx, S.y + .15 + dy, -dd, c, n, f);

    // ---------- física ----------
    const dentro = (p, x, d, r) => abs(x - p.x) < p.w / 2 + r && abs(d - p.d) < p.c / 2 + r;
    const topo = p => p.topo ? p.y + p.topo : p.y, fundo = p => p.topo ? p.y : p.y - p.base;
    const solidos = () => [...S.plats, ...S.caixas, ...S.pedras];
    const bloqueia = (x, d, y) => solidos().find(p => dentro(p, x, d, R) && y < topo(p) - .28 && y + ALT > fundo(p));
    function quebra(c) {
      S.caixas.splice(S.caixas.indexOf(c), 1); S.g.remove(c.o); S.quebradas++; HK.som.bate(); for (const k of ['#ffffff', '#0046dc']) W.solta(c.x, c.y + .5, S.d - c.d, k, 9, 5);
      if (c.tem === 'bomba') { S.bombasN = min(5, S.bombasN + 2); aviso('+2 bombas de coco'); HK.som.poder(); } else if (c.tem === 'vida') { S.vidas = min(6, S.vidas + 1); aviso('+1 vida'); HK.som.poder(); } else { S.ganhas += 5; HK.som.moeda(4); }
      if (S.chao === c) S.chao = null; hud();
    }
    function some(b) { b.morto = { vx: (random() - .5) * 8, vy: 9, vd: 7 }; HK.som.bate(); W.solta(b.x, b.y + .5, S.d - b.d, '#ff5a3c', 10, 5); S.ganhas += 3; hud(); }
    function machuca(vx, vd) { if (S.inv > 0 || S.acabou) return; S.vidas--; S.inv = 2; S.cai = 1; S.vx = vx; S.vd = vd; S.vy = 5; S.escala = false; S.treme = .4; HK.som.bate(); hud(); if (S.vidas <= 0) perdeu(); }
    function caiu() { S.vidas--; HK.som.bate(); W.solta(S.x, MAR + .3, 0, '#ffffff', 22, 6); hud(); if (S.vidas <= 0) return perdeu(); Object.assign(S, { x: S.volta.x, y: S.volta.y + .6, d: S.volta.d, vx: 0, vy: 0, vd: 0, saltos: 0, inv: 2, escala: false, cai: 0, giro: 0 }); aviso('Splash!', 'De volta à bandeira'); }
    function explode(b) { S.g.remove(b.o); HK.som.bate(); S.treme = .35; for (const c of ['#ffce34', '#ff5a3c', '#ffffff', '#43b649']) W.solta(b.x, max(b.y, MAR), S.d - b.d, c, 13, 8); const perto = o => hypot(o.x - b.x, o.d - b.d, (o.y - b.y) * .7) < 3.1; S.caixas.filter(perto).forEach(quebra); S.bichos.filter(o => !o.morto && perto(o)).forEach(some); S.pedras.filter(perto).forEach(p => { S.pedras.splice(S.pedras.indexOf(p), 1); S.g.remove(p.o); W.solta(p.x, p.y + .8, S.d - p.d, '#8b93a8', 20, 6); S.ganhas += 10; }); hud(); }

    function passo(dt) {
      S.t += dt; if (S.acabou) { S.acabou += dt; S.vx = S.vd = 0; if (S.acabou > 2.1 && !S.contado) venceu(); }
      else S.tempo += dt;
      for (const k of ['inv', 'giro', 'rec', 'treme']) S[k] = max(0, S[k] - dt); S.cai = max(0, S.cai - dt * 1.5); S.cambalhota = max(0, S.cambalhota - dt * 2.1);
      for (const p of S.plats) { // plataformas móveis
        const x = p.x, y = p.y, d = p.d, f = sin(S.t * 1.15 + p.od * .3); if (p.mov === 'x') p.x = p.ox + p.amp * f; if (p.mov === 'y') p.y = p.oy + p.amp * f; if (p.mov === 'z') p.d = p.od + p.amp * f; if (p.tipo === 'jangada') p.y = p.oy + .06 * sin(S.t * 2 + p.od);
        p.vx = p.x - x; p.vy = p.y - y; p.vd = p.d - d; if (p.malha) { p.malha.position.set(p.x, p.y, -p.d); if (p.tipo === 'jangada') p.malha.rotation.z = .025 * sin(S.t * 1.7 + p.od); }
      }
      const K = k => teclas[k] || 0; let mx = anal.x + K('ArrowRight') + K('KeyD') - K('ArrowLeft') - K('KeyA'), md = anal.y + K('ArrowUp') + K('KeyW') - K('ArrowDown') - K('KeyS'); let l = hypot(mx, md); if (l > 1) { mx /= l; md /= l; l = 1; } if (S.acabou || S.cai > .55) mx = md = l = 0;
      // escalada: empurrar para a frente contra a escada
      const e = S.plats.find(p => p.escada && abs(S.x - p.x) < .85 && abs(p.d - p.c / 2 - S.d) < R + .28 && S.y < p.y - .05 && S.y > p.y - p.escada - .5);
      if (e && !S.acabou && (S.escala ? true : md > .35 && S.vy < 6)) {
        S.escala = true; S.x += (e.x - S.x) * min(1, dt * 8); S.y += md * 3.4 * dt; S.vx = S.vy = S.vd = 0; S.saltos = 0; S.face = PI; S.fase += md * dt * .8; S.chao = null;
        if (S.y >= e.y - .1) { S.y = e.y + .02; S.d = e.d - e.c / 2 + R + .1; S.escala = false; S.vd = 3; } else if (S.y <= e.y - e.escada) { S.y = e.y - e.escada + .01; S.escala = false; S.d -= .3; }
      } else {
        S.escala = false; const k = 1 - exp(-dt * (S.chao ? 14 : 7)); if (S.cai < .55) { S.vx += (mx * VEL - S.vx) * k; S.vd += (md * VEL - S.vd) * k; }
        if (l > .1) { const a = Math.atan2(mx, -md); S.face += Math.atan2(sin(a - S.face), cos(a - S.face)) * (1 - exp(-dt * 16)); }
        if (S.chao) { S.x += S.chao.vx || 0; S.d += S.chao.vd || 0; }
        let nx = S.x + S.vx * dt, nd = max(.4, S.d + S.vd * dt); const giraNele = q => { if (q && S.giro > 0 && !q.rocha && q.topo) quebra(q); };
        let q = bloqueia(nx, S.d, S.y); if (!q) S.x = nx; else { giraNele(q); S.vx = 0; } q = bloqueia(S.x, nd, S.y); if (!q) S.d = nd; else { giraNele(q); S.vd = 0; }
        const antes = S.y, capa = salvo.usa.pescoco && /^capa/.test(salvo.usa.pescoco), plana = capa && S.vy < 0 && (K('Space') || S.segura);
        S.vy -= G * dt; if (plana) S.vy = max(S.vy, -2.6); S.y += S.vy * dt;
        // pouso
        const sup = S.vy <= 0 ? solidos().filter(p => dentro(p, S.x, S.d, R * .55) && topo(p) <= antes + .3 && topo(p) >= S.y - .02 - max(0, p.vy || 0)).sort((a, b) => topo(b) - topo(a))[0] : null;
        if (sup) { const forte = S.vy < -5; S.y = topo(sup); if (sup.topo && !sup.rocha && forte) { S.vy = 8.5; S.saltos = 1; quebra(sup); } else { if (forte) po('#fff2d0', 5, 2); S.vy = 0; S.saltos = 0; S.chao = sup; } } else { if (S.chao) { const p = S.chao; if (p.mov === 'y' && dentro(p, S.x, S.d, R * .55) && S.vy <= 0) { S.y = p.y; S.vy = 0; } else S.chao = null; } if (!S.chao && !S.saltos && S.vy < -4.5) S.saltos = 1; }
      }
      S.longe = max(S.longe, S.d); S.passos += hypot(S.vx, S.vd) * dt * .17;
      if (S.y < MAR - .3 && !S.acabou) return caiu();
      // giro
      if (S.giro > 0) { S.caixas.filter(c => hypot(c.x - S.x, c.d - S.d) < 1.45 && abs(c.y - S.y) < 1).forEach(quebra); S.bichos.filter(b => !b.morto && b.tipo === 'siri' && hypot(b.x - S.x, b.d - S.d) < 1.5 && abs(b.y - S.y) < 1).forEach(some); }
      for (const b of S.bichos) {
        if (b.morto) { b.morto.vy -= 25 * dt; b.o.position.x += b.morto.vx * dt; b.o.position.y += b.morto.vy * dt; b.o.position.z -= b.morto.vd * dt; b.o.rotation.x += 8 * dt; continue; }
        if (b.tipo === 'siri') { b.x = b.p.x + (b.p.w / 2 - .7) * sin(S.t * 1.25 + b.fase); b.y = b.p.y; b.o.position.set(b.x, b.y + .06 * abs(sin(S.t * 16)), -b.d); b.o.rotation.z = .08 * sin(S.t * 16); }
        if (S.acabou) continue; const dx = S.x - b.x, dd = S.d - b.d, h = hypot(dx, dd);
        if (h < .85 && S.y < b.y + .85 && S.y > b.y - 1) { if (b.tipo === 'siri' && S.vy < -1 && S.y > b.y + .3) { some(b); S.vy = 9; S.saltos = 1; } else if (!(S.giro > 0 && b.tipo === 'siri')) { machuca(dx / (h || 1) * 5, dd / (h || 1) * 6 - 1); if (S.vidas <= 0) return; } }
      }
      for (const m of S.moedas) if (!m.ok) { const x = m.p.x + m.x, y = m.p.y + m.y, d = m.p.d + m.d; if (abs(x - S.x) < .85 && abs(d - S.d) < .8 && abs(y - S.y - .7) < 1.1) { m.ok = true; S.ganhas++; S.pegas = (S.pegas || 0) + 1; HK.som.moeda(S.pegas % 8); W.solta(x, y, S.d - d, '#ffce34', 4, 3); hud(); } }
      for (const b of S.bandeiras) if (!b.on && abs(b.d - S.d) < 1.2 && abs(b.y - S.y) < 1.5) { b.on = true; b.pano.material.color.set('#0046dc'); S.volta = { x: b.x, y: b.y, d: b.d }; HK.som.letra(); aviso('Bandeira!', 'Você volta daqui se cair'); }
      for (const b of [...S.bombas]) { b.t -= dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.d += b.vd * dt; b.y += b.vy * dt; const p = solidos().find(p => dentro(p, b.x, b.d, 0) && b.y < topo(p) + .3 && b.y > topo(p) - .6); if (p && b.vy < 0) { b.y = topo(p) + .3; b.vy *= -.35; b.vx *= .6; b.vd *= .6; } b.o.position.set(b.x, b.y, -b.d); b.o.rotation.x -= 9 * dt; b.o.scale.setScalar(1 + .15 * abs(sin(b.t * 22))); if (b.t <= 0) { S.bombas.splice(S.bombas.indexOf(b), 1); explode(b); } }
      if (!S.acabou && S.d > S.fim && S.y > S.fimY - .3) { S.acabou = .01; HK.som.musica(false); HK.som.festa(); aviso('Chegou!'); for (const c of ['#0046dc', '#ffce34', '#ffffff', '#ff5a3c']) W.solta(S.x, S.y + 2, 0, c, 20, 8); }
    }

    // ---------- resultado ----------
    const estrelas = () => 1 + (S.quebradas >= S.totalC ? 1 : 0) + (S.moedas.filter(m => m.ok).length >= S.totalM * .8 ? 1 : 0);
    const pontua = () => { salvo.moedas += S.ganhas; salvo.metros += floor(S.longe); const r = ctx.liberaRaros(); salva(); return r; };
    const ESTRELA = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>`;
    function fim(titulo, e, r) { $('v-t').textContent = titulo; $('v-e').innerHTML = [1, 2, 3].map(i => ESTRELA(i <= e)).join(''); $('v-e').setAttribute('aria-label', e + ' de 3 estrelas'); $('v-m').textContent = `${S.moedas.filter(m => m.ok).length}/${S.totalM}`; $('v-c').textContent = `${S.quebradas}/${S.totalC}`; $('v-s').textContent = floor(S.tempo) + ' s'; $('v-p').textContent = r.length ? 'Raro liberado: ' + r.map(i => i.nome).join(', ') : e === 3 ? 'Fase perfeita!' : e ? 'Mais estrelas: 80% das moedas e todas as caixas.' : `Você ganhou ${S.ganhas} moedas. Tente de novo!`; const px = e && S.n + 1 < HK.FASES.length; $('v-prox').textContent = px ? 'Próxima fase' : 'Jogar de novo'; $('v-prox').onclick = () => comeca(px ? S.n + 1 : S.n); modo('fase-fim'); }
    function venceu() { S.contado = true; HK.mede(salvo.id, 'fase', S.n, S.tempo); const e = estrelas(), a = salvo.fases[S.n] || { e: 0, s: 1e9 }; salvo.fases[S.n] = { e: max(e, a.e), s: min(a.s, floor(S.tempo)) }; HK.marca('a', S.n, e); fim(S.def.nome, e, pontua()); }
    function perdeu() { HK.som.musica(false); HK.som.fim(); S.contado = true; S.acabou = .01; Object.assign(S, { x: S.volta.x, y: S.volta.y, d: S.volta.d, vx: 0, vy: 0, vd: 0, inv: 0, giro: 0, escala: false }); fim('Quase lá!', 0, pontua()); }

    function mapa() { modo('mapa'); const j = salvo.jet, nk = Object.keys((salvo.kart && salvo.kart.f) || {}).length; $('fases').innerHTML = `<button data-f="jet" class="jet"><b>★</b><span>Corrida de Jet Ski<small>${j && j.f && Object.keys(j.f).length ? `${Object.keys(j.f).length} de 27 chefões vencidos` : '9 ilhas, 9 chefões, 3 modos'}</small></span><i>${[1, 2, 3].map(k => ESTRELA(j && j.f && Object.keys(j.f).length >= k * 9)).join('')}</i></button><button data-f="kart" class="kart"><b>★</b><span>Horizon Kart<small>${nk ? `${nk} de 12 pódios` : '4 pistas, 5 rivais, 3 modos'}</small></span><i>${[1, 2, 3].map(k => ESTRELA(nk >= k * 4)).join('')}</i></button>` + HK.FASES.map((f, i) => { const s = salvo.fases[i], livre = i === 0 || salvo.fases[i - 1]; return `<button data-f="${i}" ${livre ? '' : 'disabled'}><b>${i + 1}</b><span>${f.nome}<small>${livre ? f.lugar : 'Termine a fase anterior'}</small></span><i>${[1, 2, 3].map(k => ESTRELA(s && s.e >= k)).join('')}</i></button>`; }).join(''); }
    $('fases').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) b.dataset.f === 'jet' ? ctx.jet() : b.dataset.f === 'kart' ? ctx.kart() : comeca(+b.dataset.f); });

    let antes = '';
    function hud(f) { const v = [S.vidas, S.bombasN, S.ganhas].join(); if (!f && v === antes) return; antes = v; $('a-vidas').innerHTML = Array.from({ length: max(5, S.vidas) }, (_, i) => `<svg viewBox="0 0 24 22" class="${i < S.vidas ? 'on' : ''}"><path d="M12 21 2.6 11.6A6 6 0 0 1 11 3l1 1 1-1a6 6 0 0 1 8.4 8.6z"/></svg>`).join(''); $('a-moedas').textContent = S.ganhas; $('a-bn').textContent = S.bombasN; }

    // ---------- desenho ----------
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), um = new T.Vector3(1, 1, 1), eixo = new T.Vector3(0, 1, 0), pos = new T.Vector3(), olha = new T.Vector3(); let novo = true;
    function desenha(dt, larg, alt) {
      const t = S.t, retrato = larg < alt; S.g.position.z = S.d; W.sol.target.position.set(S.x, S.y, -5); W.clima(S.def.clima, HK.CFG.bairros, -1); W.fundo(t, dt);
      let i = 0; for (const m of S.moedas) if (!m.ok) { q4.setFromAxisAngle(eixo, t * 3 + m.d); m4.compose(v3.set(m.p.x + m.x, m.p.y + m.y + .06 * sin(t * 3 + m.d), -(m.p.d + m.d)), q4, um); S.inst.setMatrixAt(i++, m4); } S.inst.count = i; S.inst.instanceMatrix.needsUpdate = true;
      for (const b of S.bandeiras) b.pano.rotation.y = .3 * sin(t * 5 + b.d); if (S.facho) S.facho.rotation.y = t * .7;
      const v = hypot(S.vx, S.vd); let c = 'parado', f = t / 3; if (S.escala) { c = 'escalar'; f = abs(S.fase) % 1; } else if (S.cai > 0) { c = 'cair'; f = .02 + .97 * (1 - S.cai); } else if (!S.chao && (S.vy > 1 || S.vy < -2)) { c = S.saltos > 1 ? 'duplo' : 'pulo'; f = max(.28, min(.72, .5 - S.vy * .02)); } else if (v > .6) { c = 'correr'; f = S.passos; } else if (S.acabou) { c = 'aceno'; f = (S.acabou / 2.2) % 1; }
      M.anima(c, ((f % 1) + 1) % 1, dt, t / 3); if (S.acabou) S.face += Math.atan2(sin(-S.face), cos(-S.face)) * min(1, dt * 6);
      M.grupo.position.set(S.x, S.y, 0); M.grupo.rotation.set(0, 0, 0); M.pivo.rotation.y = S.face + (S.giro > 0 ? (.42 - S.giro) / .42 * PI * 6 : 0); M.gira.rotation.x = S.cambalhota > 0 ? (1 - S.cambalhota) * PI * 2 : 0; M.grupo.visible = !(S.inv > 0 && S.inv < 1.95 && floor(t * 12) % 2 && !S.acabou); M.mat.emissive.setRGB(0, 0, 0); ctx.armario().anima(t, S.escala ? .05 : min(1, v / 7 + (S.chao ? 0 : .35)));
      if (S.giro > 0 && random() < .7) W.solta(S.x + sin(t * 40) * .7, S.y + .7, cos(t * 40) * .7, '#ffce34', 1, 1.5);
      const k = novo ? 1 : 1 - exp(-dt * 6); novo = false; S.cy += (S.y - S.cy) * (1 - exp(-dt * 5)); const cx = S.x * .72, sobe = S.escala ? 1.2 : 0;
      pos.set(cx, S.cy + 3.5 + sobe * .3, retrato ? 7.6 : 6.6); olha.set(cx, S.cy + 1 + sobe, -3.4); if (S.contado) { pos.set(S.x - (retrato ? 0 : 1.6), S.cy + 1.6, 5.2); olha.set(S.x - (retrato ? 0 : 1.6), S.cy + (retrato ? -.35 : .9), 0); } cam.position.lerp(pos, k); if (!S.contado) cam.position.y = S.cy + 3.5; cam.fov += ((retrato ? 66 : 56) - cam.fov) * k; cam.updateProjectionMatrix(); cam.lookAt(olha); if (S.treme && !ctx.calmo) cam.rotation.z += sin(t * 70) * S.treme * .04; render();
    }

    // ---------- toque ----------
    let dedo = null, ox = 0, oy = 0; const pad = $('pad'), bola = $('bola'), area = $('area');
    area.onpointerdown = e => { if (dedo !== null) return; dedo = e.pointerId; area.setPointerCapture(dedo); ox = e.clientX; oy = e.clientY; pad.style.left = ox - 60 + 'px'; pad.style.top = oy - 60 + 'px'; pad.style.bottom = 'auto'; };
    area.onpointermove = e => { if (e.pointerId !== dedo) return; let a = e.clientX - ox, b = e.clientY - oy, l = hypot(a, b) || 1, q = min(l, 48); bola.style.transform = `translate(${a / l * q}px,${b / l * q}px)`; const z = l < 8 ? 0 : min(1, l / 42); anal.x = a / l * z; anal.y = -b / l * z; };
    area.onpointerup = area.onpointercancel = e => { if (e.pointerId !== dedo) return; dedo = null; anal.x = anal.y = 0; bola.style.transform = ''; };
    $('b-pula').onpointerdown = e => { e.preventDefault(); S.segura = true; pula(); }; $('b-pula').onpointerup = $('b-pula').onpointercancel = $('b-pula').onpointerleave = () => { if (S) S.segura = false; }; $('b-gira').onpointerdown = e => { e.preventDefault(); gira(); }; $('b-bomba').onpointerdown = e => { e.preventDefault(); bomba(); };
    return {
      comeca, mapa, passo, desenha, bomba, pula, gira, get S() { return S; }, teclas, anal,
      repete() { comeca(S.n); }, limpa() { if (S) { solta(S); S = null; } W.mundo.visible = true; W.sol.target.position.set(0, 0, -7); novo = true; for (const k in teclas) teclas[k] = 0; },
      tecla(e, baixo) { if (baixo && !e.repeat) { if (e.code === 'Space') pula(); if (/^(ShiftLeft|ShiftRight|KeyX|KeyJ)$/.test(e.code)) gira(); if (/^(KeyB|KeyK|KeyC)$/.test(e.code)) bomba(); } teclas[e.code] = baixo ? 1 : 0; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); }
    };
  };
}
