// Gestos do mascote parado: mãos (aberta, joia, paz, aponta) e movimentos de braço por cima da animação do modelo.
{
  const T = THREE, { sin, cos, PI, min, max, abs, floor } = Math, lin = h => new T.Color(h).convertSRGBToLinear();
  // Mãos: palma e dedos em elipses, na escala do pulso. lado = 1 (mão direita do mascote) ou -1. Dedos apontam para -y.
  function mao(tipo, lado) {
    const pos = [], nor = [], cor = [], c = lin('#f7f5f1');
    const el = (r, x, y, z, rz = 0, rx = 0) => { const g = new T.SphereGeometry(1, 12, 9).scale(...r).toNonIndexed(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x * lado, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, rz * lado)), new T.Vector3(1, 1, 1))); pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) cor.push(c.r, c.g, c.b); };
    const dedo = (x, rz, l = .062) => el([.024, l, .025], x + Math.sin(rz) * l * .9, -.108 - cos(rz) * l * .85, .012, rz), dobrado = x => el([.026, .033, .034], x, -.108, .036);
    el([.047, .047, .047], 0, 0, .004); el([.062, .06, .038], -.012, -.062, .01);
    if (tipo === 'aberta') { dedo(-.058, -.34); dedo(-.02, -.05, .07); dedo(.022, .24); el([.022, .05, .024], .066, -.055, .016, 1.05); }
    if (tipo === 'joia') { for (let k = 0; k < 4; k++) el([.056 - k * .003, .0185, .034], -.004, -.026 - k * .027, .04); el([.033, .05, .034], .012, -.142, .014, .22); el([.036, .03, .036], .02, -.108, .012); } // punho de frente, dedos dobrados em fila e polegar grosso para cima
    if (tipo === 'paz') { dedo(-.036, -.28, .072); dedo(.012, .2, .072); dobrado(.036); el([.022, .042, .024], .03, -.075, .05, -.9); }
    if (tipo === 'aponta') { dedo(.006, 0, .08); dobrado(-.05); dobrado(-.02); el([.022, .042, .024], .03, -.075, .05, -.9); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); return g;
  }

  // Cada gesto: dur em segundos e f(t) → braços [ombro z, ombro x, cotovelo z, cotovelo x, pulso z]; positivo = para cima e para fora nos dois lados
  const BAIXO = [0, 0, 0, 0, 0], onda = (t, v, a) => sin(t * v) * a;
  const GESTOS = {
    tchau: { dur: 3, f: t => ({ D: [.8, 0, 1.0 + onda(t, 10, .28), 0, .75 + onda(t, 10, .3)], E: [.12, 0, .1, 0, 0], mD: 'aberta', mE: 'aberta', incl: .05 + onda(t, 5.5, .03), rosto: 'alegre' }) },
    respira: { dur: 1.1, f: () => ({ D: BAIXO, E: BAIXO, mD: 'aberta', mE: 'aberta' }) },
    comemora: { dur: 2.5, f: t => ({ D: [1.35, 0, .85 + onda(t, 14, .18), 0, .4], E: [1.35, 0, .85 - onda(t, 14, .18), 0, .4], mD: 'aberta', mE: 'aberta', y: abs(sin(t * 5)) * .32, rosto: 'alegre' }) },
    joia: { dur: 2.4, f: t => ({ D: [.8, 0, 1.35 + onda(t, 7, .07), 0, .75], E: [.35, 0, -1.5, 0, 0], mD: 'joia', mE: 'fechada', incl: -.07 + onda(t, 6, .02), avanca: .1, rosto: 'alegre' }) },
    danca: { dur: 3.6, f: t => { const k = sin(t * 6.5); return { D: [.9 + k * .8, 0, .7, -.3, 0], E: [.9 - k * .8, 0, .7, -.3, 0], mD: 'aberta', mE: 'aberta', incl: k * .11, x: k * .12, y: abs(cos(t * 6.5)) * .07, vira: k * .28, rosto: 'alegre' }; } },
    paz: { dur: 2.4, f: t => ({ D: [.2, 0, .1, 0, 0], E: [1, 0, 1.2 + onda(t, 4, .06), 0, .65], mD: 'aberta', mE: 'paz', incl: .1 + onda(t, 4, .02), rosto: 'alegre' }) },
    gira: { dur: 1.5, f: t => { const k = min(1, t / 1.1), e = k * k * (3 - 2 * k); return { D: [1.2, 0, .2, 0, .1], E: [1.2, 0, .2, 0, .1], mD: 'aberta', mE: 'aberta', giro: e * PI * 2, y: sin(k * PI) * .45, rosto: 'alegre' }; } },
    aponta: { dur: 2.4, f: t => ({ D: [.1, -.75, -.35, -.35 + onda(t, 8, .16), 0], E: [.35, 0, -1.5, 0, 0], mD: 'aponta', mE: 'fechada', incl: -.05, y: abs(sin(t * 4)) * .05, rosto: 'alegre' }) } // para o botão Correr
  };
  // Poderes: voo de herói (punho à frente) e espada (o golpe gira o corpo; e = força do golpe, de 1 a 0)
  Object.assign(GESTOS, {
    voa: { dur: 1e9, f: t => ({ D: [2.3, 0, .1, 0, .5], E: [.15 + onda(t, 5, .08), 0, .1, 0, 0], mD: 'fechada', mE: 'fechada', incl: onda(t, 2.2, .1), y: onda(t, 3, .08), rosto: 'alegre' }) },
    espada: { dur: 1e9, f: (t, e) => ({ D: [1.05 + .45 * e, -.5 * e, .95 - .75 * e, 0, .35 + .6 * e], E: [.45 + onda(t, 13, .3), 0, .3, 0, 0], mD: 'fechada', mE: 'fechada', giro: e > 0 ? -(1 - e) * PI * 2 : 0, rosto: 'foco' }) }
  });
  GESTOS.jet = { dur: 1e9, f: t => ({ D: [.1, -.95 + onda(t, 9, .03), 0, -.45, 0], E: [.1, -.95 - onda(t, 9, .03), 0, -.45, 0], mD: 'fechada', mE: 'fechada', y: onda(t, 6, .02), rosto: 'foco' }) };
  // ao volante: e = quanto vira (-1 a 1)
  GESTOS.volante = { dur: 1e9, f: (t, e) => ({ D: [.1, -.95 + e * .22, 0, -.45, 0], E: [.1, -.95 - e * .22, 0, -.45, 0], mD: 'fechada', mE: 'fechada', incl: -e * .12, y: onda(t, 22, .006), rosto: 'foco' }) };
  const ROTEIRO = { volante: ['volante'], jet: ['jet'], voa: ['voa'], espada: ['espada'], casa: ['tchau', 'respira', 'joia', 'danca', 'respira', 'aponta', 'gira', 'tchau', 'paz', 'respira', 'comemora'], festa: ['comemora', 'gira', 'danca', 'paz', 'tchau'], calmo: ['tchau', 'respira', 'joia', 'respira'] };

  HK.criaGestos = (raiz, mat) => {
    const J = {}, maos = { D: {}, E: {} }; for (const l of ['D', 'E']) for (const n of ['Ombro', 'Cotovelo', 'Pulso']) { const o = raiz.getObjectByName(`${n} ${l}`) || raiz.getObjectByName(`${n}_${l}`); J[n + l] = { o, base: o.quaternion.clone() }; }
    for (const [l, s] of [['D', 1], ['E', -1]]) { const p = J['Pulso' + l].o; maos[l].fechada = p.userData.malha; for (const t of ['aberta', 'joia', 'paz', 'aponta']) { const m = new T.Mesh(mao(t, t === 'paz' ? -s : s), mat); m.castShadow = true; m.frustumCulled = false; m.visible = false; p.add(m); maos[l][t] = m; } }
    const e = new T.Euler(), q = new T.Quaternion(), atual = { D: BAIXO.slice(), E: BAIXO.slice(), y: 0, x: 0, incl: 0, vira: 0, avanca: 0 }; const torce = { D: 0, E: 0 }; let peso = 0, lista = '', i = 0, t = 0, giro = 0, nome = '', ativo = false;
    const veste = (l, tipo) => { for (const k in maos[l]) maos[l][k].visible = k === tipo; };
    return {
      golpe: 0, junta: n => J[n].o,
      get nome() { return ativo ? nome : ''; },
      // Chamar antes de o mixer atualizar: devolve as juntas à pose da animação
      solta() { for (const k in J) J[k].o.quaternion.copy(J[k].base); },
      // roteiro: 'casa', 'festa', 'calmo' ou null (sem gesto). Devolve o deslocamento do corpo
      passo(dt, roteiro) {
        for (const k in J) J[k].base.copy(J[k].o.quaternion);
        ativo = !!roteiro; const s = 1 - Math.exp(-dt * 9); if (roteiro && roteiro !== lista) { lista = roteiro; i = 0; t = 0; } if (!roteiro) { lista = ''; giro = 0; }
        let g = {}; if (roteiro) { t += dt; const R = ROTEIRO[roteiro]; if (t > GESTOS[R[i % R.length]].dur) { t = 0; i++; giro = 0; } nome = R[i % R.length]; g = GESTOS[nome].f(t, this.golpe); giro = g.giro || 0; }
        peso += ((roteiro ? 1 : 0) - peso) * s; for (const l of ['D', 'E']) { const alvo = g[l] || BAIXO; for (let k = 0; k < 5; k++) atual[l][k] += (alvo[k] - atual[l][k]) * (1 - Math.exp(-dt * 13)); veste(l, roteiro ? g['m' + l] : 'fechada');
          // com o braço no alto, a palma vira para a frente e o polegar fica do lado da cabeça; com o braço baixo, fica junto do corpo
          const alto = atual[l][0] + atual[l][2] + atual[l][4], k = max(0, min(1, (alto - .5) / .7)); torce[l] = PI * k * k * (3 - 2 * k); maos[l].aberta.rotation.y = torce[l]; }
        for (const k of ['y', 'x', 'incl', 'vira', 'avanca']) atual[k] += ((g[k] || 0) - atual[k]) * (1 - Math.exp(-dt * 14));
        if (peso > .004) for (const [l, d] of [['D', -1], ['E', 1]]) { const a = atual[l]; for (const [n, z, x] of [['Ombro', a[0], a[1]], ['Cotovelo', a[2], a[3]], ['Pulso', a[4], 0]]) J[n + l].o.quaternion.slerp(q.setFromEuler(e.set(x, 0, z * d)), peso); }
        return { y: atual.y * peso, x: atual.x * peso, incl: atual.incl * peso, vira: atual.vira * peso + giro, rosto: g.rosto || 'normal' };
      },
      maos(tipo) { veste('D', tipo); veste('E', tipo); maos.D.aberta.rotation.y = PI; maos.E.aberta.rotation.y = 0; }, // aceno do modelo: braço direito no alto
      proximo() { t = 0; i++; giro = 0; }
    };
  };
}
