/* Horizontal Company · Catálogo digital
   - publico(ref): página que o cliente abre sem login (horizontal/?catalogo=ID_DO_VENDEDOR).
     Cada peça leva ao pedido de orçamento já preenchido (?ref=…&peca=…&tipo=…), que vira a conversa com o
     vendedor no Radar; de lá o vendedor pede à fábrica e o cliente acompanha a produção pela mesma conversa.
   - cartao(el): bloco do vendedor na aba Orçamentos (link pessoal do catálogo, WhatsApp, copiar, abrir).
   - editor(el): admin monta o catálogo (hz_config.catalogo) e sobe as fotos (bucket público hz-catalogo).
   Usa as globais do index.html: sb, CFG, esc, $, app, ME, CONFIG, TIPOS, PRODUTOS, toast, salvarConfig,
   ir, modoCliente, meuNome, abrirWhats, LINK_SEGURO. */
'use strict';
window.CATALOGO = (() => {
  const LINHAS = ['Camisas e eventos', 'Fardamento', 'Camisaria social', 'Moda praia', 'Fitness'];

  // Fotos: img/cat/… são da Horizontal; as de unsplash.com são provisórias (licença Unsplash, uso livre) até chegarem as fotos reais.
  // Catálogo inicial (vem dos sites antigos da Horizontal). O admin troca textos, ordem e fotos em Admin → Catálogo.
  const PADRAO = [
    { id: 'eventos', linha: 'Camisas e eventos', icone: '👕', foto: 'img/cat/eventos.jpg', nome: 'Camisetas para eventos', desc: 'Corridas, congressos, igrejas, projetos sociais e ações de empresa. Algodão ou PV, com silk, DTF ou sublimação.', minimo: 'A partir de 50 peças', peca: 'Camiseta de malha (algodão/PV)', tipo: 'Evento ou corrida' },
    { id: 'dryfit', linha: 'Camisas e eventos', icone: '🎽', foto: 'img/cat/dryfit.jpg', nome: 'Regatas e dry fit', desc: 'Tecido leve para corrida de rua, treino e bloco de carnaval. Estampa total por sublimação.', minimo: 'A partir de 50 peças', peca: 'Dry fit / esportiva', tipo: 'Evento ou corrida' },
    { id: 'abada', linha: 'Camisas e eventos', icone: '🎭', foto: 'https://unsplash.com/photos/04t15O6DZIg/download?w=800', nome: 'Abadás e camisas de bloco', desc: 'Para carnaval, prévias e festas. Feche cedo: a procura vai de agosto a fevereiro.', minimo: 'A partir de 50 peças', peca: 'Abadá', tipo: 'Evento ou corrida' },
    { id: 'escolar', linha: 'Fardamento', icone: '🎓', foto: 'img/cat/escolar.jpg', nome: 'Fardamento escolar', desc: 'Camisa, calça, bermuda, saia-short e agasalho com a identidade da escola. Atendemos escolas particulares e prefeituras.', minimo: 'A partir de 50 peças', peca: 'Fardamento completo', tipo: 'Escola' },
    { id: 'empresa', linha: 'Fardamento', icone: '🦺', foto: 'img/cat/empresa.jpg', nome: 'Fardamento de empresas', desc: 'Uniformes para equipe de loja, obra, limpeza, saúde, restaurante e hotel, com a sua marca.', minimo: 'A partir de 50 peças', peca: 'Fardamento completo', tipo: 'Empresa' },
    { id: 'atletica', linha: 'Fardamento', icone: '🏅', foto: 'https://unsplash.com/photos/xtRWIviknsw/download?w=800', nome: 'Uniformes e atléticas', desc: 'Kits de time, escolinha e atlética: camiseta, short e meião com o escudo da equipe.', minimo: 'A partir de 50 peças', peca: 'Dry fit / esportiva', tipo: 'Outro' },
    { id: 'polo', linha: 'Camisaria social', icone: '💼', foto: 'https://unsplash.com/photos/T6fjDcqMo5I/download?w=800', nome: 'Polos corporativas', desc: 'Piquet com bordado da empresa, para o dia a dia, feiras e eventos.', minimo: 'A partir de 50 peças', peca: 'Camisa polo', tipo: 'Empresa' },
    { id: 'social', linha: 'Camisaria social', icone: '👔', foto: 'https://unsplash.com/photos/GDebkNryTd4/download?w=800', nome: 'Camisaria social', desc: 'Camisas sociais com bordado para equipes, igrejas e empresas.', minimo: 'Consulte a quantidade', peca: 'Camisa social (camisaria)', tipo: 'Empresa' },
    { id: 'praia_marca', linha: 'Moda praia', icone: '👙', foto: 'img/cat/praia-marca.jpg', nome: 'Moda praia com a sua marca', desc: 'Biquínis, maiôs e sungas com a sua etiqueta, tag e embalagem. Modelagens já aprovadas pelo público da nossa loja.', minimo: 'A partir de 200 peças por coleção', peca: 'Moda praia (biquíni, maiô, sunga)', tipo: 'Marca própria' },
    { id: 'praia_atacado', linha: 'Moda praia', icone: '🛍️', foto: 'img/cat/praia-atacado.jpg', nome: 'Moda praia no atacado', desc: 'Linha completa da Horizontal para lojas e revendedoras, com mix pronto para vender.', minimo: 'Consulte o pedido mínimo', peca: 'Moda praia (biquíni, maiô, sunga)', tipo: 'Loja ou revenda' },
    { id: 'praia_biquinis', linha: 'Moda praia', icone: '👙', foto: 'img/cat/praia-cortininha.jpg', nome: 'Biquínis da coleção', desc: 'Cortininha, hot pant e meia-taça, lisos ou estampados. Peças da coleção atual da fábrica, prontas para revenda.', minimo: 'Consulte o pedido mínimo', peca: 'Moda praia (biquíni, maiô, sunga)', tipo: 'Loja ou revenda' },
    { id: 'praia_saidas', linha: 'Moda praia', icone: '👘', foto: 'img/cat/praia-saidas.jpg', nome: 'Saídas de praia e chemises', desc: 'Chemises e saídas leves, combinando com as estampas dos biquínis e maiôs.', minimo: 'Consulte o pedido mínimo', peca: 'Moda praia (biquíni, maiô, sunga)', tipo: 'Loja ou revenda' },
    { id: 'fitness', linha: 'Fitness', icone: '💪', foto: 'https://unsplash.com/photos/hWgsxV_VQW0/download?w=800', nome: 'Moda fitness', desc: 'Leggings, tops e conjuntos, no atacado ou com a sua marca.', minimo: 'Consulte o pedido mínimo', peca: 'Moda fitness', tipo: 'Loja ou revenda' },
    { id: 'uv', linha: 'Fitness', icone: '☀️', foto: 'img/cat/camisa-uv.jpg', nome: 'Camisas com proteção UV', desc: 'Manga longa, tecido leve e secagem rápida. Para praia, corrida e equipes, com a sua marca bordada ou estampada.', minimo: 'A partir de 50 peças', peca: 'Dry fit / esportiva', tipo: 'Outro' },
  ];
  const INTRO = 'Camisas, fardamento, moda praia e fitness direto da fábrica, em Maceió. Escolha a peça e peça seu orçamento: ele chega direto ao seu consultor.';
  const CONDICOES = [['🎨', 'Arte inclusa', 'Você manda a ideia ou o logo e ajustamos até você aprovar.'], ['⏱️', '15 dias úteis', 'Contados a partir da arte aprovada e da entrada paga.'], ['🛡️', '50% na entrega', 'Entrada de 50% para começar e o restante na entrega.'], ['🚚', 'Todo o Nordeste', 'Retirada em Maceió ou envio para a sua cidade.']];

  // Foto do catálogo: caminho no bucket hz-catalogo, ou foto que já vem com o app (img/…) ou um endereço completo.
  const fotoUrl = p => !p ? '' : /^(https?:|img\/)/.test(String(p)) ? String(p) : `${CFG.supabaseUrl}/storage/v1/object/public/hz-catalogo/${String(p).split('/').map(encodeURIComponent).join('/')}`;
  const digitos = t => String(t || '').replace(/\D/g, '');
  const zapUrl = (tel, txt) => { let d = digitos(tel); if (d && !d.startsWith('55')) d = '55' + d; return `https://wa.me/${d}?text=${encodeURIComponent(txt)}`; };
  const ehRef = r => r && /^[0-9a-f-]{36}$/i.test(r);
  const ativos = lista => (Array.isArray(lista) && lista.length ? lista : PADRAO).filter(i => i && i.ativo !== false && i.nome);
  const linkCatalogo = id => window.linkPublico ? window.linkPublico('catalogo=' + id) : location.origin + location.pathname + '?catalogo=' + id;
  const linkPeca = (ref, i) => '?' + new URLSearchParams({ ...(ref ? { ref } : { orcamento: '1' }), ...(i.peca ? { peca: i.peca } : {}), ...(i.tipo ? { tipo: i.tipo } : {}), item: i.nome }).toString();

  const CSS = `<style>
    .cat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}
    .cat-it{background:var(--card);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;display:flex;flex-direction:column}
    .cat-it .ft{aspect-ratio:1/1;display:grid;place-items:center;font-size:54px;background:linear-gradient(150deg,var(--card2),#E6DFCF)}
    .cat-it .ft img{width:100%;height:100%;object-fit:cover;object-position:center 20%}
    .cat-it .bd{padding:10px 11px 12px;display:flex;flex-direction:column;gap:5px;flex:1}
    .cat-it h3{margin:0;font-size:15px;line-height:1.25}.cat-it p{margin:0;color:var(--mute);font-size:12.5px;line-height:1.4;flex:1}
    .cat-it small{color:var(--gold);font-weight:700;font-size:11.5px}
    .cat-it a.btn{margin-top:6px;background:var(--ink);color:#F4F0E7;border:0;font-size:13px}
    .cat-cond{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:6px 0 12px}
    .cat-cond div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px}.cat-cond b{display:block;font-size:13.5px}.cat-cond span{color:var(--mute);font-size:12px}
    .cat-passos{margin:6px 0 0;padding-left:20px;color:var(--mute);font-size:13.5px;line-height:1.6}.cat-passos b{color:var(--ink)}
    .cat-fim{display:grid;gap:8px;margin:14px 0}.cat-fim a.btn{min-height:46px;font-size:15px}
    .cat-fim a.zap{background:#1f9d55;color:#fff}
  </style>`;

  // ---------- página pública ----------
  async function publico(ref) {
    $('#bar').hidden = true; modoCliente();
    document.title = 'Horizontal · Catálogo';
    $('#sub').textContent = 'CATÁLOGO DIGITAL';
    app.innerHTML = '<div class="spin">CARREGANDO O CATÁLOGO…</div>';
    let quem = '';
    if (ehRef(ref)) { const r = await sb.rpc('hz_nome_vendedor', { p_id: ref }); quem = r.data || ''; if (!quem) ref = null; } else ref = null;
    $('#who').innerHTML = quem ? `Consultor<b>${esc(quem)}</b>` : '';
    let dados = {};
    try { const r = await sb.rpc('hz_catalogo_publico'); if (!r.error && r.data) dados = r.data; } catch (_) {}
    const itens = ativos(dados.itens);
    const linhas = LINHAS.filter(l => itens.some(i => i.linha === l)).concat([...new Set(itens.map(i => i.linha).filter(l => l && !LINHAS.includes(l)))]);
    let meuChat = null; try { meuChat = localStorage.getItem('hz_meu_chat'); } catch (_) {}
    const tel = dados.telefone || '';
    const orc = ref ? `?ref=${encodeURIComponent(ref)}` : '?orcamento=1';
    const zapTxt = `Olá! Vi o catálogo da T-Shirt Horizontal${quem ? ' (consultor ' + quem + ')' : ''} e quero tirar uma dúvida.`;
    app.innerHTML = `${CSS}<div class="hero"><img src="logo.jpg" alt="T-Shirt Horizontal"></div>
      ${meuChat ? `<div class="card" style="border-color:var(--gold)"><h3 style="margin:0 0 6px">Você já tem um pedido com a gente</h3><p class="lead" style="margin:0 0 10px">Acompanhe a conversa com o seu consultor e o andamento da produção na fábrica.</p><a class="btn" href="?chat=${esc(meuChat)}" style="display:flex">💬 Acompanhar meu pedido</a></div>` : ''}
      <h1>Catálogo Horizontal</h1><p class="lead">${esc(dados.intro || INTRO)}</p>
      ${linhas.length > 1 ? `<div class="chips" id="catL" style="margin:4px 0 12px"><button type="button" class="chip on" data-l="">Tudo</button>${linhas.map(l => `<button type="button" class="chip" data-l="${esc(l)}">${esc(l)}</button>`).join('')}</div>` : ''}
      <div class="cat-grid" id="catG">${itens.map(i => `<div class="cat-it" data-l="${esc(i.linha || '')}">
        <div class="ft">${i.foto ? `<img src="${esc(fotoUrl(i.foto))}" alt="${esc(i.nome)}" loading="lazy">` : esc(i.icone || '👕')}</div>
        <div class="bd"><h3>${esc(i.nome)}</h3><p>${esc(i.desc || '')}</p>${i.minimo ? `<small>${esc(i.minimo)}</small>` : ''}
        <a class="btn" href="${esc(linkPeca(ref, i))}">Quero orçamento</a></div></div>`).join('')}</div>
      <h2>Por que a Horizontal</h2>
      <div class="cat-cond">${CONDICOES.map(([ic, t, d]) => `<div><b>${ic} ${esc(t)}</b><span>${esc(d)}</span></div>`).join('')}</div>
      <h2>Como funciona</h2>
      <ol class="cat-passos"><li><b>Escolha a peça</b> e toque em "Quero orçamento".</li><li><b>Conte a quantidade e a data</b> e mande a sua arte. O pedido chega direto ao seu consultor.</li><li><b>Converse com o consultor</b> por aqui: orçamento, arte e grade de tamanhos.</li><li><b>Aprove a arte e pague a entrada</b>, e o pedido vai para a fábrica.</li><li><b>Acompanhe a produção</b> pela mesma conversa até a entrega.</li></ol>
      <div class="cat-fim"><a class="btn" href="${orc}" style="background:var(--neon);color:#fff;border:0">🧾 Pedir orçamento</a>${tel ? `<a class="btn zap" href="${esc(zapUrl(tel, zapTxt))}" target="_blank" rel="noopener">💬 Falar no WhatsApp</a>` : ''}</div>
      <p class="lead" style="font-size:12px">${dados.instagram ? `📷 ${esc(dados.instagram)} · ` : ''}${esc(dados.cidade || 'Maceió/AL')}. Não quer receber contatos? <a href="?sair">Clique aqui</a>.</p>`;
    const fl = $('#catL');
    if (fl) fl.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; fl.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
      app.querySelectorAll('#catG .cat-it').forEach(c => c.hidden = !!b.dataset.l && c.dataset.l !== b.dataset.l); };
  }

  // ---------- bloco do vendedor (aba Orçamentos) ----------
  const textoCatalogo = link => `Olá! Aqui é ${meuNome() || 'a equipe'}, da T-Shirt Horizontal. 👕\n\nSegue o nosso catálogo digital: camisas para eventos, fardamento, polos, moda praia e fitness, direto da fábrica. Escolha a peça e toque em "Quero orçamento", que o pedido chega direto para mim.\n\n${link}\n\n${LINK_SEGURO}`;
  const textoSite = (site, cat) => `Olá! Aqui é ${meuNome() || 'a equipe'}, da Horizontal. 👕\n\nConheça a nossa loja virtual (moda praia, fitness e camisaria, com compra pelo site):\n${site}\n\nE o catálogo digital, com o botão "Quero orçamento" em cada peça, que o pedido chega direto para mim:\n${cat}\n\n${LINK_SEGURO}`;
  function cartao(el) {
    const link = linkCatalogo(ME.id);
    const site = window.linkSite ? window.linkSite(ME.id) : 'https://horizontalmodapraia.com/';
    el.innerHTML = `<div class="card" style="border-color:var(--gold)"><h3 style="margin:0 0 4px">📖 Catálogo digital e 🛍️ loja virtual</h3>
      <p class="lead" style="margin:0 0 8px;font-size:13px">Mande primeiro o catálogo. Cada peça tem o botão "Quero orçamento", que traz o pedido para você aqui no Radar. A loja virtual (Nuvemshop) é para quem quer comprar direto, com carrinho e Pix.</p>
      <div class="link">${esc(link)}</div>
      <div class="acts"><button class="sm" data-k="zap">💬 Catálogo no WhatsApp</button><button class="sm alt" data-k="cp">Copiar mensagem</button><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">Ver catálogo</a></div>
      <div class="link" style="margin-top:10px">${esc(site)}</div>
      <div class="acts"><button class="sm" data-k="szap">🛍️ Loja + catálogo no WhatsApp</button><button class="sm alt" data-k="scp">Copiar mensagem</button><a class="btn" href="${esc(site)}" target="_blank" rel="noopener">Ver loja</a></div>
      <div class="link" style="margin-top:10px">${esc(window.LINK_PRIVATE)}</div>
      <div class="acts"><button class="sm" data-k="pzap">🏷️ Private label no WhatsApp</button><button class="sm alt" data-k="pcp">Copiar mensagem</button><a class="btn" href="${esc(window.LINK_PRIVATE)}" target="_blank" rel="noopener">Ver página</a></div></div>`;
    el.onclick = async e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k, txt = k[0] === 'p' ? window.textoPrivate() : k[0] === 's' ? textoSite(site, link) : textoCatalogo(link);
      if (k === 'zap' || k === 'szap' || k === 'pzap') abrirWhats(null, txt);
      if (k === 'cp' || k === 'scp' || k === 'pcp') { try { await navigator.clipboard.writeText(txt); toast('Mensagem copiada'); } catch (_) { prompt('Copie a mensagem:', txt); } }
    };
  }

  // ---------- editor (admin) ----------
  function editor(raiz) {
    let lista; try { const j = JSON.parse(CONFIG.catalogo || 'null'); lista = Array.isArray(j) && j.length ? j : null; } catch (_) { lista = null; }
    lista = (lista || PADRAO).map(i => ({ ...i }));
    const salvar = async () => { const ok = await salvarConfig('catalogo', JSON.stringify(lista)); if (ok) desenhar(); return ok; };
    const desenhar = () => {
      raiz.innerHTML = `${CSS}<button class="back" id="catVolta">← Administração</button><h1>📖 Catálogo digital</h1>
        <p class="lead">É o que o cliente vê no link do catálogo. Mude a ordem com as setas, esconda o que não quer mostrar e troque as fotos. Vale na hora para todos os vendedores.</p>
        <a class="btn" href="${esc(linkCatalogo(ME.id))}" target="_blank" rel="noopener" style="display:flex;margin-bottom:10px">👁️ Ver como o cliente vê</a>
        ${lista.map((i, k) => `<div class="card" data-k="${k}" style="${i.ativo === false ? 'opacity:.55' : ''}"><div class="row" style="align-items:center;gap:10px">
          <div style="width:52px;height:52px;border-radius:10px;overflow:hidden;display:grid;place-items:center;font-size:28px;background:#16297a;flex:none">${i.foto ? `<img src="${esc(fotoUrl(i.foto))}" style="width:100%;height:100%;object-fit:cover" alt="">` : esc(i.icone || '👕')}</div>
          <div style="flex:1"><b>${esc(i.nome)}</b><div class="rz">${esc(i.linha || '')}${i.ativo === false ? ' · escondido' : ''}</div></div></div>
          <div class="acts"><button class="sm alt" data-a="sobe" ${k === 0 ? 'disabled' : ''}>▲</button><button class="sm alt" data-a="desce" ${k === lista.length - 1 ? 'disabled' : ''}>▼</button><button class="sm alt" data-a="edita">✏️ Editar</button><button class="sm alt" data-a="mostra">${i.ativo === false ? '👁️ Mostrar' : '🙈 Esconder'}</button></div></div>`).join('')}
        <button id="catNovo" style="width:100%">➕ Nova peça no catálogo</button>
        <label style="margin-top:16px">Texto de abertura do catálogo</label><textarea id="catIntro" maxlength="400">${esc(CONFIG.catalogo_intro || INTRO)}</textarea>
        <button class="alt" id="catIntroOk" style="width:100%;margin-top:6px">Salvar texto</button>`;
      $('#catVolta').onclick = () => ir('admin');
      $('#catNovo').onclick = () => editar(null);
      $('#catIntroOk').onclick = () => salvarConfig('catalogo_intro', $('#catIntro').value.trim() || INTRO);
      raiz.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
        const k = +b.closest('[data-k]').dataset.k, a = b.dataset.a;
        if (a === 'edita') return editar(k);
        if (a === 'mostra') lista[k].ativo = lista[k].ativo === false;
        if (a === 'sobe' && k > 0) [lista[k - 1], lista[k]] = [lista[k], lista[k - 1]];
        if (a === 'desce' && k < lista.length - 1) [lista[k + 1], lista[k]] = [lista[k], lista[k + 1]];
        await salvar();
      });
    };
    const editar = k => {
      const i = k == null ? { id: 'p' + Date.now().toString(36), linha: LINHAS[0], icone: '👕', nome: '', desc: '', minimo: 'A partir de 50 peças', peca: PRODUTOS[0], tipo: '' } : { ...lista[k] };
      const d = $('#dlg');
      d.innerHTML = `<h2 style="margin-top:0">${k == null ? 'Nova peça' : 'Editar peça'}</h2>
        <label>Nome</label><input id="ceN" maxlength="80" value="${esc(i.nome)}">
        <label>Linha</label><select id="ceL">${LINHAS.map(l => `<option ${l === i.linha ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        <label>Descrição</label><textarea id="ceD" maxlength="300">${esc(i.desc || '')}</textarea>
        <label>Quantidade mínima (texto)</label><input id="ceM" maxlength="60" value="${esc(i.minimo || '')}">
        <div class="row"><div><label>Ícone (sem foto)</label><input id="ceI" maxlength="4" value="${esc(i.icone || '')}"></div><div><label>Peça no orçamento</label><select id="ceP">${PRODUTOS.map(p => `<option ${p === i.peca ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></div></div>
        <label>Para quem (já marcado no orçamento)</label><select id="ceT"><option value="">Deixar o cliente escolher</option>${TIPOS.map(t => `<option ${t === i.tipo ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
        <label>Foto (JPG, PNG ou WEBP até 5 MB)</label>${i.foto ? `<img src="${esc(fotoUrl(i.foto))}" style="width:96px;height:96px;object-fit:cover;border-radius:10px;display:block;margin-bottom:6px" alt="">` : ''}<input id="ceF" type="file" accept="image/jpeg,image/png,image/webp">
        ${i.foto ? '<label class="check" style="margin:6px 0"><input type="checkbox" id="ceSemF"><span>Tirar a foto e usar o ícone</span></label>' : ''}
        <div class="msg" id="ceMsg"></div>
        <div class="row" style="margin-top:12px">${k == null ? '' : '<button class="warn" id="ceX" type="button">Excluir</button>'}<button class="alt" id="ceC" type="button">Cancelar</button><button id="ceOk" type="button">Salvar</button></div>`;
      d.showModal();
      $('#ceC').onclick = () => d.close();
      if ($('#ceX')) $('#ceX').onclick = async () => { if (!confirm(`Tirar "${i.nome}" do catálogo?`)) return; lista.splice(k, 1); d.close(); await salvar(); };
      $('#ceOk').onclick = async () => {
        const nome = $('#ceN').value.trim(); if (!nome) { $('#ceMsg').textContent = 'Dê um nome à peça.'; return; }
        Object.assign(i, { nome, linha: $('#ceL').value, desc: $('#ceD').value.trim(), minimo: $('#ceM').value.trim(), icone: $('#ceI').value.trim() || '👕', peca: $('#ceP').value, tipo: $('#ceT').value });
        if ($('#ceSemF')?.checked) delete i.foto;
        const arq = $('#ceF').files[0];
        if (arq) {
          if (arq.size > 5 * 1024 * 1024) { $('#ceMsg').textContent = 'A foto passa de 5 MB. Envie uma menor.'; return; }
          $('#ceMsg').textContent = 'Enviando a foto…'; $('#ceOk').disabled = true;
          const ext = ({ 'image/png': 'png', 'image/webp': 'webp' })[arq.type] || 'jpg';
          const path = `${i.id}/${Date.now()}.${ext}`;
          const up = await sb.storage.from('hz-catalogo').upload(path, arq, { contentType: arq.type || 'image/jpeg' });
          $('#ceOk').disabled = false;
          if (up.error) { $('#ceMsg').textContent = 'Não foi possível enviar a foto: ' + up.error.message; return; }
          i.foto = path;
        }
        if (k == null) lista.push(i); else lista[k] = i;
        d.close(); await salvar();
      };
    };
    desenhar();
  }

  return { publico, cartao, editor, PADRAO, LINHAS, textoSite, linkCatalogo };
})();
