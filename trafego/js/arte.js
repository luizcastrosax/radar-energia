// Desenho das artes e das cenas do vídeo. Tudo no aparelho, sem custo.
// area = margem livre (cima, baixo, lados) para o texto não ficar sob os botões da rede.
const FEED = [.07, .07, .07], TELA = [.14, .35, .12];
export const FORMATOS = [
  { id: 'meta-feed', tipo: 'imagem', redes: ['meta'], nome: 'Feed do Instagram e Facebook', w: 1440, h: 1800, area: FEED },
  { id: 'meta-tela', tipo: 'imagem', redes: ['meta'], nome: 'Stories e Reels', w: 1440, h: 2560, area: TELA },
  { id: 'meta-quadrado', tipo: 'imagem', redes: ['meta'], nome: 'Quadrado, carrossel e Marketplace', w: 1440, h: 1440, area: FEED },
  { id: 'google-horizontal', tipo: 'imagem', redes: ['google'], nome: 'Horizontal', w: 1200, h: 628, area: FEED },
  { id: 'google-quadrado', tipo: 'imagem', redes: ['google'], nome: 'Quadrado', w: 1200, h: 1200, area: FEED },
  { id: 'google-vertical', tipo: 'imagem', redes: ['google'], nome: 'Vertical', w: 960, h: 1200, area: FEED },
  { id: 'youtube-capa', tipo: 'imagem', redes: ['youtube'], nome: 'Capa do vídeo', w: 1280, h: 720, area: FEED },
  { id: 'logo', tipo: 'logo', redes: ['google', 'youtube'], nome: 'Logo quadrada', w: 1200, h: 1200, area: FEED },
  { id: 'video-horizontal', tipo: 'video', redes: ['youtube'], nome: 'Vídeo horizontal', w: 1920, h: 1080, area: [.08, .14, .07] },
  { id: 'video-vertical', tipo: 'video', redes: ['tiktok', 'youtube', 'meta'], nome: 'Vídeo em pé: TikTok, Shorts e Reels', w: 1080, h: 1920, area: TELA }
];
export const ESTILOS = { foto: 'Foto inteira', bloco: 'Foto e cor', cartaz: 'Cartaz' };
const hex = (c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const luz = (c) => { const [r, g, b] = hex(c).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const sobre = (c) => luz(c) > .32 ? '#15191c' : '#ffffff';
const F = (px, p = 800) => `${p} ${Math.round(px)}px Overpass, system-ui, sans-serif`;
function linhas(x, t, larg) {
  const out = []; let l = '';
  for (const p of String(t).split(/\s+/)) { const n = l ? l + ' ' + p : p; if (l && x.measureText(n).width > larg) { out.push(l); l = p; } else l = n; }
  if (l) out.push(l); return out;
}
// Foto cobrindo a área, com o ponto principal (fx, fy) mantido à vista e zoom opcional.
function foto(x, f, X, Y, W, H, zoom = 1) {
  if (!f) return; const iw = f.img.width, ih = f.img.height, e = Math.max(W / iw, H / ih) * zoom, sw = W / e, sh = H / e;
  const sx = Math.min(Math.max(iw * f.fx - sw / 2, 0), iw - sw), sy = Math.min(Math.max(ih * f.fy - sh / 2, 0), ih - sh);
  x.drawImage(f.img, sx, sy, sw, sh, X, Y, W, H);
}
function pilula(x, X, Y, W, H, cor) { x.fillStyle = cor; x.beginPath(); x.roundRect(X, Y, W, H, H * .2); x.fill(); }
// Encaixa logo, título, apoio e botão na caixa, diminuindo a letra até caber.
function texto(x, cx, o, cor, corBt, onde, k = 1) {
  const min = Math.min(cx.W0, cx.H0); let tam = min * (o.titulo.length > 38 ? .1 : .125), m;
  for (; ; tam *= .95) {
    x.font = F(tam); const T = linhas(x, o.titulo, cx.w), larg = Math.max(...T.map(l => x.measureText(l).width));
    const ta = Math.max(tam * .44, min * .034); x.font = F(ta, 600); const A = o.apoio ? linhas(x, o.apoio, cx.w) : [];
    const tb = Math.max(tam * .42, min * .036); x.font = F(tb, 700); const lb = o.botao ? x.measureText(o.botao).width + tb * 1.8 : 0;
    const hl = o.logo ? min * .11 : 0, hT = T.length * tam * 1.06, hA = A.length ? A.length * ta * 1.3 + tam * .3 : 0, hB = o.botao ? tb * 2.3 + tam * .45 : 0;
    m = { T, A, ta, tb, lb, hl, hT, hA, hB, tot: (hl ? hl + tam * .4 : 0) + hT + hA + hB };
    if ((m.tot <= cx.h && larg <= cx.w && lb <= cx.w) || tam < min * .035) break;
  }
  let y = onde === 'baixo' ? cx.y + cx.h - m.tot : onde === 'topo' ? cx.y : cx.y + (cx.h - m.tot) / 2;
  x.save(); x.globalAlpha = k; y += (1 - k) * min * .04; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  if (m.hl) { const w = Math.min(o.logo.width / o.logo.height * m.hl, cx.w); x.drawImage(o.logo, cx.x, y, w, w * o.logo.height / o.logo.width); y += m.hl + tam * .4; }
  x.fillStyle = cor; x.font = F(tam); for (const l of m.T) { x.fillText(l, cx.x, y + tam * .86); y += tam * 1.06; }
  if (m.A.length) { y += tam * .3; x.font = F(m.ta, 600); for (const l of m.A) { x.fillText(l, cx.x, y + m.ta); y += m.ta * 1.3; } }
  if (o.botao) { y += tam * .45; pilula(x, cx.x, y, m.lb, m.tb * 2.3, corBt); x.fillStyle = sobre(corBt); x.font = F(m.tb, 700); x.textBaseline = 'middle'; x.fillText(o.botao, cx.x + m.tb * .9, y + m.tb * 1.22); }
  x.restore();
}
export function desenhar(x, f, o, q = {}) { // q: zoom e entrada do texto (vídeo)
  const { w: W, h: H } = f, [c, b, l] = f.area, k = q.k ?? 1, z = q.zoom ?? 1, deitado = W / H > 1.3, pe = H / W > 1.6;
  const cx = { x: W * l, y: H * c, w: W * (1 - 2 * l), h: H * (1 - c - b), W0: W, H0: H }, ft = o.foto;
  x.fillStyle = o.cor; x.fillRect(0, 0, W, H); const cor = sobre(o.cor);
  if (!ft) return texto(x, deitado ? { ...cx, w: cx.w * .8 } : cx, o, cor, o.cor2, 'meio', k);
  if (o.estilo === 'foto') {
    foto(x, ft, 0, 0, W, H, z); x.fillStyle = 'rgba(12,15,18,.22)'; x.fillRect(0, 0, W, H);
    const g = deitado ? x.createLinearGradient(0, 0, W * .9, 0) : x.createLinearGradient(0, 0, 0, H), tom = (p, a) => g.addColorStop(p, `rgba(12,15,18,${a})`);
    if (deitado) { tom(0, .82); tom(.6, .66); tom(1, 0); } else if (pe) { tom(.08, 0); tom(.32, .66); tom(.62, .72); tom(.85, .2); tom(1, .1); } else { tom(.12, 0); tom(.45, .62); tom(1, .84); }
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    return texto(x, deitado ? { ...cx, w: cx.w * .6 } : { ...cx, y: cx.y + cx.h * .25, h: cx.h * .75 }, o, '#ffffff', o.cor2, deitado ? 'meio' : 'baixo', k);
  }
  if (deitado) {
    const dir = o.estilo === 'bloco', px = dir ? W * .52 : 0; foto(x, ft, px, 0, W * .48, H, z);
    return texto(x, { ...cx, x: dir ? cx.x : W * .48 + W * l * .7, w: W * .52 - W * l * 1.5 }, o, cor, o.cor2, 'meio', k);
  }
  if (o.estilo === 'bloco') { const y = H * (pe ? .33 : .46); foto(x, ft, 0, 0, W, y, z); return texto(x, { ...cx, y: y + H * .035, h: H * (1 - b) - y - H * .035 }, o, cor, o.cor2, 'topo', k); }
  const y = H * (pe ? .66 : .56); foto(x, ft, 0, y, W, H - y, z); texto(x, { ...cx, h: y - H * .035 - cx.y }, o, cor, o.cor2, 'meio', k);
}
export function desenharLogo(x, f, o) {
  x.fillStyle = o.cor; x.fillRect(0, 0, f.w, f.h);
  if (o.logo) { const e = Math.min(f.w * .72 / o.logo.width, f.h * .72 / o.logo.height), w = o.logo.width * e, h = o.logo.height * e; x.drawImage(o.logo, (f.w - w) / 2, (f.h - h) / 2, w, h); }
  else texto(x, { x: f.w * .1, y: f.h * .1, w: f.w * .8, h: f.h * .8, W0: f.w, H0: f.h }, { titulo: o.negocio }, sobre(o.cor), o.cor2, 'meio');
}
// Imagem pronta dentro do peso que a rede aceita (5 MB; logo do Google, 150 KB).
export async function gerarImagem(f, o) {
  const c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const x = c.getContext('2d');
  f.tipo === 'logo' ? desenharLogo(x, f, o) : desenhar(x, f, o);
  const teto = f.tipo === 'logo' ? 15e4 : 5e6; let q = .92, b;
  do { b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); q -= .08; } while (b && b.size > teto && q > .2);
  c.width = 1; if (!b) throw new Error('Não consegui gerar a imagem neste aparelho.'); return b;
}
// Roteiro em cenas: gancho, frases e fechamento. Mínimo de 10 s para o YouTube aceitar no meio de outros vídeos.
export function cenas(o, min = 10.5) {
  const l = [{ titulo: o.gancho, d: 3 }, ...o.frases.filter(Boolean).map(t => ({ titulo: t, d: 2.6 })), { titulo: o.titulo, apoio: o.apoio, botao: o.botao, logo: o.logo, d: 3.8 }].filter(c => c.titulo);
  const s = l.reduce((a, c) => a + c.d, 0), e = Math.max(1, min / s); let t = 0;
  return l.map((c, i) => { const d = c.d * e, r = { ...c, d, ini: t, i }; t += d; return r; });
}
export function quadro(x, f, o, lista, t) {
  const c = lista.findLast(q => t >= q.ini) || lista[0], p = Math.min((t - c.ini) / c.d, 1), k = Math.min((t - c.ini) / .35, 1);
  desenhar(x, f, { ...o, logo: null, apoio: '', botao: '', ...Object.fromEntries(Object.entries(c).filter(([, v]) => v)), foto: o.fotos.length ? o.fotos[c.i % o.fotos.length] : null }, { zoom: 1 + .09 * (c.i % 2 ? 1 - p : p), k: 1 - (1 - k) ** 3 });
}
