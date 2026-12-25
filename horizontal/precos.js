/* Horizontal Company · Tabela de preços do vendedor
   Mostra só o que o admin escolheu em Custos para cada peça (Mercado, Piso, Margem, R$ 10 ou Premium) —
   nome da peça e preço por faixa de quantidade, NUNCA o custo (vem de hz_precos_sugeridos()).
   O vendedor marca as peças e envia ao cliente: texto no WhatsApp ou PDF com a marca.
   Usa as globais do index.html: sb, ME, CONFIG, esc, reais, toast, imagem, abrirWhats, CONVERSA. */
'use strict';
window.PRECOS = (() => {
  let cache = null, cacheEm = 0;
  async function carregar(forcar) {
    if (!forcar && cache && Date.now() - cacheEm < 120000) return cache;
    const r = await sb.rpc('hz_precos_sugeridos');
    if (r.error) throw new Error(r.error.message);
    cache = (r.data || []).filter(p => Array.isArray(p.tabela) && p.tabela.some(l => l.venda)).map(p => ({ ...p, tabela: [...p.tabela].sort((a, b) => a.de - b.de) }));
    cacheEm = Date.now();
    return cache;
  }
  const curta = l => l.faixa.replace(' (avulso)', '').replace(' ou mais', '+');
  const aPartir = p => { const v = p.tabela.filter(l => l.venda).map(l => Number(l.venda)); return v.length ? Math.min(...v) : null; };
  const validade = () => Number(CONFIG.validade) || 7;

  function texto(pecas, cliente) {
    const ola = cliente ? `Olá${cliente.contato ? ', ' + String(cliente.contato).split(' ')[0] : ''}! ` : 'Olá! ';
    return `${ola}Segue a tabela de preços da *T-Shirt Horizontal* 👕\n_Preço por peça conforme a quantidade_\n\n` +
      pecas.map(p => `*${p.nome}*\n` + p.tabela.filter(l => l.venda).map(l => `• ${l.faixa} peças: ${reais(l.venda)}`).join('\n')).join('\n\n') +
      `\n\nFrete de entrega à parte. Valores válidos por ${validade()} dias.\nPara orçamento com a sua arte e quantidade, é só me chamar!`;
  }

  // ---------- PDF com a marca (mesmo padrão do orçamento) ----------
  async function pdf(pecas, cliente) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const AZUL = [16, 42, 94], OURO = [196, 146, 40], LINHA = [124, 92, 196];
    const [esc1, esc2] = await Promise.all([imagem('escudo-dourado.png'), imagem('escudo-dourado-sm.png')]);
    const marca = () => { const w = 92, h = w * esc1.h / esc1.w; doc.addImage(esc1.url, 'PNG', 148, 6, w, h, 'escudo', 'FAST'); };
    const rodape = () => {
      const w = 17, h = w * esc2.h / esc2.w; doc.addImage(esc2.url, 'PNG', 20, 268, w, h, 'escudo_sm', 'FAST');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(21); doc.setTextColor(...AZUL); doc.text('Horizontal', 40, 280);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(...OURO); doc.text('Brazilian concept', 42, 285.5);
      doc.setFontSize(9); doc.setTextColor(...AZUL); doc.text(CONFIG.cidade || 'Maceió/AL', 190, 281, { align: 'right' }); doc.text('Brasil', 190, 285.5, { align: 'right' });
    };
    marca();
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...AZUL);
    [CONFIG.telefone, CONFIG.email, CONFIG.instagram].filter(Boolean).forEach((t, k) => doc.text(t, 20, 20 + k * 4.6));
    doc.setFont('helvetica', 'bold'); doc.setFontSize(34); doc.text('Tabela de preços', 19, 58);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(15); doc.setTextColor(...OURO);
    doc.text('Preço por peça conforme a quantidade', 20, 67);
    let y = 76;
    doc.setFontSize(10.5); doc.setTextColor(...AZUL);
    if (cliente?.nome) { doc.setFont('helvetica', 'bold'); doc.text('Cliente:', 20, y); doc.setFont('helvetica', 'normal'); doc.text(doc.splitTextToSize(cliente.nome + (cliente.contato ? ' · A/C ' + cliente.contato : ''), 120), 36, y); y += 6; }
    doc.setFont('helvetica', 'bold'); doc.text('Data:', 20, y); doc.setFont('helvetica', 'normal');
    doc.text(new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }) + ` · válida por ${validade()} dias`, 36, y);
    y = Math.max(y + 14, 100);
    for (const p of pecas) {
      const linhas = p.tabela.filter(l => l.venda);
      const alto = 12 + linhas.length * 7.2 + 6;
      if (y + alto > 258) { rodape(); doc.addPage(); marca(); y = 40; }
      doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(...AZUL);
      doc.text(doc.splitTextToSize(p.nome, 120)[0], 20, y);
      y += 3; doc.setDrawColor(...LINHA); doc.setLineWidth(0.35); doc.line(20, y, 190, y); y += 2;
      doc.setFontSize(9); doc.setTextColor(...OURO); doc.setFont('helvetica', 'bold');
      doc.text('QUANTIDADE', 21, y + 4.5); doc.text('PREÇO POR PEÇA', 190, y + 4.5, { align: 'right' }); y += 6.5;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(11);
      linhas.forEach((l, k) => {
        if (k % 2 === 0) { doc.setFillColor(244, 241, 251); doc.rect(20, y, 170, 7.2, 'F'); }
        doc.setTextColor(...AZUL); doc.text(`${l.faixa} peças`, 22, y + 5);
        doc.setFont('helvetica', 'bold'); doc.text(reais(l.venda), 188, y + 5, { align: 'right' }); doc.setFont('helvetica', 'normal');
        y += 7.2;
      });
      y += 9;
    }
    if (y > 250) { rodape(); doc.addPage(); marca(); y = 40; }
    doc.setFontSize(9.5); doc.setTextColor(...AZUL);
    doc.text(doc.splitTextToSize(`Preços por peça, já com a personalização descrita. Frete de entrega à parte. Valores válidos por ${validade()} dias. Para orçamento com a sua arte, cores e tamanhos, fale com a nossa equipe.`, 170), 20, y, { lineHeightFactor: 1.35 });
    rodape();
    const nome = `Tabela de precos Horizontal${cliente?.nome ? ' ' + cliente.nome : ''}`.replace(/[^\w\s-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 70) + '.pdf';
    return new File([doc.output('blob')], nome, { type: 'application/pdf' });
  }
  async function compartilharPDF(arq, cliente) {
    const msg = `Tabela de preços da T-Shirt Horizontal${cliente?.nome ? ' · ' + cliente.nome : ''}`;
    if (navigator.canShare && navigator.canShare({ files: [arq] })) {
      try { await navigator.share({ files: [arq], text: msg }); return 'compartilhado'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelado'; }
    }
    const url = URL.createObjectURL(arq), a = document.createElement('a');
    a.href = url; a.download = arq.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return 'baixado';
  }

  // ---------- lista com marcação (usada na aba e no diálogo da conversa) ----------
  function listaHTML(pecas, filtro) {
    const f = (filtro || '').trim().toLowerCase();
    const vis = pecas.filter(p => !f || p.nome.toLowerCase().includes(f));
    if (!pecas.length) return `<div class="empty">Nenhuma peça com preço ainda.${ME.papel === 'admin' ? ' Cadastre e escolha a tabela em Custos.' : ' A gerência ainda vai cadastrar.'}</div>`;
    if (!vis.length) return '<div class="empty">Nenhuma peça com esse nome.</div>';
    return vis.map(p => `<div class="card" style="padding:10px;margin:8px 0" data-pr="${p.id}">
      <label class="check" style="margin:0;display:flex;gap:10px;align-items:flex-start"><input type="checkbox" data-sel="${p.id}" style="margin-top:4px">
        <span style="flex:1"><b>${esc(p.nome)}</b><br><small style="color:var(--mute)">a partir de <b style="color:var(--gold)">${reais(aPartir(p))}</b> a peça</small></span></label>
      <details style="margin-top:6px"><summary style="cursor:pointer;font-size:13px;color:var(--mute)">Ver preços por quantidade</summary>
        <table style="width:100%;font-size:14px;border-collapse:collapse;margin-top:6px">${p.tabela.filter(l => l.venda).map(l => `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 0">${esc(curta(l))} peças</td><td style="text-align:right"><b>${reais(l.venda)}</b></td></tr>`).join('')}</table></details></div>`).join('');
  }
  const marcadas = (raiz, pecas) => [...raiz.querySelectorAll('[data-sel]:checked')].map(c => pecas.find(p => String(p.id) === c.dataset.sel)).filter(Boolean);

  // ---------- aba "Preços" ----------
  async function tela(raiz) {
    raiz.innerHTML = '<h1>Tabela de preços</h1><div class="spin">CARREGANDO…</div>';
    let pecas;
    try { pecas = await carregar(true); } catch (er) { raiz.innerHTML = `<h1>Tabela de preços</h1><div class="empty">Não consegui carregar: ${esc(er.message)}</div>`; return; }
    raiz.innerHTML = `<h1>Tabela de preços</h1>
      <p class="lead">Preços de venda definidos pela gerência. Marque as peças que o cliente quer ver e envie pelo WhatsApp ou em PDF.</p>
      <input id="prq" placeholder="🔎 Procurar peça (ex.: dry, polo, gola V)" style="margin-bottom:4px">
      <div class="row" style="margin:4px 0"><button class="back sm" id="prtodas" style="flex:none">Marcar todas</button><span id="prconta" class="lead" style="font-size:13px;align-self:center;margin:0">nenhuma marcada</span></div>
      <div id="prlista">${listaHTML(pecas)}</div>
      <div style="position:sticky;bottom:72px;background:var(--bg);padding:8px 0;margin-top:8px">
        <div class="row"><button id="przap">📲 WhatsApp</button><button class="alt" id="prpdf">📄 PDF</button></div>
        <div class="msg" id="prmsg"></div></div>`;
    const conta = () => { const n = marcadas(raiz, pecas).length; raiz.querySelector('#prconta').textContent = n ? `${n} peça${n > 1 ? 's' : ''} marcada${n > 1 ? 's' : ''}` : 'nenhuma marcada'; };
    const msg = (t, c = '') => { const m = raiz.querySelector('#prmsg'); m.textContent = t; m.className = 'msg ' + c; };
    raiz.querySelector('#prq').oninput = e => { const sel = new Set(marcadas(raiz, pecas).map(p => String(p.id))); raiz.querySelector('#prlista').innerHTML = listaHTML(pecas, e.target.value); raiz.querySelectorAll('[data-sel]').forEach(c => c.checked = sel.has(c.dataset.sel)); conta(); };
    raiz.querySelector('#prlista').onchange = conta;
    raiz.querySelector('#prtodas').onclick = () => { const cs = [...raiz.querySelectorAll('[data-sel]')], todas = cs.every(c => c.checked); cs.forEach(c => c.checked = !todas); conta(); };
    raiz.querySelector('#przap').onclick = () => { const ps = marcadas(raiz, pecas); if (!ps.length) return msg('Marque pelo menos uma peça.', 'err'); msg(''); abrirWhats(null, texto(ps)); };
    raiz.querySelector('#prpdf').onclick = async () => {
      const ps = marcadas(raiz, pecas); if (!ps.length) return msg('Marque pelo menos uma peça.', 'err');
      const b = raiz.querySelector('#prpdf'); b.disabled = true; msg('Gerando o PDF…');
      try { const r = await compartilharPDF(await pdf(ps)); msg(r === 'baixado' ? 'PDF baixado. Anexe na conversa do cliente no WhatsApp.' : r === 'cancelado' ? '' : '✅ PDF enviado.', 'ok'); }
      catch (er) { msg(er.message, 'err'); }
      b.disabled = false;
    };
  }

  // ---------- dentro do atendimento (conversa / CRM): envia para o cliente certo ----------
  async function dialogo(l, depois) {
    const d = $('#dlg'); d.oninput = null;
    d.innerHTML = '<h2 style="margin-top:0">Tabela de preços</h2><div class="spin">CARREGANDO…</div>'; d.showModal();
    let pecas;
    try { pecas = await carregar(); } catch (er) { d.innerHTML = `<p class="msg err">${esc(er.message)}</p><button class="back" onclick="this.closest('dialog').close()">Fechar</button>`; return; }
    d.innerHTML = `<h2 style="margin-top:0">Tabela de preços</h2>
      <p class="lead" style="font-size:13px">Para <b>${esc(l.nome)}</b>. Marque as peças e envie. Fica registrado na conversa.</p>
      <input id="dpq" placeholder="🔎 Procurar peça">
      <div id="dplista" style="max-height:46vh;overflow-y:auto">${listaHTML(pecas)}</div>
      <div class="msg" id="msg"></div>
      <div class="acts" style="flex-direction:column;margin-top:10px">
        ${l.telefone ? '<button id="dpzap">📲 Enviar no WhatsApp do cliente</button>' : '<button id="dpzap">📲 Enviar pelo WhatsApp</button>'}
        <button class="alt" id="dppdf">📄 Enviar em PDF</button>
        <button class="alt" id="dporc">🧾 Formalizar orçamento com as peças marcadas</button></div>
      <button class="back" id="dpfc" style="width:100%;margin-top:8px">Fechar</button>`;
    d.querySelector('#dpq').oninput = e => { const sel = new Set(marcadas(d, pecas).map(p => String(p.id))); d.querySelector('#dplista').innerHTML = listaHTML(pecas, e.target.value); d.querySelectorAll('[data-sel]').forEach(c => c.checked = sel.has(c.dataset.sel)); };
    const registrar = async (ps, como) => { if (window.CONVERSA) await CONVERSA.postar(l, 'texto', `💲 Tabela de preços enviada ${como}: ` + ps.map(p => p.nome).join(', ')); depois && depois(); };
    d.querySelector('#dpzap').onclick = async () => {
      const ps = marcadas(d, pecas); if (!ps.length) return msg('Marque pelo menos uma peça.', 'err');
      abrirWhats(l.telefone || null, texto(ps, l)); await registrar(ps, 'pelo WhatsApp');
    };
    d.querySelector('#dppdf').onclick = async () => {
      const ps = marcadas(d, pecas); if (!ps.length) return msg('Marque pelo menos uma peça.', 'err');
      const b = d.querySelector('#dppdf'); b.disabled = true; msg('Gerando o PDF…');
      try { const r = await compartilharPDF(await pdf(ps, l), l); if (r !== 'cancelado') { await registrar(ps, 'em PDF'); msg(r === 'baixado' ? 'PDF baixado. Anexe na conversa do cliente.' : '✅ PDF enviado.', 'ok'); } else msg(''); }
      catch (er) { msg(er.message, 'err'); }
      b.disabled = false;
    };
    // depois que o cliente viu a tabela: abre o orçamento já com as peças marcadas (preço sugerido aparece em cada item)
    d.querySelector('#dporc').onclick = () => {
      const ps = marcadas(d, pecas); if (!ps.length) return msg('Marque as peças que o cliente vai pedir.', 'err');
      // mantém o que o cliente já pediu (com as quantidades) e acrescenta as peças marcadas que ainda não estão lá
      const atuais = (l.itens || []).filter(i => i && (i.descricao || i.produto));
      const tem = new Set(atuais.map(i => String(i.peca_id || '')).concat(atuais.map(i => (i.descricao || '').trim().toLowerCase())));
      const novas = ps.filter(p => !tem.has(String(p.id)) && !tem.has(p.nome.trim().toLowerCase())).map(p => ({ descricao: p.nome, quantidade: null, valor_unit: null, peca_id: p.id }));
      d.close(); editorOrcamento({ ...l, itens: [...atuais, ...novas] });
    };
    d.querySelector('#dpfc').onclick = () => d.close();
  }

  return { tela, dialogo, carregar, texto, pdf };
})();
