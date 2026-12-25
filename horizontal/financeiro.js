/* Horizontal Company · Financeiro (só administrador)
   Faturamento, custo das vendas, lucro bruto, despesas e lucro líquido, com filtro por mês, ano ou período livre.
   Fontes: vendas fechadas do CRM (hz_fin_vendas: valor do pedido, entrada, peças, custo informado ou estimado
   pela ficha de custo das peças), lançamentos avulsos de despesa e receita (hz_fin_lancamentos).
   Lucro bruto = faturamento − custo de produção das vendas. Lucro líquido = lucro bruto − despesas. */
'use strict';
window.FINANCEIRO = (() => {
  const CAT_DESPESA = ['Aluguel', 'Energia e água', 'Internet e telefone', 'Salários e pró-labore', 'Facção / mão de obra extra', 'Marketing e anúncios', 'Impostos (DAS, taxas)', 'Frete e entregas', 'Manutenção e máquinas', 'Embalagens e material de escritório', 'Sistemas e assinaturas', 'Outros'];
  const CAT_RECEITA = ['Loja virtual (Nuvemshop)', 'Venda avulsa (fora do CRM)', 'Serviço (estampa, conserto)', 'Outros'];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  let D = null, F = { modo: 'mes' }, el = null;

  const reais = v => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const pct = (a, b) => b ? (a / b * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%' : '—';
  const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);   // dia em Maceió
  const dBR = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
  const num = s => { const n = Number(String(s ?? '').replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : NaN; };
  const ultimoDia = (a, m) => new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);   // m = 1..12
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function periodo() {
    const h = hoje(), a = +h.slice(0, 4), m = +h.slice(5, 7);
    if (F.modo === 'mes') return [h.slice(0, 8) + '01', ultimoDia(a, m), 'Este mês'];
    if (F.modo === 'mespass') { const am = m === 1 ? [a - 1, 12] : [a, m - 1]; return [`${am[0]}-${String(am[1]).padStart(2, '0')}-01`, ultimoDia(am[0], am[1]), 'Mês passado']; }
    if (F.modo === 'ano') return [`${a}-01-01`, `${a}-12-31`, `Ano de ${a}`];
    if (F.modo === 'anopass') return [`${a - 1}-01-01`, `${a - 1}-12-31`, `Ano de ${a - 1}`];
    if (F.modo === '12m') { const am = m === 12 ? [a, 1] : [a - 1, m + 1]; return [`${am[0]}-${String(am[1]).padStart(2, '0')}-01`, ultimoDia(a, m), 'Últimos 12 meses']; }
    return [F.de || h.slice(0, 8) + '01', F.ate || h, `${dBR(F.de)} a ${dBR(F.ate)}`];
  }

  async function carregar() {
    const [de, ate] = periodo();
    const [rv, rl] = await Promise.all([
      D.sb.rpc('hz_fin_vendas', { p_de: de, p_ate: ate }),
      D.sb.from('hz_fin_lancamentos').select('*').gte('data', de).lte('data', ate).order('data', { ascending: false }).order('id', { ascending: false })]);
    if (rv.error) throw new Error(rv.error.message);
    if (rl.error) throw new Error(rl.error.message);
    return { vendas: (rv.data || []).map(v => ({ ...v, custo: v.custo_informado ?? v.custo_estimado })), lanc: rl.data || [] };
  }

  function contas(x) {
    const vendas = x.vendas.reduce((a, v) => a + Number(v.valor), 0);
    const receitas = x.lanc.filter(l => l.tipo === 'receita').reduce((a, l) => a + Number(l.valor), 0);
    const despesas = x.lanc.filter(l => l.tipo === 'despesa').reduce((a, l) => a + Number(l.valor), 0);
    const custo = x.vendas.reduce((a, v) => a + Number(v.custo || 0), 0);
    const semCusto = x.vendas.filter(v => v.custo == null).length;
    const entrada = x.vendas.reduce((a, v) => a + Math.min(Number(v.entrada), Number(v.valor)), 0);
    const fat = vendas + receitas, bruto = fat - custo, liquido = bruto - despesas;
    const pecas = x.vendas.reduce((a, v) => a + Number(v.pecas || 0), 0);
    return { vendas, receitas, despesas, custo, semCusto, entrada, fat, bruto, liquido, pecas, ticket: x.vendas.length ? vendas / x.vendas.length : 0 };
  }

  function porMes(x) {
    const M = {};
    const add = (iso, k, v) => { const c = iso.slice(0, 7); (M[c] ||= { fat: 0, custo: 0, desp: 0 })[k] += Number(v || 0); };
    x.vendas.forEach(v => { add(v.data, 'fat', v.valor); add(v.data, 'custo', v.custo); });
    x.lanc.forEach(l => add(l.data, l.tipo === 'receita' ? 'fat' : 'desp', l.valor));
    const [de, ate] = periodo(), out = [];
    for (let d = new Date(de.slice(0, 7) + '-01T12:00:00Z'); d.toISOString().slice(0, 7) <= ate.slice(0, 7); d.setUTCMonth(d.getUTCMonth() + 1)) {
      const c = d.toISOString().slice(0, 7), r = M[c] || { fat: 0, custo: 0, desp: 0 };
      out.push({ c, ...r, bruto: r.fat - r.custo, liq: r.fat - r.custo - r.desp });
    }
    return out;
  }

  function kpi(t, v, sub, cor) {
    return `<div class="card" style="margin:0;padding:12px"><div style="font-size:12px;color:var(--mute);font-weight:700">${t}</div>
      <div style="font-size:21px;font-weight:800;margin-top:2px;${cor ? 'color:' + cor : ''}">${v}</div>${sub ? `<div style="font-size:12px;color:var(--mute)">${sub}</div>` : ''}</div>`;
  }

  function graficoMeses(ms) {
    if (ms.length < 2) return '';
    const max = Math.max(1, ...ms.map(m => Math.max(m.fat, Math.abs(m.liq))));
    return `<h2>📈 Mês a mês</h2><div class="card" style="overflow-x:auto"><div style="display:flex;gap:8px;align-items:flex-end;min-width:${ms.length * 46}px;height:170px">
      ${ms.map(m => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%" title="${m.c}: faturamento ${reais(m.fat)} · lucro líquido ${reais(m.liq)}">
        <div style="display:flex;gap:2px;align-items:flex-end;height:140px">
          <div style="width:12px;height:${Math.max(2, m.fat / max * 140)}px;background:var(--neon);border-radius:4px 4px 0 0"></div>
          <div style="width:12px;height:${Math.max(2, Math.abs(m.liq) / max * 140)}px;background:${m.liq >= 0 ? '#3ddc84' : 'var(--coral)'};border-radius:4px 4px 0 0"></div></div>
        <div style="font-size:11px;color:var(--mute);margin-top:4px">${MESES[+m.c.slice(5, 7) - 1]}/${m.c.slice(2, 4)}</div></div>`).join('')}
    </div><div style="font-size:12px;color:var(--mute);margin-top:6px"><span style="color:var(--neon)">■</span> faturamento · <span style="color:#3ddc84">■</span> lucro líquido (<span style="color:var(--coral)">■</span> prejuízo)</div></div>
    <div class="card" style="overflow-x:auto;padding:0"><table style="width:100%;border-collapse:collapse;font-size:13px">
      <tr style="color:var(--mute);text-align:right"><th style="text-align:left;padding:8px">Mês</th><th style="padding:8px">Faturamento</th><th style="padding:8px">Custo</th><th style="padding:8px">Lucro bruto</th><th style="padding:8px">Despesas</th><th style="padding:8px">Lucro líquido</th></tr>
      ${ms.map(m => `<tr style="border-top:1px solid var(--line);text-align:right"><td style="text-align:left;padding:8px">${MESES[+m.c.slice(5, 7) - 1]}/${m.c.slice(0, 4)}</td><td style="padding:8px">${reais(m.fat)}</td><td style="padding:8px">${reais(m.custo)}</td><td style="padding:8px">${reais(m.bruto)}</td><td style="padding:8px">${reais(m.desp)}</td><td style="padding:8px;font-weight:800;color:${m.liq >= 0 ? '#3ddc84' : 'var(--coral)'}">${reais(m.liq)}</td></tr>`).join('')}
    </table></div>`;
  }

  function porCategoria(lanc) {
    const des = lanc.filter(l => l.tipo === 'despesa'); if (!des.length) return '';
    const C = {}; des.forEach(l => C[l.categoria] = (C[l.categoria] || 0) + Number(l.valor));
    const tot = Object.values(C).reduce((a, b) => a + b, 0);
    return `<h2>🧾 Despesas por categoria</h2><div class="card">${Object.entries(C).sort((a, b) => b[1] - a[1]).map(([c, v]) => `
      <div style="margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:14px"><span>${esc(c)}</span><b>${reais(v)} <small style="color:var(--mute);font-weight:500">${pct(v, tot)}</small></b></div>
      <div style="height:6px;background:#050c3a;border-radius:4px;margin-top:3px"><div style="height:100%;width:${v / tot * 100}%;background:var(--coral);border-radius:4px"></div></div></div>`).join('')}</div>`;
  }

  async function tela(app, deps) {
    D = deps; el = app;
    el.innerHTML = '<h1>💰 Financeiro</h1><div class="spin">CARREGANDO…</div>';
    let x; try { x = await carregar(); } catch (e) { el.innerHTML = `<h1>💰 Financeiro</h1><div class="empty">${esc(e.message)}</div>`; return; }
    const [de, ate, nome] = periodo(), k = contas(x), ms = porMes(x);
    const chip = (m, t) => `<button class="chip" data-p="${m}" style="${F.modo === m ? 'background:var(--neon);color:#0a1036;border-color:var(--neon)' : ''}">${t}</button>`;
    el.innerHTML = `<h1 style="margin-bottom:2px">💰 Financeiro</h1><p class="lead">${esc(nome)} · ${dBR(de)} a ${dBR(ate)}</p>
      <div style="display:flex;gap:6px;flex-wrap:wrap">${chip('mes', 'Este mês')}${chip('mespass', 'Mês passado')}${chip('ano', 'Este ano')}${chip('anopass', 'Ano passado')}${chip('12m', '12 meses')}${chip('livre', '📅 Escolher período')}</div>
      <div id="fnLivre" ${F.modo === 'livre' ? '' : 'hidden'} class="row" style="margin-top:8px;align-items:flex-end"><div style="flex:1"><label>De</label><input type="date" id="fnDe" value="${de}"></div><div style="flex:1"><label>Até</label><input type="date" id="fnAte" value="${ate}"></div><button id="fnOk">Ver</button></div>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:12px 0">
        ${kpi('Faturamento', reais(k.fat), `${x.vendas.length} venda(s)${k.receitas ? ' + ' + reais(k.receitas) + ' avulsas' : ''}`)}
        ${kpi('Custo de produção', reais(k.custo), k.semCusto ? `⚠️ ${k.semCusto} venda(s) sem custo` : `${k.pecas.toLocaleString('pt-BR')} peças`)}
        ${kpi('Lucro bruto', reais(k.bruto), 'margem ' + pct(k.bruto, k.fat), k.bruto >= 0 ? '#3ddc84' : 'var(--coral)')}
        ${kpi('Despesas', reais(k.despesas), `${x.lanc.filter(l => l.tipo === 'despesa').length} lançamento(s)`)}
        ${kpi('Lucro líquido', reais(k.liquido), 'margem ' + pct(k.liquido, k.fat), k.liquido >= 0 ? '#3ddc84' : 'var(--coral)')}
        ${kpi('Ticket médio', reais(k.ticket), `entradas recebidas ${reais(k.entrada)}`)}
      </div>
      <div class="acts" style="margin-top:0"><button id="fnDesp">➖ Lançar despesa</button><button class="alt" id="fnRec">➕ Lançar receita</button><button class="alt" id="fnCsv">⬇️ Baixar planilha (CSV)</button></div>
      ${graficoMeses(ms)}
      ${porCategoria(x.lanc)}
      <h2>🛒 Vendas efetuadas (${x.vendas.length})</h2>
      ${x.vendas.length ? x.vendas.slice().reverse().map(v => { const luc = v.custo == null ? null : Number(v.valor) - Number(v.custo); return `<div class="card">
        <div style="display:flex;justify-content:space-between;gap:8px"><div><b>${esc(v.cliente)}</b><div style="font-size:12px;color:var(--mute)">${dBR(v.data)} · ${esc(v.vendedor || '—')} · ${Number(v.pecas || 0).toLocaleString('pt-BR')} peças · ${v.status === 'entregue' ? 'entregue' : 'em produção'}</div></div><b style="white-space:nowrap">${reais(v.valor)}</b></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:13px;gap:8px;flex-wrap:wrap">
          <span>Custo: <b>${v.custo == null ? '<span style="color:var(--gold)">não calculado</span>' : reais(v.custo)}</b> <small style="color:var(--mute)">${v.custo_informado != null ? '(informado)' : v.custo_estimado != null ? `(estimado pela ficha${v.itens_com_custo < v.itens_qtd ? `, ${v.itens_com_custo}/${v.itens_qtd} itens` : ''})` : ''}</small></span>
          ${luc != null ? `<span>Lucro: <b style="color:${luc >= 0 ? '#3ddc84' : 'var(--coral)'}">${reais(luc)}</b> <small style="color:var(--mute)">${pct(luc, v.valor)}</small></span>` : ''}
          <button class="sm alt" data-cv="${v.id}">✏️ Custo real</button></div></div>`; }).join('') : '<div class="empty">Nenhuma venda fechada neste período. As vendas entram aqui quando o vendedor marca ✅ Fechou no CRM.</div>'}
      <h2>📒 Lançamentos (${x.lanc.length})</h2>
      ${x.lanc.length ? `<div class="card" style="padding:0">${x.lanc.map(l => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid var(--line)">
        <div><b>${esc(l.categoria)}</b>${l.descricao ? ` · <span style="color:var(--mute)">${esc(l.descricao)}</span>` : ''}<div style="font-size:12px;color:var(--mute)">${dBR(l.data)}</div></div>
        <div style="display:flex;align-items:center;gap:6px"><b style="white-space:nowrap;color:${l.tipo === 'despesa' ? 'var(--coral)' : '#3ddc84'}">${l.tipo === 'despesa' ? '−' : '+'} ${reais(l.valor)}</b><button class="sm alt" data-rm="${l.id}" aria-label="Apagar lançamento">🗑️</button></div></div>`).join('')}</div>`
        : '<div class="empty">Lance aqui aluguel, energia, salários, anúncios, impostos e as vendas que não passam pelo CRM (loja virtual, balcão).</div>'}
      <p class="lead" style="font-size:12px;margin-top:14px">Custo de produção: vem da ficha de custo de cada peça (aba 🧮 Custos: tecido, mão de obra por peça, estampa, embalagem) vezes as peças vendidas, ou do custo real que você informar na venda. Por isso compra de tecido e pagamento por peça não entram de novo como despesa; em despesas vão os gastos gerais da empresa.</p>`;

    el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { if (b.dataset.p === 'livre') { F.modo = 'livre'; el.querySelector('#fnLivre').hidden = false; el.querySelectorAll('[data-p]').forEach(c => c.style.cssText = ''); b.style.cssText = 'background:var(--neon);color:#0a1036;border-color:var(--neon)'; return; } F.modo = b.dataset.p; tela(el, D); });
    el.querySelector('#fnOk').onclick = () => { const a = el.querySelector('#fnDe').value, b = el.querySelector('#fnAte').value; if (!a || !b || a > b) return D.toast('Escolha a data inicial e a final.'); F = { modo: 'livre', de: a, ate: b }; tela(el, D); };
    el.querySelector('#fnDesp').onclick = () => dialogLanc('despesa');
    el.querySelector('#fnRec').onclick = () => dialogLanc('receita');
    el.querySelector('#fnCsv').onclick = () => baixarCsv(x, k);
    el.querySelectorAll('[data-cv]').forEach(b => b.onclick = () => dialogCusto(x.vendas.find(v => v.id === +b.dataset.cv)));
    el.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => apagar(x.lanc.find(l => l.id === +b.dataset.rm)));
  }

  function dialogo(html) { const d = document.createElement('dialog'); d.innerHTML = html; document.body.appendChild(d); d.onclose = () => d.remove(); d.showModal(); return d; }

  function dialogLanc(tipo) {
    const cats = tipo === 'despesa' ? CAT_DESPESA : CAT_RECEITA;
    const d = dialogo(`<h3 style="margin:0 0 6px">${tipo === 'despesa' ? '➖ Lançar despesa' : '➕ Lançar receita'}</h3>
      <label>Categoria</label><select id="lc">${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select>
      <label>Descrição (opcional)</label><input id="ld" maxlength="200" placeholder="${tipo === 'despesa' ? 'Ex.: conta de luz de dezembro' : 'Ex.: vendas da loja na semana'}">
      <div class="row"><div style="flex:1"><label>Valor (R$)</label><input id="lv" inputmode="decimal" placeholder="0,00"></div><div style="flex:1"><label>Data</label><input id="lt" type="date" value="${hoje()}"></div></div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="lr" style="width:auto;min-height:0"> Repetir todo mês até dezembro (conta fixa)</label>
      <div class="acts"><button class="alt" id="lx">Cancelar</button><button id="lok">Salvar</button></div>`);
    d.querySelector('#lx').onclick = () => d.close();
    d.querySelector('#lok').onclick = async () => {
      const valor = num(d.querySelector('#lv').value), data = d.querySelector('#lt').value;
      if (!(valor > 0)) return D.toast('Informe o valor.');
      if (!data) return D.toast('Informe a data.');
      const base = { tipo, categoria: d.querySelector('#lc').value, descricao: d.querySelector('#ld').value.trim() || null, valor: Math.round(valor * 100) / 100 };
      const linhas = [{ ...base, data }];
      if (d.querySelector('#lr').checked) { const [a, m, dd] = data.split('-').map(Number); for (let mm = m + 1; mm <= 12; mm++) linhas.push({ ...base, data: `${a}-${String(mm).padStart(2, '0')}-${String(Math.min(dd, +ultimoDia(a, mm).slice(8))).padStart(2, '0')}` }); }
      const r = await D.sb.from('hz_fin_lancamentos').insert(linhas);
      if (r.error) return D.toast(r.error.message);
      d.close(); D.toast(linhas.length > 1 ? `${linhas.length} lançamentos salvos` : 'Lançamento salvo'); tela(el, D);
    };
  }

  function dialogCusto(v) {
    const d = dialogo(`<h3 style="margin:0 0 6px">✏️ Custo real da venda</h3><p class="lead" style="font-size:13px;margin:0 0 6px">${esc(v.cliente)} · ${reais(v.valor)} · ${Number(v.pecas || 0)} peças${v.custo_estimado != null ? `<br>Estimativa pela ficha de custo: <b>${reais(v.custo_estimado)}</b>` : ''}</p>
      <label>Quanto custou produzir este pedido (R$)</label><input id="cc" inputmode="decimal" value="${v.custo_informado != null ? String(v.custo_informado).replace('.', ',') : ''}" placeholder="${v.custo_estimado != null ? String(v.custo_estimado).replace('.', ',') : '0,00'}">
      <label>Observação (opcional)</label><input id="cn" maxlength="200" placeholder="Ex.: tecido subiu, frete extra">
      <div class="acts"><button class="alt" id="cx">Cancelar</button>${v.custo_informado != null ? '<button class="alt" id="cz">Voltar à estimativa</button>' : ''}<button id="cok">Salvar</button></div>`);
    d.querySelector('#cx').onclick = () => d.close();
    const cz = d.querySelector('#cz'); if (cz) cz.onclick = async () => { const r = await D.sb.from('hz_fin_custo_venda').delete().eq('lead_id', v.id); if (r.error) return D.toast(r.error.message); d.close(); tela(el, D); };
    d.querySelector('#cok').onclick = async () => {
      const c = num(d.querySelector('#cc').value); if (!(c >= 0) || d.querySelector('#cc').value.trim() === '') return D.toast('Informe o custo.');
      const r = await D.sb.from('hz_fin_custo_venda').upsert({ lead_id: v.id, custo: Math.round(c * 100) / 100, nota: d.querySelector('#cn').value.trim() || null, atualizado_em: new Date().toISOString() });
      if (r.error) return D.toast(r.error.message);
      d.close(); D.toast('Custo salvo'); tela(el, D);
    };
  }

  function apagar(l) {
    const d = dialogo(`<h3 style="margin:0 0 6px">Apagar lançamento?</h3><p class="lead" style="font-size:14px">${esc(l.categoria)}${l.descricao ? ' · ' + esc(l.descricao) : ''} · ${dBR(l.data)} · <b>${reais(l.valor)}</b></p><p class="lead" style="font-size:13px">Não dá para desfazer.</p>
      <div class="acts"><button class="alt" id="ax">Cancelar</button><button class="warn" id="aok">Apagar</button></div>`);
    d.querySelector('#ax').onclick = () => d.close();
    d.querySelector('#aok').onclick = async () => { const r = await D.sb.from('hz_fin_lancamentos').delete().eq('id', l.id); if (r.error) return D.toast(r.error.message); d.close(); D.toast('Apagado'); tela(el, D); };
  }

  function baixarCsv(x, k) {
    const [de, ate] = periodo(), c = v => `"${String(v ?? '').replace(/"/g, '""')}"`, n = v => v == null ? '' : String(Number(v).toFixed(2)).replace('.', ',');
    const L = [`Financeiro Horizontal;${dBR(de)} a ${dBR(ate)}`, '', 'Resumo', `Faturamento;${n(k.fat)}`, `Custo de produção;${n(k.custo)}`, `Lucro bruto;${n(k.bruto)}`, `Despesas;${n(k.despesas)}`, `Lucro líquido;${n(k.liquido)}`, '',
      'Vendas', 'Data;Cliente;Vendedor;Peças;Valor;Entrada;Custo;Origem do custo;Lucro',
      ...x.vendas.map(v => [dBR(v.data), c(v.cliente), c(v.vendedor), v.pecas, n(v.valor), n(v.entrada), n(v.custo), v.custo_informado != null ? 'informado' : v.custo_estimado != null ? 'estimado' : '', v.custo == null ? '' : n(v.valor - v.custo)].join(';')),
      '', 'Lançamentos', 'Data;Tipo;Categoria;Descrição;Valor',
      ...x.lanc.map(l => [dBR(l.data), l.tipo, c(l.categoria), c(l.descricao), n(l.valor)].join(';'))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + L.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `financeiro-horizontal-${de}-a-${ate}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  return { tela };
})();
