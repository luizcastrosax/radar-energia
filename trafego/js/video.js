// Vídeo MP4 (H.264 + AAC) feito no próprio aparelho com WebCodecs e Mediabunny (lib/).
import { cenas, quadro } from './arte.js';
async function lib() {
  const M = await import('mediabunny');
  if (!(await M.canEncodeAudio('aac'))) (await import('../lib/mediabunny-aac-encoder.min.mjs')).registerAacEncoder();
  return M;
}
// Trilha simples criada aqui mesmo: sem direito autoral de terceiros. A narração entra por cima, e a trilha abaixa.
async function som(dur, voz, trilha) {
  const T = 48000, a = new OfflineAudioContext(2, Math.ceil(dur * T), T);
  const nota = (hz, t, d, v, tipo) => { const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g).connect(mix); o.start(t); o.stop(t + d + .02); };
  const mix = a.createGain(), v = voz ? .22 : .8; mix.gain.setValueAtTime(trilha ? v : 0, 0); mix.gain.setValueAtTime(trilha ? v : 0, Math.max(dur - 1, 0)); mix.gain.linearRampToValueAtTime(0, dur); mix.connect(a.destination);
  const AC = [[130.81, 261.63, 329.63, 392], [98, 246.94, 293.66, 392], [110, 261.63, 329.63, 440], [87.31, 261.63, 349.23, 440]], tempo = 60 / 104;
  for (let t = 0, i = 0; t < dur; t += tempo / 2, i++) { const c = AC[Math.floor(i / 8) % 4]; nota(c[1 + [0, 1, 2, 1][i % 4]], t, .5, .16, 'triangle'); if (i % 4 === 0) nota(c[0], t, .9, .3, 'sine'); if (i % 2 === 0) nota(62, t, .13, .34, 'sine'); }
  if (voz) { const s = a.createBufferSource(); s.buffer = voz; s.connect(a.destination); s.start(.15); }
  return a.startRendering();
}
export async function lerVoz(arq) { const c = new (window.AudioContext || window.webkitAudioContext)(); try { return await c.decodeAudioData(await arq.arrayBuffer()); } catch { throw new Error('Não consegui abrir este áudio. Tente gravar de novo.'); } finally { c.close(); } }
export async function gerarVideo(f, o, avanco) {
  if (!('VideoEncoder' in window)) throw new Error('Este navegador não cria vídeo. Atualize o Chrome ou o Safari do aparelho.');
  const M = await lib(), codec = globalThis.GT_CODEC || 'avc', lista = cenas(o, Math.max(10.5, o.voz ? o.voz.duration + .8 : 0)), dur = lista.reduce((a, c) => a + c.d, 0);
  if (dur > 60) throw new Error('A narração passa de 60 segundos. Grave uma mais curta.');
  let { w, h } = f; const taxa = Math.floor(Math.min(4e6, 8.4e6 * 8 / dur - 13e4));
  if (!(await M.canEncodeVideo(codec, { width: w, height: h, bitrate: taxa }))) { w = Math.round(w / 3) * 2; h = Math.round(h / 3) * 2; if (!(await M.canEncodeVideo(codec, { width: w, height: h, bitrate: taxa }))) throw new Error('Este aparelho não consegue criar vídeo MP4. Tente pelo Chrome do computador.'); }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { alpha: false }); x.scale(w / f.w, h / f.h);
  const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
  const vs = new M.CanvasSource(c, { codec, bitrate: taxa, keyFrameInterval: 2 }), as = new M.AudioBufferSource({ codec: 'aac', bitrate: 128e3 });
  out.addVideoTrack(vs, { frameRate: 30 }); out.addAudioTrack(as); await out.start();
  const au = som(dur, o.voz, o.trilha).then(b => as.add(b)).then(() => as.close()); au.catch(() => {});
  const n = Math.round(dur * 30);
  for (let i = 0; i < n; i++) { quadro(x, f, o, lista, i / 30); await vs.add(i / 30, 1 / 30); if (i % 15 === 0) { avanco?.(i / n); await new Promise(r => setTimeout(r)); } }
  vs.close(); await au; await out.finalize(); c.width = 1;
  return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), dur, w, h };
}
