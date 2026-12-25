/* Horizontal Fábrica · gestão da produção (etapa 1)
   - Mesmo login e mesmo banco do Horizontal Company (sessão compartilhada no mesmo endereço).
   - Ordem de produção (OP) nasce sozinha quando o vendedor marca "Fechou" no CRM do Radar.
   - Painel por etapa, onde está cada pedido, lançamento de produção por pessoa/setor, metas e relatório de pagamento por peça.
   Acesso: administrador ou quem tem o módulo "fabrica" (liberado no Admin do Radar). */
'use strict';
const CFG = window.RADAR_CONFIG || {};
const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { storageKey: 'radar-horizontal-auth' } });
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => Number(v || 0).toLocaleString('pt-BR');
const reais = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const hojeISO = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);   // dia em Maceió
const dataBR = iso => iso ? new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : '';
const diasAte = iso => Math.round((new Date(iso + 'T12:00:00') - new Date(hojeISO() + 'T12:00:00')) / 864e5);
function ck(r) { if (r?.error) throw new Error(traduz(r.error.message)); return r; }
const traduz = m => /row-level security|permission denied/i.test(m) ? 'Sem permissão para isso. Peça ao administrador para liberar a Fábrica no seu acesso.'
  : /Invalid login/i.test(m) ? 'E-mail ou senha incorretos.' : m;
let tt; function toast(t) { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.append(el); } el.textContent = t; el.hidden = false; clearTimeout(tt); tt = setTimeout(() => el.hidden = true, 2600); }

// Etapas do chão de fábrica, na ordem
const ETAPAS = [
  ['fila', '⏳', 'Na fila'], ['corte', '✂️', 'Corte'], ['estampa', '🎨', 'Estampa'], ['costura', '🧵', 'Costura'],
  ['acabamento', '📦', 'Acabamento'], ['pronto', '✅', 'Pronto'], ['entregue', '🚚', 'Entregue']];
const NOME_ETAPA = Object.fromEntries(ETAPAS.map(([k, i, n]) => [k, `${i} ${n}`])); NOME_ETAPA.cancelada = '✖ Cancelada';
const ATIVAS = ['fila', 'corte', 'estampa', 'costura', 'acabamento'];
const SETORES = [['corte', '✂️ Corte'], ['estampa', '🎨 Estampa'], ['costura', '🧵 Costura'], ['acabamento', '📦 Acabamento'], ['faccao', '🏠 Facção']];
const FUNCOES = [['costura', 'Costureira'], ['corte', 'Corte'], ['estampa', 'Estamparia'], ['acabamento', 'Acabamento / revisão'], ['faccao', 'Facção (fora)'], ['outros', 'Outros']];
const VINCULOS = [['interna', 'Da fábrica'], ['faccao', 'Facção'], ['autonoma', 'Autônoma']];
const proxima = e => { const i = ETAPAS.findIndex(x => x[0] === e); return i >= 0 && i < ETAPAS.length - 1 ? ETAPAS[i + 1][0] : null; };

let ME = null, PESSOAS = [];
// Dentro do Radar (a Fábrica abre como uma aba do Radar): sem cabeçalho próprio e com o menu da fábrica no topo
const EMBUTIDO = new URLSearchParams(location.search).has('embed') || window.self !== window.top;
if (EMBUTIDO) {
  document.documentElement.classList.add('embutido');
  const st = document.createElement('style');
  st.textContent = 'html.embutido header{display:none}html.embutido nav.bar{position:sticky;top:0;bottom:auto;border-top:0;border-bottom:1px solid var(--line);z-index:20}html.embutido main{padding-bottom:24px}';
  document.head.append(st);
  document.body.insertBefore(document.querySelector('nav.bar'), document.querySelector('main'));
}

/* ============ início e login ============ */
async function iniciar() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return telaLogin();
  const r = await sb.from('hz_perfis').select('id,nome,papel,modulos').eq('id', session.user.id).maybeSingle();
  ME = r.data;
  const ok = ME && (ME.papel === 'admin' || (ME.papel === 'vendedor' && (ME.modulos || []).includes('fabrica')));
  $('#who').innerHTML = ME ? `${esc(String(ME.nome || '').split(' ')[0])}<b>${ME.papel === 'admin' ? 'ADMIN' : 'PRODUÇÃO'}</b>` : '';
  $('#who').onclick = sair;
  if (!EMBUTIDO && ME && (ME.papel === 'admin' || (ME.modulos || []).some(m => m !== 'fabrica'))) {
    const a = document.createElement('a'); a.href = '../horizontal/'; a.className = 'btn alt sm'; a.id = 'irRadar'; a.textContent = '📡 Radar'; a.style.cssText = 'margin-left:auto;margin-right:8px;padding:6px 10px';
    $('#who').before(a);
  }
  if (!ok) {
    $('#bar').hidden = true;
    app.innerHTML = `<h1>Sem acesso à Fábrica</h1><p class="lead">Seu usuário ainda não tem a Fábrica liberada. Peça ao administrador: no Horizontal Company, em Admin → Equipe → "Nome e acessos", marcar <b>🏭 Fábrica</b>.</p>
      <div class="acts"><a class="btn" href="../horizontal/">Abrir o Horizontal Company</a><button class="alt sm" id="sx">Sair</button></div>`;
    $('#sx').onclick = sair; return;
  }
  $('#bar').hidden = false;
  await carregarPessoas();
  rota();
}
async function sair() { if (!confirm('Sair da conta?')) return; await sb.auth.signOut(); location.reload(); }
function telaLogin() {
  $('#bar').hidden = true;
  app.innerHTML = `<h1>Entrar</h1><p class="lead">Use o mesmo e-mail e senha do Horizontal Company.</p>
  <form id="f"><label>E-mail</label><input id="em" type="email" autocomplete="username" required>
  <label>Senha</label><input id="pw" type="password" autocomplete="current-password" required>
  <button style="width:100%;margin-top:16px">Entrar</button><div class="msg err" id="m"></div></form>`;
  $('#f').onsubmit = async e => {
    e.preventDefault();
    try { ck(await sb.auth.signInWithPassword({ email: $('#em').value.trim(), password: $('#pw').value })); iniciar(); }
    catch (er) { $('#m').textContent = er.message; }
  };
}

/* ============ rotas ============ */
function ir(r) { location.hash = r; }
function rota() {
  if (!ME) return;
  const [r, id, extra] = (location.hash.slice(1) || 'painel').split('/');
  document.querySelectorAll('nav.bar button').forEach(b => b.classList.toggle('on', b.dataset.r === (r === 'op' ? 'ops' : r)));
  window.scrollTo(0, 0);
  if (r === 'op') return telaOP(Number(id));
  if (r === 'design') return !id ? window.DESIGN.lista() : id === 'novo' ? window.DESIGN.tela(null, extra ? Number(extra) : null)
    : id === 'sol' ? window.DESIGN.tela(null, null, Number(extra)) : window.DESIGN.tela(Number(id));
  ({ painel: telaPainel, ops: () => telaOPs(id), lancar: telaLancar, lotes: () => telaLotes(id), equipe: telaEquipe, relatorio: telaRelatorio }[r] || telaPainel)();
}
window.addEventListener('hashchange', rota);
document.querySelectorAll('nav.bar button').forEach(b => b.onclick = () => ir(b.dataset.r));
const carregando = () => { app.innerHTML = '<div class="spin">CARREGANDO…</div>'; };

async function carregarPessoas() {
  const r = await sb.from('hz_fab_pessoas').select('*').order('ativo', { ascending: false }).order('nome');
  PESSOAS = r.data || [];
}
// produção já feita por OP e setor (para a barra de progresso)
async function progresso(opIds) {
  if (!opIds.length) return {};
  const r = await sb.from('hz_producao').select('op_id,setor,quantidade').in('op_id', opIds);
  const p = {};
  (r.data || []).forEach(x => { (p[x.op_id] ||= {})[x.setor] = (p[x.op_id][x.setor] || 0) + x.quantidade; });
  return p;
}
const pct = (feito, total) => total ? Math.min(100, Math.round(100 * feito / total)) : 0;
function prazoHTML(op) {
  if (!op.entrega_prevista) return '<span class="prazo">sem data de entrega</span>';
  if (['pronto', 'entregue', 'cancelada'].includes(op.etapa)) return `<span class="prazo">Entrega ${dataBR(op.entrega_prevista)}</span>`;
  const d = diasAte(op.entrega_prevista);
  return `<span class="prazo ${d < 0 ? 'atr' : d <= 3 ? 'perto' : ''}">Entrega ${dataBR(op.entrega_prevista)} · ${d < 0 ? `${-d} dia${d < -1 ? 's' : ''} atrasada` : d === 0 ? 'é hoje' : `faltam ${d} dia${d > 1 ? 's' : ''}`}</span>`;
}
function etapasHTML(e) {
  const i = ETAPAS.findIndex(x => x[0] === e);
  return `<div class="etapas" title="${esc(NOME_ETAPA[e] || e)}">${ETAPAS.slice(0, 6).map((_, k) => `<span class="${k < i ? 'f' : k === i ? 'a' : ''}"></span>`).join('')}</div>`;
}

