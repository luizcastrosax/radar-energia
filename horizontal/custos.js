/* Radar Horizontal · Custos operacionais: calculadora têxtil (aba "Custos")
   Calcula o custo de um pedido de confecção etapa por etapa: tecido (com perda de corte), ribana,
   aviamentos, personalização, corte, costura, acabamento, embalagem, frete do tecido e da entrega,
   custos fixos, impostos e margem. Os modelos (presets) ficam em hz_config.custos_modelos (admin edita). */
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
  const num = v => { const t = String(v ?? '').trim(); if (!t) return 0; const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return isFinite(n) ? n : 0; };
  const br = v => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rs = v => 'R$ ' + br(v);
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function estadoInicial(modelos) {
    const nome = Object.keys(modelos)[0], m = modelos[nome];
    return { modelo: nome, qtd: 100, ...JSON.parse(JSON.stringify(m)), apl: [['DTF', 1]], setup_extra: 0,
      emb_saco: 0.25, emb_tag: 0.2, caixa_preco: 6, caixa_pecas: 50,
      frete_tecido_kg: 1.5, entrega_tipo: 'carro', km: 30, km_preco: 1.6, frete_caixa: 25, frete_fixo: 0,
      fixos_pct: 10, imp_pct: 8, com_pct: 0, taxa_pct: 0, marg_pct: 20 };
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

  function campo(id, rot, v, suf, dica) {
    return `<div><label for="k_${id}">${rot}${suf ? ` <span style="font-weight:500">(${suf})</span>` : ''}</label><input id="k_${id}" data-k="${id}" inputmode="decimal" value="${e(String(v).replace('.', ','))}">${dica ? `<small style="color:var(--mute);font-size:11px">${dica}</small>` : ''}</div>`;
  }
  function tela(raiz, ctx) {
    let modelos = { ...MODELOS_PADRAO };
    try { Object.assign(modelos, JSON.parse(ctx.config.custos_modelos || '{}')); } catch (_) {}
    let s; try { s = JSON.parse(localStorage.getItem('hz_custos') || 'null'); } catch (_) {}
    if (!s || !s.apl) s = estadoInicial(modelos);
    const salvarRascunho = () => { try { localStorage.setItem('hz_custos', JSON.stringify(s)); } catch (_) {} };

    const desenhar = () => {
      raiz.innerHTML = `<h1>Custos de fabricação</h1>
      <p class="lead">Monte o custo de um pedido etapa por etapa. O resultado vira o preço mínimo e o preço sugerido para o orçamento e para a licitação.</p>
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
        <div class="row">${campo('com_pct', 'Comissão', s.com_pct, '%')}${campo('taxa_pct', 'Taxas (cartão, boleto)', s.taxa_pct, '%')}${campo('marg_pct', 'Margem', s.marg_pct, '%')}</div>
      </div>
      <div class="card" id="kdet"></div>
      <div class="acts"><button class="alt" id="kreset">Recomeçar do modelo</button>${ctx.admin ? '<button class="alt" id="ksalvar">Salvar como modelo</button>' : ''}</div>
      <div class="note">Os valores iniciais são <b>exemplos</b> para você começar. Troque pelos preços reais dos seus fornecedores e da sua facção${ctx.admin ? ' e toque em "Salvar como modelo" para a equipe toda usar' : ''}.</div>`;
      resultado();
    };
    const resultado = () => {
      const r = calcular(s);
      raiz.querySelector('#kres').innerHTML = `<div class="stat"><div><b>${rs(r.custo)}</b><span>custo por peça</span></div><div><b>${isFinite(r.venda) ? rs(r.venda) : '—'}</b><span>preço sugerido (${num(s.marg_pct)}% de margem)</span></div></div>
        <p class="lead" style="margin:8px 0 0;font-size:13px">Mínimo sem lucro: <b>${isFinite(r.minimo) ? rs(r.minimo) : '—'}</b> · pedido de ${r.q} peças: custo ${rs(r.custo * r.q)}${isFinite(r.venda) ? `, venda ${rs(r.venda * r.q)}, lucro ${rs(r.lucro)}` : ''}</p>`;
      const max = Math.max(...r.linhas.map(l => l[1]), 0.01);
      raiz.querySelector('#kdet').innerHTML = `<h3>Para onde vai o dinheiro (por peça)</h3>
        ${r.linhas.map(([n, v, obs]) => `<div style="margin:8px 0"><div class="row" style="font-size:14px"><span>${n}${obs ? ` <small style="color:var(--mute)">· ${e(obs)}</small>` : ''}</span><b style="flex:none">${rs(v)}</b></div><div style="height:6px;border-radius:9px;background:#1d2a6b;margin-top:4px"><div style="height:100%;width:${(v / max * 100).toFixed(1)}%;background:var(--gold);border-radius:9px"></div></div></div>`).join('')}
        <h3 style="margin-top:16px">Lista de compras do pedido</h3>
        <div class="ln"><i>🧵</i><span>Tecido: <b>${br(r.tecidoTotal)} ${s.tecido_un}</b> (já com ${num(s.perda)}% de perda)</span></div>
        ${r.ribanaTotal ? `<div class="ln"><i>🧶</i><span>Ribana: <b>${br(r.ribanaTotal)} kg</b></span></div>` : ''}
        <div class="ln"><i>📦</i><span>Caixas: <b>${r.caixas}</b> · sacos: <b>${r.q}</b></span></div>
        ${(s.aviamentos || []).filter(a => a[0]).map(([n, v]) => `<div class="ln"><i>🔘</i><span>${e(n)}: ${r.q} un. · ${rs(num(v) * r.q)}</span></div>`).join('')}`;
      salvarRascunho();
    };
    desenhar();
    raiz.oninput = ev => {
      const t = ev.target;
      if (t.dataset.k) { s[t.dataset.k] = t.tagName === 'SELECT' ? t.value : t.value; if (t.tagName === 'SELECT') return desenhar(); }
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
      if (t.id === 'kreset') { s = { ...estadoInicial(modelos), ...JSON.parse(JSON.stringify(modelos[s.modelo] || {})), modelo: s.modelo }; desenhar(); }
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
  return { tela, calcular, MODELOS_PADRAO };
})();
