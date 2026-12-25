/* Horizontal Company · Custos operacionais: calculadora têxtil (aba "Custos")
   Calcula o custo de um pedido de confecção etapa por etapa: tecido (com perda de corte), ribana,
   aviamentos, personalização, corte, costura, acabamento, embalagem, frete do tecido e da entrega,
   custos fixos, impostos e margem. Os modelos (presets) ficam em hz_config.custos_modelos (admin edita).
   Peças salvas (ficha de custo de cada produto, com histórico de preço) ficam em hz_pecas.
   Cada peça tem tabela de preço sugerido por faixa de quantidade (1–9, 10–29, …, 1.000+). */
'use strict';
window.CUSTOS = (() => {
  // Custos reais da T-Shirt Horizontal (Luiz, 10/12/2026). Malhas por kg; "rendimento" = peças por kg.
  // Dry fit e cacharel: 4 peças/kg na sublimação total, 5 no corte (encaixe). PV, algodão, piquê e PP: 4 peças/kg.
  // Mão de obra: corte R$ 1, costura R$ 3,50, limpeza R$ 0,50. Embalagem R$ 0,20. Polo: gola R$ 3,50 + punhos R$ 3.
  const BASE_HZ = { tecido_un: 'kg', perda: 0, ribana_preco: 0, ribana_consumo: 0, corte: 1, costura: 3.5, acabamento: 0.5, aviamentos: [], peso_peca: 0.2 };
  const MODELOS_PADRAO = {
    'Dry fit sublimado (sublimação total)': { ...BASE_HZ, tecido_preco: 57, rendimento: 4, consumo: 0.25, apl: [['Sublimação total', 1]] },
    'Dry fit econômico sublimado': { ...BASE_HZ, tecido_preco: 53, rendimento: 4, consumo: 0.25, apl: [['Sublimação total', 1]] },
    'Dry fit + DTF': { ...BASE_HZ, tecido_preco: 57, rendimento: 5, consumo: 0.2, apl: [['DTF', 1]] },
    'Poliéster (PP) sublimado': { ...BASE_HZ, tecido_preco: 48, rendimento: 4, consumo: 0.25, apl: [['Sublimação total', 1]] },
    'Cacharel + DTF': { ...BASE_HZ, tecido_preco: 26, rendimento: 5, consumo: 0.2, apl: [['DTF', 1]] },
    'Cacharel premium + DTF': { ...BASE_HZ, tecido_preco: 35, rendimento: 5, consumo: 0.2, apl: [['DTF', 1]] },
    'PV + DTF': { ...BASE_HZ, tecido_preco: 55, rendimento: 4, consumo: 0.25, apl: [['DTF', 1]] },
    'Algodão + DTF': { ...BASE_HZ, tecido_preco: 60, rendimento: 4, consumo: 0.25, apl: [['DTF', 1]] },
    'Polo piquê + DTF': { ...BASE_HZ, tecido_preco: 75, rendimento: 4, consumo: 0.25, aviamentos: [['Gola polo', 3.5], ['Punhos', 3]], apl: [['DTF', 1]] },
  };
  // Serviços terceirizados com preço por volume (editáveis na seção 4)
  // Regime da empresa. MEI (indústria): sem imposto sobre a venda, só o DAS fixo do mês (R$ 82,05 em 2026),
  // dividido pelas peças produzidas no mês. Com impostos (ME/Simples): % sobre o preço de venda.
  const REGIME = { regime: 'mei', das_mei: 82.05, pecas_mes: 300 };
  const ehMei = s => (s.regime || REGIME.regime) === 'mei';
  const pctDe = s => (num(s.fixos_pct) + (ehMei(s) ? 0 : num(s.imp_pct)) + num(s.com_pct) + num(s.taxa_pct)) / 100;
  const SERVICOS = { dtf_m_peq: 45, dtf_m_gde: 30, dtf_pecas_m: 5, dtf_gde_de: 100, subl_peq: 13, subl_gde: 8, subl_gde_de: 500, subl_fardo: 100, subl_fardo_pecas: 125, uber: 40 };
  const PERSONALIZACAO = { 'Sem estampa': [0, 0], 'DTF': [0, 0], 'Silk (por cor)': [1.2, 90], 'Sublimação total': [0, 0], 'Sublimação localizada': [2.5, 0], 'Bordado': [4.5, 60] };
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
    return { modelo: nome, qtd: 100, apl: [['DTF', 1]], rendimento: 0, ...SERVICOS, ...JSON.parse(JSON.stringify(m)), setup_extra: 0,
      emb_saco: 0.2, emb_tag: 0, caixa_preco: 0, caixa_pecas: 50,
      frete_tecido_kg: 0, entrega_tipo: 'retirada', km: 30, km_preco: 1.6, frete_caixa: 25, frete_fixo: 0,
      fixos_pct: 0, imp_pct: 8, com_pct: 0, taxa_pct: 0, marg_pct: 22, margens: margensPadrao(), ...REGIME };
  }
  const sv = (s, k) => (s[k] === undefined || s[k] === '' ? SERVICOS[k] : num(s[k]));
  function custoApl(tipo, n, q, s) {
    n = Math.max(0, num(n));
    if (tipo === 'DTF') {
      const gde = q >= sv(s, 'dtf_gde_de'), metro = gde ? sv(s, 'dtf_m_gde') : sv(s, 'dtf_m_peq');
      return { unit: metro / Math.max(1, sv(s, 'dtf_pecas_m')) * n, setup: n ? sv(s, 'uber') : 0, nota: `DTF a ${rs(metro)}/m ÷ ${sv(s, 'dtf_pecas_m')} peças + Uber` };
    }
    if (tipo === 'Sublimação total') {
      if (q >= sv(s, 'subl_gde_de')) { const fardos = Math.ceil(q / Math.max(1, sv(s, 'subl_fardo_pecas'))); return { unit: sv(s, 'subl_gde') * n, setup: n ? fardos * sv(s, 'subl_fardo') : 0, nota: `sublimação de fora a ${rs(sv(s, 'subl_gde'))} + ${fardos} fardo(s)` }; }
      return { unit: sv(s, 'subl_peq') * n, setup: n ? sv(s, 'uber') : 0, nota: `sublimação daqui a ${rs(sv(s, 'subl_peq'))} + Uber` };
    }
    const [u, f] = PERSONALIZACAO[tipo] || [0, 0];
    return { unit: u * n, setup: f * (tipo.startsWith('Silk') ? Math.max(1, n) : (n ? 1 : 0)), nota: '' };
  }
  function calcular(s) {
    const q = Math.max(1, Math.round(num(s.qtd)));
    const rend = num(s.rendimento);   // peças por kg (ou por metro): se preenchido, já inclui a perda
    const consumoBruto = rend > 0 ? 1 / rend : num(s.consumo) * (1 + num(s.perda) / 100);  // kg ou m por peça
    const tecidoTotal = consumoBruto * q;
    const ribanaTotal = num(s.ribana_consumo) * (1 + num(s.perda) / 100) * q;
    const pesoTecidoKg = (s.tecido_un === 'kg' ? tecidoTotal : tecidoTotal * 0.18) + ribanaTotal;  // tecido plano ≈ 180 g/m
    const caixas = Math.ceil(q / Math.max(1, num(s.caixa_pecas)));
    const apls = (s.apl || []).map(([tipo, n]) => custoApl(tipo, n, q, s));
    const pers = apls.reduce((a, x) => a + x.unit, 0);
    const setup = apls.reduce((a, x) => a + x.setup, 0) + num(s.setup_extra);
    const entrega = (s.entrega_tipo === 'carro' ? num(s.km) * 2 * num(s.km_preco) : s.entrega_tipo === 'transportadora' ? caixas * num(s.frete_caixa) : 0) + num(s.frete_fixo);
    const linhas = [
      ['Tecido', num(s.tecido_preco) * consumoBruto, rend > 0 ? `rende ${br(rend)} peças por ${s.tecido_un}` : `${br(consumoBruto)} ${s.tecido_un}/peça com ${num(s.perda)}% de perda`],
      ['Ribana / gola', num(s.ribana_preco) * num(s.ribana_consumo) * (1 + num(s.perda) / 100), ''],
      ['Aviamentos e complementos', (s.aviamentos || []).reduce((a, [, v]) => a + num(v), 0), (s.aviamentos || []).map(x => x[0]).filter(Boolean).join(', ')],
      ['Personalização', pers + setup / q, [apls.map(x => x.nota).filter(Boolean).join('; '), setup ? `custos do pedido ${rs(setup)} ÷ ${q} peças` : ''].filter(Boolean).join(' · ')],
      ['Corte', num(s.corte), ''],
      ['Costura', num(s.costura), ''],
      ['Acabamento e revisão', num(s.acabamento), ''],
      ['Embalagem', num(s.emb_saco) + num(s.emb_tag) + caixas * num(s.caixa_preco) / q, `${caixas} caixa(s) de ${num(s.caixa_pecas)} peças`],
      ['Frete do tecido', num(s.frete_tecido_kg) * pesoTecidoKg / q, `${br(pesoTecidoKg)} kg de tecido`],
      ['Entrega ao cliente', entrega / q, s.entrega_tipo === 'carro' ? `${num(s.km)} km ida e volta` : s.entrega_tipo === 'transportadora' ? `${caixas} caixa(s)` : 'retirada'],
      ['DAS do MEI', ehMei(s) ? num(s.das_mei ?? REGIME.das_mei) / Math.max(1, num(s.pecas_mes ?? REGIME.pecas_mes)) : 0, ehMei(s) ? `${rs(num(s.das_mei ?? REGIME.das_mei))} por mês ÷ ${num(s.pecas_mes ?? REGIME.pecas_mes)} peças/mês` : ''],
    ];
    const custo = linhas.reduce((a, l) => a + l[1], 0);
    const pctPreco = pctDe(s);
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
  // ---------- Opções de tabela de preço (o admin escolhe qual vai para os vendedores) ----------
  const OPCOES = [['mercado', 'Mercado', 'AL/PE'], ['piso', 'Piso', 'R$5 líq.'], ['margem', 'Margem', 'por faixa'], ['dez', 'R$10', 'líquido'], ['premium', 'Premium', '+15%']];
  const faixaCurta = f => f.ate ? (f.ate < 10 ? '1–9' : `${f.de.toLocaleString('pt-BR')}–${f.ate.toLocaleString('pt-BR')}`) : `${f.de.toLocaleString('pt-BR')}+`;
  // Referência de mercado AL/PE por faixa (estimativa, pesquisa de 10/12/2026: Maceió, Recife, Santa Cruz do Capibaribe
  // e tabelas de volume de DTF/sublimação). Pode ser trocada por peça (campo "mercado").
  function mercadoRef(d) {
    if (Array.isArray(d.mercado) && d.mercado.length === FAIXAS.length && d.mercado.some(v => num(v) > 0)) return d.mercado.map(v => num(v) || null);
    const apl = d.apl || [], nDtf = apl.filter(([t]) => t === 'DTF').reduce((a, [, n]) => a + num(n), 0);
    const subl = apl.some(([t]) => t === 'Sublimação total'), polo = (d.aviamentos || []).some(([n]) => /gola polo/i.test(n || ''));
    const extra = Math.max(0, nDtf - 1) * 8;  // cada estampa a mais ≈ R$ 8 no mercado
    let base;
    if (polo) base = nDtf ? [69, 60, 55, 52, 48, 46, 44, 42] : [46.5, 41.5, 40, 39, 38, 37, 36, 35];
    else if (subl) base = [35, 32, 30, 28, 26.5, 24, 21, 17.5];
    else base = nDtf ? [47, 44, 40, 37, 34, 31, 26, 21.5] : [32, 28, 26, 24, 22, 20, 18, 16];
    return base.map(v => v + extra);
  }
  function opcoesPreco(d) {
    const pct = pctDe(d), merc = mercadoRef(d);
    return tabelaPrecos(d).map((l, i) => ({ ...l, curta: faixaCurta(FAIXAS[i]), pct,
      piso: (l.custo + 5) / (1 - pct), margem: l.venda, dez: (l.custo + 10) / (1 - pct), premium: l.venda * 1.15, mercado: merc[i] }));
  }
  const lucroDe = (preco, l) => preco * (1 - l.pct) - l.custo;
  const escolhida = d => OPCOES.some(([k]) => k === d.tabela_venda) ? d.tabela_venda : 'margem';
  const precoEscolhido = (d, l) => { const v = l[escolhida(d)]; return isFinite(v) && v > 0 ? v : l.margem; };
  const corLucro = x => x >= 10 ? '#3ecf7a' : x >= 5 ? 'var(--gold)' : '#ffb4a9';
  // tabela comparativa com um botão em cima de cada coluna (escolher = mostra os botões)
  function tabelaOpcoesHTML(d, escolher) {
    const t = opcoesPreco(d), esc = escolhida(d);
    return `<div style="overflow-x:auto"><table class="tbp" style="width:100%;font-size:11.5px;border-collapse:collapse;table-layout:fixed">
      <colgroup><col style="width:19%">${OPCOES.map(() => '<col>').join('')}</colgroup><thead><tr><th style="text-align:left;vertical-align:bottom">Qtd.</th>${OPCOES.map(([k, n, sub]) => `<th style="text-align:right;padding:0 2px 6px;vertical-align:bottom">
        ${escolher ? `<button type="button" class="sm ${k === esc ? '' : 'alt'}" data-tv="${k}" style="min-height:30px;padding:4px 2px;font-size:11px;width:100%;white-space:nowrap">${n}</button>` : `<b style="${k === esc ? 'color:var(--gold)' : ''}">${k === esc ? '✓ ' : ''}${n}</b>`}
        <div style="font-size:10px;color:var(--mute);font-weight:500;margin-top:2px">${sub}</div></th>`).join('')}</tr></thead>
      <tbody>${t.map(l => `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 0">${l.curta}<br><small style="color:var(--mute);font-size:10px">custo ${br(l.custo)}</small></td>${OPCOES.map(([k]) => { const v = l[k]; if (!(isFinite(v) && v > 0)) return '<td style="text-align:right">—</td>'; const lc = lucroDe(v, l);
        return `<td style="text-align:right;padding:6px 1px;${k === esc ? 'background:rgba(212,175,55,.10)' : ''}"><b>${br(v)}</b><br><small style="color:${corLucro(lc)};font-size:10.5px">${lc >= 0 ? '+' : ''}${br(lc)}</small></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="lead" style="font-size:12px;margin:8px 0 0">Em cada célula: <b>preço por peça</b> e, embaixo, o <b>lucro líquido por peça</b> (verde ≥ R$ 10 · amarelo R$ 5 a 10 · vermelho &lt; R$ 5), ${ehMei(d) ? `regime MEI: sem imposto na venda, DAS já incluído no custo${t[0].pct > 0 ? `, menos ${Math.round(t[0].pct * 100)}% de custos fixos/taxas` : ''}` : `já descontados impostos e custos fixos (${Math.round(t[0].pct * 100)}%)`}. Preço no menor número da faixa, na fábrica, frete à parte. O Mercado é referência estimada de AL/PE.${escolher ? ' <b>Toque no nome de uma coluna</b> para ela virar o preço sugerido dos vendedores.' : ''}</p>`;
  }
  function tabelaHTML(d) {
    const t = tabelaPrecos(d);
    return `<table class="tbp" style="width:100%;font-size:14px;border-collapse:collapse"><thead><tr><th style="text-align:left">Quantidade</th><th style="text-align:right">Custo</th><th style="text-align:right">Preço</th><th style="text-align:right">Lucro</th></tr></thead>
      <tbody>${t.map(l => { const lucro = isFinite(l.venda) ? l.venda * l.marg / 100 : NaN; return `<tr style="border-top:1px solid var(--line)"><td style="padding:7px 0">${e(l.faixa)} <small style="color:var(--mute)">· ${l.marg}%</small></td><td style="text-align:right;color:var(--mute)">${rs(l.custo)}</td><td style="text-align:right"><b>${isFinite(l.venda) ? rs(l.venda) : '—'}</b></td><td style="text-align:right;color:${lucro >= 10 ? '#3ecf7a' : lucro >= 5 ? 'var(--gold)' : '#ffb4a9'}">${isFinite(lucro) ? rs(lucro) : '—'}</td></tr>`; }).join('')}</tbody></table>
      <p class="lead" style="font-size:12px;margin:8px 0 0">Preço calculado no menor número de cada faixa (o pior caso). Dentro da faixa, quanto maior o pedido, maior o lucro. O % é a margem da faixa. Lucro = líquido por peça, depois de impostos e custos fixos (verde: R$ 10 ou mais; amarelo: R$ 5 a R$ 10; vermelho: menos de R$ 5). Preços na fábrica: <b>frete de entrega à parte</b>, conforme o pedido. Silk e bordado têm tela/matriz por pedido, por isso ficam caros em poucas peças.</p>`;
  }
  // o que o vendedor pode ver (sem custos): faixa, menor quantidade e preço sugerido
  const tabelaPublica = d => opcoesPreco(d).map(l => { const v = precoEscolhido(d, l); return { faixa: l.faixa, de: l.de, venda: isFinite(v) ? Math.round(v * 100) / 100 : null }; });
  function tabelaTexto(nome, d) {
    return `*${nome}* · T-Shirt Horizontal\nPreço por peça conforme a quantidade:\n` + tabelaPublica(d).map(l => `• ${l.faixa} peças: ${l.venda ? rs(l.venda) : 'sob consulta'}`).join('\n') + '\n_Frete de entrega à parte._';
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
    'emb_saco', 'emb_tag', 'caixa_preco', 'caixa_pecas', 'frete_tecido_kg', 'entrega_tipo', 'km', 'km_preco', 'frete_caixa', 'frete_fixo', 'fixos_pct', 'imp_pct', 'com_pct', 'taxa_pct', 'margens', 'rendimento', 'tabela_venda', 'mercado', ...Object.keys(SERVICOS), ...Object.keys(REGIME)];
  const ficha = s => JSON.parse(JSON.stringify(Object.fromEntries(CAMPOS_FICHA.map(c => [c, s[c]]))));
  // WhatsApp sem número: o próprio WhatsApp pergunta para qual contato enviar
  const enviarZap = texto => window.abrirWhats ? window.abrirWhats(null, texto) : (window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank') || (location.href = 'https://wa.me/?text=' + encodeURIComponent(texto)));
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
        ${pecas.length ? pecas.map(p => { const op = opcoesPreco(p.dados), o100 = op.find(l => l.de === 100), o1000 = op.find(l => l.de === 1000), v100 = precoEscolhido(p.dados, o100), v1000 = precoEscolhido(p.dados, o1000), nomeOp = (OPCOES.find(([k]) => k === escolhida(p.dados)) || [])[1]; return `<div class="card" style="padding:10px;margin:8px 0;${s._peca && String(s._peca.id) === String(p.id) ? 'border-color:var(--gold)' : ''}" data-pc="${e(p.id)}">
          <b>${e(p.nome)}</b><div class="rz" style="font-size:13px">Custo ${rs(o100.custo)} · venda ${rs(v100)} <small>(${REF} pç)</small> · lucro <b style="color:${corLucro(lucroDe(v100, o100))}">${rs(lucroDe(v100, o100))}</b>/peça${isFinite(v1000) ? ` · ${rs(v1000)} <small>(1.000 pç)</small>` : ''}</div>
          <div class="rz" style="font-size:12px">Vendedores veem: <b style="color:var(--gold)">${e(nomeOp)}</b></div>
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
      const dados = ficha(s), o = opcoesPreco(dados).find(l => l.de === REF), vv = precoEscolhido(dados, o);
      const reg = { em: new Date().toISOString(), custo: Math.round(o.custo * 100) / 100, venda: isFinite(vv) ? Math.round(vv * 100) / 100 : null, motivo: comoNova ? 'peça criada' : (raiz.querySelector('#kmotivo')?.value.trim() || 'atualização') };
      try {
        const id = await loja.salvar({ id: p?.id, nome, dados, custo: reg.custo, venda: reg.venda, historico: [...(p?.historico || []), reg].slice(-30) });
        s._peca = { id, nome }; salvarRascunho();
        ctx.toast && ctx.toast(p ? 'Peça atualizada' : 'Peça salva');
        await carregarPecas(); m(p ? '✅ Atualizada. O preço novo já vale na tabela.' : '✅ Peça salva.', 'ok');
      } catch (er) { m(er.message, 'err'); }
    };
    const dialogTabela = p => {
      const d = document.getElementById('dlg'); if (!d) return; d.oninput = null;
      d.innerHTML = `<h2 style="margin-top:0">${e(p.nome)}</h2><p class="lead" style="font-size:13px">Compare as tabelas e toque na que vai para os vendedores · atualizada em ${dataBR(p.atualizado_em)}</p>${tabelaOpcoesHTML(p.dados, !!ctx.admin)}
        <div class="msg" id="tbmsg"></div>
        <button id="tbzap" style="width:100%;margin-top:12px">📲 Enviar tabela pelo WhatsApp</button>
        <div class="row" style="margin-top:8px"><button class="alt" id="tbcp">📋 Copiar texto</button><button class="back" id="tbfc" style="flex:none">Fechar</button></div>`;
      d.querySelector('#tbzap').onclick = () => enviarZap(tabelaTexto(p.nome, p.dados));
      d.querySelectorAll('[data-tv]').forEach(b => b.onclick = async () => {
        const dados = { ...p.dados, tabela_venda: b.dataset.tv }, o = opcoesPreco(dados).find(l => l.de === REF), vv = Math.round(precoEscolhido(dados, o) * 100) / 100;
        try {
          await loja.salvar({ id: p.id, nome: p.nome, dados, custo: Math.round(o.custo * 100) / 100, venda: vv, historico: [...(p.historico || []), { em: new Date().toISOString(), custo: Math.round(o.custo * 100) / 100, venda: vv, motivo: 'tabela dos vendedores: ' + OPCOES.find(([k]) => k === b.dataset.tv)[1] }].slice(-30) });
          ctx.toast && ctx.toast('Tabela dos vendedores: ' + OPCOES.find(([k]) => k === b.dataset.tv)[1]);
          await carregarPecas(); const np = pecas.find(x => String(x.id) === String(p.id)); if (np) dialogTabela(np);
        } catch (er) { d.querySelector('#tbmsg').textContent = er.message; d.querySelector('#tbmsg').className = 'msg err'; }
      });
      d.querySelector('#tbcp').onclick = async () => { const b = d.querySelector('#tbcp'); try { await navigator.clipboard.writeText(tabelaTexto(p.nome, p.dados)); b.textContent = '✅ Copiado'; setTimeout(() => { b.textContent = '📋 Copiar texto'; }, 1800); } catch (_) { prompt('Copie a tabela:', tabelaTexto(p.nome, p.dados)); } };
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
        <div class="row">${campo('rendimento', 'Rende', s.rendimento || '', 'peças por ' + s.tecido_un, 'se preencher, vale no lugar do consumo e da perda')}</div>
        ${num(s.rendimento) > 0 ? '' : `<div class="row">${campo('consumo', 'Consumo por peça', s.consumo, s.tecido_un, s.tecido_un === 'kg' ? 'peso do tecido na peça pronta, tamanho médio' : 'metros por peça no encaixe')}${campo('perda', 'Perda no corte', s.perda, '%', 'sobra do enfesto e encaixe')}</div>`}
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
        <details class="note" style="margin-top:10px"><summary style="cursor:pointer">Preços do DTF e da sublimação (terceirizados)</summary>
          <p class="lead" style="font-size:12px;margin:6px 0">DTF</p>
          <div class="row">${campo('dtf_m_peq', 'Metro (pouca quantidade)', sv(s, 'dtf_m_peq'), 'R$')}${campo('dtf_m_gde', 'Metro (quantidade grande)', sv(s, 'dtf_m_gde'), 'R$')}</div>
          <div class="row">${campo('dtf_pecas_m', 'Peças por metro', sv(s, 'dtf_pecas_m'), '30 cm de largura')}${campo('dtf_gde_de', 'Quantidade grande a partir de', sv(s, 'dtf_gde_de'), 'peças')}</div>
          <p class="lead" style="font-size:12px;margin:6px 0">Sublimação total</p>
          <div class="row">${campo('subl_peq', 'Por peça (aqui)', sv(s, 'subl_peq'), 'R$')}${campo('subl_gde', 'Por peça (de fora)', sv(s, 'subl_gde'), 'R$')}${campo('subl_gde_de', 'De fora a partir de', sv(s, 'subl_gde_de'), 'peças')}</div>
          <div class="row">${campo('subl_fardo', 'Frete por fardo', sv(s, 'subl_fardo'), 'R$')}${campo('subl_fardo_pecas', 'Peças por fardo', sv(s, 'subl_fardo_pecas'), '')}</div>
          <div class="row">${campo('uber', 'Uber para levar/buscar aqui', sv(s, 'uber'), 'R$ por pedido')}</div>
          <p class="lead" style="font-size:12px;margin:6px 0">Outros (exemplo): ${Object.entries(PERSONALIZACAO).filter(([k, [u]]) => u).map(([k, [u, f]]) => `${k} ${rs(u)}${f ? ` + ${rs(f)} por pedido` : ''}`).join(' · ')}</p></details>
      </div>
      <div class="card"><h3>5. Mão de obra <span style="font-weight:500;font-size:13px">(por peça)</span></h3>
        <div class="row">${campo('corte', 'Corte', s.corte, 'R$')}${campo('costura', 'Costura / facção', s.costura, 'R$')}${campo('acabamento', 'Limpeza / acabamento', s.acabamento, 'R$')}</div>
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
        <label>Regime da empresa</label><select data-k="regime"><option value="mei" ${ehMei(s) ? 'selected' : ''}>MEI (sem imposto na venda, só o DAS)</option><option value="simples" ${ehMei(s) ? '' : 'selected'}>ME / Simples (imposto sobre a venda)</option></select>
        ${ehMei(s) ? `<div class="row">${campo('das_mei', 'DAS do MEI', s.das_mei ?? REGIME.das_mei, 'R$ por mês', 'indústria 2026: R$ 82,05')}${campo('pecas_mes', 'Peças produzidas', s.pecas_mes ?? REGIME.pecas_mes, 'por mês', 'o DAS é dividido por elas')}</div>
          <div class="note" style="font-size:12px">⚠️ Limite do MEI: R$ 81 mil de faturamento em 2026 e R$ 110 mil em 2027 (LC 238/2026). Pedidos grandes chegam rápido nesse teto.</div>` : ''}
        <div class="row">${campo('fixos_pct', 'Custos fixos', s.fixos_pct, '%', 'aluguel, energia, adm. (0 se não houver)')}${ehMei(s) ? '' : campo('imp_pct', 'Impostos', s.imp_pct, '%', 'alíquota efetiva do Simples')}</div>
        <div class="row">${campo('com_pct', 'Comissão', s.com_pct, '%')}${campo('taxa_pct', 'Taxas (cartão, boleto)', s.taxa_pct, '%')}</div>
        <details class="note" style="margin-top:8px"><summary style="cursor:pointer">Margem de lucro por faixa de quantidade</summary>
          <p class="lead" style="font-size:12px;margin:6px 0">Padrão do mercado: pedido pequeno paga margem maior; volume grande, menor. Ajuste se quiser.</p>
          ${FAIXAS.map((f, i) => `<div class="row" style="align-items:center;margin-bottom:4px"><span style="font-size:14px">${e(nomeFaixa(f))}</span><input data-fx="${i}" inputmode="decimal" value="${e(String(s.margens[i]).replace('.', ','))}" style="flex:.35;text-align:right"><span style="flex:none">%</span></div>`).join('')}
          <button class="back sm" id="kmargpad">Voltar às margens padrão</button></details>
      </div>
      <div class="card"><h3>9. Tabelas de preço por quantidade</h3><p class="lead" style="font-size:12px;margin:0 0 8px">Toque no nome da coluna para escolher a tabela dos vendedores. Depois salve/atualize a peça.</p><div id="ktab"></div>
        <button class="alt sm" id="kcopiartab" style="width:100%;margin-top:10px">📲 Enviar tabela pelo WhatsApp</button></div>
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
      const tb = raiz.querySelector('#ktab'); if (tb) tb.innerHTML = tabelaOpcoesHTML(s, true);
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
      const tv = t.closest('#ktab [data-tv]'); if (tv) { s.tabela_venda = tv.dataset.tv; salvarRascunho(); raiz.querySelector('#ktab').innerHTML = tabelaOpcoesHTML(s, true); return; }
      if (t.id === 'kmargpad') { s.margens = margensPadrao(); desenhar(); }
      if (t.id === 'kcopiartab') { enviarZap(tabelaTexto(atual()?.nome || s.modelo, s)); }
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
  return { tela, calcular, tabelaPrecos, opcoesPreco, tabelaPublica, mercadoRef, FAIXAS, MODELOS_PADRAO };
})();