/* ============ painel ============ */
async function telaPainel() {
  carregando();
  const [ro, rp, rs] = await Promise.all([
    sb.from('hz_ops').select('id,numero,cliente,etapa,entrega_prevista,total_pecas,local,prioridade').not('etapa', 'in', '(entregue,cancelada)').order('entrega_prevista', { nullsFirst: false }),
    sb.from('hz_producao').select('pessoa_id,setor,quantidade').eq('dia', hojeISO()),
    sb.from('hz_fab_solicitacoes').select('*').in('status', ['aberta', 'andamento']).order('criado_em')]);
  const ops = ro.data || [], hoje = rp.data || [], sols = rs.data || [];
  const fora = (await sb.from('hz_fab_lotes').select('id,numero,quantidade,responsavel_id,previsto_em').eq('status', 'fora')).data || [];
  const conta = e => ops.filter(o => o.etapa === e).length;
  const artes = sols.filter(x => x.tipo === 'mockup' || x.tipo === 'ajuste_arte');   // pedidos do comercial ainda na arte (antes de virar OP)
  const atrasadas = ops.filter(o => o.entrega_prevista && o.etapa !== 'pronto' && diasAte(o.entrega_prevista) < 0);
  const semana = ops.filter(o => o.entrega_prevista && o.etapa !== 'pronto' && diasAte(o.entrega_prevista) >= 0 && diasAte(o.entrega_prevista) <= 3);
  const pecasAndamento = ops.filter(o => ATIVAS.includes(o.etapa)).reduce((a, o) => a + (o.total_pecas || 0), 0);
  const porPessoa = {}; hoje.forEach(x => { if (x.pessoa_id) porPessoa[x.pessoa_id] = (porPessoa[x.pessoa_id] || 0) + x.quantidade; });
  const totalHoje = hoje.reduce((a, x) => a + x.quantidade, 0);
  const comMeta = PESSOAS.filter(p => p.ativo && (p.meta_dia || porPessoa[p.id]));
  app.innerHTML = `<h1>Painel da fábrica</h1><p class="lead">${num(ops.length)} pedidos na fábrica${artes.length ? ` · ${num(artes.length)} na arte` : ''} · ${num(pecasAndamento)} peças em produção · hoje: <b>${num(totalHoje)}</b> peças lançadas</p>
  <div class="kpis" style="grid-template-columns:repeat(3,1fr)"><button data-arte="1"><b>${artes.length}</b>🖌️ Arte / mockup</button>${ETAPAS.slice(0, 6).map(([k, i, n]) => `<button data-e="${k}"><b>${conta(k)}</b>${i} ${n}</button>`).join('')}
    <button data-e="atrasadas" class="${atrasadas.length ? 'alerta' : ''}"><b>${atrasadas.length}</b>⚠️ Atrasados</button><button data-e="semana"><b>${semana.length}</b>📅 Entregam em 3 dias</button></div>
  ${sols.length ? `<h2>📥 Pedidos do comercial (${sols.length})</h2>${sols.map(cardSolicitacao).join('')}` : ''}
  ${fora.length ? `<h2>🏷️ Com quem está (${fora.length} lote${fora.length > 1 ? 's' : ''})</h2>${comQuemHTML(fora)}` : ''}
  ${atrasadas.length ? `<h2>⚠️ Atrasados</h2>${atrasadas.map(cardMini).join('')}` : ''}
  ${semana.length ? `<h2>📅 Entregam nos próximos 3 dias</h2>${semana.map(cardMini).join('')}` : ''}
  <h2>🧵 Produção de hoje × meta</h2>
  ${comMeta.length ? comMeta.map(p => { const f = porPessoa[p.id] || 0; return `<div class="card"><div class="pessoa"><b>${esc(p.nome)}</b><span class="meta">${num(f)}${p.meta_dia ? ' / ' + num(p.meta_dia) + ' peças' : ' peças'}</span></div>${p.meta_dia ? `<div class="barra ${f >= p.meta_dia ? 'ok' : ''}"><i style="width:${pct(f, p.meta_dia)}%"></i></div>` : ''}</div>`; }).join('')
    : `<div class="empty">Cadastre a equipe em <b>👥 Equipe</b> com a meta por dia e lance a produção em <b>✂️ Lançar</b>.</div>`}
  <div class="acts"><button id="lc">✂️ Lançar produção</button><button class="alt" id="nv">+ Pedido avulso</button></div>`;
  app.querySelectorAll('[data-e]').forEach(b => b.onclick = () => ir('ops/' + b.dataset.e));
  app.querySelector('[data-arte]').onclick = () => ir('design');
  app.querySelectorAll('[data-op]').forEach(c => c.onclick = () => ir('op/' + c.dataset.op));
  $('#lc').onclick = () => ir('lancar'); $('#nv').onclick = () => dialogNovaOP();
  app.querySelectorAll('[data-cq]').forEach(c => c.onclick = () => ir('lotes/fora'));
  ligarSolicitacoes(sols, telaPainel);
}
// ----- pedidos do comercial (vêm da conversa do cliente no Radar) -----
const TIPO_SOL = { mockup: '🎨 Mockup / arte', ajuste_arte: '✏️ Ajuste na arte', producao: '🧵 Recado para a produção' };
const cardSolicitacao = x => `<div class="card" style="border-color:${x.status === 'aberta' ? 'var(--gold)' : 'var(--line)'}">
  <div class="top"><div><h3>${esc(x.cliente || 'Cliente')}</h3><div class="rz">${TIPO_SOL[x.tipo] || x.tipo} · ${esc(x.vendedor_nome ? String(x.vendedor_nome).split(' ')[0] : 'comercial')} · ${new Date(x.criado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</div></div>
  <span class="tag ${x.status === 'aberta' ? 'r' : 'b'}">${x.status === 'aberta' ? 'Novo' : 'Em andamento'}</span></div>
  <div class="ln"><i>📝</i><span>${esc(x.texto)}</span></div>${x.arte_path ? '<div class="ln"><i>📎</i><span>com arte anexada</span></div>' : ''}
  <div class="acts">${x.tipo !== 'producao' ? `<button class="sm" data-sm="${x.id}">🎨 Fazer o mockup</button>` : ''}<button class="alt sm" data-sc="${x.id}">💬 Conversa</button>
  ${x.status === 'aberta' ? `<button class="alt sm" data-sa="${x.id}">🔧 Em andamento</button>` : ''}<button class="alt sm" data-sk="${x.id}">✅ Concluir</button></div></div>`;
function ligarSolicitacoes(sols, recarregar) {
  const acha = id => sols.find(x => x.id === +id);
  app.querySelectorAll('[data-sm]').forEach(b => b.onclick = () => ir('design/sol/' + b.dataset.sm));
  app.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => dialogConversa(acha(b.dataset.sc).lead_id, acha(b.dataset.sc).cliente));
  app.querySelectorAll('[data-sa]').forEach(b => b.onclick = async () => { try { ck(await sb.from('hz_fab_solicitacoes').update({ status: 'andamento', atualizado_em: new Date().toISOString() }).eq('id', +b.dataset.sa)); toast('Em andamento'); recarregar(); } catch (e) { toast(e.message); } });
  app.querySelectorAll('[data-sk]').forEach(b => b.onclick = async () => {
    const resp = prompt('Resposta para o vendedor (opcional):', ''); if (resp === null) return;
    try { ck(await sb.from('hz_fab_solicitacoes').update({ status: 'concluida', resposta: resp.trim() || null, atualizado_em: new Date().toISOString() }).eq('id', +b.dataset.sk)); toast('Concluído'); recarregar(); } catch (e) { toast(e.message); }
  });
}
// ----- conversa do cliente (só leitura, sem valores) e aviso de produção -----
// Texto com quebras de linha e links clicáveis (só http/https, depois de escapar o HTML)
const textoLink = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => { const fim = (u.match(/[).,;:!?]+$/) || [''])[0]; const url = fim ? u.slice(0, -fim.length) : u;
  return `<a href="${url}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;word-break:break-all">${url}</a>${fim}`; }).replace(/\n/g, '<br>');
