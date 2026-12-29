// Utilidades comuns: conexão, formatação, placa, mensagens de WhatsApp.
import { URL_API, CHAVE } from '../config.js';

export async function rpc(funcao, corpo, prova) {
  let r;
  try {
    r = await fetch(`${URL_API}/rest/v1/rpc/${funcao}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: CHAVE, ...(prova ? { authorization: `Bearer ${prova}` } : {}) }, body: JSON.stringify(corpo) });
  } catch { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.code && j.code !== 'P0001' ? 'Não foi possível concluir. Confira os dados e tente de novo.' : j?.message || 'Não foi possível concluir. Tente de novo.');
  return j;
}
// Recuperação de senha: o Supabase manda o e-mail, e o link volta para cá com a prova de que a pessoa abriu a caixa dela.
export async function pedirEmail(email) {
  let r; try { r = await fetch(`${URL_API}/auth/v1/recover?redirect_to=${encodeURIComponent(new URL('./', location.href.split('#')[0]).href.split('?')[0])}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: CHAVE }, body: JSON.stringify({ email }) }); } catch { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
  if (r.status === 429) throw new Error('Já enviamos e-mails há pouco. Aguarde uns minutos e confira a caixa de entrada.');
  if (!r.ok) throw new Error('Não consegui enviar o e-mail agora. Tente de novo em alguns minutos.');
}
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reais = v => v == null ? 'A definir' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const numero = t => { t = String(t ?? '').trim().replace(/[R$\s]/g, ''); return t === '' ? null : (t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); };
export const campoValor = v => v == null ? '' : Number(v).toFixed(2).replace('.', ',');
const tz = { timeZone: 'America/Maceio' };
export const hora = d => new Date(d).toLocaleTimeString('pt-BR', { ...tz, hour: '2-digit', minute: '2-digit' });
export const dia = d => new Date(d).toLocaleDateString('pt-BR', { ...tz, day: '2-digit', month: '2-digit' });
export const diaHora = d => `${dia(d)} às ${hora(d)}`;
export const dataCurta = d => new Date(d).toLocaleDateString('pt-BR', { ...tz, day: '2-digit', month: '2-digit', year: '2-digit' });
export const horaCheia = d => new Date(d).toLocaleTimeString('pt-BR', { ...tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const tempoCheio = (a, b) => { const s = Math.max(0, Math.floor((new Date(b) - new Date(a)) / 1000)), z = n => String(n).padStart(2, '0'); return `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; };
export const placaZap = p => p.length === 7 ? `${p.slice(0, 3)} ${p.slice(3)}` : p;
export const diaIso = d => { const [a, m, x] = d.split('-'); return `${x}/${m}/${a}`; };
export const mesIso = d => new Date(d + 'T12:00:00Z').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const duracao = (de, ate) => {
  const m = Math.max(0, Math.floor((new Date(ate) - new Date(de)) / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h${String(m % 60).padStart(2, '0')}` : `${m} min`;
};
export const limpaPlaca = t => t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
export const placaBonita = p => /^[A-Z]{3}\d{4}$/.test(p) ? p.slice(0, 3) + '-' + p.slice(3) : p;
export const placaPadrao = p => /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(p);
export const placaHtml = (p, g = '') => `<span class="placa ${g}"><i>BRASIL</i><b>${esc(placaBonita(p))}</b></span>`;
export const CAT = { carro: 'Pequeno', grande: 'Grande', moto: 'Moto' };
export const MODO = { hora: 'Rotativo', fixo: 'Valor fixo', diaria: 'Diária', pernoite: 'Pernoite', mensalista: 'Mensalista' };
export const FORMA = { dinheiro: 'Dinheiro', debito: 'Débito', credito: 'Crédito', pix: 'Pix' };
export const CORES = { branco: '#fff', prata: '#c3c8cc', cinza: '#7d858c', preto: '#111', vermelho: '#c62222', vinho: '#6d1528', azul: '#1f4fa8', verde: '#1f7a43', amarelo: '#f2c81b', laranja: '#e8792a', marrom: '#6b4426', bege: '#d9c7a0' };
export const cor = c => c ? `<i class="cor" style="background:${CORES[c] || '#ccc'}" title="${esc(c)}"></i>` : '';
export const somaItens = m => m.servicos.reduce((s, x) => s + Number(x.preco), 0) + m.produtos.reduce((s, x) => s + Number(x.preco) * x.qtd, 0);
export const num5 = n => String(n).padStart(5, '0');
export const fone = f => { const d = String(f || '').replace(/^55/, ''); return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : d; };
export const icone = { carro: 'M5 16H2v-4l4-1 3-4h6l4 4 3 1v4h-3M9 16h6M7 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4M6 11h13', grande: 'M5 16H2V6h13v10H9M15 9h4l3 4v3h-2M7 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4M18 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4', moto: 'M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 16l4-5h5l3 5M13 8h3l2 5' };
export const svg = (d, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const MODELOS = {
  m1: ['Até n horas + por hora', 'Um valor até n horas. Depois, cobra cada hora a mais.', ['hora1', 'hora_extra']],
  m2: ['Até n horas + próxima hora + hora adicional', 'Um valor até n horas, outro para a hora seguinte e outro para as demais.', ['hora1', 'proxima', 'hora_extra']],
  m3: ['Até n horas + próxima hora + hora adicional + diária inteligente', 'Igual à anterior. Quando a soma passa da diária, cobra só a diária.', ['hora1', 'proxima', 'hora_extra', 'diaria']],
  m4: ['Até n horas + a cada 30 minutos + diária inteligente', 'Um valor até n horas e depois a cada meia hora, até o limite da diária.', ['hora1', 'frac', 'diaria']],
  m5: ['Até n horas + 30 min + 30 min + a cada 30 min', 'Valores próprios para a primeira e a segunda meia hora extra, e outro para as demais.', ['hora1', 'frac1', 'frac2', 'frac', 'diaria']],
  m6: ['Por meia diária', 'Cobra a cada 12 horas iniciadas.', ['meia']],
  m7: ['Por meia diária + por hora + meia diária inteligente', 'Meia diária nas primeiras 12 horas. Depois, por hora, até completar outra meia.', ['meia', 'hora_extra']],
  m8: ['Por diária', 'Cobra a cada 24 horas iniciadas.', ['diaria']],
  m9: ['Por diária + por hora + diária inteligente', 'Diária nas primeiras 24 horas. Depois, por hora, até completar outra diária.', ['diaria', 'hora_extra']],
  m10: ['Por entrada', 'Um valor único, sem importar o tempo.', ['fixo']],
  m11: ['Por entrada + permanência em dias', 'Um valor na entrada e outro a cada novo dia.', ['fixo', 'dia_extra']],
  m12: ['Por entrada + permanência em dias + hora adicional', 'Depois do primeiro dia, soma cada dia completo e as horas que sobrarem.', ['fixo', 'dia_extra', 'hora_extra']],
  gratis: ['Controle de acesso gratuito', 'Registra entrada e saída sem cobrar.', []],
  faixas: ['Tabela de preços customizada', 'Você define o valor de cada faixa de tempo.', ['hora_extra', 'diaria']]
};
export const CAMPO = { hora1: 'Até n horas', proxima: 'Próxima hora', hora_extra: 'Hora adicional', diaria: 'Diária', meia: 'Meia diária', fixo: 'Por entrada', dia_extra: 'Cada novo dia', frac1: '1ª meia hora', frac2: '2ª meia hora', frac: 'Cada 30 min' };
export function regraPreco(modo, g = {}) {
  if (modo === 'mensalista') return 'Mensalista: estadia incluída no plano.';
  if (modo !== 'hora') return g[modo] == null ? '' : `${MODO[modo]}: ${reais(g[modo])}.`;
  const m = g.modelo || 'm3', n = g.n || 1, v = k => reais(g[k]), h = `até ${n} hora${n > 1 ? 's' : ''} ${v('hora1')}`, tol = g.tol && !g.sem_tol ? ` Tolerância de ${g.tol} min.` : '', teto = g.diaria != null ? `, no máximo ${v('diaria')} por dia` : '';
  if (m === 'gratis') return 'Acesso gratuito.';
  if (m === 'faixas') return (g.faixas || []).map(f => `até ${f.ate < 60 ? f.ate + ' min' : f.ate % 60 ? `${Math.floor(f.ate / 60)}h${String(f.ate % 60).padStart(2, '0')}` : `${f.ate / 60}h`} ${reais(f.valor)}`).join('; ') + teto + '.' + tol;
  if (MODELOS[m][2].some(k => g[k] == null && !['proxima', 'hora_extra', 'diaria', 'frac1', 'frac2'].includes(k))) return '';
  const hx = g.hora_extra ?? g.hora1, px = g.proxima ?? hx, t = { m1: () => `${h}; hora adicional ${reais(hx)}`, m2: () => `${h}; próxima hora ${reais(px)}; hora adicional ${reais(hx)}`, m3: () => `${h}; próxima hora ${reais(px)}; hora adicional ${reais(hx)}${teto}`, m4: () => `${h}; depois ${v('frac')} a cada 30 min${teto}`, m5: () => `${h}; depois ${reais(g.frac1 ?? g.frac)}, ${reais(g.frac2 ?? g.frac)} e ${v('frac')} a cada 30 min${teto}`, m6: () => `${v('meia')} a cada 12 horas`, m7: () => `${v('meia')} até 12 horas; depois ${reais(hx)} por hora`, m8: () => `${v('diaria')} por diária`, m9: () => `${v('diaria')} por diária; depois ${reais(hx)} por hora`, m10: () => `${v('fixo')} por entrada`, m11: () => `${v('fixo')} por entrada, mais ${v('dia_extra')} por novo dia`, m12: () => `${v('fixo')} por entrada, mais ${v('dia_extra')} por dia e ${reais(hx)} por hora` }[m]();
  return t[0].toUpperCase() + t.slice(1) + '.' + tol;
}
export const linkTicket = m => new URL('ticket.html#' + m.codigo, location.href.split('#')[0]).href;
// No Android, escolhe entre WhatsApp e WhatsApp Business; nos demais, abre o que estiver instalado.
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const celular = () => ios() || /android/i.test(navigator.userAgent);
export function abrirZap(fone, texto, business, sozinho) {
  if (sozinho && ios()) { location.href = `whatsapp://send?phone=${fone}&text=${encodeURIComponent(texto)}`; return; }
  // No Android, sem pacote fixo, o próprio celular escolhe entre WhatsApp e WhatsApp Business.
  const web = `https://wa.me/${fone}?text=${encodeURIComponent(texto)}`;
  if (/android/i.test(navigator.userAgent) && fone) { location.href = `intent://send?phone=${fone}&text=${encodeURIComponent(texto)}#Intent;scheme=whatsapp;${business ? 'package=com.whatsapp.w4b;' : ''}S.browser_fallback_url=${encodeURIComponent(web)};end`; return; }
  window.open(web, '_blank', 'noopener');
}
export const linkConvite = c => new URL('./#convite=' + c, location.href.split('#')[0]).href;
export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch {
    const a = document.createElement('textarea'); a.value = texto; (document.querySelector('dialog[open]') || document.body).append(a); a.select();
    const ok = document.execCommand('copy'); a.remove(); return ok;
  }
}
