// Som: música e efeitos gerados na hora (nenhum arquivo de áudio, nenhum direito autoral de terceiros).
{
  let ac, geral, musica, volume = 1, ligado = true, tocando = false, passo = 0, prox = 0, relogio, ritmo = 1;
  const nota = n => 440 * Math.pow(2, (n - 69) / 12);
  // iPhone no modo silencioso: som de página sai só no fone. Declarar o jogo como "reprodução" (iOS 17+) libera o alto-falante;
  // nos mais antigos, um áudio mudo em repetição tem o mesmo efeito. Com o som desligado no jogo, volta ao normal.
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); let mudo;
  function altoFalante() {
    const s = navigator.audioSession; if (s) { try { s.type = ligado ? 'playback' : 'ambient'; } catch (e) { } return; } if (!IOS) return;
    if (!mudo) { const n = 4000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), t = (p, x) => [...x].forEach((c, i) => b[p + i] = c.charCodeAt(0)); t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, 'data'); v.setUint32(40, n, true); mudo = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); mudo.loop = true; mudo.setAttribute('playsinline', ''); mudo.setAttribute('x-webkit-airplay', 'deny'); }
    if (ligado) { const p = mudo.play(); if (p) p.catch(() => { }); } else mudo.pause();
  }
  // O iOS só libera áudio no fim do toque, e às vezes o interrompe (ligação, outro app): cada toque confere e retoma
  for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => { if (ac && ligado && !document.hidden && (ac.state !== 'running' || (mudo && mudo.paused))) abre(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { if (mudo) mudo.pause(); if (ac.state === 'running') ac.suspend(); } else abre(); });
  function abre() {
    altoFalante(); if (ac) { if (ac.state !== 'running') { const p = ac.resume(); if (p) p.catch(() => { }); } return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); geral = ac.createGain(); geral.gain.value = ligado ? .55 * volume : 0; geral.connect(ac.destination);
    musica = ac.createGain(); musica.gain.value = .5; musica.connect(geral);
  }
  function tom(f, t, d, v, tipo, dest, fim) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t);
    if (fim) o.frequency.exponentialRampToValueAtTime(fim, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + .02);
  }
  let ruidoBuf;
  function ruido(t, d, v, freq, dest) {
    if (!ruidoBuf) { ruidoBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const x = ruidoBuf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruidoBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + d);
  }
  // Baião: zabumba no "1" e no "e do 2", triângulo marcando, sanfona na melodia (ré mixolídio).
  const MEL = [74,0,78,0,81,0,79,78, 76,0,74,0,72,0,74,0, 78,0,81,0,83,0,81,79, 78,0,76,0,74,0,0,0,
               81,0,81,83,81,0,78,0, 79,0,79,81,79,0,76,0, 72,0,76,0,79,0,78,76, 74,0,69,0,74,0,0,0];
  const BAIXO = [38, 36, 43, 38, 38, 43, 36, 38];
  function agenda() {
    if (!ac || !tocando) return;
    while (prox < ac.currentTime + .18) {
      const d = 60 / (116 * ritmo) / 2, i = passo % 64, b = BAIXO[i >> 3], q = i % 8, t = prox;
      if (q === 0 || q === 3 || q === 4 || q === 7) tom(q % 4 ? 85 : 110, t, .2, .5, 'sine', musica, 42);
      if (q === 2 || q === 6) ruido(t, .09, .22, 1900, musica);
      ruido(t, q % 2 ? .13 : .045, q % 2 ? .1 : .06, 7600, musica);
      if (q === 0 || q === 3 || q === 6) tom(nota(b), t, d * 1.6, .28, 'triangle', musica);
      if (q === 1 || q === 5) for (const k of [24, 28, 31]) tom(nota(b + k), t, .11, .035, 'sawtooth', musica);
      if (MEL[i]) { tom(nota(MEL[i]), t, d * 1.7, .075, 'square', musica); tom(nota(MEL[i]) * 1.006, t, d * 1.7, .05, 'sawtooth', musica); }
      passo++; prox += d;
    }
  }
  const ef = f => (...a) => { if (ac && ligado) f(ac.currentTime, ...a); };
  // Motor do kart: um som contínuo que sobe com a velocidade (v de 0 a 1,5)
  let mt = null;
  function motor(v, derrapa) {
    if (!ac) return; if (!mt) { if (!v) return; const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(geral); o.start(); o2.start(); mt = { o, o2, f, g, d: 0 }; }
    const t = ac.currentTime; mt.g.gain.setTargetAtTime(v ? .05 + .03 * Math.min(1, v) : 0, t, .06); mt.o.frequency.setTargetAtTime(48 + 78 * v, t, .05); mt.o2.frequency.setTargetAtTime(24.3 + 39 * v, t, .05); mt.f.frequency.setTargetAtTime(380 + 620 * v, t, .05);
    if (derrapa && ligado && t > mt.d) { mt.d = t + .11; ruido(t, .13, .1, 1500, geral); }
  }
  HK.som = {
    motor,
    abre, get ligado() { return ligado; },
    liga(v) { ligado = v; if (geral) geral.gain.value = v ? .55 * volume : 0; if (ac) altoFalante(); },
    volume(v) { volume = v; if (geral) geral.gain.value = ligado ? .55 * v : 0; },
    musica(v) { if (!ac) return; tocando = v; clearInterval(relogio); if (v) { prox = ac.currentTime + .06; relogio = setInterval(agenda, 45); } },
    ritmo(v) { ritmo = v; },
    moeda: ef((t, n = 0) => { const f = nota(83 + Math.min(n, 10)); tom(f, t, .07, .16, 'square', geral); tom(f * 1.335, t + .055, .16, .14, 'square', geral); }),
    pulo: ef((t, d) => tom(d ? 420 : 300, t, .2, .22, 'triangle', geral, d ? 980 : 680)),
    desliza: ef(t => ruido(t, .35, .3, 900, geral)),
    lado: ef(t => tom(520, t, .07, .07, 'sine', geral, 700)),
    bate: ef(t => { ruido(t, .25, .6, 400, geral); tom(190, t, .35, .4, 'sawtooth', geral, 55); }),
    raspa: ef(t => { ruido(t, .16, .4, 700, geral); tom(260, t, .12, .15, 'triangle', geral, 180); }),
    gelo: ef(t => { [93, 98, 86, 102].forEach((n, i) => tom(nota(n), t + i * .05, .25, .1, 'sine', geral)); ruido(t, .3, .2, 5200, geral); }),
    fogo: ef(t => { ruido(t, .7, .5, 380, geral); tom(140, t, .5, .22, 'sawtooth', geral, 620); }),
    quebra: ef((t, gelo) => { ruido(t, .14, .45, gelo ? 4200 : 800, geral); if (gelo) tom(nota(98), t, .12, .1, 'sine', geral, 900); else tom(160, t, .15, .2, 'triangle', geral, 70); }),
    latido: ef((t, fino) => { const f = fino ? 620 : 330; for (const d of [0, .17]) { tom(f, t + d, .1, .2, 'sawtooth', geral, f * 1.7); tom(f * 1.5, t + d + .03, .08, .12, 'square', geral, f * .8); ruido(t + d, .07, .2, fino ? 2600 : 1500, geral); } }),
    heroi: ef(t => { [62, 69, 74, 78, 81].forEach((n, i) => { tom(nota(n), t + i * .08, .3, .15, 'triangle', geral); tom(nota(n + 12), t + i * .08, .2, .05, 'square', geral); }); ruido(t, .6, .25, 900, geral); }),
    pouso: ef(t => { tom(150, t, .35, .5, 'sine', geral, 38); ruido(t, .3, .4, 420, geral); }),
    espada: ef(t => { ruido(t, .16, .35, 5200, geral); tom(1500, t, .16, .09, 'triangle', geral, 2900); }),
    trovao: ef(t => { ruido(t, 1, .6, 160, geral); ruido(t, .16, .4, 2800, geral); tom(90, t, .7, .4, 'sawtooth', geral, 34); }),
    relogio: ef(t => { for (let i = 0; i < 4; i++) tom(i % 2 ? 700 : 940, t + i * .2, .07, .16, 'square', geral); tom(520, t, .9, .14, 'sine', geral, 190); }),
    jato: ef(t => { ruido(t, .18, .4, 2400, geral); tom(880, t, .14, .1, 'sine', geral, 320); }),
    agua: ef(t => { ruido(t, .4, .45, 760, geral); ruido(t + .05, .3, .2, 2600, geral); }),
    golfinho: ef(t => { for (const [d, a, b] of [[0, 1500, 2600], [.13, 1900, 3000], [.27, 2400, 1700]]) tom(a, t + d, .11, .09, 'sine', geral, b); }),
    buzina: ef(t => { for (const [d, l] of [[0, .13], [.18, .3]]) { tom(370, t + d, l, .1, 'square', geral); tom(466, t + d, l, .1, 'square', geral); } }),
    mare: ef(t => { ruido(t, .9, .35, 520, geral); [62, 69, 62, 69].forEach((n, i) => tom(nota(n), t + i * .14, .16, .2, 'triangle', geral)); }),
    sequencia: ef(t => [78, 81, 85, 90].forEach((n, i) => tom(nota(n), t + i * .07, .22, .17, 'triangle', geral))),
    letra: ef(t => [74, 78, 81].forEach((n, i) => tom(nota(n), t + i * .06, .2, .16, 'triangle', geral))),
    poder: ef(t => [69, 74, 78, 81, 86].forEach((n, i) => tom(nota(n), t + i * .05, .18, .15, 'square', geral))),
    festa: ef(t => [74, 74, 74, 78, 81, 86].forEach((n, i) => tom(nota(n), t + i * .11, .3, .2, 'square', geral))),
    fim: ef(t => [74, 72, 69, 66, 62].forEach((n, i) => tom(nota(n), t + i * .15, .32, .2, 'triangle', geral)))
  };
}