// Histórico do WhatsApp (ZapDesk) do mesmo cliente, pelo telefone; valores aparecem mascarados para a fábrica.
async function whatsHTML(leadId) {
  const r = await sb.rpc('hz_whats_historico', { p_lead: leadId });
  const ms = r.data || [];
  if (!ms.length) return '';
  const quem = q => q === 'cliente' ? 'Cliente' : q === 'nota' ? '📝 Nota da equipe' : q === 'sistema' ? 'Sistema' : q;
  return `<h3 style="margin:14px 0 6px">🟢 WhatsApp (ZapDesk)</h3>` + ms.map(m => {
    const cli = m.quem === 'cliente', aux = m.quem === 'nota' || m.quem === 'sistema';
    const corpo = m.texto ? textoLink(m.texto) : `<i>[${esc(m.tipo || 'mídia')}]</i>`;
    return `<div style="margin:6px 0;padding:8px 10px;border-radius:12px;background:${aux ? 'transparent' : cli ? '#2a2410' : '#0e3b2c'};${aux ? 'border:1px dashed var(--line);font-size:12.5px' : cli ? 'margin-right:24px' : 'margin-left:24px'}">
      <div class="rz" style="margin-bottom:2px">${esc(quem(m.quem))} · ${new Date(m.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>${corpo}</div>`; }).join('');
}
async function conversaHTML(leadId) {
  const [r, zap] = await Promise.all([sb.rpc('hz_fab_conversa', { p_lead: leadId }), whatsHTML(leadId).catch(() => '')]);
  const ms = r.data || [];
  if (!ms.length) return zap || '<div class="lead">Ainda não há conversa com este cliente.</div>';
  const caminhos = ms.filter(m => m.tipo === 'arte' && m.dados?.caminho).map(m => m.dados.caminho);
  const urls = caminhos.length ? Object.fromEntries(((await sb.storage.from('hz-artes').createSignedUrls(caminhos, 3600)).data || []).map(x => [x.path, x.signedUrl])) : {};
  const audio = p => sb.storage.from('hz-audios').getPublicUrl(p).data.publicUrl;
  return ms.map(m => { const d = m.dados || {}, cli = m.autor === 'cliente';
    const corpo = m.tipo === 'arte' ? `<b>🎨 ${esc(d.nome || 'Arte')}</b>${urls[d.caminho] || d.url ? `<img src="${esc(urls[d.caminho] || d.url)}" alt="" style="width:100%;max-height:220px;object-fit:contain;border-radius:8px;margin-top:4px;background:#fff">` : ''}${d.aprovada ? '<div style="color:#3ddc84;font-weight:700">✅ Aprovada pelo cliente</div>' : '<div class="rz">aguardando aprovação</div>'}`
      : m.tipo === 'audio' ? `<b>🎤 Áudio</b>${d.path ? `<audio controls preload="none" src="${esc(audio(d.path))}" style="width:100%;margin-top:4px"></audio>` : ''}${d.transcricao ? `<div>📝 ${esc(d.transcricao)}</div>` : ''}`
      : textoLink(m.texto);
    return `<div style="margin:6px 0;padding:8px 10px;border-radius:12px;background:${cli ? '#2a2410' : '#0d1a5e'};${cli ? 'margin-right:24px' : 'margin-left:24px'}">
      <div class="rz" style="margin-bottom:2px">${cli ? 'Cliente' : esc(m.quem || 'Equipe')} · ${new Date(m.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</div>${corpo}</div>`; }).join('') + zap;
}
async function dialogConversa(leadId, nome) {
  const d = $('#dlg');
  d.innerHTML = `<h2 style="margin-top:0">💬 ${esc(nome || 'Conversa do cliente')}</h2><p class="lead">O que o cliente pediu e o que o comercial combinou (valores ficam só no Radar).</p>
    <div id="cvx" style="max-height:60vh;overflow:auto"><div class="spin">CARREGANDO…</div></div>
    <div class="row" style="margin-top:12px"><button class="alt" id="cx">Fechar</button><button id="av">📣 Avisar o cliente</button></div>`;
  d.showModal(); $('#cx').onclick = () => d.close(); $('#av').onclick = () => dialogAviso(leadId);
  $('#cvx').innerHTML = await conversaHTML(leadId); $('#cvx').scrollTop = 1e6;
}
const AVISOS = ['✂️ Seu pedido entrou no corte.', '🎨 Seu pedido está na estamparia.', '🧵 Seu pedido está na costura.', '📦 Seu pedido está no acabamento.', '✅ Seu pedido está pronto! Vamos combinar a entrega/retirada.'];
function dialogAviso(leadId, depois) {
  const d = $('#dlg');
  d.innerHTML = `<h2 style="margin-top:0">📣 Avisar o cliente</h2><p class="lead">A mensagem vai para a conversa do cliente no app (ele recebe pelo link de sempre) e o vendedor acompanha.</p>
    <div class="chips">${AVISOS.map((t, i) => `<button class="chip" data-av="${i}">${esc(t.split(' ').slice(0, 5).join(' '))}…</button>`).join('')}</div>
    <textarea id="at" maxlength="2000" placeholder="Escreva o aviso"></textarea>
    <div class="row" style="margin-top:12px"><button class="alt" id="cx">Cancelar</button><button id="ok">Enviar ao cliente</button></div>`;
  d.showModal(); $('#cx').onclick = () => d.close();
  d.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { $('#at').value = AVISOS[+b.dataset.av]; });
  $('#ok').onclick = async () => {
    try { ck(await sb.rpc('hz_fab_avisar_cliente', { p_lead: leadId, p_texto: $('#at').value })); d.close(); toast('Aviso enviado ao cliente'); depois?.(); } catch (e) { toast(e.message); }
  };
}
const cardMini = o => `<div class="card ${o.prioridade ? 'urg' : ''}" data-op="${o.id}" style="cursor:pointer"><div class="top"><div><h3>${esc(o.cliente)}</h3><div class="rz">${esc(o.numero || '')} · ${num(o.total_pecas)} peças · ${NOME_ETAPA[o.etapa] || ''}${o.local ? ' · 📍 ' + esc(o.local) : ''}</div></div>${o.prioridade ? '<span class="tag r">Urgente</span>' : ''}</div><div class="ln">${prazoHTML(o)}</div></div>`;

/* ============ pedidos (OPs) ============ */
async function telaOPs(filtro) {
  filtro = filtro || 'ativas';
  carregando();
  const r = await sb.from('hz_ops').select('*').order('prioridade', { ascending: false }).order('entrega_prevista', { nullsFirst: false }).order('id').limit(500);
  const todas = r.data || [];
  const filtra = f => todas.filter(o => f === 'ativas' ? ATIVAS.includes(o.etapa) || o.etapa === 'pronto'
    : f === 'atrasadas' ? o.entrega_prevista && !['pronto', 'entregue', 'cancelada'].includes(o.etapa) && diasAte(o.entrega_prevista) < 0
    : f === 'semana' ? o.entrega_prevista && !['pronto', 'entregue', 'cancelada'].includes(o.etapa) && diasAte(o.entrega_prevista) >= 0 && diasAte(o.entrega_prevista) <= 3
    : o.etapa === f);
  const lista = filtra(filtro);
  const prog = await progresso(lista.map(o => o.id));
  const abas = [['ativas', 'Na fábrica'], ...ETAPAS.map(([k, i, n]) => [k, `${i} ${n}`]), ['atrasadas', '⚠️ Atrasados'], ['cancelada', '✖ Canceladas']];
  app.innerHTML = `<h1>Pedidos em produção</h1>
  <div class="tabs">${abas.map(([k, n]) => `<button class="sm ${k === filtro ? '' : 'alt'}" data-f="${k}">${n} (${filtra(k).length})</button>`).join('')}</div>
  <div class="acts" style="margin:0 0 10px"><button class="alt sm" id="nv">+ Pedido avulso (fora do Radar)</button></div>
  ${lista.length ? lista.map(o => cardOP(o, prog[o.id] || {})).join('') : '<div class="empty">Nenhum pedido aqui. Os pedidos chegam sozinhos quando o vendedor toca em <b>✅ Fechou</b> no CRM do Radar.</div>'}`;
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => ir('ops/' + b.dataset.f));
  $('#nv').onclick = () => dialogNovaOP();
  app.querySelectorAll('[data-av]').forEach(b => b.onclick = async e => {
    e.stopPropagation();
    const o = todas.find(x => x.id === +b.dataset.av), nx = proxima(o.etapa);
    if (!nx || !confirm(`Passar ${o.numero} para ${NOME_ETAPA[nx]}?`)) return;
    try { ck(await sb.from('hz_ops').update({ etapa: nx }).eq('id', o.id)); toast(`${o.numero}: ${NOME_ETAPA[nx]}`); telaOPs(filtro); } catch (er) { toast(er.message); }
  });
  app.querySelectorAll('[data-op]').forEach(c => c.onclick = () => ir('op/' + c.dataset.op));
}
function cardOP(o, p) {
  const costura = p.costura || 0, nx = proxima(o.etapa);
  return `<div class="card ${o.prioridade ? 'urg' : ''}" data-op="${o.id}" style="cursor:pointer">
    <div class="top"><div><h3>${esc(o.cliente)}</h3><div class="rz">${esc(o.numero)} · ${num(o.total_pecas)} peças</div></div><span class="tag ${o.etapa === 'pronto' ? 'g' : 'b'}">${esc(NOME_ETAPA[o.etapa])}</span></div>
    ${etapasHTML(o.etapa)}
    <div class="ln"><i>📅</i>${prazoHTML(o)}</div>
    ${o.local ? `<div class="ln"><i>📍</i><span>${esc(o.local)}</span></div>` : ''}
    ${o.total_pecas ? `<div class="ln"><i>🧵</i><span>Costura: ${num(costura)} de ${num(o.total_pecas)} (${pct(costura, o.total_pecas)}%)</span></div><div class="barra ${costura >= o.total_pecas ? 'ok' : ''}"><i style="width:${pct(costura, o.total_pecas)}%"></i></div>` : ''}
    ${nx && o.etapa !== 'cancelada' ? `<div class="acts"><button class="sm" data-av="${o.id}">Passar para ${NOME_ETAPA[nx]} ▶</button></div>` : ''}
  </div>`;
}

