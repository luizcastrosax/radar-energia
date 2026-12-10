/* Radar Horizontal · Custos operacionais: calculadora têxtil (aba "Custos")
   Calcula o custo de um pedido de confecção etapa por etapa: tecido (com perda de corte), ribana,
   aviamentos, personalização, corte, costura, acabamento, embalagem, frete do tecido e da entrega,
   custos fixos, impostos e margem. Os modelos (presets) ficam em hz_config.custos_modelos (admin edita).
   Peças salvas (ficha de custo de cada produto, com histórico de preço) ficam em hz_pecas.
   Cada peça tem tabela de preço sugerido por faixa de quantidade (1–9, 10–29, …, 1.000+). */
'use strict';
window.CUSTOS = (() => {
  // Valores de EXEMPLO para começar. Troque pelos preços reais da fábrica e salve como modelo.
  const MODELOS_PADRAO = {
    'Camiseta malha PV/algodão': { tecido_un: 'kg', tecido_preco: 38, consumo: 0.17, perda: 12, ribana_preco: 45, ribana_consumo: 0.012, corte: 0.6, costura: 3.5, acabamento: 0.8, aviamentos: [['Linha', 0.25], ['Etiqueta de composição', 0.15], ['Etiqueta de marca', 0.3]], peso_peca: 0.18 },
    'Dry fit (esportiva)': { tecido_un: 'kg', tecido_preco: 42, consumo: 0.13, perda: 12, ribana_preco: 0, ribana_consumo: 0, corte: 0.6, costura: 3.8, acabamento: 0.8, aviamentos: [['Linha', 0.25], ['Etiqueta de composição', 0.15]], peso_peca: 0.14 },
    'Camisa polo piquet': { tecido_un: 'kg', tecido_preco: 48, consumo: 0.23, perda: 14, ribana_preco: 0, ribana_consumo: 0, corte: 0.9, costura: 7.5, acabamento: 1.2, aviamentos: [['Gola e punho retilínea', 2.8], ['Botões (3)', 0.3], ['Entretela', 0.2], ['Linha', 0.35], ['Etiquetas', 0.45]], peso_peca: 0.25 },
    'Manga longa UV': { tecido_un: 'kg', tecido_preco: 52, consumo: 0.2, perda: 12, ribana_preco: 45, ribana_consumo: 0.01, corte: 0.8, costura: 5, acabamento: 1, aviamentos: [['Linha', 0.3], ['Etiquetas', 0.45]], peso_peca: 0.21 },
    'Camisa social (camisaria)': { tecido_un: 'm', tecido_preco: 24, consumo: 1.6, perda: 8, ribana_preco: 0, ribana_consumo: 0, corte: 1.5, costura: 14, acabamento: 2.5, aviamentos: [['Botões (9)', 0.9], ['Entretela de gola e punho', 1.2], ['Linha', 0.5], ['Etiquetas', 0.45]], peso_peca: 0.25 },
  };
  const PERSONALIZACAO = { 'Sem estampa': [0, 0], 'DTF': [3.5, 0], 'Silk (por cor)': [1.2, 90], 'Sublimação total': [6, 0], 'Sublimação localizada': [2.5, 0], 'Bordado': [4.5, 60] };
  // Faixas de quantidade usuais no mercado de uniformes e camisaria personalizada.
  // A margem cai conforme o volume (avulso paga mais; grandes pedidos, menos). Tudo editável por peça.
  const FAIXAS = [
    { de: 1, ate: 9, marg: 40, nome: '1 a 9 (avulso)' },
    { de: 10, ate: 29, marg: 32 },
    { de: 30, ate: 49, marg: 28 },
    { de: 50, ate: 99, marg: 25 },
    { de: 100, ate: 299, marg: 22 },
    { de: 300, ate: 499, marg: 20 },
    { de: 500, ate: 999, marg: 18 },
    { de: 1000, ate: null, marg: 15 },
  ];
  const REF = 100;
  // Tabela de preços "na fábrica", como é usual no mercado: o frete de entrega muda conforme o pedido
  // (distância, transportadora) e é cobrado à parte. No avulso (menos de 10) também não entra caixa.
  const NA_FABRICA = { entrega_tipo: 'retirada', frete_fixo: 0 };
  const AVULSO = { ...NA_FABRICA, caixa_preco: 0 };  // quantidade de referência mostrada na lista de peças
  const nomeFaixa = f => f.nome || (f.ate ? `${f.de.toLocaleString('pt-BR')} a ${f.ate.toLocaleString('pt-BR')}` : `${f.de.toLocaleString('pt-BR')} ou mais`);
  const margensPadrao = () => FAIXAS.map(f => f.marg);
  const faixaDe = q => Math.max(0, FAIXAS.findIndex(f => q >= f.de && (f.ate == null || q <= f.ate)));
  const num = v => { const t = String(v ?? '').trim(); if (!t) return 0; const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return isFinite(n) ? n : 0; };
  const br = v => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rs = v => 'R$ ' + br(v);
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function estadoInicial(modelos) {
    const nome = Object.keys(modelos)[0], m = modelos[nome];
    return { modelo: nome, qtd: 100, ...JSON.parse(JSON.stringify(m)), apl: [['DTF', 1]], setup_extra: 0,
      emb_saco: 0.25, emb_tag: 0.2, caixa_preco: 6, caixa_pecas: 50,
      frete_tecido_kg: 1.5, entrega_tipo: 'carro', km: 30, km_preco: 1.6, frete_caixa: 25, frete_fixo: 0,
      fixos_pct: 10, imp_pct: 8, com_pct: 0, taxa_pct: 0, marg_pct: 22, margens: margensPadrao() };
  }
  function calcular(s) {
    const q = Math.max(1, Math.round(num(s.qtd)));
    const consumoBruto = num(s.consumo) * (1 + num(s.perda) / 100);           // kg ou m por peça, com perda de corte
    const tecidoTotal = consumoBruto * q;
    const ribanaTotal = num(s.ribana_consumo) * (1 + num(s.perda) / 100) * q;
    const pesoTecidoKg = (s.tecido_un === 'kg' ? tecidoTotal : tecidoTotal * 0.18) + ribanaTotal;  // tecido plano ≈ 180 g/m
    const caixas = Math.ceil(q / Math.max(1, num(s.caixa_pecas)));
    const pers = (s.apl || []).reduce((a, [tipo, n]) => { const [unit] = PERSONALIZACAO[tipo] || [0, 0]; return a + unit * num(n); }, 0);
    const setup = (s.apl || []).reduce((a, [tipo, n]) => a + (PERSONALIZACAO[tipo]?.[1] || 0) * (tipo.startsWith('Silk') ? Math.max(1, num(n)) : 1), 0) + num(s.setup_extra);
    const entrega = (s.entrega_tipo === 'carro' ? num(s.km) * 2 * num(s.km_preco) : s.entrega_tipo === 'transportadora' ? caixas * num(s.frete_caixa) : 0) + num(s.frete_fixo);
    const linhas = [
      ['Tecido', num(s.tecido_preco) * consumoBruto, `${br(consumoBruto)} ${s.tecido_un}/peça com ${num(s.perda)}% de perda`],
      ['Ribana / gola', num(s.ribana_preco) * num(s.ribana_consumo) * (1 + num(s.perda) / 100), ''],
      ['Aviamentos e complementos', (s.aviamentos || []).reduce((a, [, v]) => a + num(v), 0), (s.aviamentos || []).map(x => x[0]).filter(Boolean).join(', ')],
      ['Personalização', pers + setup / q, setup ? `inclui ${rs(setup)} de tela/matriz/arte ÷ ${q} peças` : ''],
      ['Corte', num(s.corte), ''],
      ['Costura', num(s.costura), ''],
      ['Acabamento e revisão', num(s.acabamento), ''],
      ['Embalagem', num(s.emb_saco) + num(s.emb_tag) + caixas * num(s.caixa_preco) / q, `${caixas} caixa(s) de ${num(s.caixa_pecas)} peças`],
      ['Frete do tecido', num(s.frete_tecido_kg) * pesoTecidoKg / q, `${br(pesoTecidoKg)} kg de tecido`],
      ['Entrega ao cliente', entrega / q, s.entrega_tipo === 'carro' ? `${num(s.km)} km ida e volta` : s.entrega_tipo === 'transportadora' ? `${caixas} caixa(s)` : 'retirada'],
    ];
    const custo = linhas.reduce((a, l) => a + l[1], 0);
    const pctPreco = (num(s.fixos_pct) + num(s.imp_pct) + num(s.com_pct) + num(s.taxa_pct)) / 100;
    const minimo = pctPreco < 1 ? custo / (1 - pctPreco) : NaN;
    const venda = pctPreco + num(s.marg_pct) / 100 < 1 ? custo / (1 - pctPreco - num(s.marg_pct) / 100) : NaN;
    return { q, linhas, custo, minimo, venda, tecidoTotal, ribanaTotal, caixas, pesoTecidoKg, lucro: (venda - minimo) * q };
  }

  // Preço de cada faixa, calculado no MENOR número da faixa (é o pior caso: custos do pedido divididos por menos peças).
  function tabelaPrecos(d) {
    const m = d.margens && d.margens.length === FAIXAS.length ? d.margens : margensPadrao();
    return FAIXAS.map((f, i) => { const r = calcular({ ...d, ...(f.ate != null && f.ate < 10 ? AVULSO : NA_FABRICA), qtd: f.de, marg_pct: num(m[i]) }); return { faixa: nomeFaixa(f), de: f.de, marg: num(m[i]), custo: r.custo, minimo: r.minimo, venda: r.venda }; });
  }
  // naFabrica=true: mesmo critério da tabela (sem frete de entrega; sem caixa no avulso)
  function calcularNaQtd(d, q, naFabrica = false) {
    const m = d.margens && d.margens.length === FAIXAS.length ? d.margens : margensPadrao();
    const qq = Math.max(1, Math.round(num(q))), f = FAIXAS[faixaDe(qq)];
    return calcular({ ...d, ...(naFabrica ? (f.ate != null && f.ate < 10 ? AVULSO : NA_FABRICA) : {}), qtd: qq, marg_pct: num(m[faixaDe(qq)]) });
  }
  function tabelaHTML(d) {
    const t = tabelaPrecos(d);
    return `<table class="tbp" style="width:100%;font-size:14px;border-collapse:collapse"><thead><tr><th style="text-align:left">Quantidade</th><th style="text-align:right">Custo/peça</th><th style="text-align:right">Preço/peça</th></tr></thead>
      <tbody>${t.map(l => `<tr style="border-top:1px solid var(--line)"><td style="padding:7px 0">${e(l.faixa)} <small style="color:var(--mute)">· ${l.marg}%</small></td><td style="text-align:right;color:var(--mute)">${rs(l.custo)}</td><td style="text-align:right"><b>${isFinite(l.venda) ? rs(l.venda) : '—'}</b></td></tr>`).join('')}</tbody></table>
      <p class="lead" style="font-size:12px;margin:8px 0 0">Preço calculado no menor número de cada faixa (o pior caso). Dentro da faixa, quanto maior o pedido, maior o lucro. O % é a margem da faixa. Preços na fábrica: <b>frete de entrega à parte</b>, conforme o pedido. Silk e bordado têm tela/matriz por pedido, por isso ficam caros em poucas peças.</p>`;
  }
  // o que o vendedor pode ver (sem custos): faixa, menor quantidade e preço sugerido
  const tabelaPublica = d => tabelaPrecos(d).map(l => ({ faixa: l.faixa, de: l.de, venda: isFinite(l.venda) ? Math.round(l.venda * 100) / 100 : null }));
  function tabelaTexto(nome, d) {
    return `*${nome}* · T-Shirt Horizontal\nPreço por peça conforme a quantidade:\n` + tabelaPrecos(d).map(l => `• ${l.faixa} peças: ${isFinite(l.venda) ? rs(l.venda) : 'sob consulta'}`).join('\n') + '\n_Frete de entrega à parte._';
  }

  // ---------- Peças salvas: banco (hz_pecas) ou, se a tabela ainda não existir, o próprio celular ----------
  const LOCAL = 'hz_pecas_local';
  const lerLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL) || '[]'); } catch (_) { return []; } };
  const gravarLocal = l => { try { localStorage.setItem(LOCAL, JSON.stringify(l)); } catch (_) {} };
  const semTabela = err => !!err && (err.code === '42P01' || err.code === 'PGRST205' || /does not exist|schema cache|not find the table/i.test(err.message || ''));
  function armazem(sb) {
    let local = false;
    return {
      get local() { return local; },
      async listar() {
        const r = await sb.from('hz_pecas').select('id,nome,dados,custo,venda,historico,atualizado_em').order('nome');
        if (semTabela(r.error)) { local = true; return lerLocal(); }
        if (r.error) throw new Error(r.error.message);
        local = false;
        const pend = lerLocal();  // peças guardadas no celular antes de a tabela existir: sobem para o banco
        if (pend.length) {
          for (const p of pend) if (!r.data.some(x => x.nome.trim().toLowerCase() === p.nome.trim().toLowerCase())) {
            const ins = await sb.from('hz_pecas').insert({ nome: p.nome, dados: p.dados, custo: p.custo, venda: p.venda, historico: p.historico || [], tabela: tabelaPublica(p.dados) }).select('id,nome,dados,custo,venda,historico,atualizado_em').single();
            if (!ins.error) r.data.push(ins.data);
          }
          gravarLocal([]); r.data.sort((a, b) => a.nome.localeCompare(b.nome));
        }
        return r.data;
      },
      async salvar(p) {  // p: {id?, nome, dados, custo, venda, historico}
        if (local) {
          const l = lerLocal(); const agora = new Date().toISOString();
          if (p.id) { const i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = { ...l[i], ...p, atualizado_em: agora }; }
          else { if (l.some(x => x.nome.trim().toLowerCase() === p.nome.trim().toLowerCase())) throw new Error('Já existe uma peça com esse nome.'); p = { ...p, id: 'L' + Date.now(), atualizado_em: agora }; l.push(p); }
          gravarLocal(l); return p.id;
        }
        const campos = { nome: p.nome, dados: p.dados, custo: p.custo, venda: p.venda, historico: p.historico, tabela: tabelaPublica(p.dados) };
        const r = p.id ? await sb.from('hz_pecas').update(campos).eq('id', p.id).select('id').single() : await sb.from('hz_pecas').insert(campos).select('id').single();
        if (r.error) throw new Error(/duplicate|unique/i.test(r.error.message) ? 'Já existe uma peça com esse nome.' : r.error.message);
        return r.data.id;
      },
      async apagar(id) {
        if (local) { gravarLocal(lerLocal().filter(x => x.id !== id)); return; }
        const r = await sb.from('hz_pecas').delete().eq('id', id); if (r.error) throw new Error(r.error.message);
      },
    };
  }
  const CAMPOS_FICHA = ['modelo', 'tecido_un', 'tecido_preco', 'consumo', 'perda', 'ribana_preco', 'ribana_consumo', 'corte', 'costura', 'acabamento', 'aviamentos', 'peso_peca', 'apl', 'setup_extra',
    'emb_saco', 'emb_tag', 'caixa_preco', 'caixa_pecas', 'frete_tecido_kg', 'entrega_tipo', 'km', 'km_preco', 'frete_caixa', 'frete_fixo', 'fixos_pct', 'imp_pct', 'com_pct', 'taxa_pct', 'margens'];
  const ficha = s => JSON.parse(JSON.stringify(Object.fromEntries(CAMPOS_FICHA.map(c => [c, s[c]]))));
  const dataBR = iso => iso ? new Date(iso).toLocaleDateString('pt-BR') : '';

  function campo(id, rot, v, suf, dica) {
    return `<div><label for="k_${id}">${rot}${suf ? ` <span style="font-weight:500">(${suf})</span>` : ''}</label><input id="k_${id}" data-k="${id}" inputmode="decimal" value="${e(String(v).replace('.', ','))}">${dica ? `<small style="color:var(--mute);font-size:11px">${dica}</small>` : ''}</div>`;
  }
  function tela(raiz, ctx) {
    let modelos = { ...MODELOS_PADRAO };
    try { Object.assign(modelos, JSON.parse(ctx.config.custos_modelos || '{}')); } catch (_) {}
    let s; try { s = JSON.parse(localStorage.getItem('hz_custos') || 'null'); } catch (_) {}
    if (!s || !s.apl) s = estadoInicial(modelos);
    if (!Array.isArray(s.margens) || s.margens.length !== FAIXAS.length) s.margens = margensPadrao();
    const loja = armazem(ctx.sb);
    let pecas = [], pecasOk = false;
    const atual = () => s._peca ? pecas.find(p => String(p.id) === String(s._peca.id)) : null;
    const carregarPecas = async () => {
      try { pecas = await loja.listar(); pecasOk = true; } catch (er) { pecas = []; pecasOk = true; ctx.toast && ctx.toast('Não consegui carregar as peças: ' + er.message); }
      if (s._peca && !atual()) delete s._peca;
      const box = raiz.querySelector('#kpecas'); if (box) box.innerHTML = listaPecasHTML();
      const sv = raiz.querySelector('#ksalvarpeca'); if (sv) sv.innerHTML = salvarHTML();
    };
    const listaPecasHTML = () => !pecasOk ? '<div class="spin" style="padding:10px">CARREGANDO…</div>'
      : `<h3 style="margin-top:0">📒 Minhas peças (${pecas.length})</h3>
        ${loja.local ? '<div class="note gold" style="font-size:12px">As peças estão sendo guardadas só neste celular por enquanto. Quando o banco for liberado, elas sobem sozinhas para a equipe.</div>' : ''}
        ${pecas.length ? pecas.map(p => { const v1000 = calcularNaQtd(p.dados, 1000, true).venda; return `<div class="card" style="padding:10px;margin:8px 0;${s._peca && String(s._peca.id) === String(p.id) ? 'border-color:var(--gold)' : ''}" data-pc="${e(p.id)}">
          <b>${e(p.nome)}</b><div class="rz" style="font-size:13px">Custo ${rs(p.custo)} · venda ${rs(p.venda)} <small>(${REF} pç, na fábrica)</small>${isFinite(v1000) ? ` · ${rs(v1000)} <small>(1.000 pç)</small>` : ''}</div>
          <div class="rz" style="font-size:12px;color:var(--mute)">Atualizada em ${dataBR(p.atualizado_em)}${(p.historico || []).length > 1 ? ` · ${p.historico.length} versões de preço` : ''}</div>
          <div class="acts"><button class="sm" data-pca="abrir">✏️ Abrir / atualizar</button><button class="sm alt" data-pca="tabela">💲 Tabela de preços</button>${ctx.admin ? '<button class="sm warn" data-pca="del">Excluir</button>' : ''}</div></div>`; }).join('')
        : '<p class="lead" style="font-size:13px">Nenhuma peça salva ainda. Monte o custo abaixo e toque em <b>Salvar peça</b> no final.</p>'}
        <button class="alt sm" id="knova" style="width:100%;margin-top:4px">+ Nova peça (começar de um modelo)</button>`;
    const salvarHTML = () => { const p = atual(); return `<h3 style="margin-top:0">💾 ${p ? 'Atualizar a peça' : 'Salvar esta peça'}</h3>
        ${p ? `<p class="lead" style="font-size:13px">Você está editando <b>${e(p.nome)}</b>. Mudou o preço do tecido, da costura ou de qualquer item? Ajuste acima e toque em atualizar: o preço da peça e a tabela mudam na hora.</p>
          <label>O que mudou? <span style="font-weight:500">(opcional, fica no histórico)</span></label><input id="kmotivo" placeholder="ex.: tecido subiu de R$ 38 para R$ 42 o kg">
          <button id="katualizar" style="width:100%;margin-top:10px">💾 Atualizar “${e(p.nome)}”</button>
          <label style="margin-top:12px">Ou salvar como outra peça</label><div class="row"><input id="knomepeca" placeholder="nome da nova peça"><button class="alt" id="kcomonova" style="flex:none">Salvar nova</button></div>
          ${histHTML(p)}`
        : `<label>Nome da peça</label><input id="knomepeca" placeholder="ex.: Camiseta dry fit gola redonda DTF frente" value="">
          <button id="kcomonova" style="width:100%;margin-top:10px">💾 Salvar peça</button>`}`; };
    const histHTML = p => { const h = (p.historico || []).slice().reverse(); if (!h.length) return '';
      return `<details class="note" style="margin-top:12px"><summary style="cursor:pointer">📈 Histórico de preço (${h.length})</summary>${h.map((x, i) => { const ant = h[i + 1]; const dv = ant && ant.venda ? (x.venda / ant.venda - 1) * 100 : null;
        return `<div class="ln"><i>${dv == null ? '•' : dv > 0.05 ? '🔺' : dv < -0.05 ? '🔻' : '•'}</i><span>${dataBR(x.em)} · custo ${rs(x.custo)} · venda ${rs(x.venda)}${dv != null && Math.abs(dv) > 0.05 ? ` <b>(${dv > 0 ? '+' : ''}${dv.toFixed(1).replace('.', ',')}%)</b>` : ''}${x.motivo ? `<br><small style="color:var(--mute)">${e(x.motivo)}</small>` : ''}</span></div>`; }).join('')}</details>`; };
    const gravarPeca = async (comoNova) => {
      const msgEl = raiz.querySelector('#kpmsg');
      const m = (t, c = '') => { if (msgEl) { msgEl.textContent = t; msgEl.className = 'msg ' + c; } };
      const p = comoNova ? null : atual();
      const nome = (comoNova ? raiz.querySelector('#knomepeca')?.value : p?.nome || '').trim();
      if (!nome) return m('Dê um nome para a peça.', 'err');
      const dados = ficha(s), r = calcularNaQtd(dados, REF, true);
      const reg = { em: new Date().toISOString(), custo: Math.round(r.custo * 100) / 100, venda: isFinite(r.venda) ? Math.round(r.venda * 100) / 100 : null, motivo: comoNova ? 'peça criada' : (raiz.querySelector('#kmotivo')?.value.trim() || 'atualização') };
      try {
        const id = await loja.salvar({ id: p?.id, nome, dados, custo: reg.custo, venda: reg.venda, historico: [...(p?.historico || []), reg].slice(-30) });
        s._peca = { id, nome }; salvarRascunho();
        ctx.toast && ctx.toast(p ? 'Peça atualizada' : 'Peça salva');
        await carregarPecas(); m(p ? '✅ Atualizada. O preço novo já vale na tabela.' : '✅ Peça salva.', 'ok');
      } catch (er) { m(er.message, 'err'); }
    };
    const dialogTabela = p => {
      const d = document.getElementById('dlg'); if (!d) return; d.oninput = null;
      d.innerHTML = `<h2 style="margin-top:0">${e(p.nome)}</h2><p class="lead" style="font-size:13px">Tabela de preço sugerido por quantidade · atualizada em ${dataBR(p.atualizado_em)}</p>${tabelaHTML(p.dados)}
        <div class="row" style="margin-top:12px"><button class="alt" id="tbcp">📋 Copiar para WhatsApp</button><button class="back" id="tbfc" style="flex:none">Fechar</button></div>`;
      d.querySelector('#tbcp').onclick = async () => { try { await navigator.clipboard.writeText(tabelaTexto(p.nome, p.dados)); ctx.toast && ctx.toast('Tabela copiada'); } catch (_) { prompt('Copie a tabela:', tabelaTexto(p.nome, p.dados)); } };
      d.querySelector('#tbfc').onclick = () => d.close(); d.showModal();
    };
    const salvarRascunho = () => { try { localStorage.setItem('hz_custos', JSON.stringify(s)); } catch (_) {} };

    const desenhar = () => {
      raiz.innerHTML = `<h1>Custos de fabricação</h1>
      <p class="lead">Monte o custo de uma peça etapa por etapa, salve, e atualize quando algum preço mudar. Cada peça ganha a tabela de preço sugerido por quantidade.</p>
      <div class="card" id="kpecas">${listaPecasHTML()}</div>
      ${atual() ? `<div class="note gold">✏️ Editando a peça <b>${e(atual().nome)}</b>. Ajuste o que mudou e toque em <b>Atualizar</b> no final da página.</div>` : ''}
      <div class="card" id="kres" style="position:sticky;top:64px;z-index:5;padding:12px 14px"></div>
      <div class="card"><h3>1. Pedido</h3>
        <div class="row"><div><label>Modelo</label><select id="k_modelo">${Object.keys(modelos).map(n => `<option ${n === s.modelo ? 'selected' : ''}>${e(n)}</option>`).join('')}</select></div><div style="flex:.6">${campo('qtd', 'Quantidade', s.qtd, 'peças')}</div></div>
      </div>
      <div class="card"><h3>2. Tecido e ribana</h3>
        <div class="row"><div><label>Unidade</label><select data-k="tecido_un"><option value="kg" ${s.tecido_un === 'kg' ? 'selected' : ''}>Malha por kg</option><option value="m" ${s.tecido_un === 'm' ? 'selected' : ''}>Tecido plano por metro</option></select></div>${campo('tecido_preco', 'Preço do tecido', s.tecido_preco, 'R$/' + s.tecido_un)}</div>
        <div class="row">${campo('consumo', 'Consumo por peça', s.consumo, s.tecido_un, s.tecido_un === 'kg' ? 'peso do tecido na peça pronta, tamanho médio' : 'metros por peça no encaixe')}${campo('perda', 'Perda no corte', s.perda, '%', 'sobra do enfesto e encaixe')}</div>
        <div class="row">${campo('ribana_preco', 'Ribana / gola', s.ribana_preco, 'R$/kg')}${campo('ribana_consumo', 'Consumo de ribana', s.ribana_consumo, 'kg/peça')}</div>
      </div>
      <div class="card"><h3>3. Aviamentos e complementos <span style="font-weight:500;font-size:13px">(por peça)</span></h3>
        <div id="kav">${(s.aviamentos || []).map(([n, v], i) => `<div class="row" style="margin-bottom:6px"><input data-av="${i}" data-c="0" value="${e(n)}" placeholder="ex.: botões, zíper, elástico"><input data-av="${i}" data-c="1" inputmode="decimal" value="${e(String(v).replace('.', ','))}" style="flex:.45" placeholder="R$"><button class="back" data-rmav="${i}" style="flex:none;color:#ffb4a9">✕</button></div>`).join('')}</div>
        <button class="alt sm" id="kaddav" style="width:100%">+ Adicionar aviamento</button>
      </div>
      <div class="card"><h3>4. Personalização</h3>
        <div id="kapl">${(s.apl || []).map(([t, n], i) => `<div class="row" style="margin-bottom:6px"><select data-apl="${i}" data-c="0">${Object.keys(PERSONALIZACAO).map(p => `<option ${p === t ? 'selected' : ''}>${p}</option>`).join('')}</select><input data-apl="${i}" data-c="1" inputmode="numeric" value="${e(n)}" style="flex:.4" title="${t.startsWith('Silk') ? 'nº de cores' : 'nº de aplicações'}"><button class="back" data-rmapl="${i}" style="flex:none;color:#ffb4a9">✕</button></div>`).join('')}</div>
        <p class="lead" style="font-size:12px;margin:4px 0 8px">Número ao lado = aplicações por peça (frente, costas, manga). No silk, o número é de cores (cada cor tem uma tela).</p>
        <button class="alt sm" id="kaddapl" style="width:100%">+ Adicionar personalização</button>
        <div class="row" style="margin-top:8px">${campo('setup_extra', 'Arte / outros custos fixos do pedido', s.setup_extra, 'R$')}</div>
        <details class="note" style="margin-top:10px"><summary style="cursor:pointer">Valores usados por aplicação (exemplo)</summary>${Object.entries(PERSONALIZACAO).filter(([k]) => k !== 'Sem estampa').map(([k, [u, f]]) => `<div class="ln"><i>•</i><span>${k}: ${rs(u)} por aplicação${f ? ` + ${rs(f)} de tela/matriz por pedido` : ''}</span></div>`).join('')}</details>
      </div>
      <div class="card"><h3>5. Mão de obra <span style="font-weight:500;font-size:13px">(por peça)</span></h3>
        <div class="row">${campo('corte', 'Corte', s.corte, 'R$')}${campo('costura', 'Costura / facção', s.costura, 'R$')}${campo('acabamento', 'Acabamento e revisão', s.acabamento, 'R$')}</div>
        <details class="note"><summary style="cursor:pointer">Calcular costura por minuto</summary>
          <div class="row"><div><label>Minutos por peça</label><input id="kmin" inputmode="decimal" placeholder="ex.: 12"></div><div><label>Custo do minuto (R$)</label><input id="kcmin" inputmode="decimal" placeholder="ex.: 0,30"></div></div>
          <p class="lead" style="font-size:12px;margin:6px 0">Custo do minuto = (salários + encargos da costura no mês) ÷ (minutos trabalhados no mês × eficiência).</p>
          <button class="alt sm" id="kusamin">Usar na costura</button></details>
      </div>
      <div class="card"><h3>6. Embalagem</h3>
        <div class="row">${campo('emb_saco', 'Saco individual', s.emb_saco, 'R$/peça')}${campo('emb_tag', 'Tag / etiqueta de tamanho', s.emb_tag, 'R$/peça')}</div>
        <div class="row">${campo('caixa_preco', 'Caixa', s.caixa_preco, 'R$')}${campo('caixa_pecas', 'Peças por caixa', s.caixa_pecas, '')}</div>
      </div>
      <div class="card"><h3>7. Transporte</h3>
        ${campo('frete_tecido_kg', 'Frete do tecido até a fábrica', s.frete_tecido_kg, 'R$/kg')}
        <label>Entrega ao cliente</label><select data-k="entrega_tipo"><option value="carro" ${s.entrega_tipo === 'carro' ? 'selected' : ''}>Veículo próprio (por km)</option><option value="transportadora" ${s.entrega_tipo === 'transportadora' ? 'selected' : ''}>Transportadora (por caixa)</option><option value="retirada" ${s.entrega_tipo === 'retirada' ? 'selected' : ''}>Cliente retira</option></select>
        <div class="row">${s.entrega_tipo === 'carro' ? campo('km', 'Distância (só ida)', s.km, 'km') + campo('km_preco', 'Custo por km', s.km_preco, 'R$', 'combustível + desgaste') : s.entrega_tipo === 'transportadora' ? campo('frete_caixa', 'Frete por caixa', s.frete_caixa, 'R$') : ''}${campo('frete_fixo', 'Outros custos de entrega', s.frete_fixo, 'R$ no pedido', 'pedágio, ajudante, diária')}</div>
      </div>
      <div class="card"><h3>8. Sobre o preço de venda</h3>
        <div class="row">${campo('fixos_pct', 'Custos fixos', s.fixos_pct, '%', 'aluguel, energia, adm.')}${campo('imp_pct', 'Impostos', s.imp_pct, '%', 'alíquota efetiva do Simples')}</div>
        <div class="row">${campo('com_pct', 'Comissão', s.com_pct, '%')}${campo('taxa_pct', 'Taxas (cartão, boleto)', s.taxa_pct, '%')}</div>
        <details class="note" style="margin-top:8px"><summary style="cursor:pointer">Margem de lucro por faixa de quantidade</summary>
          <p class="lead" style="font-size:12px;margin:6px 0">Padrão do mercado: pedido pequeno paga margem maior; volume grande, menor. Ajuste se quiser.</p>
          ${FAIXAS.map((f, i) => `<div class="row" style="align-items:center;margin-bottom:4px"><span style="font-size:14px">${e(nomeFaixa(f))}</span><input data-fx="${i}" inputmode="decimal" value="${e(String(s.margens[i]).replace('.', ','))}" style="flex:.35;text-align:right"><span style="flex:none">%</span></div>`).join('')}
          <button class="back sm" id="kmargpad">Voltar às margens padrão</button></details>
      </div>
      <div class="card"><h3>9. Tabela de preço sugerido por quantidade</h3><div id="ktab"></div>
        <button class="alt sm" id="kcopiartab" style="width:100%;margin-top:10px">📋 Copiar tabela para WhatsApp</button></div>
      <div class="card" id="kdet"></div>
      <div class="card" id="ksalvarpeca" style="border-color:var(--gold)">${salvarHTML()}</div><div class="msg" id="kpmsg"></div>
      <div class="acts"><button class="alt" id="kreset">Recomeçar do modelo</button>${ctx.admin ? '<button class="alt" id="ksalvar">Salvar como modelo</button>' : ''}</div>
      <div class="note">Os valores iniciais são <b>exemplos</b> para você começar. Troque pelos preços reais dos seus fornecedores e da sua facção${ctx.admin ? ' e toque em "Salvar como modelo" para a equipe toda usar' : ''}.</div>`;
      resultado();
    };
    const resultado = () => {
      const r = calcularNaQtd(s, s.qtd), mq = num(s.margens[faixaDe(r.q)]);
      raiz.querySelector('#kres').innerHTML = `<div class="stat"><div><b>${rs(r.custo)}</b><span>custo por peça</span></div><div><b>${isFinite(r.venda) ? rs(r.venda) : '—'}</b><span>preço sugerido (${mq}% de margem)</span></div></div>
        <p class="lead" style="margin:8px 0 0;font-size:13px">Mínimo sem lucro: <b>${isFinite(r.minimo) ? rs(r.minimo) : '—'}</b> · pedido de ${r.q} peças: custo ${rs(r.custo * r.q)}${isFinite(r.venda) ? `, venda ${rs(r.venda * r.q)}, lucro ${rs(r.lucro)}` : ''}</p>`;
      const max = Math.max(...r.linhas.map(l => l[1]), 0.01);
      raiz.querySelector('#kdet').innerHTML = `<h3>Para onde vai o dinheiro (por peça)</h3>
        ${r.linhas.map(([n, v, obs]) => `<div style="margin:8px 0"><div class="row" style="font-size:14px"><span>${n}${obs ? ` <small style="color:var(--mute)">· ${e(obs)}</small>` : ''}</span><b style="flex:none">${rs(v)}</b></div><div style="height:6px;border-radius:9px;background:#1d2a6b;margin-top:4px"><div style="height:100%;width:${(v / max * 100).toFixed(1)}%;background:var(--gold);border-radius:9px"></div></div></div>`).join('')}
        <h3 style="margin-top:16px">Lista de compras do pedido</h3>
        <div class="ln"><i>🧵</i><span>Tecido: <b>${br(r.tecidoTotal)} ${s.tecido_un}</b> (já com ${num(s.perda)}% de perda)</span></div>
        ${r.ribanaTotal ? `<div class="ln"><i>🧶</i><span>Ribana: <b>${br(r.ribanaTotal)} kg</b></span></div>` : ''}
        <div class="ln"><i>📦</i><span>Caixas: <b>${r.caixas}</b> · sacos: <b>${r.q}</b></span></div>
        ${(s.aviamentos || []).filter(a => a[0]).map(([n, v]) => `<div class="ln"><i>🔘</i><span>${e(n)}: ${r.q} un. · ${rs(num(v) * r.q)}</span></div>`).join('')}`;
      const tb = raiz.querySelector('#ktab'); if (tb) tb.innerHTML = tabelaHTML(s);
      salvarRascunho();
    };
    desenhar();
    carregarPecas();
    raiz.oninput = ev => {
      const t = ev.target;
      if (t.dataset.k) { s[t.dataset.k] = t.tagName === 'SELECT' ? t.value : t.value; if (t.tagName === 'SELECT') return desenhar(); }
      else if (t.dataset.fx != null) s.margens[+t.dataset.fx] = num(t.value);
      else if (t.dataset.av != null) s.aviamentos[+t.dataset.av][+t.dataset.c] = t.dataset.c === '1' ? num(t.value) : t.value;
      else if (t.dataset.apl != null) { s.apl[+t.dataset.apl][+t.dataset.c] = t.dataset.c === '1' ? num(t.value) : t.value; if (t.tagName === 'SELECT') return desenhar(); }
      else if (t.id === 'k_modelo') { const m = modelos[t.value]; s = { ...s, ...JSON.parse(JSON.stringify(m)), modelo: t.value }; return desenhar(); }
      else return;
      resultado();
    };
    raiz.onchange = ev => { if (ev.target.tagName === 'SELECT') raiz.oninput(ev); };
    raiz.onclick = async ev => {
      const t = ev.target.closest('button'); if (!t) return;
      if (t.id === 'kaddav') { s.aviamentos.push(['', 0]); desenhar(); }
      if (t.dataset.rmav != null) { s.aviamentos.splice(+t.dataset.rmav, 1); desenhar(); }
      if (t.id === 'kaddapl') { s.apl.push(['DTF', 1]); desenhar(); }
      if (t.dataset.rmapl != null) { s.apl.splice(+t.dataset.rmapl, 1); desenhar(); }
      if (t.id === 'kusamin') { const v = num(raiz.querySelector('#kmin').value) * num(raiz.querySelector('#kcmin').value); if (v) { s.costura = Math.round(v * 100) / 100; desenhar(); } }
      const card = t.closest('[data-pc]');
      if (card && t.dataset.pca) {
        const p = pecas.find(x => String(x.id) === card.dataset.pc); if (!p) return;
        if (t.dataset.pca === 'abrir') { s = { ...estadoInicial(modelos), ...JSON.parse(JSON.stringify(p.dados)), qtd: s.qtd || REF, _peca: { id: p.id, nome: p.nome } }; if (!Array.isArray(s.margens) || s.margens.length !== FAIXAS.length) s.margens = margensPadrao(); desenhar(); raiz.querySelector('#kres')?.scrollIntoView({ behavior: 'smooth' }); }
        if (t.dataset.pca === 'tabela') dialogTabela(p);
        if (t.dataset.pca === 'del' && confirm(`Excluir a peça "${p.nome}"? O histórico de preço também some.`)) { try { await loja.apagar(p.id); if (s._peca && String(s._peca.id) === String(p.id)) delete s._peca; await carregarPecas(); desenhar(); } catch (er) { ctx.toast && ctx.toast(er.message); } }
        return;
      }
      if (t.id === 'knova') { s = { ...estadoInicial(modelos), qtd: REF }; desenhar(); raiz.querySelector('#kres')?.scrollIntoView({ behavior: 'smooth' }); }
      if (t.id === 'katualizar') return gravarPeca(false);
      if (t.id === 'kcomonova') return gravarPeca(true);
      if (t.id === 'kmargpad') { s.margens = margensPadrao(); desenhar(); }
      if (t.id === 'kcopiartab') { const nome = atual()?.nome || s.modelo; try { await navigator.clipboard.writeText(tabelaTexto(nome, s)); ctx.toast && ctx.toast('Tabela copiada'); } catch (_) { prompt('Copie a tabela:', tabelaTexto(nome, s)); } }
      if (t.id === 'kreset') { const pc = s._peca; s = { ...estadoInicial(modelos), ...JSON.parse(JSON.stringify(modelos[s.modelo] || {})), modelo: s.modelo }; if (pc) s._peca = pc; desenhar(); }
      if (t.id === 'ksalvar') {
        const nome = (window.prompt ? prompt('Nome do modelo:', s.modelo) : s.modelo); if (!nome) return;
        const campos = ['tecido_un', 'tecido_preco', 'consumo', 'perda', 'ribana_preco', 'ribana_consumo', 'corte', 'costura', 'acabamento', 'aviamentos', 'peso_peca'];
        const proprios = JSON.parse(ctx.config.custos_modelos || '{}');
        proprios[nome.trim()] = Object.fromEntries(campos.map(c => [c, c === 'aviamentos' || c === 'tecido_un' ? s[c] : num(s[c])]));
        const ok = await ctx.salvarConfig('custos_modelos', JSON.stringify(proprios));
        if (ok) { modelos[nome.trim()] = proprios[nome.trim()]; s.modelo = nome.trim(); desenhar(); }
      }
    };
  }
  return { tela, calcular, tabelaPrecos, FAIXAS, MODELOS_PADRAO };
})();
