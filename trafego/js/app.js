import { MODELOS, REDES } from './modelos.js';
import { montarPlano, custoAlvo, semaforo, alertas } from './motor.js';
import { telasCriativos } from './criativos.js';
import { telasGestao } from './gestao.js';
import { mensagem, MOTIVOS } from './conhecimento.js';
import { telaAnuncios } from './anuncios.js';
import { proximoToque, paraHoje } from './calculos.js';
const C = window.RADAR_CONFIG, sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey); // mesma conta do Radar Energia
const $ = (s, e = document) => e.querySelector(s), app = $('#app'), folha = $('#folha');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rs = (n) => n == null ? '–' : Number(n).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = (v) => { const t = String(v ?? '').replace(/[R$\s]/g, ''); if (!t) return null; const n = Number(t.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t); return Number.isFinite(n) ? n : null; };
const so = (v) => String(v ?? '').replace(/\D/g, ''), hoje = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Maceio' });
const fone = (v) => { const d = so(v).replace(/^55(?=\d{10,11}$)/, ''); return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : v || ''; };
const zapNum = (v) => { const d = so(v); return d.length <= 11 ? '55' + d : d; };
const quando = (d) => new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Maceio', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
let tAviso; const avisar = (t) => { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 2800); };
const ck = (r) => { if (r.error) throw new Error(/fetch|network/i.test(r.error.message) ? 'Sem internet. Tente de novo.' : 'Não consegui salvar ou abrir. Tente de novo.'); return r.data; };
const copiar = async (t) => { try { await navigator.clipboard.writeText(t); avisar('Copiado'); } catch { prompt('Copie o texto:', t); } };
let semeou = false, D = null, filtro = 'todos', etapaF = 'todas', rascunho = null;
const ETAPAS = { novo: 'Novo', chamado: 'Já chamei', conversando: 'Conversando', proposta: 'Proposta enviada', fechado: 'Fechado', perdido: 'Perdido' };
const CANAL = { formulario: 'Preencheu o formulário', whatsapp: 'Chamou no WhatsApp', outro: 'Outro caminho' };
async function carregar() {
  const abs = await sb.rpc('gt_absorver'); // traz os cadastros novos das páginas
  const lista = (t, o, a = true) => sb.from(t).select('*').order(o, { ascending: a });
  const [n, c, m, p, k, g, v, ve, mt, dg, ta, co, te, pa, hz, aj] = await Promise.all([sb.from('gt_negocios').select('*').order('ordem').order('id'), sb.from('gt_campanhas').select('*').order('id'), sb.from('gt_metricas').select('*'), sb.from('gt_planos').select('*').neq('status', 'arquivado').order('id', { ascending: false }), sb.from('gt_contatos').select('*').order('chegou_em', { ascending: false }), sb.from('gt_config').select('*').eq('id', 1).maybeSingle(), lista('gt_criativos', 'id', false), lista('gt_vendas', 'dia', false), lista('gt_metas', 'mes', false), lista('gt_diagnosticos', 'id', false), lista('gt_tarefas', 'id'), lista('gt_conteudos', 'dia'), lista('gt_testes', 'id', false), lista('gt_palavras', 'id'), sb.rpc('gt_horizontal'), lista('gt_ajustes', 'id', false)]);
  D = { neg: ck(n), camp: ck(c), met: ck(m), plano: ck(p), cont: ck(k), cfg: ck(g) || { dolar: 5.66 }, cria: ck(v), vendas: ck(ve), metas: ck(mt), diag: ck(dg), tar: ck(ta), conte: ck(co), tes: ck(te), pal: ck(pa), ajustes: ck(aj), hz: hz.error ? null : hz.data, falhou: !!abs.error };
  if (!D.pal.length && !semeou) { semeou = true; try { // primeira abertura: guarda a pesquisa de palavras feita no Google
    const l = await (await fetch('dados/palavras.json')).json(), L = l.flatMap(({ modelo, ...x }) => D.neg.filter(q => q.modelo === modelo).slice(0, 1).map(q => ({ ...x, negocio_id: q.id, em: '2026-12-26' })));
    D.pal = ck(await sb.from('gt_palavras').upsert(L, { onConflict: 'negocio_id,termo' }).select()); } catch {} }
}
const neg = (id) => D.neg.find(x => x.id === id), camp = (id) => D.camp.find(x => x.id === id);
const analise = (c) => semaforo(c, D.met.filter(m => m.campanha_id === c.id), neg(c.negocio_id), hoje());
const ICO = { painel: 'M4 20V10M10 20V4M16 20v-7M22 20H2', contatos: 'M17 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M22 20v-2a4 4 0 0 0-3-3.8M16 3.2a3.5 3.5 0 0 1 0 6.6', criativos: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01', planos: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7', mais: 'M4 6h16M4 12h16M4 18h16' };
const ABAS = [['painel', 'Início'], ['contatos', 'Contatos'], ['planos', 'Planos'], ['criativos', 'Criativos'], ['mais', 'Mais']];
function barra(a) {
  const q = paraHoje(D.cont, hoje()).length;
  $('#barra').hidden = false; $('#sair').hidden = false; $('#topo').hidden = false;
  $('#barra').innerHTML = ABAS.map(([k, n]) => `<a href="#${k}" ${k === a ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>${n}${k === 'contatos' && q ? `<em aria-label="${q} para chamar">${q}</em>` : ''}</a>`).join('');
}
const rede = (r) => `<i class="pt c-${r}"></i>${REDES[r]?.nome || 'Link próprio'}`;

