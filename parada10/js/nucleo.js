// Estado, chamadas ao servidor, folha (janela) e avisos. Compartilhado por todas as telas.
import { rpc, esc } from './base.js';
export const S = { dados: null, tela: 'inicio', teste: false, comoOperador: false, busca: '', cache: {} };
const mem = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* navegador sem armazenamento */ } } };
let token = mem.get('p10_token');
export const sessao = { tem: () => !!token, define: t => { token = t; mem.set('p10_token', t); }, login: () => mem.get('p10_login') || '', lembra: l => mem.set('p10_login', l) };
export const admin = () => S.dados?.usuario.papel === 'admin' && !S.comoOperador;
export const ganchos = { desenhar() {}, sair() {}, equipe() {} };
export const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const adiado = { sim: () => mem.get('p10_instalar') === 'depois', adia: () => mem.set('p10_instalar', 'depois') };
let defasagem = 0;
export const agora = () => Date.now() + defasagem;
export async function api(acao, p = {}) {
  const r = await rpc('p10_api', { acao, token, p: S.teste ? { ...p, _teste: true } : p });
  if (r?.sessao === 'expirada') { ganchos.sair(); throw new Error('Sua sessão terminou. Entre de novo.'); }
  return r;
}
let rodada = 0;
export async function atualizar() {
  const n = ++rodada, d = await api('estado');
  if (n !== rodada) return;
  defasagem = new Date(d.agora) - Date.now();
  const antes = new Map((S.dados?.patio || []).map(m => [m.id, m.chamado_em]));
  const novos = S.dados ? d.patio.filter(m => m.chamado_em && antes.has(m.id) && antes.get(m.id) !== m.chamado_em) : [];
  const chegou = S.dados && d.pendentes > (S.dados.pendentes || 0);
  S.dados = d; ganchos.desenhar();
  if (chegou) { aviso('Novo funcionário esperando a sua liberação.'); ganchos.equipe(); }
  if (novos.length) { aviso(`Cliente a caminho: ${novos.map(m => m.placa).join(', ')}`); navigator.vibrate?.([200, 100, 200]); }
}
const el = id => document.getElementById(id);
let relogio;
export function aviso(t, erro) { const a = el('aviso'); a.textContent = t; a.className = 'on' + (erro ? ' erro' : ''); if (a.showPopover) { a.popover = 'manual'; if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); } clearTimeout(relogio); relogio = setTimeout(() => { a.className = ''; if (a.showPopover && a.matches(':popover-open')) a.hidePopover(); }, erro ? 5500 : 3500); }
export function folha(titulo, html) {
  const d = el('folha'); d.classList.remove('presa'); delete d.dataset.fim;
  d.innerHTML = `<div class="folha-topo"><h2>${esc(titulo)}</h2><button class="fechar" data-a="fechar" aria-label="Fechar">✕</button></div><div class="folha-corpo">${html}</div>`;
  if (!d.open) d.showModal(); d.scrollTop = 0; return d;
}
export const fecharFolha = () => { const d = el('folha'); if (d.open) d.close(); };
export const campo = (rot, nome, val = '', extra = '', dica = '') => `<label class="campo"><span>${rot}</span><input name="${nome}" value="${esc(val)}" ${extra}${extra.includes('type="password"') ? ' autocapitalize="none" autocorrect="off" spellcheck="false"' : ''}>${dica ? `<small>${dica}</small>` : ''}</label>`;
export const dinheiro = (rot, nome, val = '', extra = '', dica = '') => campo(rot, nome, val, `inputmode="decimal" placeholder="0,00" autocomplete="off" ${extra}`, dica);
export const escolha = (rot, nome, ops, sel) => `<fieldset class="escolha"><legend>${rot}</legend><div>${ops.map(([v, t]) => `<label><input type="radio" name="${nome}" value="${v}" ${v === sel ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
export const ops = () => S.dados?.config.ops || {};
export const pode = k => admin() || !!ops()[k];
export const local = mem;
export const regraDe = cat => { const c = S.dados.config, t = S.dados.tarifas.find(x => x.categoria === cat) || {}; return { ...t, modelo: c.modelo, n: c.n_horas, tol: c.tolerancia, sem_tol: ops().sem_tolerancia, faixas: (c.faixas || []).filter(f => f[cat] != null).map(f => ({ ate: Number(f.ate), valor: f[cat] })).sort((a, b) => a.ate - b.ate) }; };
export const marcar = (rot, nome, on, dica = '') => `<label class="chave"><span><strong>${rot}</strong>${dica ? `<small>${dica}</small>` : ''}</span><input type="checkbox" role="switch" name="${nome}" ${on ? 'checked' : ''}></label>`;
export const selecao = (rot, nome, itens, sel = '') => `<label class="campo"><span>${rot}</span><select name="${nome}">${itens.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
export const vazio = (t, s = '') => `<div class="vazio"><strong>${t}</strong><p>${s}</p></div>`;