/* ============ uma OP ============ */
async function telaOP(id) {
  carregando();
  const [ro, rh, rp] = await Promise.all([
    sb.from('hz_ops').select('*').eq('id', id).maybeSingle(),
    sb.from('hz_op_eventos').select('*').eq('op_id', id).order('em', { ascending: false }).limit(60),
    sb.from('hz_producao').select('*').eq('op_id', id).order('em', { ascending: false })]);
  const lotesOP = (await sb.from('hz_fab_lotes').select('*').eq('op_id', id).order('id')).data || [];
  const o = ro.data;
  if (!o) { app.innerHTML = '<div class="empty">Pedido não encontrado.</div>'; return; }
  const prods = rp.data || [], hist = rh.data || [];
  const porSetor = {}; prods.forEach(x => porSetor[x.setor] = (porSetor[x.setor] || 0) + x.quantidade);
  const nomeP = id => PESSOAS.find(p => p.id === id)?.nome || '—';
  let arte = '';
  if (o.arte_url) {
    if (/^https?:/.test(o.arte_url)) arte = o.arte_url;
    else { const s = await sb.storage.from('hz-artes').createSignedUrl(o.arte_url, 3600); arte = s.data?.signedUrl || ''; }
  }
  const tams = [...new Set((o.grade || []).flatMap(g => Object.keys(g.tamanhos || {})))];
  const ORDEM = ['RN', 'BB', '1', '2', '4', '6', '8', '10', '12', '14', '16', 'PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG', 'EG', 'EGG', 'G1', 'G2', 'G3', 'G4'];
  tams.sort((a, b) => (ORDEM.indexOf(a) + 1 || 99) - (ORDEM.indexOf(b) + 1 || 99));
  app.innerHTML = `<button class="back" id="vt">← Voltar</button>
  <h1 style="font-size:21px">${esc(o.cliente)}</h1>
  <p class="lead">${esc(o.numero)} · ${num(o.total_pecas)} peças · ${prazoHTML(o)}</p>
  ${etapasHTML(o.etapa)}
  <label>Etapa</label><div class="chips">${[...ETAPAS, ['cancelada', '✖', 'Cancelada']].map(([k, i, n]) => `<button class="chip ${k === o.etapa ? 'on' : ''}" data-et="${k}">${i} ${n}</button>`).join('')}</div>
  <div class="row" style="margin-top:6px"><div><label>📍 Onde está agora</label><input id="lo" list="locais" maxlength="80" placeholder="Ex.: Mesa 2, Facção da Rita, Estamparia…" value="${esc(o.local || '')}"></div></div>
  <datalist id="locais">${PESSOAS.filter(p => p.ativo).map(p => `<option value="${esc(p.nome)}">`).join('')}<option value="Mesa de corte"><option value="Estamparia"><option value="Expedição"></datalist>
  <div class="row"><div><label>Entrega prevista</label><input id="ep" type="date" value="${o.entrega_prevista || ''}"></div><div><label>Prioridade</label><select id="pr"><option value="0">Normal</option><option value="1" ${o.prioridade ? 'selected' : ''}>🔴 Urgente</option></select></div></div>
  <label>Observações da produção</label><textarea id="ob" maxlength="2000" placeholder="Ex.: gola em ribana azul, etiqueta só nas GG…">${esc(o.obs || '')}</textarea>
  <div class="acts"><button id="sv">Salvar</button></div>

  <h2>📋 O que produzir</h2>
  ${(o.itens || []).length ? (o.itens || []).map(i => `<div class="ln"><i>•</i><span><b>${num(i.quantidade || 0)}</b> × ${esc(i.descricao || i.produto || '')}</span></div>`).join('') : '<div class="lead">Sem itens.</div>'}
  ${tams.length ? `<h2>📏 Grade de tamanhos</h2><div style="overflow-x:auto"><table class="g"><tr><th>Peça</th>${tams.map(t => `<th>${esc(t)}</th>`).join('')}<th>Total</th></tr>
    ${(o.grade || []).map(g => { const t = g.tamanhos || {}; const s = Object.values(t).reduce((a, v) => a + Number(v || 0), 0); return `<tr><td>${esc(g.descricao || '')}${g.obs ? `<br><small style="color:var(--mute)">${esc(g.obs)}</small>` : ''}</td>${tams.map(k => `<td>${t[k] ? num(t[k]) : ''}</td>`).join('')}<td><b>${num(s)}</b></td></tr>`; }).join('')}</table></div>` : '<div class="note">A grade de tamanhos ainda não foi preenchida pelo cliente.</div>'}
  ${arte ? `<h2>🎨 Arte aprovada</h2><a href="${esc(arte)}" target="_blank" rel="noopener"><img class="arte" src="${esc(arte)}" alt="Arte aprovada"></a>` : ''}

  <h2>🏷️ Lotes de corte (${lotesOP.length})</h2>
  ${lotesOP.length ? lotesOP.map(cardLote).join('') : '<div class="lead">Nenhum corte lançado ainda. Cada corte gera um número de lote e mostra com quem ele está.</div>'}
  <div class="acts"><button id="nl">✂️ Novo corte (gera lote)</button></div>

  <h2>🧵 Produção deste pedido</h2>
  ${SETORES.filter(([k]) => k !== 'faccao' || porSetor.faccao).map(([k, n]) => `<div class="ln" style="display:block"><div class="pessoa"><span>${n}</span><span class="meta">${num(porSetor[k] || 0)} de ${num(o.total_pecas)}</span></div><div class="barra ${(porSetor[k] || 0) >= o.total_pecas && o.total_pecas ? 'ok' : ''}"><i style="width:${pct(porSetor[k] || 0, o.total_pecas)}%"></i></div></div>`).join('')}
  <div class="acts"><button id="lc">✂️ Lançar produção deste pedido</button><button class="alt" id="dz">🎨 Mockup / design</button></div>
  ${prods.length ? `<details style="margin-top:10px"><summary style="cursor:pointer;color:var(--mute)">Lançamentos (${prods.length})</summary>${prods.map(x => `<div class="ln"><i>•</i><span>${dataBR(x.dia)} · ${esc(nomeP(x.pessoa_id))} · ${esc(SETORES.find(s => s[0] === x.setor)?.[1] || x.setor)}: <b>${num(x.quantidade)}</b>${x.nota ? ' · ' + esc(x.nota) : ''}</span></div>`).join('')}</details>` : ''}

  ${o.lead_id ? `<h2>💬 Conversa do cliente</h2><details id="cvop"><summary style="cursor:pointer;color:var(--mute)">Ver o que o cliente pediu, artes e áudios</summary><div id="cvopx"><div class="spin">CARREGANDO…</div></div></details>
  <div class="acts"><button class="alt" id="avc">📣 Avisar o cliente</button></div>` : ''}
  <h2>🕓 Histórico</h2>
  ${hist.map(h => `<div class="ln"><i>•</i><span>${new Date(h.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${esc(h.nota || NOME_ETAPA[h.etapa] || '')}${h.local ? ' · 📍 ' + esc(h.local) : ''}</span></div>`).join('') || '<div class="lead">—</div>'}`;
  $('#vt').onclick = () => history.length > 1 ? history.back() : ir('ops');
  let etapa = o.etapa;
  app.querySelectorAll('[data-et]').forEach(b => b.onclick = () => { etapa = b.dataset.et; app.querySelectorAll('[data-et]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#sv').onclick = async () => {
    try {
      ck(await sb.from('hz_ops').update({ etapa, local: $('#lo').value.trim() || null, entrega_prevista: $('#ep').value || null, prioridade: +$('#pr').value, obs: $('#ob').value.trim() || null }).eq('id', o.id));
      toast('Salvo'); telaOP(o.id);
    } catch (er) { toast(er.message); }
  };
  $('#lc').onclick = () => dialogLancar(o.id, () => telaOP(o.id));
  $('#dz').onclick = () => ir('design/novo/' + o.id);
  $('#nl').onclick = () => dialogNovoLote(o.id, () => telaOP(o.id));
  ligarLotes(lotesOP, () => telaOP(o.id));
  if (o.lead_id) {
    $('#cvop').ontoggle = async () => { if ($('#cvop').open && !$('#cvop').dataset.ok) { $('#cvop').dataset.ok = 1; $('#cvopx').innerHTML = await conversaHTML(o.lead_id); } };
    $('#avc').onclick = () => dialogAviso(o.lead_id, () => telaOP(o.id));
  }
}

/* ============ novo pedido avulso ============ */
function dialogNovaOP() {
  const d = $('#dlg');
  d.innerHTML = `<h2 style="margin-top:0">Pedido avulso</h2><p class="lead">Para pedidos que não passaram pelo Radar (balcão, reposição, estoque). Os do Radar chegam sozinhos.</p>
  <label>Cliente / destino *</label><input id="nc" maxlength="120" placeholder="Ex.: Estoque loja, Igreja X">
  <label>O que produzir *</label><textarea id="ni" placeholder="Uma peça por linha: 50 Camisa polo azul&#10;20 Dry fit branca"></textarea>
  <label>Entrega prevista</label><input id="ne" type="date">
  <div class="row" style="margin-top:14px"><button class="alt" id="cx">Cancelar</button><button id="ok">Criar pedido</button></div>`;
  d.showModal(); $('#cx').onclick = () => d.close();
  $('#ok').onclick = async () => {
    const itens = $('#ni').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(\d+)\s*[x×-]?\s*(.+)$/i); return m ? { quantidade: +m[1], descricao: m[2] } : { quantidade: null, descricao: l }; });
    if ($('#nc').value.trim().length < 2 || !itens.length) return toast('Informe o cliente e o que produzir');
    try {
      const r = ck(await sb.from('hz_ops').insert({ cliente: $('#nc').value.trim(), itens, total_pecas: itens.reduce((a, i) => a + (i.quantidade || 0), 0), entrega_prevista: $('#ne').value || null }).select('id').single());
      d.close(); toast('Pedido criado'); ir('op/' + r.data.id);
    } catch (er) { toast(er.message); }
  };
}

/* ============ lançar produção ============ */
async function opsAtivas() {
  const r = await sb.from('hz_ops').select('id,numero,cliente,total_pecas,etapa').in('etapa', [...ATIVAS, 'pronto']).order('entrega_prevista', { nullsFirst: false });
  return r.data || [];
}
async function dialogLancar(opId, depois) {
  const ops = await opsAtivas();
  const ativos = PESSOAS.filter(p => p.ativo);
  if (!ativos.length) return toast('Cadastre a equipe primeiro, em 👥 Equipe');
  const d = $('#dlg');
  d.innerHTML = `<h2 style="margin-top:0">✂️ Lançar produção</h2>
  <label>Quem fez</label><select id="lp">${ativos.map(p => `<option value="${p.id}" data-f="${p.funcao}">${esc(p.nome)} · ${esc(FUNCOES.find(f => f[0] === p.funcao)?.[1] || '')}</option>`).join('')}</select>
  <label>Setor</label><div class="chips" id="ls">${SETORES.map(([k, n]) => `<button class="chip" data-s="${k}">${n}</button>`).join('')}</div>
  <label>Pedido</label><select id="lop"><option value="">— sem pedido (estoque / outros) —</option>${ops.map(o => `<option value="${o.id}" ${o.id === opId ? 'selected' : ''}>${esc(o.numero)} · ${esc(o.cliente)} (${num(o.total_pecas)})</option>`).join('')}</select>
  <label>Quantidade de peças</label><input id="lq" type="number" inputmode="numeric" min="1" max="100000" placeholder="0" style="font-size:24px;font-weight:800;text-align:center">
  <div class="qtd">${[5, 10, 20, 50, 100].map(n => `<button class="alt sm" data-q="${n}">+${n}</button>`).join('')}</div>
  <div class="row"><div><label>Dia</label><input id="ld" type="date" value="${hojeISO()}" max="${hojeISO()}"></div></div>
  <label>Observação (opcional)</label><input id="ln" maxlength="200" placeholder="Ex.: 3 peças com defeito na gola">
  <div class="row" style="margin-top:14px"><button class="alt" id="cx">Fechar</button><button id="ok">Lançar</button></div>`;
  d.showModal();
  let setor = null;
  const marcaSetor = s => { setor = s; d.querySelectorAll('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === s)); };
  const pelaFuncao = () => { const f = $('#lp').selectedOptions[0]?.dataset.f; marcaSetor(SETORES.some(s => s[0] === f) ? f : 'costura'); };
  pelaFuncao(); $('#lp').onchange = pelaFuncao;
  d.querySelectorAll('[data-s]').forEach(b => b.onclick = () => marcaSetor(b.dataset.s));
  d.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { $('#lq').value = (+$('#lq').value || 0) + +b.dataset.q; });
  $('#cx').onclick = () => { d.close(); depois?.(); };
  $('#ok').onclick = async () => {
    const q = Math.round(+$('#lq').value);
    if (!(q >= 1)) return toast('Informe a quantidade');
    try {
      ck(await sb.from('hz_producao').insert({ pessoa_id: +$('#lp').value, setor, op_id: $('#lop').value ? +$('#lop').value : null, quantidade: q, dia: $('#ld').value || hojeISO(), nota: $('#ln').value.trim() || null }));
      toast(`${num(q)} peças lançadas para ${$('#lp').selectedOptions[0].textContent.split(' · ')[0]}`);
      $('#lq').value = ''; $('#ln').value = '';
    } catch (er) { toast(er.message); }
  };
}
async function telaLancar() {
  carregando();
  const dia = hojeISO();
  const r = await sb.from('hz_producao').select('*').eq('dia', dia).order('em', { ascending: false });
  const lst = r.data || [];
  const opIds = [...new Set(lst.map(x => x.op_id).filter(Boolean))];
  const ro = opIds.length ? await sb.from('hz_ops').select('id,numero,cliente').in('id', opIds) : { data: [] };
  const opN = Object.fromEntries((ro.data || []).map(o => [o.id, `${o.numero} · ${o.cliente}`]));
  const nomeP = id => PESSOAS.find(p => p.id === id)?.nome || '—';
  app.innerHTML = `<h1>Lançar produção</h1><p class="lead">Cada lançamento soma na meta do dia da pessoa e no andamento do pedido.</p>
  <button id="nv" style="width:100%">✂️ Novo lançamento</button>
  <h2>Hoje (${dataBR(dia)}) · ${num(lst.reduce((a, x) => a + x.quantidade, 0))} peças</h2>
  ${lst.length ? lst.map(x => `<div class="card"><div class="pessoa"><div><b>${esc(nomeP(x.pessoa_id))}</b> · ${esc(SETORES.find(s => s[0] === x.setor)?.[1] || x.setor)}<div class="rz">${x.op_id ? esc(opN[x.op_id] || '') : 'sem pedido'}${x.nota ? ' · ' + esc(x.nota) : ''}</div></div><div style="text-align:right"><span class="val">${num(x.quantidade)}</span><br><button class="back" data-del="${x.id}" style="font-size:12px">desfazer</button></div></div></div>`).join('')
    : '<div class="empty">Nada lançado hoje ainda.</div>'}`;
  $('#nv').onclick = () => dialogLancar(null, telaLancar);
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('Desfazer este lançamento?')) return;
    try { ck(await sb.from('hz_producao').delete().eq('id', +b.dataset.del)); toast('Desfeito'); telaLancar(); } catch (er) { toast(er.message); }
  });
}

