// Utilidades, conexão e componentes de tela usados por todos os módulos.
const C = window.TK_CONFIG;
export const sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey, { auth: { storageKey: 'tk-sessao', persistSession: true, autoRefreshToken: true } });
export const eu = { perfil: null };
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const app = $('#app');
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const mmss = s => { s = Math.max(0, Math.floor(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const lerTempo = v => { const m = /^\s*(\d{1,3})(?::(\d{1,2}))?\s*$/.exec(v || ''); return m && +(m[2] || 0) < 60 ? +m[1] * 60 + +(m[2] || 0) : null; };
export const dataBR = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
export const iniciais = n => String(n || '?').trim().split(/\s+/).filter((_, i, a) => !i || i === a.length - 1).map(p => p[0]).join('').toUpperCase();
export const linkAtleta = t => location.href.split(/[?#]/)[0] + '?atleta=' + t;
export const linkConvite = t => location.href.split(/[?#]/)[0] + '?convite=' + t;

// Toda consulta passa por aqui: erro vira exceção com mensagem legível.
export async function q(p) {
  const { data, error } = await p;
  if (error) {
    console.error(error);
    const m = error.message || '';
    throw new Error(/fetch|network/i.test(m) ? 'Sem conexão. Verifique a internet e tente de novo.' : /row-level|permission/i.test(m) ? 'Sua conta não tem permissão para isso.' : error.code === 'P0001' ? m : 'Não foi possível concluir. ' + m);
  }
  return data;
}

const T = {
  casa: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>', alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  gente: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M16 4.5a4 4 0 0 1 0 7M18 14.5c2.500 1 4 3.500 4 6.500"/>', video: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',
  engr: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', volta: '<path d="M15 5 8 12l7 7"/>', mais: '<path d="M12 5v14M5 12h14"/>', lapis: '<path d="m4 20 1-4L16 5l3 3L8 19z"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', agenda: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>', fecha: '<path d="m6 6 12 12M18 6 6 18"/>'
};
export const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${T[n]}</svg>`;
export const foto = l => l?.foto ? `<img class="foto" src="${esc(l.foto)}" alt="">` : `<span class="foto" aria-hidden="true">${esc(iniciais(l?.nome))}</span>`;
export const topo = (titulo, volta, extra = '') => `<header class="topo">${volta ? `<a class="ic" href="${volta}" aria-label="Voltar">${ic('volta')}</a>` : ''}<h1>${esc(titulo)}</h1>${extra}</header>`;
export const vazio = (t, d, acao = '') => `<div class="vazio"><b>${t}</b>${d}${acao ? `<br>${acao}` : ''}</div>`;
export const campo = (rot, nome, val = '', o = {}) => `<label class="campo"><span>${rot}</span>${o.area ? `<textarea name="${nome}" maxlength="4000" placeholder="${esc(o.ph || '')}">${esc(val)}</textarea>` : o.ops ? `<select name="${nome}">${opcoes(o.ops, val)}</select>` : `<input name="${nome}" type="${o.tipo || 'text'}" value="${esc(val)}" maxlength="${o.max || 160}" placeholder="${esc(o.ph || '')}" ${o.req ? 'required' : ''} ${o.attr || ''}>`}${o.dica ? `<small>${o.dica}</small>` : ''}</label>`;
export const opcoes = (ops, val) => ops.map(o => { const [v, r] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(r)}</option>`; }).join('');
export const SITUA = { recebida: ['Nova', 'novo'], em_analise: ['Em análise', 'and'], concluida: ['Analisada', 'ok'] };
export const selo = s => `<span class="selo ${SITUA[s][1]}">${SITUA[s][0]}</span>`;

let tAviso;
export function aviso(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 3200); }

let focoAntes = null;
export function folha(html) {
  const f = $('#folha'); if (f.hidden) focoAntes = document.activeElement;
  f.innerHTML = `<div role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; f.hidden = false; document.body.style.overflow = 'hidden';
  f.firstChild.focus({ preventScroll: true });
  f.onclick = e => { if (e.target === f || e.target.closest('[data-fecha]')) fechar(); };
  return f.firstChild;
}
export function fechar() { const f = $('#folha'); f.hidden = true; f.innerHTML = ''; document.body.style.overflow = ''; focoAntes?.focus?.({ preventScroll: true }); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#folha').hidden) fechar(); });
export const tituloFolha = t => `<div class="linha"><h2 class="cresce">${esc(t)}</h2><button class="ic" data-fecha aria-label="Fechar">${ic('fecha')}</button></div>`;

// Formulário em folha: trava o botão enquanto salva e mostra o erro no lugar.
export function formulario(titulo, corpo, botao, salvar) {
  const d = folha(`${tituloFolha(titulo)}<form novalidate>${corpo}<p class="erro" role="alert" hidden></p><button class="bt pri cheio" style="margin-top:18px">${botao}</button></form>`);
  const f = $('form', d);
  ligarForm(f, salvar);
  return f;
}
export function ligarForm(f, salvar) {
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('button:not([type=button])', f), er = $('.erro', f); er.hidden = true;
    const falta = $$('[required]', f).find(i => !i.value.trim());
    if (falta) { er.textContent = 'Preencha: ' + $('span', falta.closest('label')).textContent + '.'; er.hidden = false; falta.focus(); return; }
    b.disabled = true;
    try { await salvar(Object.fromEntries(new FormData(f)), f); } catch (x) { er.textContent = x.message; er.hidden = false; } finally { b.disabled = false; }
  };
}
export function confirmar(titulo, texto, botao) {
  return new Promise(ok => {
    const d = folha(`<h2>${esc(titulo)}</h2><p class="fraco" style="margin:8px 0 18px">${esc(texto)}</p><div class="linha"><button class="bt cresce" data-n>Cancelar</button><button class="bt pri cresce" data-s>${esc(botao)}</button></div>`);
    let r = false; $('[data-s]', d).onclick = () => { r = true; fechar(); ok(true); }; $('[data-n]', d).onclick = () => { fechar(); };
    const o = new MutationObserver(() => { if ($('#folha').hidden) { o.disconnect(); if (!r) ok(false); } }); o.observe($('#folha'), { attributes: true });
  });
}
export async function compartilhar(titulo, texto, url) {
  try { if (navigator.share) { await navigator.share({ title: titulo, text: texto, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${texto} ${url}`); aviso('Link copiado'); }
  catch { folha(`${tituloFolha(titulo)}${campo('Copie o link', 'l', url, { max: 400, attr: 'readonly' })}`); }
}
export const zap = (texto) => 'https://wa.me/?text=' + encodeURIComponent(texto);
// Foto: recorta no centro e reduz para 320px antes de guardar.
export async function reduzirFoto(arq) {
  const u = URL.createObjectURL(arq);
  try {
    const im = new Image(); im.src = u; await im.decode();
    const l = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 320;
    c.getContext('2d').drawImage(im, (im.naturalWidth - l) / 2, (im.naturalHeight - l) / 3, l, l, 0, 0, 320, 320);
    return c.toDataURL('image/jpeg', .8);
  } catch { throw new Error('Não consegui abrir essa foto. Tente uma imagem JPG ou PNG.'); } finally { URL.revokeObjectURL(u); }
}
