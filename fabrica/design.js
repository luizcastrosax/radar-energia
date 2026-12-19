/* Horizontal Fábrica · 🎨 Design com IA (Gemini, pela função design-hz)
   - Mockup: a arte do cliente aplicada na peça escolhida (cor e posição), pronta para aprovação.
   - Separar elementos: logos, textos e desenhos viram PNGs com fundo transparente (máscaras da IA recortadas aqui no aparelho).
   - O mockup vai para a conversa do cliente no Radar como "arte para aprovação"; aprovado, vira a arte da OP.
   Depende de fabrica.js (sb, $, app, esc, toast, ck, ir, dataBR). */
'use strict';
(() => {
  const PECAS = [['camiseta', 'Camiseta'], ['gola_v', 'Gola V'], ['dryfit', 'Dry fit'], ['polo', 'Polo'], ['regata', 'Regata'], ['manga_longa', 'Manga longa'], ['babylook', 'Baby look']];
  const CORES = [['white', 'Branca', '#ffffff'], ['black', 'Preta', '#111111'], ['navy blue', 'Azul marinho', '#1b2a5c'], ['royal blue', 'Azul royal', '#2350c8'],
    ['heather gray', 'Cinza mescla', '#a9adb3'], ['red', 'Vermelha', '#c8202a'], ['yellow', 'Amarela', '#f2c318'], ['flag green', 'Verde bandeira', '#1d8a3a']];
  const POSICOES = [['peito', 'Peito (escudo)'], ['frente', 'Frente inteira'], ['costas', 'Costas'], ['frente_costas', 'Frente + costas']];
  const NOME = (l, k) => (l.find(x => x[0] === k) || [])[1] || k;
  const XADREZ = 'background:repeating-conic-gradient(#d9dce3 0 25%,#fff 0 50%) 50%/16px 16px';

  // imagem -> PNG base64 com no máximo `max` px no maior lado (mantém transparência)
  async function paraBase64(fonte, max = 1536) {
    const img = await carregar(fonte);
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { b64: c.toDataURL('image/png').split(',')[1], img: c };
  }
  const carregar = src => new Promise((ok, erro) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => erro(new Error('não abriu a imagem')); i.src = src; });
  const blobDe = canvas => new Promise(ok => canvas.toBlob(ok, 'image/png'));
  async function assinar(paths) {
    const ps = paths.filter(Boolean); if (!ps.length) return {};
    const r = await sb.storage.from('hz-artes').createSignedUrls(ps, 3600);
    return Object.fromEntries((r.data || []).map(x => [x.path, x.signedUrl]));
  }
  async function chamar(corpo) {
    const r = await sb.functions.invoke('design-hz', { body: corpo });
    let d = r.data;
    if (r.error) { try { d = await r.error.context.json(); } catch { d = null; } }
    if (!d?.ok) throw new Error(d?.erro || r.error?.message || 'Falha na IA');
    return d;
  }
  async function subir(blob, ext = 'png') {
    const path = `design/${crypto.randomUUID()}.${ext}`;
    ck(await sb.storage.from('hz-artes').upload(path, blob, { contentType: ext === 'png' ? 'image/png' : 'image/jpeg' }));
    return path;
  }
  function baixar(url, nome) { const a = document.createElement('a'); a.href = url; a.download = nome; a.target = '_blank'; document.body.append(a); a.click(); a.remove(); }

  // Recorta cada elemento: caixa [ymin,xmin,ymax,xmax] (0–1000) + máscara da IA como transparência.
  // Sem máscara, apaga o fundo pela cor dos cantos do recorte.
  async function recortar(base, it) {
    // caixa um pouco maior que a da IA (ela costuma cortar rente às bordas)
    const W = base.width, H = base.height, folga = 15, [y0, x0, y1, x1] = it.box_2d.map(Number).map((v, k) => Math.max(0, Math.min(1000, v + (k < 2 ? -folga : folga))));
    const x = Math.max(0, Math.floor(x0 / 1000 * W)), y = Math.max(0, Math.floor(y0 / 1000 * H));
    const w = Math.max(1, Math.min(W - x, Math.ceil((x1 - x0) / 1000 * W))), h = Math.max(1, Math.min(H - y, Math.ceil((y1 - y0) / 1000 * H)));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    g.drawImage(base, x, y, w, h, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h), a = px.data;
    let mascara = null;
    if (typeof it.mask === 'string' && it.mask.length > 50) {
      try {
        const m = await carregar(it.mask.startsWith('data:') ? it.mask : 'data:image/png;base64,' + it.mask);
        const cm = document.createElement('canvas'); cm.width = w; cm.height = h; const gm = cm.getContext('2d');
        gm.drawImage(m, 0, 0, w, h); mascara = gm.getImageData(0, 0, w, h).data;
      } catch { mascara = null; }
    }
    if (mascara) {
      for (let i = 0; i < a.length; i += 4) { const v = mascara[i]; a[i + 3] = Math.round(a[i + 3] * Math.max(0, Math.min(1, (v - 70) / 110))); }
    } else {
      const cant = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4].map(i => [a[i], a[i + 1], a[i + 2]]);
      const fundo = cant.reduce((s, c) => s.map((v, k) => v + c[k] / 4), [0, 0, 0]);
      for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - fundo[0]) + Math.abs(a[i + 1] - fundo[1]) + Math.abs(a[i + 2] - fundo[2]); if (d < 40) a[i + 3] = 0; else if (d < 80) a[i + 3] = Math.round(a[i + 3] * (d - 40) / 40); }
    }
    g.putImageData(px, 0, 0);
    return c;
  }

  /* ----- lista ----- */
  async function telaLista() {
    app.innerHTML = '<div class="spin">CARREGANDO…</div>';
    const r = await sb.from('hz_designs').select('id,titulo,op_id,lead_id,arte_path,mockups,elementos,criado_em').order('criado_em', { ascending: false }).limit(60);
    const ds = r.data || [];
    const rs = await sb.from('hz_fab_solicitacoes').select('id,cliente,texto,tipo,status,vendedor_nome').in('status', ['aberta', 'andamento']).in('tipo', ['mockup', 'ajuste_arte']).order('criado_em');
    const sols = rs.data || [];
    const urls = await assinar(ds.map(d => d.mockups?.at(-1)?.path || d.arte_path));
    app.innerHTML = `<h1>🎨 Design</h1><p class="lead">Mockup da peça com a arte do cliente, para aprovação, e separação dos elementos da arte com IA.</p>
    ${sols.length ? `<h2>📥 Pedidos do comercial (${sols.length})</h2>${sols.map(x => `<div class="card" style="border-color:${x.status === 'aberta' ? 'var(--gold)' : 'var(--line)'}"><div class="top"><div><h3>${esc(x.cliente || 'Cliente')}</h3><div class="rz">${x.tipo === 'mockup' ? '🎨 Mockup / arte' : '✏️ Ajuste na arte'} · ${esc(String(x.vendedor_nome || 'comercial').split(' ')[0])}</div></div>${x.status === 'aberta' ? '<span class="tag r">Novo</span>' : ''}</div><div class="ln"><i>📝</i><span>${esc(x.texto)}</span></div><div class="acts"><button class="sm" data-sol="${x.id}">🎨 Fazer o mockup</button></div></div>`).join('')}<h2>Designs</h2>` : ''}
    <button id="nv" style="width:100%">+ Novo design</button><div style="height:10px"></div>
    ${ds.length ? ds.map(d => { const u = urls[d.mockups?.at(-1)?.path || d.arte_path]; return `<div class="card" data-d="${d.id}" style="cursor:pointer;display:flex;gap:12px;align-items:center">
      ${u ? `<img src="${esc(u)}" alt="" style="width:72px;height:72px;object-fit:contain;border-radius:10px;${XADREZ}">` : '<div style="width:72px;height:72px;border-radius:10px;background:#0d1a5e"></div>'}
      <div style="flex:1"><h3 style="margin:0">${esc(d.titulo)}</h3><div class="rz">${(d.mockups || []).length} mockup(s) · ${(d.elementos || []).length} elemento(s) · ${dataBR(d.criado_em)}</div>
      ${(d.mockups || []).some(m => m.enviado_msg) ? '<span class="tag g">Enviado ao cliente</span>' : ''}</div></div>`; }).join('')
      : '<div class="empty">Nenhum design ainda. Toque em <b>+ Novo design</b> e envie a arte ou a logo do cliente.</div>'}`;
    $('#nv').onclick = () => ir('design/novo');
    app.querySelectorAll('[data-sol]').forEach(b => b.onclick = () => ir('design/sol/' + b.dataset.sol));
    app.querySelectorAll('[data-d]').forEach(c => c.onclick = () => ir('design/' + c.dataset.d));
  }

  /* ----- um design ----- */
  async function telaDesign(id, opId, solId) {
    app.innerHTML = '<div class="spin">CARREGANDO…</div>';
    let d = { titulo: '', mockups: [], elementos: [], op_id: opId || null, lead_id: null, arte_path: null };
    if (id) { const r = await sb.from('hz_designs').select('*').eq('id', id).maybeSingle(); if (!r.data) { app.innerHTML = '<div class="empty">Design não encontrado.</div>'; return; } d = r.data; }
    if (!id && opId) {
      const r = await sb.from('hz_ops').select('id,numero,cliente,lead_id,arte_url').eq('id', opId).maybeSingle();
      if (r.data) { d.titulo = r.data.cliente; d.lead_id = r.data.lead_id; if (r.data.arte_url && !/^https?:/.test(r.data.arte_url)) d.arte_path = r.data.arte_url; }
    }
    let sol = null;
    if (!id && solId) {   // pedido do comercial: cliente, arte e explicação já vêm prontos
      const r = await sb.from('hz_fab_solicitacoes').select('*').eq('id', solId).maybeSingle(); sol = r.data;
      if (sol) {
        d.lead_id = sol.lead_id; d.op_id = sol.op_id; d.titulo = sol.cliente || ''; if (sol.arte_path) d.arte_path = sol.arte_path;
        if (sol.status === 'aberta') sb.from('hz_fab_solicitacoes').update({ status: 'andamento', atualizado_em: new Date().toISOString() }).eq('id', sol.id).then(() => {});
      }
    }
    let arteURL = null; // dataURL (arquivo novo) ou URL assinada
    const urls = await assinar([d.arte_path, ...d.mockups.map(m => m.path), ...d.elementos.map(e => e.path)]);
    if (d.arte_path) arteURL = urls[d.arte_path];
    let cliente = null;
    if (d.lead_id) { const r = await sb.rpc('hz_fab_clientes', { p_busca: null }); cliente = (r.data || []).find(c => c.id === d.lead_id) || { id: d.lead_id, nome: d.titulo }; }
    let peca = 'camiseta', cor = 'white', corNome = 'Branca', pos = 'peito';

    const salvar = async (extra = {}) => {
      Object.assign(d, extra);
      const dados = { titulo: d.titulo || 'Design', op_id: d.op_id, lead_id: d.lead_id, arte_path: d.arte_path, mockups: d.mockups, elementos: d.elementos, atualizado_em: new Date().toISOString() };
      if (d.id) ck(await sb.from('hz_designs').update(dados).eq('id', d.id));
      else {
        const r = ck(await sb.from('hz_designs').insert(dados).select('id').single()); d.id = r.data.id; history.replaceState(null, '', '#design/' + d.id);
        if (sol) sb.from('hz_fab_solicitacoes').update({ design_id: d.id }).eq('id', sol.id).then(() => {});
      }
    };
    const garantirArte = async () => {
      if (d.arte_path) return;
      if (!arteURL) throw new Error('Envie a arte primeiro');
      const blob = await (await fetch(arteURL)).blob();
      d.arte_path = await subir(blob, blob.type.includes('jpeg') ? 'jpg' : 'png');
    };

    const desenhar = () => {
      app.innerHTML = `<button class="back" id="vt">← Voltar</button>
      <h1 style="font-size:21px">🎨 ${esc(d.titulo || 'Novo design')}</h1>
      <label>Nome do design / cliente</label><input id="dt" maxlength="120" placeholder="Ex.: Corrida do Farol 2027" value="${esc(d.titulo || '')}">
      <label>Cliente que vai aprovar</label>
      <div class="pessoa"><span id="cl">${cliente ? `<b>${esc(cliente.nome)}</b>${cliente.contato ? ' · ' + esc(cliente.contato) : ''}` : '<span style="color:var(--mute)">nenhum escolhido</span>'}</span><button class="alt sm" id="ec">${cliente ? 'Trocar' : 'Escolher'}</button></div>

      ${sol ? `<div class="note" style="border-color:var(--gold)"><b>📥 Pedido de ${esc(sol.vendedor_nome ? String(sol.vendedor_nome).split(' ')[0] : 'comercial')}:</b> ${esc(sol.texto)}</div>` : ''}
      ${d.lead_id ? '<button class="alt sm" id="vc" style="margin-top:6px">💬 Ver a conversa do cliente</button>' : ''}
      <h2>1. Arte ou logo do cliente</h2>
      ${arteURL ? `<img id="ai" class="arte" src="${esc(arteURL)}" alt="Arte" style="${XADREZ}">` : '<div class="empty" style="padding:18px">Nenhuma arte ainda.</div>'}
      <label class="btn alt" style="display:block;text-align:center;margin-top:8px;cursor:pointer">📎 ${arteURL ? 'Trocar a arte' : 'Enviar a arte (PNG, JPG)'}<input id="af" type="file" accept="image/png,image/jpeg,image/webp" hidden></label>
      <p class="lead" style="font-size:12px">Melhor resultado: PNG com fundo transparente, em boa resolução.</p>

      <h2>2. Mockup para aprovação</h2>
      <label>Peça</label><div class="chips">${PECAS.map(([k, n]) => `<button class="chip ${k === peca ? 'on' : ''}" data-pc="${k}">${n}</button>`).join('')}</div>
      <label>Cor da peça</label><div class="chips">${CORES.map(([k, n, hex]) => `<button class="chip ${k === cor ? 'on' : ''}" data-cr="${k}" data-nm="${n}"><span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${hex};border:1px solid #fff6;vertical-align:-1px;margin-right:5px"></span>${n}</button>`).join('')}</div>
      <input id="co" maxlength="60" placeholder="Outra cor (ex.: verde água, laranja neon)" style="margin-top:6px">
      <label>Onde vai a arte</label><div class="chips">${POSICOES.map(([k, n]) => `<button class="chip ${k === pos ? 'on' : ''}" data-po="${k}">${n}</button>`).join('')}</div>
      <label>Detalhes (opcional)</label><input id="ob" maxlength="300" placeholder="Ex.: gola e punhos em ribana amarela">
      <button id="gm" style="width:100%;margin-top:12px" ${arteURL ? '' : 'disabled'}>✨ Gerar mockup</button>
      <div id="mk">${d.mockups.length ? d.mockups.map((m, i) => `<div class="card"><img class="arte" src="${esc(urls[m.path] || '')}" alt="Mockup">
        <div class="rz" style="margin-top:6px">${esc(NOME(PECAS, m.peca))} · ${esc(m.cor_nome || m.cor)} · ${esc(NOME(POSICOES, m.posicao))}${m.enviado_msg ? ' · <b style="color:#3ddc84">enviado ao cliente ✓</b>' : ''}</div>
        <div class="acts"><button class="sm" data-env="${i}">📤 Enviar ao cliente para aprovar</button><button class="alt sm" data-bx="${i}">⬇️ Baixar</button><button class="alt sm" data-rm="${i}">Remover</button></div></div>`).reverse().join('') : ''}</div>

      <h2>3. Separar elementos da arte</h2>
      <p class="lead">A IA identifica logo, textos e desenhos e cada um vira um PNG com fundo transparente. Confira contorno e cores antes de mandar para DTF ou sublimação.</p>
      <button class="alt" id="se" style="width:100%" ${arteURL ? '' : 'disabled'}>✂️ Separar elementos</button>
      <div id="el" style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:10px">${d.elementos.map((e, i) => `<div class="card" style="margin:0;padding:8px"><img src="${esc(urls[e.path] || '')}" alt="" style="width:100%;height:120px;object-fit:contain;border-radius:8px;${XADREZ}">
        <div class="rz" style="margin:4px 0">${esc(e.label || 'elemento')}</div><div class="acts" style="margin:0"><button class="alt sm" data-be="${i}">⬇️</button><button class="alt sm" data-ua="${i}" title="Usar como arte do mockup">Usar no mockup</button></div></div>`).join('')}</div>`;
      ligar();
    };

    const ligar = () => {
      $('#vt').onclick = () => ir('design');
      $('#dt').onchange = () => { d.titulo = $('#dt').value.trim(); if (d.id) salvar().catch(e => toast(e.message)); };
      $('#ec').onclick = escolherCliente;
      if ($('#vc')) $('#vc').onclick = () => window.FAB.conversa(d.lead_id, cliente?.nome || d.titulo);
      $('#af').onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        if (f.size > 8e6) return toast('Arquivo muito grande (máx. 8 MB)');
        arteURL = URL.createObjectURL(f); d.arte_path = null; d.elementos = []; desenhar();
      };
      app.querySelectorAll('[data-pc]').forEach(b => b.onclick = () => { peca = b.dataset.pc; app.querySelectorAll('[data-pc]').forEach(x => x.classList.toggle('on', x === b)); });
      app.querySelectorAll('[data-cr]').forEach(b => b.onclick = () => { cor = b.dataset.cr; corNome = b.dataset.nm; $('#co').value = ''; app.querySelectorAll('[data-cr]').forEach(x => x.classList.toggle('on', x === b)); });
      app.querySelectorAll('[data-po]').forEach(b => b.onclick = () => { pos = b.dataset.po; app.querySelectorAll('[data-po]').forEach(x => x.classList.toggle('on', x === b)); });
      $('#gm').onclick = gerarMockup;
      $('#se').onclick = separar;
      app.querySelectorAll('[data-bx]').forEach(b => b.onclick = () => baixar(urls[d.mockups[+b.dataset.bx].path], `Mockup ${d.titulo || ''}.png`));
      app.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm('Remover este mockup?')) return; d.mockups.splice(+b.dataset.rm, 1); await salvar(); desenhar(); });
      app.querySelectorAll('[data-env]').forEach(b => b.onclick = () => enviar(+b.dataset.env));
      app.querySelectorAll('[data-be]').forEach(b => b.onclick = () => { const e = d.elementos[+b.dataset.be]; baixar(urls[e.path], `${(e.label || 'elemento').replace(/[^\p{L}\p{N} _-]/gu, '')}.png`); });
      app.querySelectorAll('[data-ua]').forEach(b => b.onclick = () => { const e = d.elementos[+b.dataset.ua]; arteURL = urls[e.path]; d.arte_path = e.path; desenhar(); toast('Esse elemento agora é a arte do mockup'); });
    };

    const ocupado = (bt, t) => { bt.disabled = true; bt.dataset.txt = bt.textContent; bt.textContent = t; };
    const livre = bt => { bt.disabled = false; bt.textContent = bt.dataset.txt; };

    async function gerarMockup() {
      const bt = $('#gm'); ocupado(bt, '⏳ Gerando… (até 1 minuto)');
      try {
        await garantirArte();
        const { b64 } = await paraBase64(arteURL);
        const corFinal = $('#co').value.trim() || cor, corN = $('#co').value.trim() || corNome;
        const r = await chamar({ modo: 'mockup', imagem: b64, mime: 'image/png', peca, cor: corFinal, posicao: pos, obs: $('#ob').value.trim() });
        d.mockups.push({ path: r.path, peca, cor: corFinal, cor_nome: corN, posicao: pos, obs: $('#ob').value.trim() || null, em: new Date().toISOString() });
        urls[r.path] = r.url;
        if (!d.titulo) d.titulo = $('#dt').value.trim() || 'Design';
        await salvar(); toast('Mockup pronto'); desenhar();
      } catch (e) { livre(bt); toast(e.message); alertaLongo(e.message); }
    }
    async function separar() {
      const bt = $('#se'); ocupado(bt, '⏳ Separando…');
      try {
        await garantirArte();
        const { b64, img } = await paraBase64(arteURL, 1280);
        const r = await chamar({ modo: 'separar', imagem: b64, mime: 'image/png' });
        if (!r.itens.length) throw new Error('A IA não encontrou elementos separados nesta arte.');
        const novos = [];
        for (const it of r.itens) {
          const c = await recortar(img, it);
          const path = await subir(await blobDe(c));
          urls[path] = c.toDataURL('image/png');
          novos.push({ label: String(it.label || 'elemento').slice(0, 80), path });
        }
        d.elementos = novos;
        if (!d.titulo) d.titulo = $('#dt').value.trim() || 'Design';
        await salvar(); toast(`${novos.length} elemento(s) separados`); desenhar();
      } catch (e) { livre(bt); toast(e.message); alertaLongo(e.message); }
    }
    function alertaLongo(m) { if (/faturamento|Billing|chave/i.test(m)) { const n = document.createElement('div'); n.className = 'note'; n.textContent = m; ($('#gm')?.parentElement || app).insertBefore(n, $('#gm')?.nextSibling || null); } }

    async function escolherCliente() {
      const dl = $('#dlg');
      dl.innerHTML = `<h2 style="margin-top:0">Cliente que vai aprovar</h2><p class="lead">Clientes do CRM do Radar. O mockup vai para a conversa dele.</p>
        <input id="bq" placeholder="Buscar pelo nome"><div id="bl" style="max-height:50vh;overflow:auto;margin-top:8px"></div>
        <div class="row" style="margin-top:12px"><button class="alt" id="cx">Fechar</button></div>`;
      dl.showModal(); $('#cx').onclick = () => dl.close();
      const busca = async () => {
        const r = await sb.rpc('hz_fab_clientes', { p_busca: $('#bq').value.trim() || null });
        $('#bl').innerHTML = (r.data || []).map(c => `<button class="alt" data-c="${c.id}" style="width:100%;text-align:left;margin-bottom:6px"><b>${esc(c.nome)}</b>${c.contato ? ' · ' + esc(c.contato) : ''}</button>`).join('') || '<div class="lead">Nenhum cliente encontrado.</div>';
        $('#bl').querySelectorAll('[data-c]').forEach(b => b.onclick = async () => {
          cliente = (r.data || []).find(c => c.id === +b.dataset.c); d.lead_id = cliente.id; if (!d.titulo) d.titulo = cliente.nome;
          dl.close(); if (d.id) await salvar(); desenhar();
        });
      };
      let t; $('#bq').oninput = () => { clearTimeout(t); t = setTimeout(busca, 300); }; busca();
    }
    async function enviar(i) {
      if (!d.lead_id) { toast('Escolha primeiro o cliente que vai aprovar'); return escolherCliente(); }
      const m = d.mockups[i];
      if (m.enviado_msg && !confirm('Este mockup já foi enviado. Enviar de novo?')) return;
      try {
        const s = await sb.storage.from('hz-artes').createSignedUrl(m.path, 60 * 60 * 24 * 60);
        const nome = `Mockup ${NOME(PECAS, m.peca)} ${m.cor_nome || m.cor}${d.titulo ? ' · ' + d.titulo : ''}`;
        const r = ck(await sb.rpc('hz_design_enviar', { p_lead: d.lead_id, p_caminho: m.path, p_url: s.data.signedUrl, p_nome: nome }));
        m.enviado_msg = r.data; m.enviado_em = new Date().toISOString();
        await salvar(); toast('Enviado para a conversa do cliente'); desenhar();
      } catch (e) { toast(e.message); }
    }
    desenhar();
  }

  window.DESIGN = { lista: telaLista, tela: telaDesign, recortar };
})();
