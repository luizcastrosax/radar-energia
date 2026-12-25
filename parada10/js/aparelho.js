// Câmera (placa e QR Code), Pix e impressão térmica. Tudo roda no próprio aparelho.
import * as B from './base.js';
import { S, api, ops, local, aviso, folha } from './nucleo.js';
import qrcode from '../lib/qrcode.js';

// ── QR Code e Pix ──
export function qrSvg(texto, lado = 220) {
  const q = qrcode(0, 'M'); q.addData(texto); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg class="qr" width="${lado}" height="${lado}" viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="QR Code"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
export const crc16 = s => { let c = 0xffff; for (const ch of s) { c ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? (c << 1) ^ 0x1021 : c << 1; c &= 0xffff; } return c.toString(16).toUpperCase().padStart(4, '0'); };
const limpo = (t, n) => t.normalize('NFD').replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, n);
export function pixCopia({ chave, tipo, nome, valor }) {
  const k = tipo === 'cpf' ? chave.replace(/\D/g, '') : tipo === 'telefone' ? '+' + (d => d.length <= 11 ? '55' + d : d)(chave.replace(/\D/g, '')) : chave.trim();
  const f = (i, v) => i + String(v.length).padStart(2, '0') + v;
  const s = f('00', '01') + f('26', f('00', 'br.gov.bcb.pix') + f('01', k)) + f('52', '0000') + f('53', '986') + (valor > 0 ? f('54', Number(valor).toFixed(2)) : '') + f('58', 'BR') + f('59', limpo(nome, 25) || 'PARADA 10') + f('60', 'MACEIO') + f('62', f('05', '***')) + '6304';
  return s + crc16(s);
}
export const pixAtual = valor => { const c = S.dados.config, o = ops(); return o.pix_copia || (c.pix ? pixCopia({ chave: c.pix, tipo: o.pix_tipo, nome: c.nome, valor }) : ''); };

