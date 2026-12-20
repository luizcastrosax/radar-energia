// Um controle único para três origens: YouTube, arquivo do aparelho e Google Drive.
import { $, esc, mmss } from './nucleo.js?v=202612201700';
export function lerLink(txt) {
  let u; try { u = new URL(String(txt || '').trim()); } catch { return null; }
  const h = u.hostname.replace(/^(www|m|music)\./, '');
  let m;
  if (h === 'youtu.be') m = /^\/([\w-]{11})/.exec(u.pathname);
  else if (h === 'youtube.com') m = /^([\w-]{11})$/.exec(u.searchParams.get('v') || '') || /^\/(?:shorts|live|embed)\/([\w-]{11})/.exec(u.pathname);
  if (m) return { fonte: 'youtube', id: m[1], url: 'https://www.youtube.com/watch?v=' + m[1] };
  if (h === 'drive.google.com') {
    m = /\/file\/d\/([\w-]{20,})/.exec(u.pathname) || /^([\w-]{20,})$/.exec(u.searchParams.get('id') || '');
    if (m) return { fonte: 'drive', id: m[1], url: `https://drive.google.com/file/d/${m[1]}/view` };
  }
  return null;
}
let ytPronto;
const yt = () => ytPronto ||= new Promise((ok, no) => {
  if (window.YT?.Player) return ok();
  window.onYouTubeIframeAPIReady = ok;
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ytPronto = null; no(new Error('O YouTube não respondeu. Verifique a internet.')); };
  document.head.append(s);
});
// Arquivos escolhidos ficam só na memória do aparelho, nunca são enviados.
const locais = new Map();

export async function abrirVideo(tela, luta, aoPronto = () => {}) {
  const local = locais.get(luta.id);
  if (local) return arquivo(tela, local, aoPronto);
  if (luta.fonte === 'youtube') return youtube(tela, lerLink(luta.url).id, aoPronto);
  if (luta.fonte === 'drive') return drive(tela, lerLink(luta.url).id, aoPronto);
  return escolher(tela, luta, aoPronto);
}
export function guardarLocal(id, arq) { locais.set(id, arq); }

async function youtube(tela, id, aoPronto) {
  await yt(); tela.innerHTML = '<div></div>';
  return new Promise((ok, no) => {
    const p = new YT.Player(tela.firstChild, {
      videoId: id, playerVars: { playsinline: 1, rel: 0, origin: location.origin },
      events: {
        onReady: () => { const c = { sincroniza: true, tempo: () => p.getCurrentTime() || 0, dur: () => p.getDuration() || 0, ir: t => p.seekTo(t, true), tocar: () => p.playVideo(), pausar: () => p.pauseVideo(), tocando: () => p.getPlayerState() === 1, vel: v => p.setPlaybackRate(v), fim: () => p.destroy() }; aoPronto(c); ok(c); },
        onError: e => no(new Error([101, 150].includes(e.data) ? 'O dono deste vídeo não permite abrir fora do YouTube.' : 'Vídeo não encontrado. Confira se ele está público ou não listado.'))
      }
    });
  });
}
function arquivo(tela, arq, aoPronto) {
  const u = URL.createObjectURL(arq);
  tela.innerHTML = '<video playsinline preload="auto"></video>'; const v = $('video', tela); v.src = u;
  return new Promise((ok, no) => {
    v.onloadedmetadata = () => { const c = { sincroniza: true, tempo: () => v.currentTime, dur: () => isFinite(v.duration) ? v.duration : 0, ir: t => { v.currentTime = t; }, tocar: () => v.play().catch(() => {}), pausar: () => v.pause(), tocando: () => !v.paused, vel: r => { v.playbackRate = r; }, fim: () => { v.pause(); v.removeAttribute('src'); URL.revokeObjectURL(u); } }; aoPronto(c); ok(c); };
    v.onerror = () => no(new Error('Este aparelho não abre esse formato de vídeo. Tente um arquivo MP4.'));
  });
}
// O Drive não deixa outro site controlar o player dele: usamos um cronômetro que o professor alinha com o vídeo.
function drive(tela, id, aoPronto) {
  tela.innerHTML = `<iframe src="https://drive.google.com/file/d/${esc(id)}/preview" allow="fullscreen" allowfullscreen title="Vídeo no Google Drive"></iframe>`;
  let base = 0, ini = 0, vel = 1; const agora = () => base + (ini ? (performance.now() - ini) / 1000 * vel : 0);
  const c = { sincroniza: false, tempo: agora, dur: () => 0, ir: t => { base = Math.max(0, t); if (ini) ini = performance.now(); }, tocar: () => { if (!ini) ini = performance.now(); }, pausar: () => { base = agora(); ini = 0; }, tocando: () => !!ini, vel: v => { base = agora(); if (ini) ini = performance.now(); vel = v; }, fim: () => {} };
  aoPronto(c); return c;
}
function escolher(tela, luta, aoPronto) {
  return new Promise((ok, no) => {
    tela.innerHTML = `<div class="escolher"><p>Escolha o vídeo no aparelho${luta.arquivo_nome ? `:<br><b>${esc(luta.arquivo_nome)}</b>` : ''}</p><label class="bt pri">Abrir vídeo<input type="file" accept="video/*" hidden></label><p class="peq fraco">O vídeo não é enviado, só toca aqui.</p></div>`;
    $('input', tela).onchange = e => { const a = e.target.files[0]; if (a) { guardarLocal(luta.id, a); arquivo(tela, a, aoPronto).then(ok, no); } };
  });
}
export const rotuloFonte = l => ({ youtube: 'YouTube', drive: 'Google Drive', arquivo: 'Arquivo do aparelho' }[l.fonte]) + (l.duracao ? `, ${mmss(l.duracao)}` : '');
