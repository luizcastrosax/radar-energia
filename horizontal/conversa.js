/* Horizontal Company · Conversa com o cliente dentro do app + avisos no celular
   - Equipe: #conversa/<id do cliente no CRM> (vendedor vê os clientes dele; admin vê todos, com o nome de quem atende)
   - Cliente: ?chat=<token> — página pública, sem login. Vê orçamento, Pix, grade e artes; aprova a arte; responde.
   - Avisos (Web Push): cada aparelho se inscreve em hz_push; quem dispara é o banco (função push-hz).
   Usa as funções globais do index.html (sb, ME, esc, reais, toast, editorOrcamento, dialogPix, dialogGrade…). */
'use strict';
window.CONVERSA = (() => {
  const VAPID_PUB = 'BEK2OarXGef_h50WSyPIPpAYBk0lyktrjP-iTQ5gFXQ_h-9cqYIZWjieJUDZsDEGku80zWyhQoO3UK7BpOzRFcU';
  const linkChat = l => window.linkPublico ? window.linkPublico('chat=' + l.token) : location.origin + location.pathname + '?chat=' + l.token;
  const primeiro = n => String(n || '').trim().split(/\s+/)[0] || 'Equipe';
  const hora = iso => { const d = new Date(iso); const hoje = new Date().toDateString() === d.toDateString(); return hoje ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); };
  // Texto da conversa: quebra de linha e links clicáveis (o cliente toca e já abre). Só http(s), depois de escapar o HTML.
  const quebra = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => { const fim = (u.match(/[).,;:!?]+$/) || [''])[0]; const url = fim ? u.slice(0, -fim.length) : u;
    return `<a href="${url}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline;word-break:break-all;font-weight:600">${url}</a>${fim}`; }).replace(/\n/g, '<br>');
  let timer = null;

  // ---------- áudio: gravar, enviar, tocar (arquivo em hz-audios/<token>/<uuid>.<ext>) ----------
  const urlAudio = path => sb.storage.from('hz-audios').getPublicUrl(path).data.publicUrl;
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const formatoAudio = () => {
    if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia) return null;
    for (const [mime, ext] of [['audio/mp4', 'm4a'], ['audio/webm;codecs=opus', 'webm'], ['audio/webm', 'webm'], ['audio/ogg;codecs=opus', 'ogg']])
      if (MediaRecorder.isTypeSupported?.(mime)) return { mime, ext };
    return null;
  };
  const MAX_AUDIO = 180;
  // Liga o botão 🎤 de um formulário de conversa. enviar(blob, seg, ext, tipo) faz o upload e grava a mensagem.
  function gravador(form, enviar) {
    const fmt = formatoAudio(); if (!fmt) return;
    const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'alt'; bt.title = 'Gravar áudio'; bt.textContent = '🎤';
    form.insertBefore(bt, form.querySelector('button:not([type=button])'));
    const painel = document.createElement('div'); painel.className = 'gravando'; painel.hidden = true;
    painel.innerHTML = '<span class="rec">●</span><b class="tempo">0:00</b><span style="flex:1">Gravando… fale normalmente</span><button type="button" class="alt sm" data-g="x">✖ Cancelar</button><button type="button" class="sm" data-g="ok">➤ Enviar</button>';
    form.after(painel);
    let rec = null, partes = [], t0 = 0, relogio = null, cancelado = false;
    const fim = () => { clearInterval(relogio); painel.hidden = true; form.hidden = false; rec?.stream?.getTracks().forEach(t => t.stop()); };
    bt.onclick = async () => {
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch { return toast('Libere o microfone para gravar áudio (no aviso do navegador).'); }
      partes = []; cancelado = false;
      rec = new MediaRecorder(stream, { mimeType: fmt.mime, audioBitsPerSecond: 48000 });
      rec.ondataavailable = e => e.data.size && partes.push(e.data);
      rec.onstop = async () => {
        const seg = Math.max(1, Math.round((Date.now() - t0) / 1000)); fim();
        if (cancelado || !partes.length) return;
        const blob = new Blob(partes, { type: fmt.mime.split(';')[0] });
        if (seg < 1 || blob.size < 1200) return toast('Áudio muito curto');
        bt.disabled = true; toast('Enviando áudio…');
        try { await enviar(blob, seg, fmt.ext, fmt.mime.split(';')[0]); } catch (e) { toast('Não foi possível enviar o áudio: ' + (e.message || e)); }
        bt.disabled = false;
      };
      rec.start(1000); t0 = Date.now(); form.hidden = true; painel.hidden = false;
      painel.querySelector('.tempo').textContent = '0:00';
      relogio = setInterval(() => { const s = (Date.now() - t0) / 1000; painel.querySelector('.tempo').textContent = mmss(s); if (s >= MAX_AUDIO) rec.stop(); }, 250);
    };
    painel.onclick = e => { const g = e.target.closest('[data-g]')?.dataset.g; if (!g || !rec) return; cancelado = g === 'x'; if (rec.state !== 'inactive') rec.stop(); };
  }
  async function subirAudio(token, blob, ext, tipo) {
    const path = `${token}/${crypto.randomUUID()}.${ext}`;
    ck(await sb.storage.from('hz-audios').upload(path, blob, { contentType: tipo }));
    return path;
  }
  function transcricao(d, lado) {
    if (d.transcricao) return `<div class="cvtx">📝 ${quebra(d.transcricao)}</div>`;
    if (lado === 'cliente') return d.transcricao_erro ? '' : '<div class="cvtx" style="opacity:.7">📝 Transcrevendo…</div>';
    const msg = { sem_ia: 'Sem transcrição: cadastre a chave da IA (Gemini é grátis) em Admin → Secretária.', claude: 'Sem transcrição: a IA cadastrada (Claude) não ouve áudio. Use uma chave do Gemini ou do GPT.',
      arquivo: 'Sem transcrição: o arquivo do áudio não foi encontrado.', falha: 'Não deu para transcrever este áudio.' }[d.transcricao_erro];
    return `<div class="cvtx" style="opacity:.7">📝 ${msg || 'Transcrevendo…'}</div>`;
  }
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
    if (m.tipo === 'audio') return `<div class="cvcard"><b>🎤 Áudio · ${mmss(d.seg || 0)}</b>${d.path ? `<audio controls preload="none" src="${esc(urlAudio(d.path))}" style="width:100%;margin-top:6px"></audio>` : ''}${transcricao(d, lado)}</div>`;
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


  // ---------- site da marca + catálogo (do dono do cliente) ----------
  function dialogSite(l, depois) {
    const dono = l.owner || ME.id;
    const cat = window.CATALOGO.linkCatalogo(dono), site = window.linkSite(dono);
    const txt = `Nossa loja virtual, para comprar direto pelo site: 🛍️ ${site}\n\nNosso catálogo, com o botão "Quero orçamento" em cada peça: 📖 ${cat}`;
    const d = document.createElement('dialog');
    d.innerHTML = `<h3 style="margin:0 0 6px">🛍️ Loja virtual e catálogo</h3><p class="lead" style="margin:0 0 8px;font-size:13px">A loja virtual é para comprar direto, com carrinho e Pix. O catálogo vai com o link do consultor: o orçamento pedido por ele volta para esta carteira.</p>
      <div class="link">${esc(site)}</div><div class="link" style="margin-top:6px">${esc(cat)}</div>
      <div class="acts" style="margin-top:10px;flex-wrap:wrap"><button class="sm" data-s="conv">💬 Mandar nesta conversa</button><button class="sm alt" data-s="zap">WhatsApp</button></div>
      <h3 style="margin:14px 0 6px">🏷️ Private label</h3><p class="lead" style="margin:0 0 8px;font-size:13px">Quando o cliente quer a própria marca fabricada pela Horizontal.</p><div class="link">${esc(window.LINK_PRIVATE)}</div>
      <div class="acts" style="margin-top:10px;flex-wrap:wrap"><button class="sm" data-s="pconv">🏷️ Mandar nesta conversa</button><button class="sm alt" data-s="pzap">WhatsApp</button><button class="sm alt" data-s="x">Fechar</button></div>`;
    document.body.appendChild(d); d.showModal();
    d.onclose = () => d.remove();
    d.onclick = async e => {
      const s = e.target.closest('[data-s]')?.dataset.s; if (!s) return;
      if (s === 'conv') { if (await postar(l, 'texto', txt)) { toast('Loja e catálogo enviados na conversa'); depois && depois(); } }
      if (s === 'zap') abrirWhats(l.telefone || null, window.CATALOGO.textoSite(site, cat));
      if (s === 'pconv') { if (await postar(l, 'texto', window.textoPrivate())) { toast('Private label enviado na conversa'); depois && depois(); } }
      if (s === 'pzap') abrirWhats(l.telefone || null, window.textoPrivate());
      d.close();
    };
  }

  // ---------- histórico do WhatsApp (ZapDesk) do mesmo cliente, achado pelo telefone ----------
  // Quem recebe a conversa transferida vê o que a IA/atendente já combinou antes de responder.
  async function historicoWhats(l) {
    const el = $('#cvzap'); if (!el || !l.telefone) return;
    const r = await sb.rpc('hz_whats_historico', { p_lead: l.id });
    const ms = r.data || []; if (!ms.length) return;
    const nome = q => q === 'cliente' ? 'Cliente' : q === 'nota' ? '📝 Nota da equipe' : q === 'sistema' ? 'Sistema' : q;
    const ult = ms[ms.length - 1];
    el.innerHTML = `<details style="margin:8px 0;border:1px solid var(--line);border-radius:12px;padding:8px 10px">
      <summary style="cursor:pointer;font-weight:700">🟢 Histórico do WhatsApp (${ms.length} mensagens · última ${hora(ult.em)})</summary>
      <div class="chat" style="max-height:50vh;overflow:auto;margin-top:8px">${ms.map(m => {
        const aux = m.quem === 'nota' || m.quem === 'sistema', cli = m.quem === 'cliente';
        return aux ? `<div class="cvq" style="text-align:center;margin:6px 0;white-space:pre-line">${esc(nome(m.quem))} · ${hora(m.em)}<br>${esc(m.texto || '')}</div>`
          : `<div class="cvb ${cli ? 'ele' : 'eu'}"><div class="cvq">${esc(nome(m.quem))} · ${hora(m.em)}</div><div>${m.texto ? quebra(m.texto) : `<i>[${esc(m.tipo || 'mídia')}]</i>`}</div></div>`;
      }).join('')}</div></details>`;
  }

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
        <button class="sm alt" data-c="fabrica">🏭 Pedir à fábrica</button><button class="sm alt" data-c="site">🛍️ Loja e catálogo</button><button class="sm alt" data-c="site">🏷️ Private label</button>
        <button class="sm alt" data-c="link">🔗 Link da conversa</button><button class="sm alt" data-c="baixar">⬇️ Baixar conversa (PDF)</button></div>
      <div id="cvfab"></div>
      <div id="cvzap"></div>
      <div id="cvmsgs" class="chat"></div>
      <form id="cvf" class="chatbox"><textarea id="cvt" rows="2" maxlength="4000" placeholder="Escreva para o cliente…"></textarea><button>Enviar</button></form>
      <div id="cvnudge"></div>
      <p class="lead" style="font-size:12px">O cliente responde pela página do link 🔗. Orçamento, Pix, grade e arte aprovada também vão para o WhatsApp dele, para ficarem guardados lá.${ME.papel === 'admin' ? '' : ' O administrador acompanha esta conversa.'}</p>`;
    let msgs = [];
    fabricaStatus(l);
    historicoWhats(l);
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
    gravador($('#cvf'), async (blob, seg, ext, tipo) => {
      const path = await subirAudio(l.token, blob, ext, tipo);
      if (await postar(l, 'audio', `🎤 Áudio (${mmss(seg)})`, { path, seg })) { await buscar(); toast('Áudio enviado'); }
    });
    $('#cvacts').onclick = e => {
      const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
      if (c === 'precos') window.PRECOS.dialogo(l, () => buscar());
      if (c === 'orc') editorOrcamento(l);
      if (c === 'pix') dialogPix(l);
      if (c === 'grade') dialogGrade(l);
      if (c === 'arte') dialogArte(l, () => buscar());
      if (c === 'link') dialogLink(l);
      if (c === 'site') dialogSite(l, () => buscar());
      if (c === 'baixar') pdfConversa(l, msgs, nomes);
      if (c === 'fabrica') pedirFabrica(l, msgs, () => fabricaStatus(l));
    };
    box.onclick = async e => {
      const cp = e.target.closest('[data-copiar]'); if (cp) return copiar(cp.dataset.copiar);
      const az = e.target.closest('[data-arte-zap]'); if (az) { const m = msgs.find(x => String(x.id) === az.dataset.arteZap); if (m) enviarArteZap(l, m); }
    };
  }

  // ---------- conversa inteira em PDF (registro do atendimento: datas, quem falou, áudios transcritos, aprovações) ----------
  const semEmoji = t => String(t ?? '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, '').replace(/[ \t]+/g, ' ').trim();
  const dataHora = iso => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  async function pdfConversa(l, msgs, nomes) {
    if (!msgs.length) return toast('A conversa ainda está vazia');
    toast('Gerando o PDF…');
    const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const AZUL = [16, 42, 94], OURO = [196, 146, 40], CINZA = [96, 104, 128];
    const esc1 = await imagem('escudo-dourado-sm.png').catch(() => null);
    let y = 0, pag = 0;
    const topo = () => {
      pag++; if (pag > 1) doc.addPage();
      if (esc1) { const w = 14, h = w * esc1.h / esc1.w; doc.addImage(esc1.url, 'PNG', 20, 10, w, h, 'esc', 'FAST'); }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(...AZUL); doc.text('T-Shirt Horizontal', 38, 17);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...OURO); doc.text('Registro do atendimento', 38, 22);
      doc.setTextColor(...CINZA); doc.text(`Página ${pag}`, 190, 17, { align: 'right' });
      doc.setDrawColor(...OURO); doc.setLineWidth(0.4); doc.line(20, 27, 190, 27); y = 34;
    };
    topo();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...AZUL); doc.text(doc.splitTextToSize(semEmoji(l.nome), 170), 20, y); y += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...CINZA);
    [[l.contato, l.telefone && fone(l.telefone)].filter(Boolean).join(' · '), `Atendido por: ${nomes[l.owner] || 'equipe'}`,
     `Conversa de ${dataHora(msgs[0].criado_em)} a ${dataHora(msgs.at(-1).criado_em)} · ${msgs.length} mensagens · gerado em ${dataHora(new Date())}`]
      .filter(Boolean).forEach(t => { doc.text(semEmoji(t), 20, y); y += 4.8; });
    y += 3;
    for (const m of msgs) {
      const d = m.dados || {}, cliente = m.autor === 'cliente';
      const quem = cliente ? (l.contato ? `Cliente (${l.contato})` : 'Cliente') : (nomes[m.perfil] || 'Equipe') + ' · T-Shirt Horizontal';
      let corpo = m.texto || '';
      if (m.tipo === 'audio') corpo = `[Áudio de ${mmss(d.seg || 0)}]` + (d.transcricao ? `\nTranscrição: ${d.transcricao}` : '\n(sem transcrição)');
      if (m.tipo === 'orcamento') corpo = `[Orçamento ${d.numero || ''}]\n` + (d.itens || []).map(i => `- ${linhaItem(i)}: ${reais(i.valor_unit)} un.`).join('\n') + `\nTotal: ${reais(d.total)}` + (d.validade ? ` · válido por ${d.validade} dias` : '');
      if (m.tipo === 'pix') corpo = `[Pix da entrada] ${reais(d.valor)}` + (d.chave ? ` · chave ${d.chave}` : '');
      if (m.tipo === 'grade') corpo = '[Link da grade de tamanhos enviado]';
      if (m.tipo === 'arte') corpo = `[Arte para aprovação: ${d.nome || 'arte'}]` + (d.aprovada ? `\nAPROVADA pelo cliente em ${dataHora(d.aprovada_em)}` : '\nAguardando aprovação') + '\n(a imagem da arte fica guardada no app)';
      const linhas = doc.splitTextToSize(semEmoji(corpo) || '-', 160);
      const alto = 6 + linhas.length * 4.6 + 4;
      if (y + alto > 282) topo();
      doc.setFillColor(...(cliente ? [255, 248, 230] : [238, 242, 252])); doc.roundedRect(20, y - 1, 170, alto - 1, 2, 2, 'F');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...(cliente ? OURO : AZUL)); doc.text(semEmoji(quem), 24, y + 3.5);
      doc.setFont('helvetica', 'normal'); doc.setTextColor(...CINZA); doc.text(dataHora(m.criado_em), 186, y + 3.5, { align: 'right' });
      doc.setFontSize(10); doc.setTextColor(30, 30, 40); doc.text(linhas, 24, y + 8.5);
      y += alto + 1.5;
    }
    if (y + 14 > 282) topo();
    doc.setFontSize(8.5); doc.setTextColor(...CINZA);
    doc.text(doc.splitTextToSize('Documento gerado pelo app de atendimento da T-Shirt Horizontal a partir das mensagens registradas nesta conversa, com data e hora de cada mensagem. Os áudios ficam guardados e o texto deles foi transcrito automaticamente.', 170), 20, y + 4);
    const nome = `Conversa ${semEmoji(l.nome).replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 40).trim()} ${new Date().toISOString().slice(0, 10)}.pdf`;
    const arq = new File([doc.output('blob')], nome, { type: 'application/pdf' });
    if (navigator.canShare?.({ files: [arq] })) { try { await navigator.share({ files: [arq], title: nome }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(arq); a.download = nome; document.body.append(a); a.click(); a.remove();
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
  // ---------- Radar → Fábrica: pedidos do comercial (mockup, ajuste de arte, recado para a produção) ----------
  const TIPOS_FAB = [['mockup', '🎨 Fazer mockup / arte'], ['ajuste_arte', '✏️ Ajustar a arte'], ['producao', '🧵 Recado para a produção']];
  const STATUS_FAB = { aberta: '⏳ aguardando a fábrica', andamento: '🔧 em andamento na fábrica', concluida: '✅ concluído', cancelada: '✖ cancelado' };
  async function fabricaStatus(l) {
    const el = $('#cvfab'); if (!el) return;
    const [rs, ro] = await Promise.all([
      sb.from('hz_fab_solicitacoes').select('id,tipo,texto,status,resposta,criado_em').eq('lead_id', l.id).order('id', { ascending: false }).limit(5),
      sb.from('hz_ops').select('numero,etapa,local,entrega_prevista').eq('lead_id', l.id).maybeSingle()]);
    const ETAPA = { fila: '⏳ Na fila', corte: '✂️ Corte', estampa: '🎨 Estampa', costura: '🧵 Costura', acabamento: '📦 Acabamento', pronto: '✅ Pronto para entregar', entregue: '🚚 Entregue', cancelada: '✖ Cancelada' };
    const sol = (rs.data || []).filter(x => x.status !== 'cancelada'), op = ro.data;
    el.innerHTML = (op || sol.length) ? `<div class="note" style="margin:6px 0">${op ? `<div>🏭 <b>${esc(op.numero)}</b> · ${ETAPA[op.etapa] || esc(op.etapa)}${op.local ? ' · ' + esc(op.local) : ''}</div>` : ''}
      ${sol.map(x => `<div>${esc((TIPOS_FAB.find(t => t[0] === x.tipo) || [])[1] || x.tipo)}: ${STATUS_FAB[x.status] || x.status}${x.resposta ? ' · ' + esc(x.resposta) : ''}</div>`).join('')}</div>` : '';
  }
  function pedirFabrica(l, msgs, depois) {
    const d = $('#dlg'); d.oninput = null;
    const artes = msgs.filter(m => m.tipo === 'arte' && m.dados?.caminho).reverse();
    let tipo = 'mockup';
    d.innerHTML = `<h2 style="margin-top:0">🏭 Pedir à fábrica</h2><p class="lead">O pedido aparece na Fábrica com o nome do cliente e esta conversa. Você recebe o mockup aqui na conversa, para enviar ao cliente.</p>
      <label>O que precisa</label><div class="chips">${TIPOS_FAB.map(([k, n]) => `<button class="chip ${k === tipo ? 'on' : ''}" data-tf="${k}">${n}</button>`).join('')}</div>
      <label>Explique para a fábrica</label><textarea id="pft" maxlength="2000" placeholder="Ex.: mockup da polo azul marinho com a logo no peito e o nome da igreja nas costas"></textarea>
      ${artes.length ? `<label>Arte desta conversa (opcional)</label><select id="pfa"><option value="">— nenhuma —</option>${artes.map(m => `<option value="${esc(m.dados.caminho)}">${esc(m.dados.nome || 'arte')}${m.dados.aprovada ? ' (aprovada)' : ''}</option>`).join('')}</select>` : ''}
      <label>Ou envie a logo / arte do cliente</label><input id="pff" type="file" accept="image/png,image/jpeg,image/webp">
      <div class="msg" id="pfm"></div>
      <div class="row" style="margin-top:12px"><button class="alt" id="pfx">Cancelar</button><button id="pfok">Enviar à fábrica</button></div>`;
    d.showModal();
    d.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => { tipo = b.dataset.tf; d.querySelectorAll('[data-tf]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#pfx').onclick = () => d.close();
    $('#pfok').onclick = async () => {
      const texto = $('#pft').value.trim();
      if (texto.length < 2) { $('#pfm').textContent = 'Explique o que a fábrica precisa fazer.'; return; }
      $('#pfok').disabled = true; $('#pfm').textContent = 'Enviando…';
      try {
        let arte = $('#pfa')?.value || null;
        const f = $('#pff').files[0];
        if (f) {
          if (f.size > 10 * 1048576) throw new Error('Imagem maior que 10 MB.');
          const ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
          arte = `pedidos/${l.id}/${crypto.randomUUID()}.${ext}`;
          ck(await sb.storage.from('hz-artes').upload(arte, f, { contentType: f.type }));
        }
        ck(await sb.rpc('hz_fab_solicitar', { p_lead: l.id, p_tipo: tipo, p_texto: texto, p_arte_path: arte }));
        d.close(); toast('Pedido enviado à fábrica'); depois?.();
      } catch (e) { $('#pfok').disabled = false; $('#pfm').textContent = e.message; }
    };
  }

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
    gravador($('#cvf'), async (blob, seg, ext, tipo) => {
      const path = await subirAudio(token, blob, ext, tipo);
      ck(await sb.rpc('hz_chat_enviar_audio', { p_token: token, p_path: path, p_seg: seg })); await recarregar(true); toast('Áudio enviado');
    });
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