function painel() {
  const an = D.camp.map(c => ({ c, a: analise(c) })), t = an.reduce((s, { a }) => ({ g: s.g + a.g, c: s.c + a.c }), { g: 0, c: 0 });
  const ordem = { vermelho: 0, verde: 1, amarelo: 2, cinza: 3 };
  an.sort((x, y) => ordem[x.a.cor] - ordem[y.a.cor] || y.a.c - x.a.c || (x.a.custo ?? 1e9) - (y.a.custo ?? 1e9));
  const semMeta = [...new Set(an.filter(x => x.c.status === 'ativa' && !x.a.alvo).map(x => x.c.negocio_id))].map(neg).filter(Boolean);
  const at = D.cfg.atualizado_em;
  app.innerHTML = `${G.blocoHoje()}<h2>Suas campanhas</h2><p class="mudo">${at ? 'Números das redes atualizados em ' + quando(at) + '.' : 'Ainda sem números.'}</p>
  <div class="nums"><div><b>${rs(t.g)}</b><span>gastos</span></div><div><b>${t.c}</b><span>contatos</span></div><div><b>${rs(t.c ? t.g / t.c : null)}</b><span>por contato</span></div></div>
  ${semMeta.length ? `<div class="aviso">Falta o lucro de <b>${semMeta.map(n => esc(n.nome)).join(', ')}</b>. Sem ele, não dá para saber até quanto vale pagar por contato. <a href="#negocios">Preencher</a></div>` : ''}
  <h2>Campanha por campanha</h2>${an.map(({ c, a }) => `<section class="cx"><div class="lado"><div><h3>${esc(c.nome)}</h3><span class="mudo">${rede(c.rede)}, ${rs(c.verba_dia)} por dia</span></div><span class="sinal ${a.cor}">${a.titulo}</span></div>
    <div class="mini"><span><b>${rs(a.g)}</b> gastos</span><span><b>${a.i.toLocaleString('pt-BR')}</b> exibições</span><span><b>${a.k}</b> cliques</span><span><b>${a.c}</b> contatos</span>${a.custo != null ? `<span><b>${rs(a.custo)}</b> por contato${a.alvo ? ` (ideal até ${rs(a.alvo.alvo)})` : ''}</span>` : ''}</div>
    <p class="mudo" style="margin:0">${a.texto}</p><div class="acoes"><button class="sec" data-ver="${c.id}">Ver contatos</button><a class="bt sec" href="#anuncios">Ajustar</a></div></section>`).join('') || '<p class="vazio">Nenhuma campanha ainda. Monte o primeiro plano.</p>'}
  <h2>As quatro redes</h2><div class="cx">${redesHtml()}</div>`;
  app.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { filtro = b.dataset.ver; etapaF = 'todas'; location.hash = 'contatos'; });
}
const temYT = () => D.cria.some(c => c.youtube);
const estadoRede = (r) => D.cfg.redes?.[r] || ({ google: { cor: 'verde', situacao: 'Conectado' }, meta: { cor: 'verde', situacao: 'Conectado' }, youtube: temYT() ? { cor: 'verde', situacao: 'Vídeo pronto' } : { cor: 'amarelo', situacao: 'Falta vídeo' }, tiktok: { cor: 'vermelho', situacao: 'Falta conectar' } })[r];
const redesHtml = () => Object.keys(REDES).map(r => { const x = estadoRede(r), n = D.camp.filter(c => c.rede === r && c.status === 'ativa').length; return `<div style="padding:9px 0"><div class="lado"><h3>${rede(r)}</h3><span class="sinal ${x.cor}">${esc(x.situacao)}</span></div>${n ? `<p class="mudo" style="margin:3px 0 0">${n} ${n === 1 ? 'campanha ativa' : 'campanhas ativas'}.</p>` : ''}</div>`; }).join('') + '<div class="acoes"><a class="bt sec" href="#redes">Ver o que falta em cada rede</a></div>';
const PASSOS = {
  google: ['Já dá para publicar: é só aprovar o plano e pedir no Claude.', 'Confira o saldo no app do Google Ads antes de publicar.'],
  meta: ['Já dá para publicar com as páginas da iGreen e da Horizontal.', 'Imóveis, Parada 10 e Taekwondo precisam de uma página do Facebook própria, com o WhatsApp do negócio ligado a ela.', 'Depois de criar a página, reconecte o Meta Ads no Claude e marque a página nova.'],
  youtube: ['Usa a mesma conta do Google Ads. Não precisa conectar nada.', 'Em Criativos, crie o vídeo e toque em Enviar para mandar ao app do YouTube.', 'Publique como Não listado, se não quiser que apareça no seu canal.', 'Copie o link do vídeo e cole no criativo. Pronto: já dá para anunciar.'],
  tiktok: ['Crie a conta de anúncios em ads.tiktok.com com o seu login do TikTok. Escolha Brasil, Real e o seu CPF.', 'Coloque saldo ou cartão na área de faturamento.', 'Peça ao Claude: “conecta o TikTok”. Ele manda o link, e você toca em autorizar.', 'Reserve pelo menos US$ 20 por dia para cada grupo de anúncios.']
};
function redes() {
  app.innerHTML = `<h1>Como publicar em cada rede</h1><p class="mudo">O app prepara o plano e o criativo. O Claude publica depois do seu ok.</p>${Object.keys(REDES).map(r => { const x = estadoRede(r); return `<section class="cx"><div class="lado"><h3>${rede(r)}</h3><span class="sinal ${x.cor}">${esc(x.situacao)}</span></div><ol class="lista" style="margin-top:10px">${PASSOS[r].map(p => `<li>${esc(p)}</li>`).join('')}</ol>${r === 'youtube' ? '<a class="bt sec" href="#criar">Criar vídeo</a>' : ''}${r === 'tiktok' ? '<a class="bt sec" href="https://ads.tiktok.com/" target="_blank" rel="noopener">Abrir o TikTok Ads</a>' : ''}</section>`; }).join('')}`;
}

