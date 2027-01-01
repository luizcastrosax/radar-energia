// Superpoderes do nome HORIZONTAL e mísseis das moedas azuis. Servem a Corrida da Maré, a Viagem e o jet ski.
// Cada modo entrega um adaptador: { dist, x, y, vel, alvos(m), estoura(o), moeda(x, s), chefe } e este módulo cuida do resto.
{
  const T = THREE, { sin, cos, PI, min, max, abs, floor, random, hypot, exp } = Math, { Liso, elipse } = HK.caes, AZ = '#0046dc', OU = '#ffce34', BR = '#ffffff', CO = '#ff5a3c', $ = id => document.getElementById(id);
  const liso = m => { const o = new T.Mesh(m.geo(), HK.matCor); o.castShadow = true; o.frustumCulled = false; return o; };
  // Cada vez que o nome se completa vem o próximo da lista
  const SUPERES = [
    { k: 'letras', nome: 'Esquadrão HORIZONTAL', desc: 'As 10 letras lutam por você!', dur: 16, i: '<svg viewBox="0 0 24 24"><path d="M4 2h6v7h4V2h6v20h-6v-7h-4v7H4z"/></svg>' },
    { k: 'onda', nome: 'Onda Horizontal', desc: 'Uma onda gigante limpa o caminho!', dur: 9, i: '<svg viewBox="0 0 24 24"><path d="M1 21V13C2 5 8 1 15 2c5 1 8 5 7 9-1 3-5 4-7 1 3 0 3-4 0-4-4 0-5 5-3 8 2 4 7 5 11 5z"/></svg>' },
    { k: 'liquida', nome: 'Liquidação Total', desc: 'Tudo na frente vira moeda!', dur: 10, i: '<svg viewBox="0 0 24 24"><path d="M2 2h9l11 11-9 9L2 11z"/><circle cx="7" cy="7" r="2" fill="#fff"/></svg>' }
  ];
  const AZUIS = 15, MAX = 3; // moedas azuis para um míssil; mísseis guardados

  function missil() { const g = new T.Group(), m = new Liso(); m.cil(.2, .2, .8, 14, AZ, 0, 0, 0, PI / 2); elipse(m, OU, 0, 0, -.48, .2, .2, .34); m.cil(.205, .205, .12, 14, BR, 0, 0, .1, PI / 2); m.cil(.13, .2, .16, 12, '#22336b', 0, 0, .46, PI / 2); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; m.add(new T.ConeGeometry(.16, .42, 4).scale(.2, 1, 1).translate(0, .25, 0).rotateZ(a), CO, 0, 0, .32); } for (const s of [-1, 1]) { m.esf(.07, BR, s * .1, .15, -.3, 8); m.esf(.036, '#14100e', s * .1, .17, -.36, 6); } g.add(liso(m)); return g; }

  HK.missilModelo = missil;
  HK.criaExtras = ({ W, cena, salvo, salva, aviso, palavra, calmo }) => {
    const letras = [...palavra].map(l => { const o = new T.Mesh(new T.BoxGeometry(.52, .52, .52)); W.vesteLetra(o, l); o.castShadow = true; o.visible = false; o.frustumCulled = false; cena.add(o); return { o, v: 0 }; });
    const misseis = Array.from({ length: 4 }, () => { const o = missil(); o.visible = false; cena.add(o); return { o, v: 0 }; });
    const mare = new T.Group(); { const m = new Liso(); for (let i = 0; i < 13; i++) { const x = -6 + i; elipse(m, '#1fb6e0', x, .9, .2, .95, 1.5 + .12 * sin(i * 2.2), 1.25); elipse(m, '#55d3f2', x, 1.5, -.35, .85, 1 + .1 * cos(i * 1.7), .8); elipse(m, '#f2fdff', x, 2.45 + .14 * sin(i * 2.2), -.55, .72, .34, .6); elipse(m, '#f2fdff', x, .15, -1.2, .8, .3, .5); } mare.add(liso(m)); const map = HK.base.tela(1024, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = "128px 'Lilita One','Arial Black',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 22; c.strokeStyle = '#0046dc'; c.strokeText('HORIZONTAL', w / 2, h / 2 + 6, 980); c.fillStyle = '#ffffff'; c.fillText('HORIZONTAL', w / 2, h / 2 + 6, 980); }), p = new T.Mesh(new T.PlaneGeometry(7, 1.1), new T.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false })); p.position.set(0, 1.45, 1.5); mare.add(p); } mare.visible = false; cena.add(mare);
    let A = null, ativo = null, t = 0, prox = 0, seg = 0; const po = (x, y, z, c, n, f = 4) => W.solta(x, y, z, c, n, f);
    const fila = () => salvo.supers = salvo.supers || [], b = { s: $('x-super'), m: $('x-missil') };

    function pinta(modo) {
      const sv = fila(), vale = /^(mare|jogo|jet)$/.test(modo), tiro = /^(mare|jet)$/.test(modo); b.s.hidden = !(vale && (sv.length || ativo)); b.m.hidden = !(tiro && (salvo.azuis || salvo.misseis)); b.s.dataset.m = b.m.dataset.m = modo; if (!vale) return;
      if (ativo) { b.s.style.setProperty('--e', max(0, ativo.t / ativo.p.dur) * 360 + 'deg'); b.s.className = 'acao x usando'; if (b.s.dataset.k !== 'u' + ativo.p.k) { b.s.dataset.k = 'u' + ativo.p.k; b.s.innerHTML = ativo.p.i; } } else if (sv.length) { const p = SUPERES[sv[0]], k = p.k + sv.length; b.s.className = 'acao x pronto'; if (b.s.dataset.k !== k) { b.s.dataset.k = k; b.s.innerHTML = p.i + `<span>${p.nome.split(' ')[0]}</span>` + (sv.length > 1 ? `<b>${sv.length}</b>` : ''); } }
      const n = salvo.misseis || 0, k = n + '/' + (salvo.azuis || 0); if (!b.m.hidden && b.m.dataset.k !== k) { b.m.dataset.k = k; b.m.className = 'acao x' + (n ? ' tem' : ''); b.m.style.setProperty('--e', (salvo.azuis || 0) / AZUIS * 360 + 'deg'); b.m.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 0c4 3 5 7 5 11v4l4 4v3l-6-2h-6l-6 2v-3l4-4v-4c0-4 1-8 5-11z"/></svg><span>${n ? 'Míssil' : `${salvo.azuis || 0}/${AZUIS}`}</span>` + (n > 1 ? `<b>${n}</b>` : ''); }
    }
    return {
      SUPERES, AZUIS,
      // nome completo: guarda o próximo superpoder (no máximo 3)
      completou() { const i = (salvo.superN || 0) % SUPERES.length; salvo.superN = (salvo.superN || 0) + 1; const f = fila(); if (f.length < MAX) f.push(i); salva(); setTimeout(() => aviso(SUPERES[i].nome + '!', 'Superpoder guardado: toque no botão para usar'), 1300); },
      azul(n = 1) { salvo.azuis = (salvo.azuis || 0) + n; if (salvo.azuis >= AZUIS) { if ((salvo.misseis || 0) >= MAX) { salvo.azuis = AZUIS; return; } salvo.azuis -= AZUIS; salvo.misseis = (salvo.misseis || 0) + 1; HK.som.poder(); aviso('Míssil pronto!', 'Ele persegue o perigo'); } },
      usaSuper() { const f = fila(); if (!A || ativo || !f.length || A.parado) return; const p = SUPERES[f.shift()]; ativo = { p, t: p.dur }; prox = .5; HK.som.heroi(); HK.som.festa(); aviso(p.nome + '!', p.desc); HK.vibra(120); if (p.k === 'letras') letras.forEach((l, i) => { l.v = 1; l.a = i / 10 * PI * 2; l.alvo = null; l.k = 0; l.o.visible = true; }); for (const c of [AZ, OU, BR, CO]) po(A.x, A.y + 1.5, 0, c, 10, 8); salva(); },
      usaMissil() { if (!A || A.parado || !salvo.misseis) return; const q = misseis.find(q => !q.v); if (!q) return; salvo.misseis--; Object.assign(q, { v: 1, x: A.x, y: A.y + 1.5, s: A.dist + .5, t: 0, n: 3, alvo: null, vx: 0 }); HK.som.fogo(); aviso('Míssil perseguidor!', ''); HK.vibra(50); },
      firme: () => !!ativo, letrasVivas: () => letras.filter(l => l.v === 1).length,
      fim() { ativo = null; A = null; for (const l of letras) { l.v = 0; l.o.visible = false; } for (const q of misseis) { q.v = 0; q.o.visible = false; } mare.visible = false; },
      pinta,
      // chamado a cada quadro pelo modo em jogo
      passo(dt, a) {
        A = a; t += dt; const z = s => a.dist - s, c = a.chefe;
        if (a.parado) { if (ativo || misseis.some(q => q.v)) { const g = A; this.fim(); A = g; } return; }
        if (ativo) {
          ativo.t -= dt; const k = ativo.p.k;
          if (k === 'onda') { mare.visible = true; const e = min(1, (ativo.p.dur - ativo.t) * 2.5) * min(1, ativo.t * 2); mare.position.set(a.x * .35, -2.6 * (1 - e) + .12 * sin(t * 5), -6.5); mare.rotation.x = .06 * sin(t * 3); for (const o of a.alvos(11)) { a.estoura(o); for (let i = 0; i < 2; i++) a.moeda(o.x, o.s + 9 + i * 1.8); } for (let i = 0; i < 3; i++) if (random() < dt * 60) po((random() - .5) * 11, 2.6, -7, BR, 1, 5); if (c && (seg -= dt) <= 0) { seg = 1.6; c.fere(1); } }
          if (k === 'liquida') { if ((prox -= dt) <= 0) { prox = .12; const o = a.alvos(60)[0]; if (o) { a.estoura(o); HK.som.moeda(floor(random() * 9)); for (let i = 0; i < 3; i++) a.moeda(o.x, o.s - 1.6 + i * 1.6); for (const q of [OU, CO, BR]) po(o.x, 1.2, z(o.s), q, 5, 7); } } if (random() < dt * 90) po(a.x + (random() - .5) * 9, 6 + random() * 3, -2 - random() * 12, [OU, CO, AZ, BR][floor(random() * 4)], 1, 1.5); if (c && (seg -= dt) <= 0) { seg = 1.3; c.fere(1); } }
          if (k === 'letras') { if ((prox -= dt) <= 0) { const l = letras.find(l => l.v === 1), ja = new Set(letras.filter(l => l.v === 2).map(l => l.alvo)), o = l && a.alvos(48).find(o => !ja.has(o)); if (l && (o || c)) { prox = .32; l.v = 2; l.k = 0; l.alvo = o || 'chefe'; l.de = l.o.position.clone(); HK.som.espada(); } } if (!letras.some(l => l.v)) ativo.t = 0; }
          if (ativo.t <= 0) { ativo = null; mare.visible = false; for (const l of letras) { if (l.v) po(l.o.position.x, l.o.position.y, l.o.position.z, OU, 4, 4); l.v = 0; l.o.visible = false; } if (a.acabou) a.acabou(); }
        }
        letras.forEach((l, i) => { if (!l.v) return; const o = l.o;
          if (l.v === 1) { const g = l.a + t * 2.4; o.position.set(a.x + cos(g) * 1.7, a.y + 1.35 + .35 * sin(t * 3 + i), sin(g) * 1.5); o.rotation.set(0, .35 * sin(t * 4 + i), 0); o.scale.setScalar(1); }
          else { l.k = min(1, l.k + dt / .3); const q = l.alvo, x = q === 'chefe' ? (c ? c.x : a.x) : q.x, zz = q === 'chefe' ? (c ? -c.longe : -25) : z(q.s), k = l.k; o.position.set(l.de.x + (x - l.de.x) * k, l.de.y + (1.1 - l.de.y) * k + 1.6 * sin(PI * k), l.de.z + (zz - l.de.z) * k); o.rotation.set(-k * 9, k * 6, 0); o.scale.setScalar(1 + 1.1 * k); if (k >= 1) { if (q === 'chefe') { if (c) c.fere(1); } else if (!q.ok && !q.voa) { a.estoura(q); a.moeda(q.x, q.s + 3); } for (const e of [OU, AZ, BR]) po(x, 1.2, zz, e, 6, 7); l.v = 0; o.visible = false; } } });
        for (const q of misseis) { if (!q.v) continue; q.t += dt;
          if (!q.alvo || q.alvo.ok || q.alvo.voa) q.alvo = a.alvos(70).find(o => o.s > q.s - 1 && !misseis.some(w => w !== q && w.v && w.alvo === o)) || null;
          const al = q.alvo, v = a.vel + (al || c ? 30 : 24), tx = al ? al.x : c ? c.x : a.x, antes = q.s; q.s += v * dt; q.x += (tx - q.x) * (1 - exp(-dt * 7)); q.y += ((al ? 1 : c ? 1.8 : 1.6) - q.y) * (1 - exp(-dt * 4)); q.o.visible = true; q.o.position.set(q.x, q.y + .1 * sin(q.t * 11), z(q.s)); q.o.rotation.set(0, (q.x - tx) * .25, q.t * 5); if (random() < dt * 90) po(q.x, q.y, z(q.s) + .7, [CO, OU, BR][floor(random() * 3)], 1, 1.6);
          const explode = (x, s) => { HK.som.bate(); HK.som.pouso(); for (const e of [CO, OU, BR, '#ff9d1c']) po(x, 1.2, z(s), e, 9, 8); if (a.treme) a.treme(.22); };
          if (al && q.s >= al.s - .6) { explode(al.x, al.s); a.estoura(al); q.alvo = null; if (--q.n <= 0) q.v = 0; } else if (!al && c && q.s > a.dist + c.longe - 1.5) { explode(c.x, a.dist + c.longe); c.fere(2); q.v = 0; } else if (q.t > 5 || q.s > a.dist + 95) q.v = 0;
          if (!q.v) q.o.visible = false; }
      },
      // uma letra do esquadrão segura a batida
      segura() { const l = letras.find(l => l.v === 1); if (!l) return; l.v = 0; l.o.visible = false; po(l.o.position.x, l.o.position.y, l.o.position.z, OU, 8, 6); HK.som.quebra(); }
    };
  };
}
