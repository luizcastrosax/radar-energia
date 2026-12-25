// Utilidades comuns: conexão, formatação, placa, mensagens de WhatsApp.
import { URL_API, CHAVE } from '../config.js';

export async function rpc(funcao, corpo) {
  let r;
  try {
    r = await fetch(`${URL_API}/rest/v1/rpc/${funcao}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: CHAVE }, body: JSON.stringify(corpo) });
  } catch { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.code && j.code !== 'P0001' ? 'Não foi possível concluir. Confira os dados e tente de novo.' : j?.message || 'Não foi possível concluir. Tente de novo.');
  return j;
}
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const reais = v => v == null ? 'A definir' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const numero = t => { t = String(t ?? '').trim().replace(/[R$\s]/g, ''); return t === '' ? null : (t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); };
export const campoValor = v => v == null ? '' : Number(v).toFixed(2).replace('.', ',');
const tz = { timeZone: 'America/Maceio' };
export const hora = d => new Date(d).toLocaleTimeString('pt-BR', { ...tz, hour: '2-digit', minute: '2-digit' });
export const dia = d => new Date(d).toLocaleDateString('pt-BR', { ...tz, day: '2-digit', month: '2-digit' });
export const diaHora = d => `${dia(d)} às ${hora(d)}`;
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
export const CAT = { carro: 'Carro', moto: 'Moto', grande: 'Utilitário' };
export const MODO = { hora: 'Por hora', fixo: 'Valor fixo', diaria: 'Diária', pernoite: 'Pernoite', mensalista: 'Mensalista' };
export const FORMA = { dinheiro: 'Dinheiro', pix: 'Pix', debito: 'Débito', credito: 'Crédito' };
export const somaServicos = m => m.servicos.reduce((s, x) => s + Number(x.preco), 0);

export function regraPreco(modo, t = {}, tol = 0) {
  if (modo === 'mensalista') return 'Mensalista: estadia incluída no plano.';
  if (modo === 'hora') {
    if (t.hora1 == null) return '';
    return `1ª hora ${reais(t.hora1)}, demais ${reais(t.hora_extra ?? t.hora1)} cada${t.diaria != null ? `, até ${reais(t.diaria)} por 24 horas` : ''}.${tol ? ` Tolerância de ${tol} min.` : ''}`;
  }
  return t[modo] == null ? '' : `${MODO[modo]}: ${reais(t[modo])}${modo === 'fixo' ? '' : ' a cada 24 horas'}.`;
}
export const linkTicket = m => new URL('ticket.html#' + m.codigo, location.href.split('#')[0]).href;
export function abrirZap(fone, texto) {
  const w = window.open(`https://wa.me/${fone}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  return w;
}
export const linkConvite = c => new URL('./#convite=' + c, location.href.split('#')[0]).href;
export async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch {
    const a = document.createElement('textarea'); a.value = texto; (document.querySelector('dialog[open]') || document.body).append(a); a.select();
    const ok = document.execCommand('copy'); a.remove(); return ok;
  }
}
