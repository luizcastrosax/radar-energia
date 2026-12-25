/* Horizontal Company · Secretária de licitações (aba "Secretária")
   1) busca os arquivos da licitação no PNCP (ou recebe PDFs/ZIP enviados), 2) extrai o texto no próprio celular,
   3) a função secretaria-hz pede à IA o dossiê, 4) o dossiê fica salvo em hz_dossies para a equipe. */
'use strict';
window.SECRETARIA = (() => {
  const PEDACO = 120000;
  let pdfjs = null;
  async function carregarPdf() {
    if (pdfjs) return pdfjs;
    pdfjs = await import(new URL('pdf.min.mjs', location.href.split(/[?#]/)[0]).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', location.href.split(/[?#]/)[0]).href;
    return pdfjs;
  }
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = v => (v == null || v === '' || isNaN(Number(v))) ? (v ? e(v) : '—') : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const n = v => (v == null || v === '') ? '—' : isNaN(Number(v)) ? e(v) : Number(v).toLocaleString('pt-BR');
  const pag = p => p ? ` <span class="tag b" style="font-size:10px">${e(p)}</span>` : '';
  const dataBR = (d, h) => { if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d)) return d ? e(d) : 'Data não informada'; const [a, m, dd] = d.slice(0, 10).split('-'); return `${dd}/${m}/${a}${h ? ' às ' + e(h) : ''}`; };
  const ehPDF = b => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;
  const ehZIP = b => b[0] === 0x50 && b[1] === 0x4b;

  // ---------- leitura dos arquivos ----------
  async function expandir(nome, bytes) {     // ZIP vira vários PDFs
    if (ehPDF(bytes)) return [{ nome: /\.pdf$/i.test(nome) ? nome : nome + '.pdf', bytes }];
    if (ehZIP(bytes) && window.JSZip) {
      const z = await JSZip.loadAsync(bytes); const out = [];
      for (const f of Object.values(z.files)) if (!f.dir && /\.pdf$/i.test(f.name)) out.push({ nome: f.name.split('/').pop(), bytes: new Uint8Array(await f.async('uint8array')) });
      return out;
    }
    return [];
  }
  async function textoDoPDF(arq, aviso) {
    const lib = await carregarPdf();
    const pdf = await lib.getDocument({ data: arq.bytes.slice(0), isEvalSupported: false }).promise;
    let txt = '', vazias = 0;
    for (let p = 1; p <= pdf.numPages; p++) {
      const c = await (await pdf.getPage(p)).getTextContent();
      const t = c.items.map(i => (i.str || '') + (i.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim();
      if (t.length < 40) vazias++;
      txt += `\n\n[${arq.nome} · pág. ${p}]\n${t}`;
      aviso(`Lendo ${arq.nome}: página ${p} de ${pdf.numPages}`);
    }
    return { txt, paginas: pdf.numPages, escaneado: vazias > pdf.numPages * 0.5 };
  }

  // ---------- tela ----------
  function tela(raiz, ctx, opts = {}) {
    const { sb, ME } = ctx;
    let arquivos = [], atual = null;
    const lic = opts.lic || null;
    raiz.innerHTML = `<h1>Secretária de licitações</h1>
      <p class="lead">Ela lê o edital e os anexos inteiros e entrega o dossiê: itens, prazos, documentos, amostra, entrega, pagamento, riscos e perguntas para o pregoeiro.</p>
      <div id="sx_cfg"></div>
      ${lic ? `<div class="card"><h3>${e(lic.orgao || 'Licitação')}</h3><div class="rz">${e([lic.municipio && lic.municipio + '/' + lic.uf, lic.modalidade].filter(Boolean).join(' · '))}</div><p class="obj" style="-webkit-line-clamp:3">${e(lic.objeto)}</p>
        <h4 style="margin:10px 0 6px;color:var(--gold)">Arquivos no PNCP</h4><div id="sx_pncp"><div class="spin" style="padding:14px">BUSCANDO ARQUIVOS…</div></div></div>` : ''}
      <div class="card"><h3>${lic ? 'Ou envie arquivos do celular' : 'Arquivos da licitação'}</h3>
        <p class="lead" style="font-size:13px;margin:4px 0 10px">PDF ou ZIP: edital, termo de referência, anexos. Pode mandar vários.</p>
        <input type="file" id="sx_fi" accept="application/pdf,application/zip,.pdf,.zip" multiple hidden>
        <button class="alt" id="sx_esc" style="width:100%">📎 Escolher arquivos</button>
        <div id="sx_lista" style="margin-top:10px"></div>
        <label>Observação para a secretária (opcional)</label><input id="sx_obs" placeholder="ex.: só interessam os itens de camisa e boné">
        <button id="sx_ir" style="width:100%;margin-top:12px" disabled>🤖 Analisar a licitação</button>
        <div class="msg" id="sx_msg"></div>
      </div>
      <div id="sx_dossie"></div>
      <h2>Dossiês da equipe</h2><div id="sx_hist"><div class="spin" style="padding:14px">CARREGANDO…</div></div>`;
    const msg = (t, c = '') => { const m = raiz.querySelector('#sx_msg'); m.textContent = t; m.className = 'msg ' + c; };
    const lista = () => {
      raiz.querySelector('#sx_lista').innerHTML = arquivos.map((a, i) => `<div class="ln"><i>📄</i><span style="flex:1">${e(a.nome)} <small style="color:var(--mute)">${(a.bytes.length / 1048576).toFixed(1)} MB</small></span><button class="back" data-rm="${i}" style="color:#ffb4a9;min-height:28px">✕</button></div>`).join('');
      raiz.querySelector('#sx_ir').disabled = !arquivos.length;
    };
    const somar = async (nome, bytes) => { for (const a of await expandir(nome, bytes)) if (!arquivos.some(x => x.nome === a.nome && x.bytes.length === a.bytes.length)) arquivos.push(a); lista(); };

    // configuração da IA
    sb.rpc('hz_ia_configurada').then(r => {
      if (r.data) return;
      const cfg = raiz.querySelector('#sx_cfg');
      if (ME.papel === 'admin') guiaChaves(cfg, sb, null, prov => { cfg.innerHTML = `<div class="note">✅ Secretária ligada com ${e(IAS[prov].nome)}. Já pode analisar.</div>`; });
      else cfg.innerHTML = `<div class="note gold">A Secretária ainda não foi ligada. Peça ao administrador para cadastrar a chave da IA em Secretária.</div>`;
    });

    // arquivos do PNCP
    if (lic) (async () => {
      const box = raiz.querySelector('#sx_pncp');
      const m = (lic.link_pncp || '').match(/editais\/(\d{14})\/(\d{4})\/(\d+)/);
      if (!m) { box.innerHTML = '<p class="lead">Esta licitação não tem link do PNCP. Envie os arquivos pelo celular.</p>'; return; }
      const r = await sb.functions.invoke('pncp-arquivos?compra=' + `${m[1]}/${m[2]}/${m[3]}`, { method: 'GET' });
      const arqs = r.data?.arquivos || [];
      if (r.error || !r.data?.ok) { box.innerHTML = `<p class="lead">Não consegui listar os arquivos agora. <a href="${e(lic.link_pncp)}" target="_blank" rel="noopener">Abrir no PNCP</a></p>`; return; }
      if (!arqs.length) { box.innerHTML = '<p class="lead">O órgão ainda não publicou arquivos no PNCP.</p>'; return; }
      box.innerHTML = arqs.map((a, i) => `<label class="check" style="margin:6px 0"><input type="checkbox" data-pn="${i}" checked><span><b>${e(a.titulo)}</b> <small style="color:var(--mute)">${e(a.tipo)}${a.data ? ' · ' + dataBR(a.data.slice(0, 10)) : ''}</small> · <a href="#" data-dl="${i}">⬇️ baixar</a></span></label>`).join('')
        + `<div class="acts"><button class="sm" id="sx_usar">📥 Usar os marcados na análise</button><button class="sm alt" id="sx_todos">⬇️ Baixar todos</button></div><div class="msg" id="sx_pmsg"></div>`;
      const baixar = async a => {
        const url = `${ctx.funcUrl}/pncp-arquivos?url=${encodeURIComponent(a.url)}`;
        const { data: { session } } = await sb.auth.getSession();
        const res = await fetch(url, { headers: { Authorization: 'Bearer ' + session.access_token, apikey: ctx.anon } });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).erro || 'falha ao baixar ' + a.titulo);
        const bytes = new Uint8Array(await res.arrayBuffer());
        let nome = decodeURIComponent(res.headers.get('x-nome') || a.titulo);
        if (!/\.\w{2,4}$/.test(nome)) nome += ehPDF(bytes) ? '.pdf' : ehZIP(bytes) ? '.zip' : '';
        return { nome, bytes };
      };
      const salvarArquivo = (nome, bytes) => { const u = URL.createObjectURL(new Blob([bytes])); const l = document.createElement('a'); l.href = u; l.download = nome; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
      const pm = t => { raiz.querySelector('#sx_pmsg').textContent = t; };
      box.onclick = async ev => {
        const dl = ev.target.closest('[data-dl]');
        if (dl) { ev.preventDefault(); try { pm('Baixando…'); const f = await baixar(arqs[+dl.dataset.dl]); salvarArquivo(f.nome, f.bytes); pm(''); } catch (er) { pm(er.message); } }
        if (ev.target.id === 'sx_todos') { for (const a of arqs) { try { pm('Baixando ' + a.titulo + '…'); const f = await baixar(a); salvarArquivo(f.nome, f.bytes); } catch (er) { pm(er.message); } } pm('Pronto.'); }
        if (ev.target.id === 'sx_usar') {
          ev.target.disabled = true;
          for (const cb of box.querySelectorAll('[data-pn]:checked')) { const a = arqs[+cb.dataset.pn]; try { pm('Buscando ' + a.titulo + '…'); const f = await baixar(a); await somar(f.nome, f.bytes); } catch (er) { pm(er.message); } }
          pm(arquivos.length ? `${arquivos.length} arquivo(s) prontos para análise.` : 'Nenhum PDF encontrado nos arquivos.'); ev.target.disabled = false;
        }
      };
    })();

    raiz.querySelector('#sx_esc').onclick = () => raiz.querySelector('#sx_fi').click();
    raiz.querySelector('#sx_fi').onchange = async ev => { for (const f of ev.target.files) await somar(f.name, new Uint8Array(await f.arrayBuffer())); ev.target.value = ''; };
    raiz.querySelector('#sx_lista').onclick = ev => { const b = ev.target.closest('[data-rm]'); if (b) { arquivos.splice(+b.dataset.rm, 1); lista(); } };

    // análise
    raiz.querySelector('#sx_ir').onclick = async ev => {
      const b = ev.target; b.disabled = true;
      try {
        let texto = '', escaneados = [];
        for (const a of arquivos) { const r = await textoDoPDF(a, t => msg(t)); texto += r.txt; if (r.escaneado) escaneados.push(a.nome); }
        if (texto.replace(/\[[^\]]+\]/g, '').trim().length < 500) throw new Error('Os PDFs não têm texto legível (parecem escaneados). Peça ao órgão a versão pesquisável ou envie outro arquivo.');
        const obs = raiz.querySelector('#sx_obs').value.trim();
        const partes = []; for (let i = 0; i < texto.length; i += PEDACO) partes.push(texto.slice(i, i + PEDACO));
        const chamar = async body => { const r = await sb.functions.invoke('secretaria-hz', { body }); const d = r.data || (await r.error?.context?.json?.().catch(() => null)); if (!d?.ok) throw new Error(d?.erro || r.error?.message || 'falha na análise'); return d.dados; };
        const parciais = [];
        for (let i = 0; i < partes.length; i++) { msg(partes.length > 1 ? `A secretária está lendo a parte ${i + 1} de ${partes.length}… (1 a 2 minutos cada)` : 'A secretária está lendo o edital com atenção… (1 a 2 minutos)'); parciais.push(await chamar({ modo: 'analisar', texto: partes[i], obs, parte: i + 1, de: partes.length })); }
        let dados = parciais[0];
        if (parciais.length > 1) { msg('Juntando as partes num dossiê só…'); dados = await chamar({ modo: 'juntar', texto: JSON.stringify(parciais), obs }); }
        if (escaneados.length) dados.riscos = [{ nivel: 'alto', ponto: 'Arquivo sem texto legível', por_que: `${escaneados.join(', ')} parece escaneado: a secretária não conseguiu ler. Confira esse arquivo manualmente.`, pagina: '' }, ...(dados.riscos || [])];
        const ins = await sb.from('hz_dossies').insert({ owner: ME.id, licitacao_id: lic?.id || null, titulo: dados.orgao || lic?.orgao || arquivos[0]?.nome, arquivos: arquivos.map(a => a.nome), dados }).select().single();
        atual = ins.data || { dados, arquivos: arquivos.map(a => a.nome), feitas: {}, created_at: new Date().toISOString(), licitacao_id: lic?.id };
        msg('Dossiê pronto ✅', 'ok'); mostrar(); historico();
        if (lic && lic.status === 'nova') sb.from('hz_licitacoes').update({ status: 'analisando', responsavel: ME.id }).eq('id', lic.id);
      } catch (er) { msg(er.message, 'err'); }
      b.disabled = !arquivos.length;
    };

    // dossiê
    const chk = (id, t, feitas) => `<label class="check" style="margin:6px 0"><input type="checkbox" data-f="${id}" ${feitas?.[id] ? 'checked' : ''}><span ${feitas?.[id] ? 'style="text-decoration:line-through;color:var(--mute)"' : ''}>${e(t)}</span></label>`;
    const ul = arr => (arr || []).filter(Boolean).length ? `<ul>${arr.filter(Boolean).map(x => `<li>${e(x)}</li>`).join('')}</ul>` : '<p class="lead">Não informado no edital.</p>';
    function mostrar() {
      const d = atual.dados || {}, f = atual.feitas || {};
      const v = String(d.veredito?.participar || 'talvez').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
      const datas = (d.datas || []).filter(x => x.evento).sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
      const grupos = [['juridica', 'Jurídica'], ['fiscal_trabalhista', 'Fiscal, social e trabalhista'], ['economico_financeira', 'Econômico-financeira'], ['tecnica', 'Técnica'], ['declaracoes', 'Declarações']];
      const box = raiz.querySelector('#sx_dossie');
      box.innerHTML = `<div class="card" style="border-color:${v === 'sim' ? '#1d7a46' : v === 'nao' ? '#6b2a22' : '#6b5a1a'}">
        <span class="tag ${v === 'sim' ? '' : v === 'nao' ? 'r' : 'g'}" style="font-size:13px">${v === 'sim' ? '✅ VALE PARTICIPAR' : v === 'nao' ? '⛔ NÃO RECOMENDO' : '⚠️ AVALIAR COM CUIDADO'}</span>
        <h2 style="margin:10px 0 4px">${e(d.orgao || 'Órgão não identificado')}</h2><p style="margin:0">${e(d.objeto || '')}</p>
        <p class="lead" style="margin:8px 0 0;font-size:14px"><b>Por quê:</b> ${e(d.veredito?.motivo || '')}</p>
        <div class="stat" style="margin-top:12px"><div><b style="font-size:16px">${e(d.numero || '—')}</b><span>${e(d.modalidade || '')}${d.registro_precos ? ' · registro de preços' : ''}</span></div><div><b style="font-size:16px">${brl(d.valor_total_estimado)}</b><span>valor estimado</span></div><div><b style="font-size:16px">${(d.itens || []).length}</b><span>itens</span></div><div><b style="font-size:16px">${e(d.plataforma || '—')}</b><span>${e(d.uasg_ou_codigo || 'plataforma')}</span></div></div>
        <div class="passos" style="margin-top:12px">${[['sx_p', '📅 Prazos'], ['sx_i', '👕 Itens'], ['sx_d', '📂 Documentos'], ['sx_e', '🚚 Execução'], ['sx_r', '⚠️ Riscos'], ['sx_q', '❓ Perguntas'], ['sx_t', '✅ Checklist']].map(([i, t]) => `<a href="#" data-go="${i}">${t}</a>`).join('')}</div></div>
      <div class="card" id="sx_p"><h3>📅 Prazos, em ordem</h3>${datas.length ? datas.map(x => { const dt = /^\d{4}-\d{2}-\d{2}/.test(x.data || '') ? new Date(x.data.slice(0, 10) + 'T12:00') : null; const dias = dt ? Math.round((dt - hoje) / 864e5) : null;
        return `<div class="ln"><i>•</i><span><b ${dias != null && dias >= 0 && dias <= 3 ? 'style="color:var(--coral)"' : ''}>${dataBR(x.data, x.hora)}</b>${dias != null ? ` <small style="color:var(--mute)">(${dias < 0 ? 'já passou' : dias === 0 ? 'hoje' : 'em ' + dias + ' dia' + (dias > 1 ? 's' : '')})</small>` : ''}<br>${e(x.evento)}${x.obs ? ` <small style="color:var(--mute)">· ${e(x.obs)}</small>` : ''}${pag(x.pagina)}</span></div>`; }).join('') : '<p class="lead">Nenhuma data encontrada.</p>'}</div>
      <div class="card" id="sx_i"><h3>👕 Itens e quantidades</h3>${(d.itens || []).map(i => `<div style="border-bottom:1px solid var(--line);padding:8px 0"><div class="row"><b style="flex:1">${e([i.lote && 'Lote ' + i.lote, i.item && 'Item ' + i.item].filter(Boolean).join(' · ') || 'Item')} · ${e(i.descricao)}</b><span style="flex:none;color:var(--gold);font-weight:800">${n(i.quantidade)} ${e(i.unidade || '')}</span></div>${i.especificacao ? `<div class="rz">${e(i.especificacao)}</div>` : ''}<div class="rz">Valor unit. estimado: ${brl(i.valor_unit_estimado)}${i.exclusivo_me_epp ? ' · <b style="color:var(--gold)">exclusivo ME/EPP</b>' : ''}${pag(i.pagina)}</div></div>`).join('') || '<p class="lead">Nenhum item encontrado.</p>'}</div>
      <div class="card" id="sx_d"><h3>📂 Documentos de habilitação</h3><p class="lead" style="font-size:13px">Marque o que já está na pasta.</p>${grupos.map(([k, t]) => (d.habilitacao?.[k] || []).filter(Boolean).length ? `<h4 style="margin:12px 0 4px;color:var(--gold)">${t}</h4>${d.habilitacao[k].filter(Boolean).map((x, i) => chk('d_' + k + i, x, f)).join('')}` : '').join('') || '<p class="lead">Não encontrei a lista de documentos.</p>'}</div>
      <div class="card" id="sx_e"><h3>🚚 Amostra, entrega e pagamento</h3>
        <p><b>Amostra:</b> ${d.amostra?.exige ? `<b style="color:var(--coral)">exigida</b>. ${e([d.amostra.prazo, d.amostra.como].filter(Boolean).join(' · '))}` : 'não exigida (confira).'}${pag(d.amostra?.pagina)}</p>
        <p><b>Entrega:</b> ${e([d.entrega?.prazo, d.entrega?.local, d.entrega?.condicoes].filter(Boolean).join(' · ') || '—')}${pag(d.entrega?.pagina)}</p>
        <p><b>Pagamento:</b> ${e([d.pagamento?.prazo, d.pagamento?.condicoes].filter(Boolean).join(' · ') || '—')}${pag(d.pagamento?.pagina)}</p>
        <p><b>Garantia:</b> ${e(d.garantia || '—')}</p><p><b>ME/EPP:</b> ${e(d.me_epp || '—')}</p><p><b>Reajuste:</b> ${e(d.reajuste || '—')}</p>
        <h4 style="color:var(--gold);margin:10px 0 4px">Penalidades</h4>${ul(d.penalidades)}</div>
      <div class="card" id="sx_r"><h3>⚠️ Riscos e armadilhas</h3>${(d.riscos || []).filter(r => r.ponto).map(r => { const nv = String(r.nivel || '').toLowerCase(); return `<div class="note ${nv.startsWith('alt') ? '' : 'gold'}" style="${nv.startsWith('alt') ? 'border-color:#6b2a22;color:#ffd2cc' : nv.startsWith('baix') ? 'border-color:#1d7a46' : ''}"><b>${e(r.ponto)}</b>${pag(r.pagina)}<br>${e(r.por_que || '')}</div>`; }).join('') || '<p class="lead">Nenhum risco relevante apontado.</p>'}</div>
      <div class="card" id="sx_q"><h3>❓ Perguntas para o pregoeiro</h3><p class="lead" style="font-size:13px">Envie até 3 dias úteis antes da abertura.</p>${ul(d.perguntas)}${(d.perguntas || []).length ? '<button class="alt sm" data-cp="q">Copiar perguntas</button>' : ''}</div>
      <div class="card" id="sx_t"><h3>✅ Checklist até o pagamento</h3>${(d.tarefas || []).filter(t => t.tarefa).map((t, i) => chk('t_' + i, t.tarefa + (t.quando ? ' — ' + t.quando : ''), f)).join('') || '<p class="lead">Sem tarefas.</p>'}
        <div class="acts"><button data-cp="w">Copiar resumo para o WhatsApp</button>${atual.licitacao_id ? '<button class="alt" data-go2="lic">Ver a licitação</button>' : ''}</div>
        <p class="lead" style="font-size:12px;margin-top:12px">A secretária pode errar ou deixar algo passar. Confira cada número no edital (as páginas estão indicadas). O edital sempre prevalece.</p></div>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    raiz.querySelector('#sx_dossie').addEventListener('click', async ev => {
      const go = ev.target.closest('[data-go]'); if (go) { ev.preventDefault(); raiz.querySelector('#' + go.dataset.go).scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      if (ev.target.closest('[data-go2]')) ctx.ir('licitacoes');
      const cp = ev.target.closest('[data-cp]');
      if (cp) { const d = atual.dados; const t = cp.dataset.cp === 'q' ? (d.perguntas || []).map((p, i) => `${i + 1}. ${p}`).join('\n') : (d.resumo_whatsapp || ''); try { await navigator.clipboard.writeText(t); ctx.toast('Copiado'); } catch { prompt('Copie:', t); } }
    });
    raiz.querySelector('#sx_dossie').addEventListener('change', async ev => {
      const id = ev.target.dataset.f; if (!id || !atual) return;
      atual.feitas = { ...(atual.feitas || {}), [id]: ev.target.checked };
      ev.target.nextElementSibling.style.cssText = ev.target.checked ? 'text-decoration:line-through;color:var(--mute)' : '';
      if (atual.id) await sb.from('hz_dossies').update({ feitas: atual.feitas }).eq('id', atual.id);
    });

    // histórico
    async function historico() {
      const r = await sb.from('hz_dossies').select('id,titulo,arquivos,created_at,licitacao_id').order('created_at', { ascending: false }).limit(30);
      const h = raiz.querySelector('#sx_hist'); const ds = r.data || [];
      h.innerHTML = ds.map(x => `<button class="alt" data-h="${x.id}" style="display:flex;justify-content:space-between;width:100%;margin-bottom:6px;text-align:left"><span>${e(x.titulo || (x.arquivos || []).join(', '))}</span><small style="color:var(--mute);flex:none;margin-left:8px">${new Date(x.created_at).toLocaleDateString('pt-BR')}</small></button>`).join('') || '<p class="lead">Nenhum dossiê ainda.</p>';
      h.onclick = async ev => { const b = ev.target.closest('[data-h]'); if (!b) return; const r2 = await sb.from('hz_dossies').select('*').eq('id', b.dataset.h).single(); if (r2.data) { atual = r2.data; mostrar(); } };
      if (opts.dossie) { const r2 = await sb.from('hz_dossies').select('*').eq('id', opts.dossie).single(); if (r2.data) { atual = r2.data; mostrar(); } opts.dossie = null; }
    }
    historico();
  }

  // ---------- Guia das chaves de IA (Gemini, GPT, Claude) ----------
  const IAS = {
    gemini: { nome: 'Gemini (Google)', tag: 'GRÁTIS', ini: 'AIza', ph: 'AIza… ou AQ.…',
      resumo: 'Tem cota gratuita por dia, sem cartão. Ótima para começar. No plano grátis o Google pode usar o conteúdo enviado para melhorar os produtos dele e revisores humanos podem ler: tudo bem para edital (documento público), mas não use para dados de clientes.',
      passos: [
        'No celular ou no computador, abra <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener"><b>aistudio.google.com</b></a> e entre com sua conta Google (o mesmo login do Gmail).',
        'Na primeira vez, o Google mostra os termos de uso: marque a caixa de aceite e toque em <b>Continuar</b>.',
        'Abra o menu (no celular, o botão ☰ no canto) e toque em <b>Get API key</b> (Obter chave de API).',
        'Toque em <b>Create API key</b> (Criar chave de API). Se ele perguntar o projeto, escolha o que já aparece ou toque em <b>Create project</b>.',
        'A chave aparece na tela. Ela começa com <b>AIza</b> ou <b>AQ.</b> Toque no ícone de copiar.',
        'Volte aqui, cole no campo abaixo e toque em <b>Salvar chave</b>. Não precisa cadastrar cartão.'],
      obs: 'Se aparecer "cota esgotada", é o limite gratuito do minuto ou do dia: espere e tente de novo. Se um dia quiser mais volume, ative o faturamento no próprio AI Studio (aí o Google deixa de usar seus dados).' },
    gpt: { nome: 'GPT (OpenAI)', tag: 'PAGO', ini: 'sk-', ph: 'sk-proj-…',
      resumo: 'O ChatGPT grátis do navegador não serve: o app precisa da "API", que é cobrada à parte, com crédito comprado antes (mínimo US$ 5). Cada edital custa centavos.',
      passos: [
        'Abra <a href="https://platform.openai.com" target="_blank" rel="noopener"><b>platform.openai.com</b></a> (atenção: <i>não</i> é o chatgpt.com). Entre com o mesmo login do ChatGPT ou crie a conta.',
        'Toque na engrenagem <b>Settings</b> → <b>Billing</b> → <b>Add payment details</b> e cadastre o cartão.',
        'Escolha o crédito inicial: <b>US$ 5</b> já dá para muitos editais. Sugestão: desligue a <b>recarga automática</b> (auto-reload), que vem ligada, para não haver cobrança surpresa.',
        'Ainda em Settings, abra <b>API keys</b> e toque em <b>Create new secret key</b>. Dê o nome "Horizontal" e confirme.',
        'Copie a chave na hora: ela começa com <b>sk-proj-</b> (ou sk-) e <b>só aparece uma vez</b>.',
        'Volte aqui, cole no campo abaixo e toque em <b>Salvar chave</b>.'],
      obs: 'O saldo e o gasto ficam em platform.openai.com → Billing. O crédito comprado vence em 1 ano.' },
    claude: { nome: 'Claude (Anthropic)', tag: 'PAGO', ini: 'sk-ant-', ph: 'sk-ant-…',
      resumo: 'A assinatura do Claude (claude.ai) não serve: o app usa a "API", cobrada à parte, com crédito comprado antes. É a mais caprichada para ler edital longo. Cada edital custa centavos.',
      passos: [
        'Abra <a href="https://platform.claude.com" target="_blank" rel="noopener"><b>platform.claude.com</b></a> (o endereço antigo console.anthropic.com leva para lá). Entre com Google ou e-mail, ou crie a conta.',
        'Vá em <b>Settings</b> → <b>Billing</b> e toque em <b>Buy credits</b>. US$ 5 já dá para muitos editais.',
        'Vá em <b>Settings</b> → <b>API keys</b> e toque em <b>Create key</b>. Dê o nome "Horizontal" e confirme.',
        'Copie a chave na hora: ela começa com <b>sk-ant-</b> e <b>só aparece uma vez</b>.',
        'Volte aqui, cole no campo abaixo e toque em <b>Salvar chave</b>.'],
      obs: 'O saldo e o gasto ficam em platform.claude.com → Billing.' },
  };
  // Monta o cartão "ligar/trocar a IA" dentro de `alvo`. onOk(provedor) é chamado ao salvar.
  function guiaChaves(alvo, sb, atual, onOk) {
    let sel = atual && IAS[atual] ? atual : 'gemini';
    const desenhar = () => {
      const ia = IAS[sel];
      alvo.innerHTML = `<div class="card" style="border-color:#6b5a1a">
        <h3 style="margin-top:0">${atual ? 'Trocar a IA da Secretária' : 'Ligar a Secretária (uma vez só)'}</h3>
        <p class="lead" style="font-size:13px">A Secretária funciona com qualquer uma destas três IAs. Escolha uma, siga o passo a passo e cole a chave. O app reconhece sozinho qual é.${atual ? ` Hoje está ligada: <b>${e(IAS[atual].nome)}</b>.` : ''}</p>
        <div class="tabs" style="flex-wrap:wrap">${Object.entries(IAS).map(([k, v]) => `<button class="sm ${k === sel ? '' : 'alt'}" data-ia="${k}">${e(v.nome.split(' ')[0])}${k === 'gemini' ? ' ⭐ grátis' : ''}</button>`).join('')}</div>
        <p style="font-size:14px"><b>${e(ia.nome)}</b> — ${ia.resumo}</p>
        <ol style="font-size:14px;padding-left:20px;line-height:1.5">${ia.passos.map(x => `<li style="margin-bottom:6px">${x}</li>`).join('')}</ol>
        <div class="note" style="font-size:13px">${ia.obs}</div>
        <div class="note gold" style="font-size:13px">🔒 A chave fica guardada no cofre do banco. Ninguém da equipe consegue ver, nem você depois de salvar. Nunca mande a chave por WhatsApp ou e-mail.</div>
        <input id="gk_key" type="password" placeholder="${ia.ph}" autocomplete="off" style="margin-top:8px">
        <button id="gk_salvar" style="width:100%;margin-top:10px">Salvar chave</button>
        ${atual ? '<button class="back" id="gk_off" style="width:100%;margin-top:8px;color:#ffb4a9">Desligar a Secretária</button>' : ''}
        <div class="msg" id="gk_msg"></div></div>`;
      alvo.querySelectorAll('[data-ia]').forEach(b => b.onclick = () => { sel = b.dataset.ia; desenhar(); });
      const msg = (t, c) => { const m = alvo.querySelector('#gk_msg'); m.textContent = t; m.className = 'msg ' + c; };
      alvo.querySelector('#gk_salvar').onclick = async () => {
        const k = alvo.querySelector('#gk_key').value.trim();
        if (!k) return msg('Cole a chave primeiro.', 'err');
        const prov = k.startsWith('AIza') || k.startsWith('AQ.') ? 'gemini' : k.startsWith('sk-ant-') ? 'claude' : k.startsWith('sk-') ? 'gpt' : '';
        if (!prov) return msg('Essa chave não parece de nenhuma das três IAs. Gemini começa com AIza ou AQ., GPT com sk- e Claude com sk-ant-.', 'err');
        const r = await sb.rpc('hz_salvar_chave_ia', { p_chave: k });
        if (r.error) return msg(r.error.message, 'err');
        onOk && onOk(prov);
      };
      const off = alvo.querySelector('#gk_off');
      if (off) off.onclick = async () => {
        if (!confirm('Desligar a Secretária? A chave será apagada do cofre.')) return;
        const r = await sb.rpc('hz_salvar_chave_ia', { p_chave: '' });
        if (r.error) return msg(r.error.message, 'err');
        onOk && onOk(null);
      };
    };
    desenhar();
  }

  return { tela, guiaChaves, IAS };
})();