// ── Câmera ──
let fluxo = null, laco = 0;
export function fecharCamera() { cancelAnimationFrame(laco); laco = 0; fluxo?.getTracks().forEach(t => t.stop()); fluxo = null; }
async function abrirCamera(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este aparelho não liberou a câmera para o app.');
  try { fluxo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); }
  catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'A câmera está bloqueada. Libere a permissão nas configurações do navegador.' : 'Não encontrei uma câmera neste aparelho.'); }
  if (!video.isConnected) { fecharCamera(); return; }
  video.srcObject = fluxo; await video.play();
}
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('Não consegui baixar o leitor. Confira a internet.')); document.head.append(s); });
export async function lerQr(video, achou) {
  await abrirCamera(video);
  let det = null; try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) det = new BarcodeDetector({ formats: ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'code_128'].filter(Boolean) }); } catch { det = null; }
  if (!det && !window.jsQR) await script(new URL('../lib/jsQR.js', import.meta.url).href);
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let ult = 0;
  const passo = async t => {
    if (!fluxo || !video.isConnected) return fecharCamera();
    if (t - ult > 180 && video.videoWidth) {
      ult = t; let v = null;
      try {
        if (det) v = (await det.detect(video))[0]?.rawValue;
        else { const e = Math.min(1, 640 / video.videoWidth); c.width = video.videoWidth * e; c.height = video.videoHeight * e; x.drawImage(video, 0, 0, c.width, c.height); v = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data; }
      } catch { /* quadro ruim: tenta o próximo */ }
      if (v && fluxo) { fecharCamera(); navigator.vibrate?.(80); return achou(v); }
    }
    if (fluxo) laco = requestAnimationFrame(passo);
  };
  laco = requestAnimationFrame(passo);
}
export async function reduzir(arquivo, lado = 1000, max = 190000) {
  const b = await createImageBitmap(arquivo).catch(() => { throw new Error('Não consegui abrir esta imagem.'); });
  for (let l = lado, q = 0.72; l > 240; l *= 0.8, q -= 0.04) { const e = Math.min(1, l / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * e; c.height = b.height * e; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', Math.max(0.45, q)); if (d.length < max) return d; }
  throw new Error('Não consegui reduzir esta imagem.');
}

// ── Placa por foto ──
const L = { 0: 'O', 1: 'I', 2: 'Z', 4: 'A', 5: 'S', 6: 'G', 7: 'T', 8: 'B' }, N = { O: '0', Q: '0', D: '0', I: '1', L: '1', J: '1', Z: '2', A: '4', S: '5', G: '6', T: '7', B: '8' };
export const achaPlaca = t => candidata(t)?.p || '';
function candidata(texto) {
  let melhor = null;
  for (const linha of [...String(texto).toUpperCase().split(/\n/), String(texto).toUpperCase()]) {
    const t = linha.replace(/[^A-Z0-9]/g, '');
    for (let i = 0; i + 7 <= t.length; i++) {
      let p = '', custo = 0;
      for (let j = 0; j < 7; j++) { const c = t[i + j], letra = /[A-Z]/.test(c); let r = c; if (j < 3 && !letra) { r = L[c]; custo++; } else if ((j === 3 || j > 4) && letra) { r = N[c]; custo++; } if (!r) { p = ''; break; } p += r; }
      if (p.length === 7 && B.placaPadrao(p) && custo <= 3 && (!melhor || custo < melhor.custo)) melhor = { p, custo };
    }
  }
  return melhor;
}
const CDN = 'https://cdn.jsdelivr.net/npm/'; let leitor;
async function motor() {
  if (!leitor) leitor = (async () => {
    if (!window.Tesseract) await script(`${CDN}tesseract.js@${VERSAO.t}/dist/tesseract.min.js`);
    const w = await window.Tesseract.createWorker('eng', 1, { workerPath: `${CDN}tesseract.js@${VERSAO.t}/dist/worker.min.js`, corePath: `${CDN}tesseract.js-core@${VERSAO.c}`, langPath: `${CDN}@tesseract.js-data/eng@${VERSAO.l}/4.0.0_best_int` });
    await w.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', tessedit_pageseg_mode: '6' }); return w;
  })().catch(e => { leitor = null; throw new Error('Não consegui carregar o leitor de placa. Confira a internet ou digite a placa.'); });
  return leitor;
}
const VERSAO = { t: '7.0.0', c: '7.0.0', l: '1.0.0' };
export async function lerPlaca(video) {
  const vw = video.videoWidth, vh = video.videoHeight; if (!vw) throw new Error('A câmera ainda está abrindo.');
  // recorta a moldura central mostrada na tela
  const box = video.getBoundingClientRect(), esc = Math.max(box.width / vw, box.height / vh), w = Math.min(vw, box.width * 0.86 / esc), h = Math.min(vh, w * 0.42), w2 = await motor();
  const votos = {};
  // várias leituras da mesma foto (tamanho, corte, contraste); vence a placa que mais se repete
  for (const giro of [0, 0.05, -0.05]) for (const [larg, corte, bin] of [[420, 0.2, 0], [420, 0, 0], [320, 0.2, 0], [420, 0.2, 1], [560, 0.2, 0], [320, 0.1, 1], [480, 0.25, 2]]) {
    const c = document.createElement('canvas'), e = larg / w, sy = (vh - h) / 2 + h * corte, sh = h * (1 - corte); c.width = larg + 40; c.height = Math.round(sh * e) + 40; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = bin === 2 ? '#000' : '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.translate(c.width / 2, c.height / 2); x.rotate(giro); x.translate(-c.width / 2, -c.height / 2); x.drawImage(video, (vw - w) / 2, sy, w, sh, 20, 20, larg, sh * e);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data, hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) hist[d[i] = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 | 0]++;
    let total = d.length / 4, soma = 0, sb = 0, wb = 0, max = 0, lim = 128; for (let i = 0; i < 256; i++) soma += i * hist[i];
    for (let i = 0; i < 256; i++) { wb += hist[i]; if (!wb || wb === total) continue; sb += i * hist[i]; const mb = sb / wb, mf = (soma - sb) / (total - wb), v = wb * (total - wb) * (mb - mf) ** 2; if (v > max) { max = v; lim = i; } }
    for (let i = 0; i < d.length; i += 4) { const g = bin === 0 ? Math.max(0, Math.min(255, (d[i] - lim) * 1.8 + 128)) : bin === 1 ? (d[i] > lim ? 255 : 0) : (d[i] > lim ? 0 : 255); d[i] = d[i + 1] = d[i + 2] = g; }
    x.putImageData(im, 0, 0);
    const k = candidata((await w2.recognize(c)).data.text); if (k && (votos[k.p] = (votos[k.p] || 0) + 1 / (1 + 2 * k.custo)) >= 3) return k.p;
  }
  return Object.entries(votos).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}
export const abreCamera = abrirCamera;

// ── Impressão ──
export const imp = { modo: () => local.get('p10_imp') || '', larg: () => Number(local.get('p10_larg') || 32) };
const sem = t => String(t).replace(/\u00a0/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, c => ({ 'º': 'o', 'ª': 'a', '·': '-', '−': '-', '→': '>' }[c] || ''));
const quebra = (t, n) => { const r = []; for (const p of String(t).split('\n')) { let l = ''; for (let w of p.split(' ')) { while (w.length > n) { if (l) { r.push(l); l = ''; } r.push(w.slice(0, n)); w = w.slice(n); } if ((l + ' ' + w).trim().length > n) { r.push(l); l = w; } else l = (l + ' ' + w).trim(); } r.push(l); } return r; };
export const par = (a, b, n = imp.larg()) => { a = sem(a); b = sem(b); return a.length + b.length + 1 > n ? `${a}\n${b.padStart(n)}` : a + ' '.repeat(n - a.length - b.length) + b; };
async function raster(src, larg) {
  const i = new Image(); i.src = src; await i.decode(); const w = Math.min(larg, 384) & ~7, h = Math.round(i.height * w / i.width), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(i, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h), o = [0x1d, 0x76, 0x30, 0, w / 8, 0, h & 255, h >> 8]; for (let k = 0; k < g.length; k++) g[k] = d[k * 4] * 0.3 + d[k * 4 + 1] * 0.59 + d[k * 4 + 2] * 0.11;
  for (let y = 0; y < h; y++) for (let bx = 0; bx < w; bx += 8) { let b = 0; for (let k = 0; k < 8; k++) { const p = y * w + bx + k, v = g[p] < 128 ? 0 : 255, er = (g[p] - v) / 8; if (!v) b |= 128 >> k; for (const q of [p + 1, p + 2, p + w - 1, p + w, p + w + 1]) if (q < g.length) g[q] += er; } o.push(b); }
  return o;
}
export async function escpos(doc, n = imp.larg()) {
  const o = [0x1b, 0x40], tx = t => { for (const c of sem(t)) o.push(c.charCodeAt(0)); o.push(10); };
  for (const l of doc) {
    o.push(0x1b, 0x61, l.c ? 1 : 0);
    if (l.qr) { const b = [...l.qr].map(c => c.charCodeAt(0)), k = b.length + 3; o.push(0x1d, 0x28, 0x6b, 4, 0, 0x31, 0x41, 0x32, 0, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x43, 6, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x45, 0x31, 0x1d, 0x28, 0x6b, k & 255, k >> 8, 0x31, 0x50, 0x30, ...b, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x51, 0x30, 10); continue; }
    if (l.img) { try { o.push(...await raster(l.img, l.w || 384), 10); } catch { /* segue sem a imagem */ } continue; }
    if (l.risco) { tx('-'.repeat(n)); continue; }
    o.push(0x1d, 0x21, l.g ? 0x11 : 0, 0x1b, 0x45, l.b || l.g ? 1 : 0);
    for (const t of quebra2(l.t ?? '', l.g ? Math.floor(n / 2) : n)) tx(t);
    o.push(0x1d, 0x21, 0, 0x1b, 0x45, 0);
  }
  o.push(10, 10, 10, 0x1d, 0x56, 1); return new Uint8Array(o);
}
const quebra2 = (t, n) => String(t).split('\n').flatMap(l => sem(l).length <= n ? [l] : quebra(l, n));
let ble = null;
const SERV = ['000018f0-0000-1000-8000-00805f9b34fb', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2'];
async function ligar(dev) {
  const g = await dev.gatt.connect();
  for (const s of await g.getPrimaryServices()) for (const c of await s.getCharacteristics()) if (c.properties.writeWithoutResponse || c.properties.write) { ble = { dev, c }; dev.ongattserverdisconnected = () => { ble = null; }; return; }
  throw new Error('Esta impressora não aceita conexão direta. Use a opção RawBT.');
}
export async function parear() {
  if (!navigator.bluetooth) throw new Error('Este navegador não conecta direto por Bluetooth. No Android, use o Chrome ou a opção RawBT.');
  let d; try { d = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERV }); } catch { throw new Error('Nenhuma impressora escolhida.'); }
  try { await ligar(d); } catch (e) { throw new Error(/RawBT/.test(e.message) ? e.message : 'Não consegui conectar. Se a impressora for Bluetooth comum, use a opção RawBT.'); }
  local.set('p10_imp', 'ble'); local.set('p10_impnome', d.name || 'Impressora'); return d.name || 'Impressora';
}
export function desconectar() { try { ble?.dev.gatt.disconnect(); } catch { /* já estava solta */ } ble = null; local.set('p10_imp', null); local.set('p10_impnome', null); }
export const statusImp = () => { const m = imp.modo(); return !m ? 'Impressora não configurada' : m === 'rawbt' ? 'Impressora pelo RawBT' : m === 'sistema' ? 'Impressora do aparelho' : ble ? `Conectada: ${local.get('p10_impnome')}` : `${local.get('p10_impnome')} desconectada`; };
function noSistema(doc) {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.append(f); const mm = imp.larg() > 32 ? 80 : 58;
  f.contentDocument.write(`<!DOCTYPE html><meta charset="utf-8"><title>Ticket</title><style>@page{size:${mm}mm auto;margin:0}body{margin:0;padding:2mm;width:${mm - 4}mm;font:${mm > 58 ? 12 : 10.5}px/1.35 monospace;color:#000}p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}.c{text-align:center}.g{font-size:1.9em;font-weight:700}.b{font-weight:700}hr{border:0;border-top:1px dashed #000}img,svg{max-width:100%;height:auto}</style>` + doc.map(l => l.risco ? '<hr>' : l.qr ? `<div class="c">${qrSvg(l.qr, 150)}</div>` : l.img ? `<div class="c"><img src="${B.esc(l.img)}" width="${(l.w || 384) / 2}"></div>` : `<p class="${l.c ? 'c' : ''} ${l.g ? 'g' : l.b ? 'b' : ''}">${B.esc(l.t ?? '') || '&nbsp;'}</p>`).join('')); f.contentDocument.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 250);
}
export async function imprimir(doc) {
  const m = imp.modo(); if (!m) throw new Error('Configure a impressora antes de imprimir.');
  if (m === 'sistema') return noSistema(doc);
  const b = await escpos(doc);
  if (m === 'rawbt') { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); location.href = `intent:base64,${btoa(s)}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;`; return; }
  if (!ble) { const d = (await navigator.bluetooth?.getDevices?.().catch(() => []))?.find(x => x.name === local.get('p10_impnome')); if (d) await ligar(d).catch(() => {}); if (!ble) throw new Error('A impressora está desconectada. Abra Impressora e pareie de novo.'); }
  try { for (let i = 0; i < b.length; i += 100) { const p = b.slice(i, i + 100); ble.c.properties.writeWithoutResponse ? await ble.c.writeValueWithoutResponse(p) : await ble.c.writeValue(p); await new Promise(r => setTimeout(r, 18)); } }
  catch { ble = null; throw new Error('A conexão com a impressora caiu. Pareie de novo.'); }
}
export async function logo() { const v = S.dados.config.logo_ver; if (!v) return ''; if (S.logo?.v !== v) S.logo = { v, d: (await api('logo')).logo }; return S.logo.d; }
async function topo() { const c = S.dados.config, o = ops(), l = await logo(); return [l && { img: l, c: 1, w: 200 }, { t: c.nome, c: 1, b: 1 }, o.imp_endereco && c.endereco && { t: c.endereco, c: 1 }, o.tel_ativo && c.telefone && { t: `${o.tel_zap ? 'WhatsApp' : 'Telefone'}: ${c.telefone}`, c: 1 }, o.cnpj_ativo && o.cnpj && { t: `CNPJ: ${o.cnpj}`, c: 1 }, { risco: 1 }]; }
const nomeModelo = m => [m.modelo, m.cor].filter(Boolean).join(' ');
const avariasTexto = a => [...(a?.itens || []).map(i => `${i.parte}: ${i.tipo}`), a?.texto].filter(Boolean).join('; ');
export async function docEntrada(m, regra) {
  const c = S.dados.config, o = ops(), f = o.imp_foto && m.fotos ? (await api('foto', { id: m.id })).find(x => x.tipo === 'carro') : null;
  return [...await topo(), o.boas_vindas && { t: o.boas_vindas, c: 1 }, o.imp_num_ticket && { t: `Nº ${B.num5(m.numero)}`, c: 1, g: 1 }, { t: B.placaBonita(m.placa), c: 1, g: 1 }, nomeModelo(m) && { t: nomeModelo(m), c: 1, g: o.fonte_modelo }, f && { img: f.dado, c: 1 },
    { t: par('Entrada', B.diaHora(m.entrada)) }, m.vaga && { t: par('Vaga', m.vaga) }, m.prisma && { t: par('Prisma', m.prisma) }, o.imp_cobranca && { t: `Cobrança: ${m.convenio ? `${m.convenio} (convênio)` : B.MODO[m.modalidade]}` }, regra && { t: regra }, avariasTexto(m.avarias) && { t: 'Avarias: ' + avariasTexto(m.avarias) }, !o.sem_qr && { qr: B.linkTicket(m), c: 1 }, c.msg_entrada && { risco: 1 }, c.msg_entrada && { t: c.msg_entrada, c: 1 }].filter(Boolean);
}
export async function docSaida(m, titulo = 'COMPROVANTE DE PAGAMENTO') {
  const c = S.dados.config, o = ops();
  return [...await topo(), { t: titulo, c: 1, b: 1 }, o.imp_num_comp && { t: `Nº ${B.num5(m.numero)}`, c: 1 }, { t: B.placaBonita(m.placa), c: 1, g: 1 }, nomeModelo(m) && { t: nomeModelo(m), c: 1 }, o.imp_nome && m.nome && { t: `Cliente: ${m.nome}` }, o.imp_doc && m.doc && { t: `CPF/CNPJ: ${m.doc}` }, { t: par('Entrada', B.diaHora(m.entrada)) }, { t: par(m.status === 'cancelado' ? 'Cancelado' : 'Saída', B.diaHora(m.saida)) }, { t: par('Permanência', B.duracao(m.entrada, m.saida)) },
    o.imp_cobranca && { t: `Cobrança: ${m.convenio ? `${m.convenio} (convênio)` : B.MODO[m.modalidade]}` }, { risco: 1 }, m.status !== 'cancelado' && { t: par('Estadia', m.modalidade === 'mensalista' ? 'Mensalista' : B.reais(m.estadia)) }, ...m.servicos.map(s => ({ t: par(s.nome, B.reais(s.preco)) })), ...m.produtos.map(s => ({ t: par(`${s.qtd} ${s.nome}`, B.reais(s.preco * s.qtd)) })), Number(m.desconto) && { t: par('Desconto', '-' + B.reais(m.desconto)) },
    { t: par(m.status === 'cancelado' ? 'Valor recebido' : 'TOTAL', B.reais(m.total)), b: 1 }, m.forma && { t: par('Pagamento', B.FORMA[m.forma]) }, m.pago === false && { t: 'PAGAMENTO PENDENTE', b: 1, c: 1 }, o.imp_avarias && avariasTexto(m.avarias) && { t: 'Avarias: ' + avariasTexto(m.avarias) }, c.msg_saida && { risco: 1 }, c.msg_saida && { t: c.msg_saida, c: 1 }].filter(Boolean);
}
export async function docVenda(v) { return [...await topo(), { t: 'COMPROVANTE DE VENDA', c: 1, b: 1 }, v.cliente && { t: `Cliente: ${v.cliente}` }, { t: B.diaHora(v.criado_em) }, { risco: 1 }, ...v.itens.map(i => ({ t: par(`${i.qtd} ${i.nome}`, B.reais(i.preco * i.qtd)) })), Number(v.desconto) && { t: par('Desconto', '-' + B.reais(v.desconto)) }, { t: par('TOTAL', B.reais(v.total)), b: 1 }, { t: par('Pagamento', B.FORMA[v.forma]) }].filter(Boolean); }
export async function docLinhas(titulo, linhas) { return [...await topo(), { t: titulo, c: 1, b: 1 }, { risco: 1 }, ...linhas.map(l => Array.isArray(l) ? { t: par(l[0], l[1]) } : { t: l })]; }
export { avariasTexto };