/* ============ equipe de produção: costureiros(as), facções e demais ============ */
const ehFaccao = p => p.vinculo === 'faccao' || p.funcao === 'faccao';
const ehCostura = p => !ehFaccao(p) && p.funcao === 'costura';
async function telaEquipe() {
  carregando();
  await carregarPessoas();
  const [r, rl] = await Promise.all([sb.from('hz_producao').select('pessoa_id,quantidade').eq('dia', hojeISO()),
    sb.from('hz_fab_lotes').select('responsavel_id,quantidade,previsto_em').eq('status', 'fora')]);
  const hoje = {}; (r.data || []).forEach(x => hoje[x.pessoa_id] = (hoje[x.pessoa_id] || 0) + x.quantidade);
  const comEla = {}; (rl.data || []).forEach(x => { const c = (comEla[x.responsavel_id] ||= { lotes: 0, pecas: 0, atr: 0 }); c.lotes++; c.pecas += x.quantidade; if (x.previsto_em && diasAte(x.previsto_em) < 0) c.atr++; });
  const card = p => { const c = comEla[p.id]; return `<div class="card" style="${p.ativo ? '' : 'opacity:.55'}"><div class="top"><div><h3>${ehFaccao(p) ? '🏠 ' : ''}${esc(p.nome)}</h3><div class="rz">${ehFaccao(p) ? 'Facção' + (p.contato ? ' · ' + esc(p.contato) : '') : esc(FUNCOES.find(f => f[0] === p.funcao)?.[1] || '') + ' · ' + esc(VINCULOS.find(v => v[0] === p.vinculo)?.[1] || '')}${p.ativo ? '' : ' · inativa'}</div></div><button class="alt sm" data-ed="${p.id}">Editar</button></div>
    ${c ? `<div class="ln" data-cq="1" style="cursor:pointer"><i>🏷️</i><span>Com ${ehFaccao(p) ? 'a facção' : 'ela'} agora: <b>${c.lotes} lote${c.lotes > 1 ? 's' : ''} · ${num(c.pecas)} peças</b>${c.atr ? ` · <span style="color:#ffb4a9;font-weight:700">${c.atr} atrasado${c.atr > 1 ? 's' : ''}</span>` : ''}</span></div>` : ''}
    ${ehFaccao(p) && p.endereco ? `<div class="ln"><i>📍</i><span>${esc(p.endereco)}</span></div>` : ''}
    ${p.telefone ? `<div class="ln"><i>📞</i><span><a href="https://wa.me/55${esc(p.telefone.replace(/^55/, ''))}" target="_blank" rel="noopener">${esc(p.telefone)}</a></span></div>` : ''}
    <div class="ln"><i>🎯</i><span>Hoje: <b>${num(hoje[p.id] || 0)}</b>${p.meta_dia ? ` de ${num(p.meta_dia)} (meta)` : ' peças'}${p.valor_peca != null ? ` · ${reais(p.valor_peca)} por peça` : ''}</span></div>
    ${p.meta_dia ? `<div class="barra ${(hoje[p.id] || 0) >= p.meta_dia ? 'ok' : ''}"><i style="width:${pct(hoje[p.id] || 0, p.meta_dia)}%"></i></div>` : ''}</div>`; };
  const grupos = [['🧵 Costureiros(as)', PESSOAS.filter(ehCostura)], ['🏠 Facções', PESSOAS.filter(ehFaccao)], ['✂️ Corte, estamparia, acabamento e outros', PESSOAS.filter(p => !ehFaccao(p) && !ehCostura(p))]];
  app.innerHTML = `<h1>Equipe de produção</h1><p class="lead">Costureiros(as), facções e o resto da equipe. Não precisam ter login: quem lança é o encarregado. Cada lote de corte mostra com quem está.</p>
  <div class="acts" style="margin-top:0"><button id="nc">🧵 Cadastrar costureiro(a)</button><button id="nf">🏠 Cadastrar facção</button><button class="alt" id="nv">+ Outra função</button></div>
  ${PESSOAS.length ? grupos.filter(g => g[1].length).map(([t, l]) => `<h2>${t} (${l.length})</h2>${l.map(card).join('')}`).join('') : '<div class="empty">Ninguém cadastrado ainda.</div>'}`;
  $('#nc').onclick = () => dialogPessoa(null, 'costura');
  $('#nf').onclick = () => dialogPessoa(null, 'faccao');
  $('#nv').onclick = () => dialogPessoa(null, 'outros');
  app.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const p = PESSOAS.find(p => p.id === +b.dataset.ed); dialogPessoa(p, ehFaccao(p) ? 'faccao' : ehCostura(p) ? 'costura' : 'outros'); });
  app.querySelectorAll('[data-cq]').forEach(c => c.onclick = () => ir('lotes/fora'));
}
function dialogPessoa(p, tipo) {
  const d = $('#dlg'); const fac = tipo === 'faccao';
  p = p || (fac ? { ativo: true, funcao: 'faccao', vinculo: 'faccao' } : tipo === 'costura' ? { ativo: true, funcao: 'costura', vinculo: 'interna' } : { ativo: true, funcao: 'corte', vinculo: 'interna' });
  const titulo = fac ? 'facção' : tipo === 'costura' ? 'costureiro(a)' : 'pessoa';
  d.innerHTML = `<h2 style="margin-top:0">${p.id ? 'Editar' : 'Cadastrar'} ${titulo}</h2>
  <label>${fac ? 'Nome da facção *' : 'Nome *'}</label><input id="pn" maxlength="80" value="${esc(p.nome || '')}" placeholder="${fac ? 'Ex.: Facção da Rita' : ''}">
  ${fac ? `<label>Responsável</label><input id="pc" maxlength="80" value="${esc(p.contato || '')}" placeholder="Quem cuida da facção">
  <label>Endereço</label><input id="pe" maxlength="160" value="${esc(p.endereco || '')}" placeholder="Rua, bairro, cidade">`
  : `<div class="row">${tipo === 'costura' ? '' : `<div><label>Função</label><select id="pf">${FUNCOES.filter(f => f[0] !== 'faccao').map(([k, n]) => `<option value="${k}" ${k === p.funcao ? 'selected' : ''}>${n}</option>`).join('')}</select></div>`}
  <div><label>Vínculo</label><select id="pv">${VINCULOS.filter(v => v[0] !== 'faccao').map(([k, n]) => `<option value="${k}" ${k === p.vinculo ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>`}
  <label>WhatsApp</label><input id="pt" inputmode="tel" value="${esc(p.telefone || '')}">
  <div class="row"><div><label>${fac ? 'Capacidade por dia (peças)' : 'Meta por dia (peças)'}</label><input id="pm" type="number" inputmode="numeric" min="0" value="${p.meta_dia ?? ''}"></div>
  <div><label>Valor por peça (R$)</label><input id="pp" inputmode="decimal" placeholder="ex.: 1,20" value="${p.valor_peca != null ? String(p.valor_peca).replace('.', ',') : ''}"></div></div>
  <label class="check"><input type="checkbox" id="pa" ${p.ativo ? 'checked' : ''}> Ativa (aparece no lançamento e no envio de lotes)</label>
  <div class="row" style="margin-top:6px"><button class="alt" id="cx">Cancelar</button><button id="ok">Salvar</button></div>`;
  d.showModal(); $('#cx').onclick = () => d.close();
  $('#ok').onclick = async () => {
    const nome = $('#pn').value.trim().replace(/\s+/g, ' ');
    if (nome.length < 2) return toast('Informe o nome');
    const vp = $('#pp').value.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '');
    const dados = { nome, funcao: fac ? 'faccao' : tipo === 'costura' ? 'costura' : $('#pf').value, vinculo: fac ? 'faccao' : $('#pv').value,
      telefone: $('#pt').value.replace(/\D/g, '') || null, contato: fac ? ($('#pc').value.trim() || null) : p.contato ?? null, endereco: fac ? ($('#pe').value.trim() || null) : p.endereco ?? null,
      meta_dia: $('#pm').value === '' ? null : Math.max(0, Math.round(+$('#pm').value)), valor_peca: vp === '' ? null : Number(vp), ativo: $('#pa').checked };
    try {
      ck(p.id ? await sb.from('hz_fab_pessoas').update(dados).eq('id', p.id) : await sb.from('hz_fab_pessoas').insert(dados));
      d.close(); toast('Salvo'); await carregarPessoas(); rota();
    } catch (er) { toast(er.message); }
  };
}

/* ============ lotes de corte: número do lote e com quem está ============ */
const ST_LOTE = { cortado: ['✂️ Cortado', 'b'], fora: ['🧵 Na costura / facção', 'g'], devolvido: ['↩️ Devolvido (conferir)', 'b'], conferido: ['✅ Conferido', ''] };
const nomePessoa = id => PESSOAS.find(p => p.id === id)?.nome || '—';
const pessoaEnvio = () => PESSOAS.filter(p => p.ativo && (ehFaccao(p) || ehCostura(p)));
function comQuemHTML(fora) {
  const G = {}; fora.forEach(l => { const g = (G[l.responsavel_id || 0] ||= { lotes: 0, pecas: 0, atr: 0 }); g.lotes++; g.pecas += l.quantidade; if (l.previsto_em && diasAte(l.previsto_em) < 0) g.atr++; });
  return Object.entries(G).sort((a, b) => b[1].pecas - a[1].pecas).map(([id, g]) => { const p = PESSOAS.find(x => x.id === +id);
    return `<div class="card" data-cq="1" style="cursor:pointer"><div class="pessoa"><b>${p && ehFaccao(p) ? '🏠 ' : '🧵 '}${esc(p?.nome || 'Sem responsável')}</b><span class="meta">${g.lotes} lote${g.lotes > 1 ? 's' : ''} · ${num(g.pecas)} peças</span></div>${g.atr ? `<div class="rz" style="color:#ffb4a9;font-weight:700">⚠️ ${g.atr} lote${g.atr > 1 ? 's' : ''} passou da data de volta</div>` : ''}</div>`; }).join('');
}
function cardLote(l) {
  const [st, cor] = ST_LOTE[l.status] || [l.status, ''];
  const atr = l.status === 'fora' && l.previsto_em && diasAte(l.previsto_em) < 0;
  return `<div class="card" style="${atr ? 'border-color:#5b231d' : ''}"><div class="top"><div><h3 style="font-family:ui-monospace,monospace;letter-spacing:.04em">🏷️ ${esc(l.numero)}</h3>
    <div class="rz">${l.op_cliente ? esc(l.op_cliente) + ' · ' : ''}${esc(l.descricao)} · <b>${num(l.quantidade)}</b> peças${l.tamanhos ? ' · ' + esc(l.tamanhos) : ''}</div></div><span class="tag ${cor}">${st}</span></div>
    <div class="ln"><i>✂️</i><span>Cortado em ${dataBR(l.cortado_em)}${l.cortado_por ? ' por ' + esc(nomePessoa(l.cortado_por)) : ''}</span></div>
    ${l.responsavel_id ? `<div class="ln"><i>📍</i><span>${l.status === 'fora' ? 'Está com' : 'Ficou com'} <b>${esc(nomePessoa(l.responsavel_id))}</b>${l.enviado_em ? ' desde ' + dataBR(l.enviado_em) : ''}${l.previsto_em && l.status === 'fora' ? ` · volta ${dataBR(l.previsto_em)}${atr ? ` <b style="color:#ffb4a9">(${-diasAte(l.previsto_em)} dia${diasAte(l.previsto_em) < -1 ? 's' : ''} atrasado)</b>` : ''}` : ''}</span></div>` : ''}
    ${l.devolvido_em ? `<div class="ln"><i>↩️</i><span>Voltou em ${dataBR(l.devolvido_em)}: <b>${num(l.qtd_devolvida || 0)}</b> peças${l.defeitos ? ` · ${num(l.defeitos)} com defeito` : ''}${l.qtd_devolvida != null && l.qtd_devolvida < l.quantidade ? ` · <b style="color:#ffb4a9">faltam ${num(l.quantidade - l.qtd_devolvida)}</b>` : ''}</span></div>` : ''}
    ${l.obs ? `<div class="ln"><i>📝</i><span>${esc(l.obs)}</span></div>` : ''}
    <div class="acts">${l.status === 'cortado' ? `<button class="sm" data-le="${l.id}">📤 Enviar para costura / facção</button>` : ''}
    ${l.status === 'fora' ? `<button class="sm" data-ld="${l.id}">↩️ Registrar devolução</button><button class="alt sm" data-le="${l.id}">🔁 Trocar responsável</button>` : ''}
    ${l.status === 'devolvido' ? `<button class="sm" data-lc="${l.id}">✅ Conferido</button>` : ''}
    ${l.op_id && !location.hash.startsWith('#op/') ? `<button class="alt sm" data-lop="${l.op_id}">📦 Ver pedido</button>` : ''}</div></div>`;
}
function ligarLotes(lotes, recarregar) {
  const acha = id => lotes.find(l => l.id === +id);
  app.querySelectorAll('[data-le]').forEach(b => b.onclick = () => dialogEnviarLote(acha(b.dataset.le), recarregar));
  app.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => dialogDevolucao(acha(b.dataset.ld), recarregar));
  app.querySelectorAll('[data-lop]').forEach(b => b.onclick = () => ir('op/' + b.dataset.lop));
  app.querySelectorAll('[data-lc]').forEach(b => b.onclick = async () => {
    try { ck(await sb.from('hz_fab_lotes').update({ status: 'conferido' }).eq('id', +b.dataset.lc)); toast('Lote conferido'); recarregar(); } catch (e) { toast(e.message); }
  });
}
async function telaLotes(filtro) {
  filtro = filtro || 'fora';
  carregando();
  const r = await sb.from('hz_fab_lotes').select('*').order('id', { ascending: false }).limit(400);
  const todos = r.data || [];
  const opIds = [...new Set(todos.map(l => l.op_id).filter(Boolean))];
  const ro = opIds.length ? await sb.from('hz_ops').select('id,numero,cliente').in('id', opIds) : { data: [] };
  const OPN = Object.fromEntries((ro.data || []).map(o => [o.id, `${o.numero} · ${o.cliente}`]));
  todos.forEach(l => l.op_cliente = l.op_id ? OPN[l.op_id] : 'Sem pedido (estoque)');
  const busca = (sessionStorage.getItem('fab_lote_q') || '').toUpperCase();
  const filtra = f => todos.filter(l => (f === 'todos' || l.status === f) && (!busca || (l.numero + ' ' + l.op_cliente + ' ' + l.descricao + ' ' + nomePessoa(l.responsavel_id)).toUpperCase().includes(busca)));
  const abas = [['fora', '🧵 Com quem está'], ['cortado', '✂️ Cortados (a enviar)'], ['devolvido', '↩️ A conferir'], ['conferido', '✅ Conferidos'], ['todos', 'Todos']];
  const lista = filtra(filtro);
  app.innerHTML = `<h1>Lotes de corte</h1><p class="lead">Cada corte ganha um número de lote. Assim você sabe em que costureira ou facção está cada parte do pedido, quando saiu e quando volta.</p>
  <button id="nl" style="width:100%">✂️ Novo corte (gera número de lote)</button>
  <input id="lq" placeholder="🔎 Buscar por lote, cliente, peça ou costureira" value="${esc(busca)}" style="margin-top:10px">
  <div class="tabs" style="margin-top:10px">${abas.map(([k, n]) => `<button class="sm ${k === filtro ? '' : 'alt'}" data-f="${k}">${n} (${filtra(k).length})</button>`).join('')}</div>
  ${filtro === 'fora' && lista.length ? comQuemHTML(lista) + '<h2>Lotes fora</h2>' : ''}
  ${lista.length ? lista.map(cardLote).join('') : '<div class="empty">Nenhum lote aqui.</div>'}`;
  $('#nl').onclick = () => dialogNovoLote(null, () => telaLotes(filtro));
  $('#lq').onchange = () => { sessionStorage.setItem('fab_lote_q', $('#lq').value.trim()); telaLotes(filtro); };
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => ir('lotes/' + b.dataset.f));
  app.querySelectorAll('[data-cq]').forEach(c => c.onclick = () => {});
  ligarLotes(lista, () => telaLotes(filtro));
}
const somaDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
function opcoesEnvio(sel) {
  const l = pessoaEnvio();
  const g = (t, arr) => arr.length ? `<optgroup label="${t}">${arr.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</optgroup>` : '';
  return g('Costureiros(as)', l.filter(ehCostura)) + g('Facções', l.filter(ehFaccao));
}
async function marcarLocalOP(opId, quem, numero) {
  if (!opId || !quem) return;
  await sb.from('hz_ops').update({ local: `${quem} · lote ${numero}` }).eq('id', opId);
}
async function dialogNovoLote(opId, depois) {
  const ops = await opsAtivas();
  const op = ops.find(o => o.id === opId);
  const it0 = op ? ((await sb.from('hz_ops').select('itens').eq('id', opId).maybeSingle()).data?.itens || [])[0] : null;
  const cortadores = PESSOAS.filter(p => p.ativo && !ehFaccao(p));
  const d = $('#dlg');
  d.innerHTML = `<h2 style="margin-top:0">✂️ Novo corte</h2><p class="lead">O número do lote é gerado na hora (ex.: L${hojeISO().slice(2, 4)}${hojeISO().slice(5, 7)}-001). Escreva esse número no pacote cortado.</p>
  <label>Pedido</label><select id="nlo"><option value="">— sem pedido (estoque / outros) —</option>${ops.map(o => `<option value="${o.id}" ${o.id === opId ? 'selected' : ''}>${esc(o.numero)} · ${esc(o.cliente)} (${num(o.total_pecas)})</option>`).join('')}</select>
  <label>O que foi cortado *</label><input id="ldsc" maxlength="160" placeholder="Ex.: Camisa dry fit azul, frente e costas" value="${esc(it0?.descricao || '')}">
  <div class="row"><div><label>Quantidade de peças *</label><input id="lqt" type="number" inputmode="numeric" min="1" placeholder="0" style="font-weight:800"></div><div><label>Dia do corte</label><input id="ldt" type="date" value="${hojeISO()}" max="${hojeISO()}"></div></div>
  <label>Tamanhos (opcional)</label><input id="ltm" maxlength="160" placeholder="Ex.: P 10 · M 20 · G 15 · GG 5">
  <label>Quem cortou</label><select id="lcp"><option value="">—</option>${cortadores.map(p => `<option value="${p.id}" ${p.funcao === 'corte' ? 'selected' : ''}>${esc(p.nome)}</option>`).join('')}</select>
  <label class="check"><input type="checkbox" id="lpc" checked> Lançar também na produção do corte (meta e pagamento de quem cortou)</label>
  <h3 style="margin:14px 0 4px">📤 Já vai para a costura?</h3>
  <div class="row"><div><label>Enviar para</label><select id="lrs"><option value="">— ainda não (fica como cortado) —</option>${opcoesEnvio()}</select></div><div><label>Volta até</label><input id="lpv" type="date" value="${somaDias(hojeISO(), 3)}"></div></div>
  <label>Observação</label><input id="lob" maxlength="200" placeholder="Ex.: levar a ribana junto">
  <div class="row" style="margin-top:14px"><button class="alt" id="cx">Cancelar</button><button id="ok">Gerar lote</button></div>`;
  d.showModal(); $('#cx').onclick = () => d.close();
  $('#ok').onclick = async () => {
    const q = Math.round(+$('#lqt').value), desc = $('#ldsc').value.trim();
    if (desc.length < 2) return toast('Diga o que foi cortado');
    if (!(q >= 1)) return toast('Informe a quantidade');
    const resp = $('#lrs').value ? +$('#lrs').value : null, opv = $('#nlo').value ? +$('#nlo').value : null, cp = $('#lcp').value ? +$('#lcp').value : null;
    try {
      const r = ck(await sb.from('hz_fab_lotes').insert({ op_id: opv, descricao: desc, quantidade: q, tamanhos: $('#ltm').value.trim() || null, cortado_em: $('#ldt').value || hojeISO(), cortado_por: cp,
        responsavel_id: resp, status: resp ? 'fora' : 'cortado', enviado_em: resp ? hojeISO() : null, previsto_em: resp ? ($('#lpv').value || null) : null, obs: $('#lob').value.trim() || null }).select('*').single());
      if (cp && $('#lpc').checked) await sb.from('hz_producao').insert({ pessoa_id: cp, setor: 'corte', op_id: opv, quantidade: q, dia: $('#ldt').value || hojeISO(), nota: 'Lote ' + r.data.numero });
      if (resp) await marcarLocalOP(opv, nomePessoa(resp), r.data.numero);
      d.innerHTML = `<h2 style="margin-top:0">Lote gerado</h2><div style="font:800 40px ui-monospace,monospace;letter-spacing:.06em;text-align:center;margin:16px 0;color:var(--neon)">${esc(r.data.numero)}</div>
        <p class="lead" style="text-align:center">${num(q)} peças · ${esc(desc)}${resp ? `<br>com <b>${esc(nomePessoa(resp))}</b>` : ''}</p><p class="lead" style="text-align:center">Escreva este número no pacote ou na etiqueta do corte.</p>
        <div class="row"><button id="ok2" style="width:100%">Pronto</button></div>`;
      $('#ok2').onclick = () => { d.close(); depois?.(); };
    } catch (er) { toast(er.message); }
  };
}
function dialogEnviarLote(l, depois) {
  if (!pessoaEnvio().length) return toast('Cadastre costureiros(as) ou facções em 👥 Equipe');
  const d = $('#dlg');
  d.innerHTML = `<h2 style="margin-top:0">📤 Lote ${esc(l.numero)}</h2><p class="lead">${esc(l.descricao)} · ${num(l.quantidade)} peças</p>
  <label>Enviar para</label><select id="er">${opcoesEnvio(l.responsavel_id)}</select>
  <div class="row"><div><label>Saiu em</label><input id="ee" type="date" value="${l.enviado_em || hojeISO()}" max="${hojeISO()}"></div><div><label>Volta até</label><input id="ep2" type="date" value="${l.previsto_em || somaDias(hojeISO(), 3)}"></div></div>
  <div class="row" style="margin-top:14px"><button class="alt" id="cx">Cancelar</button><button id="ok">Confirmar envio</button></div>`;
  d.showModal(); $('#cx').onclick = () => d.close();
  $('#ok').onclick = async () => {
    const resp = +$('#er').value;
    try {
      ck(await sb.from('hz_fab_lotes').update({ responsavel_id: resp, status: 'fora', enviado_em: $('#ee').value || hojeISO(), previsto_em: $('#ep2').value || null }).eq('id', l.id));
      await marcarLocalOP(l.op_id, nomePessoa(resp), l.numero);
      d.close(); toast(`Lote ${l.numero} com ${nomePessoa(resp)}`); depois?.();
    } catch (er) { toast(er.message); }
  };
}
function dialogDevolucao(l, depois) {
  const p = PESSOAS.find(x => x.id === l.responsavel_id);
  const d = $('#dlg');
  d.innerHTML = `<h2 style="margin-top:0">↩️ Devolução do lote ${esc(l.numero)}</h2><p class="lead">${esc(l.descricao)} · saíram ${num(l.quantidade)} peças com ${esc(p?.nome || '—')}</p>
  <div class="row"><div><label>Peças que voltaram</label><input id="dq" type="number" inputmode="numeric" min="0" value="${l.quantidade}" style="font-weight:800"></div><div><label>Com defeito</label><input id="dd" type="number" inputmode="numeric" min="0" value="0"></div></div>
  <label>Dia da devolução</label><input id="dt" type="date" value="${hojeISO()}" max="${hojeISO()}">
  ${p ? `<label class="check"><input type="checkbox" id="dl" checked> Lançar na produção de ${esc(p.nome)} (meta e valor por peça${p.valor_peca != null ? ': ' + reais(p.valor_peca) : ''})</label>` : ''}
  <label>Observação</label><input id="do" maxlength="200" value="${esc(l.obs || '')}">
  <div class="row" style="margin-top:14px"><button class="alt" id="cx">Cancelar</button><button id="ok">Registrar</button></div>`;
  d.showModal(); $('#cx').onclick = () => d.close();
  $('#ok').onclick = async () => {
    const q = Math.max(0, Math.round(+$('#dq').value)), df = Math.max(0, Math.round(+$('#dd').value || 0)), dia = $('#dt').value || hojeISO();
    try {
      ck(await sb.from('hz_fab_lotes').update({ status: 'devolvido', devolvido_em: dia, qtd_devolvida: q, defeitos: df || null, obs: $('#do').value.trim() || null }).eq('id', l.id));
      if (p && $('#dl')?.checked && q - df > 0) await sb.from('hz_producao').insert({ pessoa_id: p.id, setor: ehFaccao(p) ? 'faccao' : 'costura', op_id: l.op_id, quantidade: q - df, dia, nota: 'Lote ' + l.numero + (df ? ` (${df} com defeito)` : '') });
      if (l.op_id) await sb.from('hz_ops').update({ local: `Fábrica · lote ${l.numero} voltou` }).eq('id', l.op_id);
      d.close(); toast(`Lote ${l.numero}: ${num(q)} peças voltaram`); depois?.();
    } catch (er) { toast(er.message); }
  };
}

/* ============ relatório: produção por pessoa e valor por peça ============ */
async function telaRelatorio() {
  const hoje = hojeISO(), ini = new Date(hoje + 'T12:00:00');
  const seg = new Date(ini); seg.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));
  const per = { de: seg.toISOString().slice(0, 10), ate: hoje, ...(JSON.parse(sessionStorage.getItem('fab_rel') || '{}')) };
  app.innerHTML = `<h1>Relatório de produção</h1><p class="lead">Peças por pessoa no período e o valor a pagar por produção (para quem tem valor por peça).</p>
  <div class="row"><div><label>De</label><input id="rd" type="date" value="${per.de}"></div><div><label>Até</label><input id="ra" type="date" value="${per.ate}"></div></div>
  <div class="chips" style="margin-top:8px"><button class="chip" data-p="hoje">Hoje</button><button class="chip" data-p="semana">Esta semana</button><button class="chip" data-p="mes">Este mês</button><button class="chip" data-p="mesp">Mês passado</button></div>
  <div id="rr"><div class="spin">CARREGANDO…</div></div>`;
  const atual = async () => {
    const de = $('#rd').value, ate = $('#ra').value; sessionStorage.setItem('fab_rel', JSON.stringify({ de, ate }));
    const r = await sb.from('hz_producao').select('pessoa_id,setor,quantidade,dia').gte('dia', de).lte('dia', ate).limit(20000);
    const L = r.data || [];
    const pp = {}; L.forEach(x => { const k = x.pessoa_id || 0; (pp[k] ||= { total: 0, dias: new Set(), set: {} }); pp[k].total += x.quantidade; pp[k].dias.add(x.dia); pp[k].set[x.setor] = (pp[k].set[x.setor] || 0) + x.quantidade; });
    const linhas = Object.entries(pp).map(([id, v]) => { const p = PESSOAS.find(x => x.id === +id) || { nome: 'Sem pessoa' }; const valor = p.valor_peca != null ? v.total * p.valor_peca : null; const media = v.total / v.dias.size;
      return { p, v, valor, media }; }).sort((a, b) => b.v.total - a.v.total);
    const totalP = linhas.reduce((a, l) => a + l.v.total, 0), totalV = linhas.reduce((a, l) => a + (l.valor || 0), 0);
    $('#rr').innerHTML = `<div class="stat" style="margin-top:12px"><div><b>${num(totalP)}</b><span>peças no período</span></div><div><b>${reais(totalV)}</b><span>a pagar por produção</span></div></div>
    ${linhas.length ? linhas.map(l => `<div class="card"><div class="pessoa"><b>${esc(l.p.nome)}</b><span class="val">${num(l.v.total)}<em>peças</em></span></div>
      <div class="rz">${Object.entries(l.v.set).map(([s, q]) => `${esc(SETORES.find(x => x[0] === s)?.[1] || s)}: ${num(q)}`).join(' · ')}</div>
      <div class="ln"><i>📆</i><span>${l.v.dias.size} dia${l.v.dias.size > 1 ? 's' : ''} com produção · média ${num(Math.round(l.media))}/dia${l.p.meta_dia ? ` · meta ${num(l.p.meta_dia)}/dia (${pct(l.media, l.p.meta_dia)}%)` : ''}</span></div>
      ${l.valor != null ? `<div class="ln"><i>💰</i><span>${num(l.v.total)} × ${reais(l.p.valor_peca)} = <b>${reais(l.valor)}</b></span></div>` : ''}</div>`).join('') : '<div class="empty">Nenhuma produção lançada no período.</div>'}
    ${linhas.length ? '<div class="acts"><button class="alt" id="csv">⬇️ Baixar planilha (CSV)</button></div>' : ''}
    <div class="note">O valor é calculado pelas peças lançadas × valor por peça cadastrado. Serve de conferência; o pagamento e as obrigações trabalhistas seguem o que for combinado com cada pessoa e com o seu contador.</div>`;
    const bt = $('#csv'); if (bt) bt.onclick = () => {
      const csv = ['Pessoa;Peças;Dias;Média/dia;Meta/dia;Valor por peça;Valor', ...linhas.map(l => [l.p.nome, l.v.total, l.v.dias.size, Math.round(l.media), l.p.meta_dia ?? '', l.p.valor_peca ?? '', l.valor != null ? l.valor.toFixed(2).replace('.', ',') : ''].join(';'))].join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); a.download = `Producao ${de} a ${ate}.csv`; document.body.append(a); a.click(); a.remove();
    };
  };
  $('#rd').onchange = atual; $('#ra').onchange = atual;
  app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const h = new Date(hoje + 'T12:00:00'), f = d => d.toISOString().slice(0, 10);
    if (b.dataset.p === 'hoje') { $('#rd').value = hoje; $('#ra').value = hoje; }
    if (b.dataset.p === 'semana') { $('#rd').value = per.de === seg.toISOString().slice(0, 10) ? per.de : seg.toISOString().slice(0, 10); $('#ra').value = hoje; }
    if (b.dataset.p === 'mes') { $('#rd').value = hoje.slice(0, 8) + '01'; $('#ra').value = hoje; }
    if (b.dataset.p === 'mesp') { const a = new Date(h.getFullYear(), h.getMonth() - 1, 1, 12), z = new Date(h.getFullYear(), h.getMonth(), 0, 12); $('#rd').value = f(a); $('#ra').value = f(z); }
    atual();
  });
  atual();
}

window.FAB = { conversa: dialogConversa, aviso: dialogAviso };
if (!EMBUTIDO && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
iniciar();
