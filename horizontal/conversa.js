/* Radar Horizontal · Conversa com o cliente dentro do app + avisos no celular
   - Equipe: #conversa/<id do cliente no CRM> (vendedor vê os clientes dele; admin vê todos, com o nome de quem atende)
   - Cliente: ?chat=<token> — página pública, sem login. Vê orçamento, Pix, grade e artes; aprova a arte; responde.
   - Avisos (Web Push): cada aparelho se inscreve em hz_push; quem dispara é o banco (função push-hz).
   Usa as funções globais do index.html (sb, ME, esc, reais, toast, editorOrcamento, dialogPix, dialogGrade…). */
'use strict';
window.CONVERSA = (() => {
  const VAPID_PUB = 'BEK2OarXGef_h50WSyPIPpAYBk0lyktrjP-iTQ5gFXQ_h-9cqYIZWjieJUDZsDEGku80zWyhQoO3UK7BpOzRFcU';
  const linkChat = l => location.origin + location.pathname + '?chat=' + l.token;
  const primeiro = n => String(n || '').trim().split(/\s+/)[0] || 'Equipe';
  const hora = iso => { const d = new Date(iso); const hoje = new Date().toDateString() === d.toDateString(); return hoje ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  const quebra = t => esc(t).replace(/\n/g, '<br>');
  let timer = null;
  const parar = () => { if (timer) clearInterval(timer); timer = null; };
  window.addEventListener('hashchange', parar);

  // ---------- gravar na conversa (equipe) ----------
  async function postar(l, tipo, texto, dados) {
    const r = await sb.from('hz_mensagens').insert({ lead_id: l.id, autor: 'vendedor', perfil: ME.id, tipo, texto: String(texto).slice(0, 4000), dados: dados || null });
    if (r.error) { toast('Não ficou registrado na conversa: ' + r.error.message); return false; }
    return true;
  }

  // ---------- cartões especiais (orçamento, Pix, grade, arte) ----------
  function cartao(m, lado, token) {
    const d = m.dados || {};
    if (m.tipo === 'orcamento') return `<div class="cvcard"><b>🧾 Orçamento ${esc(d.numero || '')}</b>
      ${(d.itens || []).map(i => `<div class="cvit"><span>${esc(linhaItem(i))}</span><span>${reais(i.valor_unit)} un.</span></div>`).join('')}
      <div class="cvit" style="font-weight:800"><span>Total</span><span>${reais(d.total)}</span></div>
      <small>${d.validade ? `Válido por ${d.validade} dias.` : ''}${d.entrada_pct ? ` Entrada de ${d.entrada_pct}%: ${reais(d.total * d.entrada_pct / 100)}.` : ''}</small>
      ${d.condicoes ? `<details><summary>Condições</summary><small>${quebra(d.condicoes)}</small></details>` : ''}</div>`;
    if (m.tipo === 'pix') return `<div class="cvcard"><b>💠 Pix da entrada: ${reais(d.valor)}</b>
      ${d.chave ? `<small>Chave: ${esc(d.chave)}${d.nome ? ' · ' + esc(d.nome) : ''}</small>` : ''}
      ${d.copia ? `<div class="link" style="font-family:monospace;font-size:11px;margin:6px 0">${esc(d.copia)}</div><button type="button" class="sm alt" data-copiar="${esc(d.copia)}">Copiar Pix copia e cola</button>` : ''}</div>`;
    if (m.tipo === 'grade') return `<div class="cvcard"><b>📏 Grade de tamanhos</b><small>Informe quantas peças de cada tamanho.</small>
      ${d.url ? `<a class="btn" style="margin-top:6px" href="${esc(d.url)}" target="_blank" rel="noopener">${lado === 'cliente' ? 'Preencher a grade' : 'Abrir o link da grade'}</a>` : ''}</div>`;
    if (m.tipo === 'arte') return `<div class="cvcard"><b>🎨 ${esc(d.nome || 'Arte')}</b>
      ${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="noopener"><img src="${esc(d.url)}" alt="Arte para aprovação" style="width:100%;border-radius:10px;margin:6px 0;background:#fff"></a>` : ''}
      ${d.aprovada ? `<div class="tag" style="margin-top:4px">✅ Aprovada em ${dataBR(d.aprovada_em)}</div>${lado !== 'cliente' ? `<button type="button" class="sm" data-arte-zap="${m.id}" style="margin-top:8px;width:100%">📤 Enviar arte aprovada ao WhatsApp</button>` : ''}`
        : lado === 'cliente' ? `<button type="button" class="sm" data-aprovar="${m.id}" style="margin-top:6px;width:100%">✅ Aprovar esta arte</button><small>Se precisar de ajuste, escreva aqui embaixo o que mudar.</small>` : '<div class="tag g" style="margin-top:4px">Aguardando aprovação do cliente</div>'}</div>`;
    return '';
  }
  // lado: 'equipe' (tela do vendedor/admin) ou 'cliente' (página pública)
  function bolhas(msgs, lado, nomes) {
    if (!msgs.length) return `<div class="empty" style="padding:18px">${lado === 'cliente' ? 'Escreva sua mensagem abaixo. 👇' : 'Nenhuma mensagem ainda. Envie o link da conversa ao cliente (botão 🔗) e escreva aqui.'}</div>`;
    return msgs.map(m => {
      const meu = lado === 'cliente' ? m.autor === 'cliente' : m.autor !== 'cliente';
      const quem = m.autor === 'cliente' ? (lado === 'cliente' ? 'Você' : 'Cliente') : (m.quem || primeiro(nomes?.[m.perfil]) || 'Equipe');
      return `<div class="cvb ${meu ? 'eu' : 'ele'}"><div class="cvq">${esc(quem)} · ${hora(m.em || m.criado_em)}</div>${m.tipo === 'texto' ? `<div>${quebra(m.texto)}</div>` : cartao(m, lado)}</div>`;
    }).join('');
  }
  async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch (_) { prompt('Copie:', t); } }

  // ---------- tela da equipe ----------
  async function tela(id) {
    parar();
    app.innerHTML = '<h1>Conversa</h1><div class="spin">CARREGANDO…</div>';
    const r = await sb.from('hz_leads').select('*').eq('id', id).maybeSingle();
    const l = r.data;
    if (!l) { app.innerHTML = '<h1>Conversa</h1><div class="empty">Cliente não encontrado (ou não é da sua carteira).</div>'; return; }
    const nomes = { [ME.id]: ME.nome };
    if (ME.papel === 'admin') { const p = await sb.from('hz_perfis').select('id,nome'); (p.data || []).forEach(x => nomes[x.id] = x.nome); }
    const dono = l.owner === ME.id;
    app.innerHTML = `<button class="back" id="cvv">← Voltar ao CRM</button>
      <h1 style="margin:6px 0 2px">${esc(l.nome)}</h1>
      <p class="lead" style="margin:0 0 8px">${esc([l.contato, l.telefone && fone(l.telefone)].filter(Boolean).join(' · '))}${ME.papel === 'admin' ? ` · atendido por <b>${esc(primeiro(nomes[l.owner]))}</b>` : ''}</p>
      <div class="acts" id="cvacts" style="flex-wrap:wrap">
        <button class="sm alt" data-c="precos">💲 Tabela de preços</button><button class="sm" data-c="orc">🧾 Enviar orçamento</button><button class="sm alt" data-c="pix">💠 Pix</button>
        <button class="sm alt" data-c="grade">📏 Grade</button><button class="sm alt" data-c="arte">🎨 Arte</button>
        <button class="sm alt" data-c="link">🔗 Link da conversa</button></div>
      <div id="cvmsgs" class="chat"></div>
      <form id="cvf" class="chatbox"><textarea id="cvt" rows="2" maxlength="4000" placeholder="Escreva para o cliente…"></textarea><button>Enviar</button></form>
      <div id="cvnudge"></div>
      <p class="lead" style="font-size:12px">O cliente responde pela página do link 🔗. Orçamento, Pix, grade e arte aprovada também vão para o WhatsApp dele, para ficarem guardados lá.${ME.papel === 'admin' ? '' : ' O administrador acompanha esta conversa.'}</p>`;
    let msgs = [];
    const box = $('#cvmsgs');
    const desenhar = () => { const fim = box.scrollHeight - box.scrollTop - box.clientHeight < 80; box.innerHTML = bolhas(msgs.map(m => ({ ...m, em: m.criado_em })), 'equipe', nomes); if (fim) box.scrollTop = box.scrollHeight; };
    const buscar = async (primeiraVez) => {
      const q = await sb.from('hz_mensagens').select('*').eq('lead_id', l.id).order('id', { ascending: true }).limit(500);
      if (q.error) return;
      const mudou = q.data.length !== msgs.length || JSON.stringify(q.data.map(m => m.dados)) !== JSON.stringify(msgs.map(m => m.dados));
      msgs = q.data;
      if (mudou || primeiraVez) { desenhar(); if (primeiraVez) box.scrollTop = box.scrollHeight; }
      if (dono && msgs.some(m => m.autor === 'cliente' && !m.lida_vendedor)) {
        await sb.from('hz_mensagens').update({ lida_vendedor: true }).eq('lead_id', l.id).eq('autor', 'cliente').eq('lida_vendedor', false);
        atualizarBadge();
      }
    };
    await buscar(true);
    timer = setInterval(() => { if (location.hash.startsWith('#conversa/')) buscar(); else parar(); }, 8000);
    $('#cvv').onclick = () => ir('crm');
    $('#cvf').onsubmit = async e => {
      e.preventDefault(); const t = $('#cvt').value.trim(); if (!t) return;
      const b = e.submitter; b.disabled = true;
      if (await postar(l, 'texto', t)) {
        $('#cvt').value = ''; await buscar();
        if (l.telefone) $('#cvnudge').innerHTML = `<button type="button" class="back sm" id="cvzap">📲 Avisar o cliente no WhatsApp que você respondeu</button>`;
        if ($('#cvzap')) $('#cvzap').onclick = () => abrirWhats(l.telefone, `Olá${l.contato ? ', ' + primeiro(l.contato) : ''}! Respondi sua mensagem no nosso espaço de atendimento da T-Shirt Horizontal. É só abrir para ver:\n${linkChat(l)}\n\n${window.LINK_SEGURO || ''}`);
      }
      b.disabled = false;
    };
    $('#cvt').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('#cvf').requestSubmit(); };
    $('#cvacts').onclick = e => {
      const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
      if (c === 'precos') window.PRECOS.dialogo(l, () => buscar());
      if (c === 'orc') editorOrcamento(l);
      if (c === 'pix') dialogPix(l);
      if (c === 'grade') dialogGrade(l);
      if (c === 'arte') dialogArte(l, () => buscar());
      if (c === 'link') dialogLink(l);
    };
    box.onclick = async e => {
      const cp = e.target.closest('[data-copiar]'); if (cp) return copiar(cp.dataset.copiar);
      const az = e.target.closest('[data-arte-zap]'); if (az) { const m = msgs.find(x => String(x.id) === az.dataset.arteZap); if (m) enviarArteZap(l, m); }
    };
  }

  function dialogLink(l) {
    const d = $('#dlg'), link = linkChat(l); d.oninput = null;
    const texto = `Olá${l.contato ? ', ' + primeiro(l.contato) : ''}! Aqui é ${String(ME.nome || '').trim() || 'a equipe'}, da T-Shirt Horizontal. 👕\n\nCriei um espaço só seu para cuidarmos do seu pedido. Por ele você fala direto comigo, vê o orçamento, aprova as artes, preenche a grade de tamanhos e recebe o Pix, tudo guardado num lugar só:\n${link}\n\n${window.LINK_SEGURO || ''}\n\nSe preferir, pode continuar falando comigo aqui pelo WhatsApp também.`;
    d.innerHTML = `<h2 style="margin-top:0">Link da conversa</h2>
      <p class="lead">O cliente abre o link e conversa com você por aqui, sem baixar nada. Tudo fica guardado no app.</p>
      <div class="link">${esc(link)}</div>
      <div class="acts" style="flex-direction:column">${l.telefone ? '<button id="lkz">💬 Enviar pelo WhatsApp</button>' : ''}<button class="alt" id="lkc">Copiar link</button></div>
      <button class="back" id="lkf" style="width:100%;margin-top:12px">Fechar</button>`;
    d.showModal();
    if ($('#lkz')) $('#lkz').onclick = () => abrirWhats(l.telefone, texto);
    $('#lkc').onclick = () => copiar(link);
    $('#lkf').onclick = () => d.close();
  }

  // ---------- arte para aprovação ----------
  function dialogArte(l, depois) {
    const d = $('#dlg'); d.oninput = null;
    d.innerHTML = `<h2 style="margin-top:0">Arte para aprovação</h2>
      <p class="lead">Envie a imagem da arte (mockup). O cliente aprova pelo link da conversa e você recebe o aviso.</p>
      <label>Nome da arte</label><input id="arn" placeholder="ex.: Camisa da corrida · frente" maxlength="80">
      <label>Imagem (JPG, PNG ou WEBP, até 10 MB)</label><input id="arf" type="file" accept="image/jpeg,image/png,image/webp">
      <img id="arp" alt="" style="width:100%;border-radius:10px;margin-top:8px;display:none;background:#fff">
      <div class="msg" id="msg"></div>
      <div class="row" style="margin-top:12px"><button class="alt" id="arx">Cancelar</button><button id="arok">Enviar para aprovação</button></div>`;
    d.showModal();
    $('#arf').onchange = () => { const f = $('#arf').files[0]; if (f) { $('#arp').src = URL.createObjectURL(f); $('#arp').style.display = 'block'; if (!$('#arn').value) $('#arn').value = f.name.replace(/\.[^.]+$/, '').slice(0, 80); } };
    $('#arx').onclick = () => d.close();
    $('#arok').onclick = async () => {
      const f = $('#arf').files[0];
      if (!f) return msg('Escolha a imagem da arte.', 'err');
      if (f.size > 10 * 1048576) return msg('Imagem maior que 10 MB.', 'err');
      $('#arok').disabled = true; msg('Enviando…');
      try {
        const ext = (f.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
        const caminho = `${ME.id}/arte-${l.id}-${Date.now()}.${ext}`;
        ck(await sb.storage.from('hz-artes').upload(caminho, f, { contentType: f.type, upsert: false }));
        const s = ck(await sb.storage.from('hz-artes').createSignedUrl(caminho, 60 * 24 * 3600));
        const nome = $('#arn').value.trim() || 'Arte';
        if (!await postar(l, 'arte', `🎨 Arte para aprovação: ${nome}`, { nome, url: s.signedUrl, caminho })) throw new Error('não registrou na conversa');
        d.close(); toast('Arte enviada para aprovação'); depois && depois();
        if (l.telefone && confirm('Avisar o cliente no WhatsApp que a arte está esperando aprovação?'))
          abrirWhats(l.telefone, `Olá${l.contato ? ', ' + primeiro(l.contato) : ''}! A arte "${nome}" ficou pronta. Abra o link para ver e aprovar (ou pedir ajustes):\n${linkChat(l)}\n\n${window.LINK_SEGURO || ''}`);
      } catch (er) { msg(er.message, 'err'); $('#arok').disabled = false; }
    };
  }
  async function enviarArteZap(l, m) {
    const d = m.dados || {}, nome = d.nome || 'Arte';
    const texto = `✅ Arte aprovada: ${nome} · T-Shirt Horizontal${l.orcamento_num ? ' · pedido ' + l.orcamento_num : ''}`;
    try {
      let url = d.url;
      if (d.caminho) { const s = await sb.storage.from('hz-artes').createSignedUrl(d.caminho, 3600); if (s.data) url = s.data.signedUrl; }
      const blob = await (await fetch(url)).blob();
      const arq = new File([blob], `Arte aprovada - ${nome}`.replace(/[^\w\s.-]/g, '').slice(0, 70) + '.' + ((blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')), { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [arq] })) return navigator.share({ files: [arq], text: texto }).catch(() => {});
    } catch (_) { /* sem compartilhamento de arquivo: manda o texto com o link */ }
    if (l.telefone) abrirWhats(l.telefone, texto + '\n' + (d.url || ''));
    else copiar(texto + '\n' + (d.url || ''));
  }

  // ---------- página do cliente (?chat=token) ----------
  async function publico(token) {
    $('#bar').hidden = true; modoCliente(); document.title = 'T-Shirt Horizontal · Atendimento';
    if (!/^[0-9a-f-]{36}$/i.test(token || '')) { app.innerHTML = '<div class="empty">Link inválido.</div>'; return; }
    let c = (await sb.rpc('hz_chat_abrir', { p_token: token })).data;
    if (!c) { app.innerHTML = '<div class="hero"><img src="logo.jpg" alt="T-Shirt Horizontal"></div><div class="empty">Este atendimento não está mais ativo. Fale com a T-Shirt Horizontal pelo WhatsApp.</div>'; return; }
    app.innerHTML = `<div class="hero" style="padding:8px 0"><img src="logo.jpg" alt="T-Shirt Horizontal" style="max-height:90px"></div>
      <h1 style="margin-bottom:2px">Atendimento</h1><p class="lead" style="margin-top:0">${esc(c.cliente)} · você está falando com <b>${esc(c.vendedor)}</b>, da T-Shirt Horizontal.</p>
      <div id="cvmsgs" class="chat"></div>
      <form id="cvf" class="chatbox"><textarea id="cvt" rows="2" maxlength="2000" placeholder="Escreva sua mensagem…"></textarea><button>Enviar</button></form>
      <div class="msg" id="msg"></div>
      <p class="lead" style="font-size:12px">Guarde este link para voltar à conversa. Suas mensagens ficam registradas só para o seu atendimento (LGPD). Não quer mais contato? <a href="?sair">Pedir exclusão</a>.</p>`;
    const box = $('#cvmsgs');
    const desenhar = (rolar) => { box.innerHTML = bolhas(c.mensagens || [], 'cliente'); if (rolar) box.scrollTop = box.scrollHeight; };
    desenhar(true);
    const recarregar = async (rolar) => { const n = (await sb.rpc('hz_chat_abrir', { p_token: token })).data; if (!n) return; const mudou = JSON.stringify(n.mensagens) !== JSON.stringify(c.mensagens); c = n; if (mudou || rolar) desenhar(true); };
    timer = setInterval(() => recarregar(false), 10000);
    $('#cvf').onsubmit = async e => {
      e.preventDefault(); const t = $('#cvt').value.trim(); if (!t) return;
      const b = e.submitter; b.disabled = true; msg('');
      try { ck(await sb.rpc('hz_chat_enviar', { p_token: token, p_texto: t })); $('#cvt').value = ''; await recarregar(true); }
      catch (er) { msg(er.message, 'err'); }
      b.disabled = false;
    };
    box.onclick = async e => {
      const cp = e.target.closest('[data-copiar]'); if (cp) return copiar(cp.dataset.copiar);
      const ap = e.target.closest('[data-aprovar]');
      if (ap && confirm('Confirmar a aprovação desta arte? A produção segue com ela.')) {
        ap.disabled = true;
        try { ck(await sb.rpc('hz_chat_aprovar_arte', { p_token: token, p_msg: Number(ap.dataset.aprovar) })); toast('Arte aprovada ✅'); await recarregar(true); }
        catch (er) { toast(er.message); ap.disabled = false; }
      }
    };
  }

  // ---------- Admin: todas as conversas da equipe ----------
  async function painelAdmin(alvo) {
    alvo.innerHTML = '<div class="spin" style="padding:10px">CARREGANDO…</div>';
    const [m, p] = await Promise.all([
      sb.from('hz_mensagens').select('id,lead_id,autor,perfil,tipo,texto,criado_em,lida_vendedor').order('id', { ascending: false }).limit(600),
      sb.from('hz_perfis').select('id,nome')]);
    const nomes = Object.fromEntries((p.data || []).map(x => [x.id, x.nome]));
    const porLead = new Map();
    for (const x of m.data || []) { if (!porLead.has(x.lead_id)) porLead.set(x.lead_id, { ult: x, n: 0, naoLidas: 0 }); const g = porLead.get(x.lead_id); g.n++; if (x.autor === 'cliente' && !x.lida_vendedor) g.naoLidas++; }
    const ids = [...porLead.keys()];
    const leads = ids.length ? (await sb.from('hz_leads').select('id,nome,owner').in('id', ids)).data || [] : [];
    const L = Object.fromEntries(leads.map(x => [x.id, x]));
    const vendedores = [...new Set(leads.map(x => x.owner))];
    let filtro = '';
    const desenhar = () => {
      const lista = ids.filter(i => L[i] && (!filtro || L[i].owner === filtro));
      alvo.innerHTML = `${vendedores.length > 1 ? `<select id="cvfil" style="margin-bottom:8px"><option value="">Todos os vendedores</option>${vendedores.map(v => `<option value="${v}" ${v === filtro ? 'selected' : ''}>${esc(nomes[v] || 'Vendedor')}</option>`).join('')}</select>` : ''}
        ${lista.map(i => { const g = porLead.get(i), u = g.ult; return `<div class="card" style="padding:10px;cursor:pointer" data-cv-lead="${i}">
          <div class="top"><div><h3 style="font-size:15px">${esc(L[i].nome)}</h3><div class="rz">Atendido por <b>${esc(primeiro(nomes[L[i].owner]))}</b> · ${g.n} mensagens</div></div>${g.naoLidas ? `<span class="tag r">${g.naoLidas} nova${g.naoLidas > 1 ? 's' : ''}</span>` : ''}</div>
          <div class="ln"><i>${u.autor === 'cliente' ? '🙋' : '💬'}</i><span><small style="color:var(--mute)">${u.autor === 'cliente' ? 'Cliente' : esc(primeiro(nomes[u.perfil]))} · ${hora(u.criado_em)}</small><br>${esc(u.texto.slice(0, 120))}</span></div></div>`; }).join('') || '<p class="lead">Nenhuma conversa ainda.</p>'}`;
      const f = alvo.querySelector('#cvfil'); if (f) f.onchange = () => { filtro = f.value; desenhar(); };
      alvo.querySelectorAll('[data-cv-lead]').forEach(c => c.onclick = () => ir('conversa/' + c.dataset.cvLead));
    };
    desenhar();
  }

  // ---------- avisos no celular (Web Push) ----------
  const suporta = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
  const chaveU8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
  async function avisosAtivos() {
    if (!suporta() || Notification.permission !== 'granted') return false;
    const reg = await navigator.serviceWorker.getRegistration(); const s = reg && await reg.pushManager.getSubscription();
    return !!s;
  }
  async function ativarAvisos() {
    if (!suporta()) throw new Error(ios() ? 'No iPhone, primeiro instale o app na tela de início (Safari → Compartilhar → Adicionar à Tela de Início) e abra por lá.' : 'Este navegador não aceita avisos. Use o Chrome.');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('Os avisos foram bloqueados. Libere as notificações deste site nas configurações do navegador e tente de novo.');
    const reg = await navigator.serviceWorker.ready;
    let s = await reg.pushManager.getSubscription();
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveU8(VAPID_PUB) });
    const j = s.toJSON();
    ck(await sb.from('hz_push').upsert({ endpoint: j.endpoint, perfil: ME.id, p256dh: j.keys.p256dh, auth: j.keys.auth, aparelho: navigator.userAgent.slice(0, 160) }, { onConflict: 'endpoint' }));
    return true;
  }
  // Cartão "ligar avisos" (some quando já estão ligados)
  async function cartaoAvisos(alvo, texto) {
    if (!alvo) return;
    if (await avisosAtivos()) { alvo.innerHTML = ''; return; }
    alvo.innerHTML = `<div class="card" style="border-color:var(--gold)"><h3 style="margin-top:0">🔔 Ligue os avisos no celular</h3>
      <p class="lead" style="font-size:13px;margin:4px 0 8px">${texto || 'Receba um aviso sempre que um cliente responder.'}${ios() ? ' No iPhone, o app precisa estar instalado na tela de início.' : ''}</p>
      <button id="avon" style="width:100%">Ligar avisos</button><div class="msg" id="avmsg"></div></div>`;
    alvo.querySelector('#avon').onclick = async () => {
      const m = alvo.querySelector('#avmsg');
      try { await ativarAvisos(); alvo.innerHTML = '<div class="note">✅ Avisos ligados neste celular.</div>'; }
      catch (er) { m.textContent = er.message; m.className = 'msg err'; }
    };
  }

  // contador de mensagens novas de clientes (barra de baixo)
  async function naoLidas() {
    const r = await sb.from('hz_mensagens').select('lead_id').eq('autor', 'cliente').eq('lida_vendedor', false).limit(1000);
    const porLead = {}; (r.data || []).forEach(x => porLead[x.lead_id] = (porLead[x.lead_id] || 0) + 1);
    return porLead;
  }
  async function atualizarBadge() {
    const b = document.getElementById('bCrm'); if (!b) return;
    const t = Object.values(await naoLidas()).reduce((a, n) => a + n, 0);
    b.hidden = !t; b.textContent = t > 99 ? '99+' : t;
  }

  return { tela, publico, postar, painelAdmin, cartaoAvisos, ativarAvisos, avisosAtivos, naoLidas, atualizarBadge, linkChat, dialogLink };
})();
