// Mascote: lê o GLB, junta as peças de cada articulação (menos trabalho para o celular) e controla as animações.
{
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  // clipe -> [nome no GLB, em loop?]
  const CLIPES = { aceno: 'Aceno', parado: 'Respirar', correr: 'Correr', pulo: 'Salto', duplo: 'Salto duplo', deslizar: 'Deslizar', cair: 'Cair e levantar', escalar: 'Escalar' };

  HK.criaMascote = () => new Promise((ok, erro) => {
    const bin = Uint8Array.from(atob(HK.GLB), c => c.charCodeAt(0)).buffer;
    new THREE.GLTFLoader().parse(bin, '', gltf => ok(monta(gltf)), erro);
  });

  // Copia uma peça do corpo um pouco mais larga e corta o que passa da gola (alta nas costas, baixa na frente, por causa do rosto)
  function molda(g, manga) {
    const P = g.attributes.position, N = g.attributes.normal, e = manga ? .009 : .012, pos = [], nor = [], v = i => [P.getX(i) + N.getX(i) * e, P.getY(i) + N.getY(i) * e, P.getZ(i) + N.getZ(i) * e, N.getX(i), N.getY(i), N.getZ(i)];
    const fora = p => manga ? -1 : p[1] - (.022 + Math.max(0, .06 - p[2]) * 1.5), I = g.index.array;
    for (let t = 0; t < I.length; t += 3) {
      const tri = [v(I[t]), v(I[t + 1]), v(I[t + 2])], r = [];
      tri.forEach((a, k) => { const b = tri[(k + 1) % 3], fa = fora(a), fb = fora(b); if (fa <= 0) r.push(a); if (fa * fb < 0) { const u = fa / (fa - fb); r.push(a.map((x, q) => x + (b[q] - x) * u)); } });
      for (let k = 1; k + 1 < r.length; k++) for (const p of [r[0], r[k], r[k + 1]]) { pos.push(p[0], p[1], p[2]); nor.push(p[3], p[4], p[5]); }
    }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o;
  }

  function monta(gltf) {
    const raiz = gltf.scene, partesTenis = [], olhos = [], arcos = [], pano = [];
    raiz.updateMatrixWorld(true);
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x3a3a3a });
    const juntas = [];
    raiz.traverse(o => { if (!o.isMesh && o.children.some(c => c.isMesh)) juntas.push(o); });
    for (const j of juntas) {
      const pecas = j.children.filter(c => c.isMesh), pos = [], nor = [], cor = [], idx = [];
      for (const m of pecas) {
        m.updateMatrix();
        const g = m.geometry.clone().applyMatrix4(m.matrix), p = g.attributes.position, base = pos.length / 3, c = m.material.color;
        for (let i = 0; i < p.count; i++) cor.push(c.r, c.g, c.b);
        pos.push(...p.array); nor.push(...g.attributes.normal.array);
        for (const i of g.index.array) idx.push(i + base);
        const n = m.name;
        // Camiseta UV: mangas compridas e barra, moldadas sobre as próprias peças do corpo
        if (/^(Braco|Antebraco|Haste|Ponte)/.test(n)) pano.push({ j, manga: /raco/.test(n), g: molda(g, /raco/.test(n)) });
        const canal = /^(Tenis|Lingueta)/.test(n) ? 'a' : /^(Biqueira|Borracha|Cano|Cadarco)/.test(n) ? 'b' : /^(Ouro|Sola_ouro)/.test(n) ? 'c' : /^Solado/.test(n) ? 'd' : '';
        if (canal) partesTenis.push({ junta: j, canal, de: base, qtd: p.count });
        j.remove(m);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3));
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.frustumCulled = false;
      j.add(mesh); j.userData.malha = mesh;
      if (/^Olho/.test(j.name)) olhos.push(j); if (/^Arco/.test(j.name)) arcos.push({ j, y: j.position.y, r: j.rotation.z, s: /D/.test(j.name.slice(4)) ? 1 : -1 });
    }

    const ESC = 1.55, pivo = new THREE.Group(), gira = new THREE.Group(), grupo = new THREE.Group();
    raiz.scale.setScalar(ESC);
    raiz.position.y = -.8; gira.position.y = .8;       // gira em torno do meio do corpo
    gira.add(raiz); pivo.add(gira); grupo.add(pivo);

    const mixer = new THREE.AnimationMixer(raiz), acoes = {};
    for (const k in CLIPES) {
      const clip = gltf.animations.find(a => a.name === CLIPES[k]);
      if (k === 'pulo' || k === 'duplo' || k === 'escalar') clip.tracks = clip.tracks.filter(t => !/\.position$/.test(t.name)); // a altura vem da física
      const a = mixer.clipAction(clip); a.play(); a.weight = k === 'parado' ? 1 : 0; acoes[k] = a;
    }
    const matPano = new THREE.MeshPhongMaterial({ shininess: 18, specular: 0x222222, side: THREE.DoubleSide }), matManga = matPano.clone(), roupa = pano.map(({ j, g, manga }) => { const o = new THREE.Mesh(g, manga ? matManga : matPano); o.castShadow = true; o.frustumCulled = false; o.visible = false; j.add(o); return o; });
    const ROSTO = { normal: [0, 0, 1], foco: [-.022, -.32, .9], susto: [.045, .22, 1.28], alegre: [.03, .12, 1.08] }, cara = [0, 0, 1];
    let pisca = 2, atual = 'parado';
    const gestos = HK.criaGestos(raiz, mat);
    const M = {
      gestos, roteiro: null, corpo: { y: 0, x: 0, incl: 0, vira: 0, rosto: 'normal' }, // roteiro = gestos do próximo quadro (ver gestos.js)
      grupo, pivo, gira, mat,
      // estado: nome do clipe; fase: 0..1 dentro dele
      anima(estado, fase, dt, extra) {
        atual = estado;
        const k = Math.min(1, dt * 14);
        for (const n in acoes) {
          const a = acoes[n], alvo = n === estado || (n === 'parado' && estado === 'aceno') ? 1 : 0;
          a.weight += (alvo - a.weight) * k; if (a.weight < .004) a.weight = 0;
          a.enabled = true;
          if (n === estado) a.time = (fase % 1) * a.getClip().duration;
          else if (n === 'parado') a.time = ((extra || 0) % 1) * a.getClip().duration;
        }
        gestos.solta(); mixer.update(0); this.corpo = gestos.passo(dt, this.roteiro); if (!this.roteiro && estado === 'aceno') gestos.maos('aberta'); this.roteiro = null;
        pisca -= dt; if (pisca < -.13) pisca = 1.6 + Math.random() * 3;
        const f = pisca < 0 ? .12 : 1; for (const o of olhos) { o.scale.y = f * cara[2]; o.scale.x = cara[2]; }
      },
      // Expressão: sobrancelhas e olhos (normal, foco, susto, alegre); k = rapidez da mudança
      rosto(nome, k = 1) { ROSTO[nome].forEach((v, i) => cara[i] += (v - cara[i]) * k); for (const a of arcos) { a.j.position.y = a.y + cara[0]; a.j.rotation.z = a.r + cara[1] * a.s; } },
      camiseta(t) { for (const o of roupa) o.visible = !!t; if (t) { matManga.color.copy(lin(t.b)); matPano.color.copy(lin(t.a)); } },
      osso: raiz.getObjectByName('H'),
      calca(t) {
        for (const p of partesTenis) {
          const at = p.junta.userData.malha.geometry.attributes.color, c = lin(t[p.canal]);
          for (let i = p.de; i < p.de + p.qtd; i++) at.setXYZ(i, c.r, c.g, c.b);
          at.needsUpdate = true;
        }
      }
    };
    return M;
  }
}
