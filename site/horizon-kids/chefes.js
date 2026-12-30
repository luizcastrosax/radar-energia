// Chefes de cada região e a pipa do bônus. Personagens originais do Horizon Kids.
{
  const { Molde, malha } = HK.base, T = THREE, PI = Math.PI;
  const olhos = (m, y, z, dx, r) => { for (const s of [-1, 1]) { m.esf(r, '#ffffff', s * dx, y, z, 9); m.esf(r * .5, '#11131f', s * dx, y, z + r * .72, 7); m.cx(r * 1.7, r * .34, r * .5, '#2b1a12', s * dx, y + r * 1.15, z + r * .3, 0, 0, s * .35); } };
  Object.assign(HK.MODELOS, {
    // Siri Zabumba: toca o tambor e manda cocos no ritmo
    chefe0() {
      const m = new Molde(), c = '#e8552d', d = '#b93a1c'; m.add(new T.SphereGeometry(1.25, 14, 10).scale(1.35, .72, .9), c, 0, 1.5, 0); m.add(new T.SphereGeometry(1.1, 12, 8).scale(1.2, .4, .8), '#ffb27a', 0, 1.1, .2);
      for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) { m.cil(.09, .12, 1.3, 6, d, s * (1.6 + k * .1), .75, -.4 + k * .4, 0, 0, s * .75); } m.cil(.09, .1, .7, 6, c, s * .5, 2.4, .3); m.cil(.17, .24, 1.2, 7, c, s * 1.85, 1.95, .5, 0, 0, -s * .8); m.esf(.5, c, s * 2.3, 2.5, .6, 10); m.cx(.2, .6, .3, d, s * 2.45, 3, .6, 0, 0, s * .35); m.cx(.2, .5, .3, d, s * 2.1, 3, .6, 0, 0, -s * .3); }
      olhos(m, 2.85, .35, .5, .27); m.cx(.9, .1, .1, '#2b1a12', 0, 1.55, 1.12);
      m.cil(.85, .85, .8, 18, '#0046dc', 0, .85, 1.35, PI / 2); for (const z of [1.76, .95]) m.cil(.88, .88, .08, 18, '#ffce34', 0, .85, z, PI / 2); m.cil(.76, .76, .04, 18, '#fff4dc', 0, .85, 1.81, PI / 2); for (let i = 0; i < 10; i++) { const a = i * PI / 5; m.cx(.05, .05, .8, '#ffffff', Math.cos(a) * .87, .85 + Math.sin(a) * .87, 1.35); } return malha(m);
    },
    // Polvo Picolé: um picolé de cada sabor em cada braço
    chefe1() {
      const m = new Molde(), c = '#8a5cf0', d = '#6a3fd0'; m.add(new T.SphereGeometry(1.15, 14, 12).scale(1, 1.15, .95), c, 0, 2.35, 0); m.add(new T.SphereGeometry(.9, 12, 8).scale(1.1, .6, 1), d, 0, 1.25, 0);
      const s = ['#ff5fa8', '#43c6e8', '#ffce34', '#58c98b', '#ff7d5c', '#ffffff']; for (let i = 0; i < 6; i++) { const a = (i + .5) * PI / 3, x = Math.cos(a), z = Math.sin(a) * .7; for (let k = 0; k < 5; k++) m.esf(.32 - k * .035, k % 2 ? d : c, x * (1 + k * .32), 1 - .2 * Math.sin(k * 1.1) * 2 + (k > 2 ? (k - 2) * .42 : 0), z * (1 + k * .32), 7); const X = x * 2.35, Z = z * 2.35; m.cx(.1, .5, .07, '#d9a86a', X, 2.05, Z); m.cx(.42, .75, .22, s[i], X, 2.65, Z); m.cx(.3, .1, .24, '#ffffff', X, 2.95, Z); }
      olhos(m, 2.45, .95, .42, .29); m.add(new T.TorusGeometry(.28, .06, 6, 12, PI), '#2b1a4a', 0, 1.75, 1.02); m.cil(.75, .95, .16, 14, '#ffffff', 0, 3.45, 0); m.cil(.62, .7, .5, 14, '#ff5a3c', 0, 3.75, 0); for (const k of [-.4, 0, .4]) m.cx(.14, .5, .05, '#ffffff', k, 3.75, .64); return malha(m);
    },
    // Baiacu Sanfona: incha quando toca
    chefe2() {
      const m = new Molde(), c = '#ffc53a'; m.add(new T.SphereGeometry(1.45, 16, 12), c, 0, 1.95, 0); m.add(new T.SphereGeometry(1.3, 14, 10).scale(1, .75, 1), '#fff6dd', 0, 1.5, .18);
      for (let i = 0; i < 46; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + .5) / 46), v = new T.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); if (v.z > .55 && Math.abs(v.x) < .75) continue; const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v)); m.cil(.005, .11, .45, 5, '#e58a1c', v.x * 1.6, 1.95 + v.y * 1.6, v.z * 1.6, e.x, e.y, e.z); }
      for (const s of [-1, 1]) m.add(new T.SphereGeometry(.5, 8, 6).scale(.9, 1, .25), '#ff8a3c', s * 1.65, 2.1, -.1, 0, s * .5); m.add(new T.SphereGeometry(.6, 8, 6).scale(.25, 1.1, .8), '#ff8a3c', 0, 2, -1.75); olhos(m, 2.5, 1.12, .55, .32); m.esf(.17, '#c9432e', 0, 1.98, 1.42, 8);
      for (let i = 0; i < 7; i++) m.cx(.13, .85 - (i % 2) * .1, .55, i % 2 ? '#ffffff' : '#d7263d', -.42 + i * .14, .95, 1.45); for (const s of [-1, 1]) { m.cx(.34, .98, .64, '#0a2a8a', s * .72, .95, 1.45); for (let k = 0; k < 4; k++) m.cx(.2, .1, .04, '#ffffff', s * .72, .65 + k * .2, 1.79); } return malha(m);
    },
    coco_ouro() { const m = new Molde(); m.esf(.4, '#ffc21a', 0, 0, 0, 10); m.cil(.42, .42, .1, 14, '#ffffff', 0, 0, 0); for (const s of [-1, 1]) m.cx(.06, .3, .05, '#0046dc', .1 * s, 0, .41); m.cx(.2, .06, .05, '#0046dc', 0, 0, .41); m.esf(.09, '#fff3b0', -.15, .22, .28, 6); return malha(m); },
    pipa() { const m = new Molde(), P = [[0, .75], [.52, .12], [0, -.6], [-.52, .12]], c = ['#0046dc', '#ffce34', '#ff5a3c', '#ffffff']; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; m.tri([[0, .12, .04], [a[0], a[1], 0], [b[0], b[1], 0]], c[i]); } m.cx(.03, 1.35, .03, '#8f5226', 0, .07, -.02); m.cx(1.04, .03, .03, '#8f5226', 0, .12, -.02); for (let i = 0; i < 5; i++) { m.cx(.02, .22, .02, '#ffffff', .05 * Math.sin(i), -.72 - i * .2, 0); m.cx(.2, .07, .02, c[i % 3], .05 * Math.sin(i), -.8 - i * .2, 0, 0, 0, .5 * (i % 2 ? 1 : -1)); } return malha(m); }
  });
  // indice da praia -> chefe
  HK.CHEFES = {
    5: { modelo: 'chefe0', nome: 'Siri Zabumba', regiao: 'Litoral sul', vida: 3, ritmo: 1.7, ataques: ['um', 'um', 'dois'], joga: 'rolante' },
    9: { modelo: 'chefe1', nome: 'Polvo Picolé', regiao: 'Maceió', vida: 4, ritmo: 1.6, ataques: ['um', 'dois', 'dois', 'onda'], joga: 'rolante' },
    13: { modelo: 'chefe2', nome: 'Baiacu Sanfona', regiao: 'Litoral norte', vida: 5, ritmo: 1.5, ataques: ['dois', 'onda', 'dois'], joga: 'rolante' }
  };
}