const linkZap = (x) => `https://wa.me/${zapNum(x.whatsapp)}?text=${encodeURIComponent(mensagem(x, neg(x.negocio_id)))}`;
const ROT = { tipo: 'Tipo', cnpj: 'CNPJ', distribuidora: 'Distribuidora', valor_fatura: 'Conta de luz', consumo_kwh: 'Consumo', enviou_fatura: 'Enviou a fatura', termo: 'Pesquisou por', anuncio: 'Anúncio', autorizou_contato: 'Autorizou contato' };
const detalhe = (k, v) => k === 'valor_fatura' ? rs(v) + (Number(v) >= 20000 ? ' (confirme o valor)' : '') : k === 'consumo_kwh' ? v + ' kWh' : typeof v === 'boolean' ? (v ? 'Sim' : 'Não') : v === 'PF' ? 'Pessoa física' : v === 'PJ' ? 'Empresa' : String(v);
function contatos() {
  const lista = D.cont.filter(x => (filtro === 'todos' || (filtro === 'sem' ? !x.campanha_id : String(x.campanha_id) === filtro)) && (etapaF === 'todas' || x.etapa === etapaF));
  const c = camp(Number(filtro)), a = c && analise(c), tenho = c ? D.cont.filter(x => x.campanha_id === c.id).length : 0, falta = a ? a.c - tenho : 0;
  const grupos = [...new Set(lista.map(x => x.campanha_id))];
  app.innerHTML = `<div class="lado"><h1>Contatos</h1><button class="am" id="add">Adicionar</button></div><p class="mudo">Quem preenche as páginas da iGreen entra sozinho. Quem só chamou no WhatsApp, você adiciona aqui.</p>
  ${D.falhou ? '<div class="aviso">Não consegui buscar os cadastros novos agora. Puxe a página para atualizar.</div>' : ''}
  <div class="rolo" id="fc">${[['todos', 'Todas'], ...D.camp.map(x => [String(x.id), `${REDES[x.rede].curto}: ${x.nome.split(' · ')[0]}`]), ['sem', 'Sem campanha']].map(([k, n]) => { const q = k === 'todos' ? D.cont.length : D.cont.filter(x => k === 'sem' ? !x.campanha_id : String(x.campanha_id) === k).length; return `<button data-k="${k}" aria-pressed="${k === filtro}">${esc(n)} (${q})</button>`; }).join('')}</div>
  <div class="rolo" id="fe">${[['todas', 'Todas as etapas'], ...Object.entries(ETAPAS)].map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === etapaF}">${n}</button>`).join('')}</div>
  ${falta > 0 ? `<div class="aviso">A rede contou <b>${a.c}</b> e aqui ${tenho === 1 ? 'está 1' : 'estão ' + tenho}. ${c.rede === 'meta' ? 'Os outros estão no seu WhatsApp: a rede não informa nome nem número. Abra a conversa e adicione aqui.' : 'Os outros podem ter chamado direto no WhatsApp.'}</div>` : ''}
  ${grupos.map(g => { const k = camp(g); return `<h2>${k ? esc(k.nome) : 'Sem campanha'}</h2>${k ? `<p class="mudo">${rede(k.rede)}</p>` : ''}${lista.filter(x => x.campanha_id === g).map(cartao).join('')}`; }).join('') || '<p class="vazio">Nenhum contato aqui ainda.</p>'}
  ${D.cont.length ? '<div class="acoes"><button class="sec" id="csv">Baixar planilha</button></div>' : ''}`;
  $('#fc').onclick = (e) => { const b = e.target.closest('button'); if (b) { filtro = b.dataset.k; contatos(); } };
  $('#fe').onclick = (e) => { const b = e.target.closest('button'); if (b) { etapaF = b.dataset.k; contatos(); } };
  $('#fc [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  $('#add').onclick = () => editarContato();
  if ($('#csv')) $('#csv').onclick = () => baixar(lista);
  ligarContatos();
}
function ligarContatos() {
  const q = (id) => D.cont.find(x => x.id === Number(id));
  app.querySelectorAll('[data-edc]').forEach(b => b.onclick = () => editarContato(q(b.dataset.edc)));
  app.querySelectorAll('[data-et]').forEach(s => s.onchange = () => mudarEtapa(Number(s.dataset.et), s.value));
  app.querySelectorAll('[data-vd]').forEach(b => b.onclick = () => registrarVenda(q(b.dataset.vd)));
  app.querySelectorAll('[data-zap]').forEach(b => b.onclick = () => { // conta o toque e agenda o próximo
    const x = q(b.dataset.zap), etapa = x.etapa === 'novo' ? 'chamado' : x.etapa, toques = x.etapa === 'novo' ? 0 : x.toques + 1;
    salvarContato(x, { etapa, toques, proximo_em: proximoToque(etapa, toques, hoje()) });
  });
}
async function salvarContato(x, L, msg) { try { ck(await sb.from('gt_contatos').update({ ...L, atualizado_em: new Date().toISOString() }).eq('id', x.id)); Object.assign(x, L); rota(); if (msg) avisar(msg); return true; } catch (e) { avisar(e.message); rota(); } }
const comprou = (x) => D.vendas.filter(v => v.contato_id === x.id).reduce((a, v) => a + Number(v.valor), 0);
const cartao = (x) => `<article class="cx"><div class="lado"><div><h3>${esc(x.nome)}</h3><span class="mudo">${[x.cidade && esc(x.cidade) + (x.uf ? '/' + esc(x.uf) : ''), quando(x.chegou_em)].filter(Boolean).join(', ')}</span></div>
  <select data-et="${x.id}" aria-label="Etapa de ${esc(x.nome)}" style="width:auto;flex:none;padding:8px 10px;font-weight:700">${Object.entries(ETAPAS).map(([k, n]) => `<option value="${k}" ${k === x.etapa ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
  <dl>${x.whatsapp ? `<dt>WhatsApp</dt><dd>${esc(fone(x.whatsapp))}</dd>` : ''}${x.email ? `<dt>E-mail</dt><dd>${esc(x.email)}</dd>` : ''}<dt>Como chegou</dt><dd>${CANAL[x.canal]}</dd>${Object.entries(x.detalhes || {}).filter(([k, v]) => ROT[k] && v !== '').map(([k, v]) => `<dt>${ROT[k]}</dt><dd>${esc(detalhe(k, v))}</dd>`).join('')}${Object.entries(x.detalhes?.respostas || {}).map(([k, v]) => `<dt>${esc(k.replaceAll('_', ' '))}</dt><dd>${esc(typeof v === 'object' ? JSON.stringify(v) : v)}</dd>`).join('')}${x.motivo_perda && x.etapa === 'perdido' ? `<dt>Motivo</dt><dd>${esc(x.motivo_perda)}</dd>` : ''}${comprou(x) ? `<dt>Comprou</dt><dd><b>${rs(comprou(x))}</b></dd>` : ''}${x.proximo_em ? `<dt>Próximo retorno</dt><dd>${x.proximo_em <= hoje() ? '<b>hoje</b>' : x.proximo_em.split('-').reverse().slice(0, 2).join('/')}</dd>` : ''}${x.notas ? `<dt>Anotações</dt><dd style="white-space:pre-line">${esc(x.notas)}</dd>` : ''}</dl>
  <div class="acoes">${x.whatsapp && x.motivo_perda !== 'Pediu para parar' ? `<a class="bt zap" data-zap="${x.id}" href="${linkZap(x)}" target="_blank" rel="noopener">Chamar no WhatsApp</a>` : ''}<button class="sec" data-vd="${x.id}">Registrar venda</button><button class="sec" data-edc="${x.id}">Editar</button></div></article>`;
async function mudarEtapa(id, etapa) {
  const x = D.cont.find(y => y.id === id);
  if (etapa === 'fechado' && !comprou(x)) { rota(); return registrarVenda(x); }
  if (etapa === 'perdido') { abrirFolha(`<h2>Por que não fechou?</h2><form><label>Motivo<select name="m">${MOTIVOS.map(m => `<option>${m}</option>`).join('')}</select></label><div class="acoes"><button type="submit">Salvar</button><button type="button" class="sec" data-fechar>Cancelar</button></div></form>`); rota(true); $('form', folha).onsubmit = async (e) => { e.preventDefault(); const m = e.target.m.value; folha.close(); salvarContato(x, { etapa, motivo_perda: m, proximo_em: null, toques: 0 }, 'Motivo guardado'); }; return; }
  salvarContato(x, { etapa, motivo_perda: null, toques: 0, proximo_em: proximoToque(etapa, 0, hoje()) }, 'Etapa: ' + ETAPAS[etapa]);
}
function registrarVenda(x) {
  abrirFolha(`<h2>Venda para ${esc(x.nome)}</h2><form><label>Valor<input name="valor" inputmode="decimal" required></label><label>Dia<input name="dia" type="date" required max="${hoje()}" value="${hoje()}"></label><label>O que comprou<input name="obs" maxlength="120"></label><div class="acoes"><button type="submit">Salvar venda</button><button type="button" class="sec" data-fechar>Cancelar</button></div></form>`);
  $('form', folha).onsubmit = (e) => { e.preventDefault(); const d = dadosDe(e.target), v = num(d.valor); gravar(e.target, async () => { if (!(v > 0)) throw new Error('Informe o valor da venda.'); ck(await sb.from('gt_vendas').insert({ contato_id: x.id, negocio_id: x.negocio_id, campanha_id: x.campanha_id, valor: v, dia: d.dia, obs: d.obs.trim() || null })); ck(await sb.from('gt_contatos').update({ etapa: 'fechado', motivo_perda: null, toques: 0, proximo_em: proximoToque('fechado', 0, hoje()), atualizado_em: new Date().toISOString() }).eq('id', x.id)); }); };
}
function abrirFolha(html) { folha.innerHTML = html; folha.showModal(); $('[data-fechar]', folha).onclick = () => folha.close(); }
const dadosDe = (f) => Object.fromEntries(new FormData(f));
async function gravar(f, fn) { const b = $('[type=submit]', f); b.disabled = true; try { await fn(); folha.close(); await carregar(); rota(); avisar('Salvo'); } catch (e) { avisar(e.message); b.disabled = false; } }
function editarContato(x = null) {
  const sel = x ? x.campanha_id : Number(filtro) || null;
  abrirFolha(`<h2>${x ? 'Editar contato' : 'Adicionar contato'}</h2><form><label>Nome<input name="nome" required maxlength="120" value="${esc(x?.nome)}"></label><label>WhatsApp com DDD<input name="whatsapp" inputmode="tel" value="${esc(fone(x?.whatsapp))}"></label>
  <label>Campanha<select name="campanha_id"><option value="">Sem campanha</option>${D.camp.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${REDES[c.rede].curto}: ${esc(c.nome)}</option>`).join('')}</select></label>
  <div class="dois"><label>Cidade<input name="cidade" value="${esc(x?.cidade)}"></label><label>Estado<input name="uf" maxlength="2" value="${esc(x?.uf)}"></label></div>
  <label>Próximo retorno<input name="proximo_em" type="date" value="${x?.proximo_em ?? ''}"></label><label>Anotações<textarea name="notas">${esc(x?.notas)}</textarea></label>
  <div class="acoes"><button type="submit">Salvar</button><button type="button" class="sec" data-fechar>Cancelar</button></div></form>`);
  $('form', folha).onsubmit = (e) => { e.preventDefault(); const f = e.target, d = dadosDe(f); gravar(f, async () => {
    const z = so(d.whatsapp); if (z && z.length < 10) throw new Error('Confira o WhatsApp: falta número ou DDD.');
    const c = camp(Number(d.campanha_id)), L = { nome: d.nome.trim(), whatsapp: z ? zapNum(z) : null, cidade: d.cidade.trim() || null, uf: d.uf.trim().toUpperCase() || null, proximo_em: d.proximo_em || null, notas: d.notas.trim() || null, campanha_id: c?.id ?? null, negocio_id: c?.negocio_id ?? x?.negocio_id ?? null, rede: c?.rede ?? null, atualizado_em: new Date().toISOString() };
    if (!x) { if (z && D.cont.some(y => y.whatsapp === L.whatsapp && y.campanha_id === L.campanha_id)) throw new Error('Este número já está nesta campanha.'); L.canal = 'whatsapp'; L.etapa = 'conversando'; L.proximo_em ||= proximoToque('conversando', 0, hoje()); }
    ck(await (x ? sb.from('gt_contatos').update(L).eq('id', x.id) : sb.from('gt_contatos').insert(L)));
  }); };
}
function baixar(l) {
  const q = (v) => { let t = String(v ?? ''); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return '"' + t.replaceAll('"', '""') + '"'; };
  const t = [['Nome', 'WhatsApp', 'E-mail', 'Cidade', 'UF', 'Negócio', 'Campanha', 'Rede', 'Como chegou', 'Etapa', 'Conta de luz', 'Venda', 'Chegou em', 'Anotações'], ...l.map(x => [x.nome, fone(x.whatsapp), x.email, x.cidade, x.uf, neg(x.negocio_id)?.nome, camp(x.campanha_id)?.nome, REDES[x.rede]?.nome, CANAL[x.canal], ETAPAS[x.etapa], x.detalhes?.valor_fatura, comprou(x) || '', quando(x.chegou_em), x.notas])].map(r => r.map(q).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' })); a.download = `contatos-${hoje()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function novo() {
  const r = rascunho || {}, id = Number(r.negocio) || D.neg[0]?.id;
  app.innerHTML = `<h1>Novo plano</h1><p class="mudo">Escolha o negócio e a verba. O plano sai com público, textos e divisão por rede.</p><form id="f">
  <label>Negócio<select name="negocio">${D.neg.map(n => `<option value="${n.id}" ${n.id === id ? 'selected' : ''}>${esc(n.nome)}</option>`).join('')}</select></label>
  <label>O que você vai anunciar<input name="oferta" required maxlength="120"></label><label id="lserv" hidden>Produto ou serviço, em uma ou duas palavras<input name="servico" maxlength="40" placeholder="ex.: pintura residencial"></label>
  <label>Onde<input name="cidade" required placeholder="Brasil, Alagoas ou a cidade"></label>
  <div class="dois"><label>Verba por dia<input name="verba" inputmode="decimal" required value="${esc(r.verba || '30')}"></label><label>Quantos dias<input name="dias" type="number" min="3" max="90" required value="${esc(r.dias || 7)}"></label></div>
  <label>Redes</label><div class="marcar">${Object.entries(REDES).map(([k, x]) => `<label><input type="checkbox" name="r_${k}" ${!r.redes || r.redes.includes(k) ? 'checked' : ''}>${x.curto}</label>`).join('')}</div>
  <div class="acoes"><button class="am" type="submit" style="width:100%">Montar plano</button></div></form>`;
  const f = $('#f'), enche = (usa) => { const n = neg(Number(f.negocio.value)); f.oferta.value = (usa && r.oferta) || n?.oferta || ''; f.cidade.value = (usa && r.cidade) || n?.cidade || ''; $('#lserv').hidden = !['servico', 'b2b'].includes(n?.modelo); };
  enche(true); f.negocio.onchange = () => enche(false);
  f.onsubmit = (e) => { e.preventDefault(); const d = dadosDe(f), v = num(d.verba), redes = Object.keys(REDES).filter(k => d['r_' + k]);
    if (!(v > 0)) return avisar('Informe a verba por dia.'); if (!redes.length) return avisar('Escolha pelo menos uma rede.');
    rascunho = { negocio: Number(d.negocio), oferta: d.oferta, servico: d.servico, cidade: d.cidade, verba: v, dias: Number(d.dias), redes };
    const p = montarPlano(neg(rascunho.negocio), { ...rascunho, reais: D.pal.filter(x => x.negocio_id === rascunho.negocio) }, Number(D.cfg.dolar)); mostrar({ nome: neg(rascunho.negocio).nome, negocio_id: rascunho.negocio, entrada: rascunho, plano: p, status: 'novo' }); };
}
const li = (l) => `<ul class="lista">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const textoRede = (r) => [`${REDES[r.rede].nome.toUpperCase()}, ${rs(r.dia)}/dia`, `${r.tipo}. Objetivo: ${r.objetivo}`, '', 'PÚBLICO', ...r.publico, ...(r.palavras ? ['', 'PALAVRAS-CHAVE', ...r.palavras.map(x => `"${x}"`), '', 'NEGATIVAS', ...r.negativas, '', 'TÍTULOS', ...r.titulos, '', 'DESCRIÇÕES', ...r.descricoes] : []), ...(r.textos ? ['', 'TEXTOS', ...r.textos] : []), ...(r.roteiro ? ['', 'ROTEIRO DO VÍDEO', ...r.roteiro.map(x => x.join(': '))] : []), ...(r.chamada ? ['', 'TÍTULO: ' + r.chamada] : []), '', 'COMO CONDUZIR', ...r.passos, ...(r.link ? ['', 'LINK: ' + r.link] : [])].join('\n');
function mostrar(o) {
  const p = o.plano, ST = { novo: 'Ainda não salvo', rascunho: 'Rascunho', aprovado: 'Aprovado, esperando publicação', publicado: 'Publicado' };
  scrollTo(0, 0);
  app.innerHTML = `<h1>${esc(o.nome)}</h1><p class="mudo">${ST[o.status]}. ${esc(p.modelo)}, ${esc(p.onde)}.</p><p>${esc(p.porque)}</p>
  <div class="nums"><div><b>${rs(p.verba)}</b><span>por dia</span></div><div><b>${rs(p.total)}</b><span>em ${p.dias} dias</span></div><div><b>${p.alvo ? rs(p.alvo.alvo) : '?'}</b><span>ideal por contato</span></div></div>
  ${p.alvo ? `<p>Para valer a pena, esta verba precisa trazer pelo menos <b>${p.contatosMeta} contatos</b>. Acima de <b>${rs(p.alvo.limite)}</b> por contato, pause.</p>` : '<div class="aviso">Preencha o lucro deste negócio em <a href="#negocios">Negócios</a> para o plano dizer até quanto pagar por contato.</div>'}
  ${p.alertas.length ? `<div class="aviso">Sua oferta tem <b>${p.alertas.map(esc).join(' e ')}</b>. As redes costumam reprovar. Mude o texto antes de publicar.</div>` : ''}
  ${p.redes.length ? `<div class="via" aria-hidden="true">${p.redes.map(r => `<i class="c-${r.rede}" style="flex:${r.dia}"></i>`).join('')}</div>` : '<div class="aviso">A verba não alcança o mínimo de nenhuma rede escolhida. Aumente o valor por dia.</div>'}
  <h2>Com quem você vai falar</h2>${p.pessoas.map(([q, d]) => `<p><b>${esc(q)}</b><br><span class="mudo">${esc(d)}</span></p>`).join('')}
  <h2>Plano por rede</h2><div class="cx">${p.redes.map((r, i) => `<details ${i ? '' : 'open style="border:0"'}><summary>${rede(r.rede)}, ${rs(r.dia)} por dia</summary><p class="mudo">${esc(r.papel)}. ${esc(r.tipo)}.</p><h3>Público</h3>${li(r.publico)}${r.palavras ? `<h3>Palavras que a pessoa digita</h3>${li(r.palavras)}<h3>Palavras para bloquear</h3><p>${r.negativas.map(esc).join(', ')}</p><h3>Títulos</h3>${li(r.titulos)}<h3>Descrições</h3>${li(r.descricoes)}` : ''}${r.textos ? `<h3>Textos do anúncio</h3>${li(r.textos)}` : ''}${r.roteiro ? `<h3>Roteiro do vídeo</h3><dl>${r.roteiro.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}${r.chamada ? `<p><b>Título:</b> ${esc(r.chamada)}</p>` : ''}<h3>Como conduzir</h3>${li(r.passos)}<button class="sec" data-cp="${i}" style="margin-bottom:14px">Copiar tudo desta rede</button></details>`).join('')}</div>
  ${p.fora.length ? `<h2>Ficou de fora</h2>${p.fora.map(x => `<p>${rede(x.rede)}: ${esc(x.motivo)}.</p>`).join('')}` : ''}
  <h2>Cuidados</h2>${li(p.cuidados)}<h2>Depois de publicar</h2>${p.marcos.map(([a, b]) => `<p><b>${esc(a)}</b><br>${esc(b)}</p>`).join('')}
  <div class="acoes">${o.status === 'novo' ? '<button class="am" id="sv">Salvar plano</button><button class="sec" id="vt">Mudar</button>' : ''}${o.status === 'rascunho' ? '<button class="am" id="ap">Aprovar para publicar</button>' : ''}${o.status === 'aprovado' ? `<div class="aviso" style="width:100%">Agora abra o Claude e diga: <b>“publica o plano ${o.id}”</b>. Os anúncios só vão ao ar depois do seu ok final.</div><button class="sec" id="rs">Voltar a rascunho</button>` : ''}${o.id ? `<a class="bt" href="#criar/${o.negocio_id}/${o.id}">Criar os criativos</a><button class="perigo" id="aq">Arquivar</button>` : ''}</div>${o.id && D.cria.some(c => c.plano_id === o.id) ? `<h2>Criativos deste plano</h2>${D.cria.filter(c => c.plano_id === o.id).map(C2.cartao).join('')}` : ''}`;
  app.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => copiar(textoRede(p.redes[b.dataset.cp])));
  const muda = async (status, msg) => { try { ck(await sb.from('gt_planos').update({ status, atualizado_em: new Date().toISOString() }).eq('id', o.id)); await carregar(); avisar(msg); status === 'arquivado' ? location.hash = 'planos' : mostrar({ ...o, status }); } catch (e) { avisar(e.message); } };
  if ($('#vt')) $('#vt').onclick = novo;
  if ($('#sv')) $('#sv').onclick = async (e) => { e.target.disabled = true; try { const d = ck(await sb.from('gt_planos').insert({ negocio_id: o.negocio_id, nome: o.nome, entrada: o.entrada, plano: p }).select('id').single()); rascunho = null; await carregar(); avisar('Plano salvo'); location.hash = 'plano/' + d.id; } catch (x) { avisar(x.message); e.target.disabled = false; } };
  if ($('#ap')) $('#ap').onclick = () => p.alertas.length || !p.redes.length ? avisar('Resolva o aviso do plano antes de aprovar.') : muda('aprovado', 'Aprovado');
  if ($('#rs')) $('#rs').onclick = () => muda('rascunho', 'Voltou a rascunho');
  if ($('#aq')) $('#aq').onclick = () => muda('arquivado', 'Arquivado');
}
function planos() {
  app.innerHTML = `<div class="lado"><h1>Planos</h1><a class="bt" style="background:var(--faixa);border-color:var(--faixa);color:#161513" href="#novo">Montar plano</a></div>${D.plano.map(o => `<section class="cx"><div class="lado"><div><h3>${o.id}. ${esc(o.nome)}</h3><span class="mudo">${rs(o.plano.verba)} por dia, ${o.plano.dias} dias, ${o.plano.redes.map(r => REDES[r.rede].curto).join(' e ')}</span></div><span class="sinal ${o.status === 'publicado' ? 'verde' : o.status === 'aprovado' ? 'amarelo' : 'cinza'}">${{ rascunho: 'Rascunho', aprovado: 'Aprovado', publicado: 'Publicado' }[o.status]}</span></div><div class="acoes"><a class="bt sec" href="#plano/${o.id}">Abrir</a></div></section>`).join('') || '<p class="vazio">Nenhum plano salvo ainda.</p>'}`;
}
function negocios() {
  app.innerHTML = `<div class="lado"><h1>Negócios</h1><button class="am" id="add">Adicionar</button></div><p class="mudo">Com o lucro de cada um, o app calcula até quanto vale pagar por contato.</p>${D.neg.map(n => { const a = custoAlvo(n); return `<section class="cx"><h3>${esc(n.nome)}</h3><span class="mudo">${esc(MODELOS[n.modelo]?.nome)}, ${esc(n.cidade || 'sem local')}</span><p style="margin:8px 0 0">${a ? `Pague até <b>${rs(a.alvo)}</b> por contato. Limite: ${rs(a.limite)}.` : '<span class="sinal amarelo">Falta preencher o lucro</span>'}</p><div class="acoes"><button class="sec" data-ed="${n.id}">Editar</button></div></section>`; }).join('')}`;
  $('#add').onclick = () => editarNegocio(); app.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => editarNegocio(neg(Number(b.dataset.ed))));
}
function editarNegocio(n = null) {
  abrirFolha(`<h2>${n ? esc(n.nome) : 'Novo negócio'}</h2><form><label>Nome<input name="nome" required maxlength="80" value="${esc(n?.nome)}"></label><label>Tipo de negócio<select name="modelo">${Object.entries(MODELOS).map(([k, m]) => `<option value="${k}" ${k === n?.modelo ? 'selected' : ''}>${m.nome}</option>`).join('')}</select></label>
  <label>O que você oferece<input name="oferta" maxlength="120" value="${esc(n?.oferta)}"></label><div class="dois"><label>Onde atende<input name="cidade" value="${esc(n?.cidade)}"></label><label>Raio em km<input name="raio" type="number" min="1" max="80" value="${n?.raio ?? ''}"></label></div>
  <h2 style="margin-top:22px">Seu lucro</h2><div class="tres"><label>Valor médio da venda<input name="ticket" inputmode="decimal" value="${n?.ticket ?? ''}"></label><label>Lucro sobre ela, em %<input name="margem" inputmode="decimal" value="${n?.margem ?? ''}"></label><label>De 100 contatos, quantos compram<input name="fechamento" inputmode="decimal" value="${n?.fechamento ?? ''}"></label></div><p id="conta" class="aviso"></p>
  <label>Ou diga direto quanto quer pagar por contato<input name="custo_alvo" inputmode="decimal" value="${n?.custo_alvo ?? ''}"></label><label>WhatsApp que atende<input name="whatsapp" inputmode="tel" value="${esc(fone(n?.whatsapp))}"></label><label>Link da página ou loja<input name="destino" type="url" placeholder="https://" value="${esc(n?.destino)}"></label>
  <div class="acoes"><button type="submit">Salvar</button><button type="button" class="sec" data-fechar>Cancelar</button></div></form>`);
  const f = $('form', folha), ler = () => { const d = dadosDe(f); return { ...d, ticket: num(d.ticket), margem: num(d.margem), fechamento: num(d.fechamento), custo_alvo: num(d.custo_alvo) }; };
  const conta = () => { const a = custoAlvo(ler()); $('#conta').innerHTML = a ? `Vale pagar até <b>${rs(a.alvo)}</b> por contato. Acima de <b>${rs(a.limite)}</b>, dá prejuízo.` : 'Preencha os três campos para ver até quanto vale pagar por contato.'; };
  f.oninput = conta; conta();
  f.onsubmit = (e) => { e.preventDefault(); const d = ler(); gravar(f, async () => {
    if ([d.margem, d.fechamento].some(x => x != null && (x < 0 || x > 100))) throw new Error('As porcentagens vão de 0 a 100.');
    if (d.destino && !/^https:\/\//i.test(d.destino)) throw new Error('O link precisa começar com https://');
    const al = alertas(d.oferta); if (al.length) throw new Error('A oferta tem ' + al[0] + '. As redes reprovam.');
    const z = so(d.whatsapp), L = { nome: d.nome.trim(), modelo: d.modelo, oferta: d.oferta.trim() || null, cidade: d.cidade.trim() || null, raio: Number(d.raio) || null, ticket: d.ticket, margem: d.margem, fechamento: d.fechamento, custo_alvo: d.custo_alvo || null, whatsapp: z ? zapNum(z) : null, destino: d.destino.trim() || null };
    ck(await (n ? sb.from('gt_negocios').update(L).eq('id', n.id) : sb.from('gt_negocios').insert(L)));
  }); };
}
function entrar(msg = '') {
  $('#barra').hidden = true; $('#sair').hidden = true; $('#topo').hidden = true; D = null;
  app.innerHTML = `<div class="entrada"><img src="logo.png" alt="Castro Performance"></div><h1>Entrar</h1><p class="mudo">Use o mesmo e-mail e senha do Radar Energia.</p>${msg ? `<div class="aviso">${esc(msg)}</div>` : ''}<form id="f"><label>E-mail<input name="email" type="email" autocomplete="username" required></label><label>Senha<input name="senha" type="password" autocomplete="current-password" required></label><div class="acoes"><button type="submit" style="width:100%">Entrar</button></div></form><p style="margin-top:16px"><a href="../">Esqueci a senha (abre o Radar Energia)</a></p>`;
  $('#f').onsubmit = async (e) => { e.preventDefault(); const f = e.target, d = dadosDe(f), b = $('button', f); b.disabled = true; const { error } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.senha }); if (error) { b.disabled = false; return avisar(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar. Tente de novo.'); } iniciar(); };
}
const G = telasGestao({ $, app, sb, esc, rs, num, avisar, ck, rede, abrirFolha, folha, gravar, copiar, recarregar: carregar, rota: () => rota(), dados: () => D, neg, camp, hoje, cartaoContato: (x) => cartao(x), ligarContatos });
const anuncios = telaAnuncios({ $, app, sb, esc, rs, num, avisar, ck, rede, abrirFolha, folha, gravar, copiar, recarregar: carregar, rota: () => rota(), dados: () => D, camp });
const C2 = telasCriativos({ $, app, sb, esc, avisar, ck, rede, abrirFolha, folha, recarregar: carregar, dados: () => D, neg });
function rota(manter) {
  C2.sair();
  if (!D) return; if (folha.open && manter !== true) folha.close();
  const [a, ...resto] = (location.hash.slice(1) || 'painel').split('/'), [id] = resto, T = { ...G.telas, painel, contatos, anuncios, novo, planos, negocios, redes, criativos: C2.lista, criar: () => C2.criar(...resto), criativo: () => C2.abrir(Number(id)) };
  barra({ plano: 'planos', novo: 'planos', criar: 'criativos', criativo: 'criativos', redes: 'mais', negocios: 'mais', anuncios: 'mais' }[a] || (G.telas[a] ? 'mais' : a));
  if (a === 'plano') { const o = D.plano.find(x => x.id === Number(id)); return o ? mostrar(o) : planos(); }
  (T[a] || painel)();
}
async function iniciar() {
  const { data } = await sb.auth.getSession(); if (!data.session) return entrar();
  try {
    const pf = ck(await sb.from('profiles').select('papel').eq('id', data.session.user.id).maybeSingle());
    if (pf?.papel !== 'admin') return entrar('Esta conta não tem acesso ao Castro Performance.');
    await carregar(); rota();
  } catch (e) { app.innerHTML = `<p class="vazio">${esc(e.message)}</p><div class="acoes" style="justify-content:center"><button id="de-novo">Tentar de novo</button></div>`; $('#de-novo').onclick = iniciar; }
}
$('#sair').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); entrar(); };
addEventListener('hashchange', () => { scrollTo(0, 0); rota(); });
document.addEventListener('visibilitychange', async () => { if (document.hidden || !D || folha.open || /^#(novo|plano|cria|diagnostico|metas|palavras|tarefas)/.test(location.hash)) return; try { await carregar(); rota(); } catch {} });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
iniciar();
