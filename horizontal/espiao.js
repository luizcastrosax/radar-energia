/* Horizontal Company · Espião de conteúdo (menu "Mais")
   Um só Espião com perfis de configuração (horizontal, igreen, evolucao) em hz_espiao_perfis.
   - Perfil ATIVO: o que o turno da madrugada (Claude, tarefa agendada) varre até a data "ativo_ate".
   - Moldes (hz_espiao_moldes): engenharia reversa do que performa — gancho, ritmo, cores, cortes, estrutura.
   - Roteiros (hz_espiao_roteiros): conteúdo novo no mesmo padrão, para a equipe gravar.
   - Analisar referência: a IA da Secretária (função espiao-hz) decompõe um vídeo/anúncio descrito pela equipe. */
'use strict';
window.ESPIAO = (() => {
  let C, el, PERFIS = [], ver = null, aba = 'moldes', filtroRot = 'ativos';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dataBR = d => d ? new Date(String(d).length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('pt-BR') : '—';
  const linhas = t => String(t || '').split('\n').map(s => s.trim()).filter(Boolean);
  const FONTE = { biblioteca_anuncios: '📣 Biblioteca de Anúncios', web: '🌐 Web', gravacao: '🎥 Gravação', manual: '✍️ Equipe' };
  const ROT_ST = [['rascunho', 'Rascunho'], ['aprovado', 'Aprovado'], ['gravado', 'Gravado'], ['publicado', 'Publicado'], ['descartado', 'Descartado']];
  const admin = () => C.ME?.papel === 'admin';
  const perfil = () => PERFIS.find(p => p.id === ver);

  async function ia(body) {
    const r = await C.sb.functions.invoke('espiao-hz', { body });
    const d = r.data || (await r.error?.context?.json?.().catch(() => null));
    if (!d?.ok) throw new Error(d?.erro || r.error?.message || 'falha na IA');
    return d.dados;
  }

  async function tela(alvo, ctx) {
    el = alvo; C = ctx;
    el.innerHTML = '<div class="empty">Carregando o Espião…</div>';
    const r = await C.sb.from('hz_espiao_perfis').select('*').order('id');
    if (r.error) { el.innerHTML = `<div class="empty">Não foi possível abrir o Espião: ${esc(r.error.message)}</div>`; return; }
    PERFIS = (r.data || []).filter(x => !C.so || C.so.includes(x.id));  // C.so: o Radar Energia abre só o perfil igreen
    if (!ver || !perfil()) ver = (PERFIS.find(p => p.ativo) || PERFIS[0])?.id;
    desenhar();
  }

  async function desenhar() {
    const p = perfil(); if (!p) { el.innerHTML = '<div class="empty">Nenhum perfil cadastrado.</div>'; return; }
    const at = PERFIS.find(x => x.ativo);
    const vencido = at?.ativo_ate && at.ativo_ate < new Date().toISOString().slice(0, 10);
    let qr = C.sb.from('hz_espiao_rodadas').select('perfil,resumo,moldes,roteiros,created_at').order('created_at', { ascending: false }).limit(1);
    if (C.so) qr = qr.eq('perfil', p.id);
    const ult = (await qr).data?.[0];
    el.innerHTML = `<h1>🕵️ Espião</h1>
    <p class="lead">Engenharia reversa do que performa no nicho e roteiros novos no mesmo padrão.</p>
    <div class="chips" id="eperf">${PERFIS.map(x => `<button class="chip ${x.id === ver ? 'on' : ''}" data-p="${x.id}">${x.emoji} ${esc(x.nome)}${x.ativo ? ' <em>ativo</em>' : ''}</button>`).join('')}</div>
    <div class="note ${p.ativo && !vencido ? 'gold' : ''}" style="margin-top:12px">
      ${p.ativo ? (vencido ? `⏸️ A rodada de <b>${esc(p.nome)}</b> terminou em ${dataBR(p.ativo_ate)}. Ative de novo para continuar.` : `🌙 O turno da madrugada está trabalhando em <b>${esc(p.nome)}</b> até <b>${dataBR(p.ativo_ate)}</b>${p.foco?.length ? ` · foco: ${p.foco.map(esc).join(', ')}` : ''}.`)
        : `Este perfil está parado. ${at ? `Agora o Espião trabalha em <b>${esc(at.nome)}</b>.` : ''}`}
      ${ult ? `<br><small>Última varredura: ${dataBR(ult.created_at)} · ${ult.moldes} moldes, ${ult.roteiros} roteiros${ult.resumo ? ' · ' + esc(ult.resumo) : ''}</small>` : '<br><small>Ainda não houve varredura da madrugada.</small>'}
      ${admin() ? `<div style="margin-top:10px"><button class="sm" id="eativar">${p.ativo ? '⚙️ Mudar rodada' : '▶️ Ativar este perfil'}</button></div>` : ''}
    </div>
    <div class="tabs" style="margin:12px 0">${[['moldes', '🧩 Moldes'], ['roteiros', '🎬 Roteiros'], ['analisar', '🔍 Analisar'], ['config', '⚙️ Config']]
      .map(([k, n]) => `<button class="sm ${k === aba ? '' : 'alt'}" data-a="${k}">${n}</button>`).join(' ')}</div>
    <div id="ecorpo"><div class="empty">Carregando…</div></div>`;
    el.querySelectorAll('#eperf .chip').forEach(b => b.onclick = () => { ver = b.dataset.p; desenhar(); });
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { aba = b.dataset.a; desenhar(); });
    const bA = el.querySelector('#eativar'); if (bA) bA.onclick = ativar;
    const corpo = el.querySelector('#ecorpo');
    ({ moldes: telaMoldes, roteiros: telaRoteiros, analisar: telaAnalisar, config: telaConfig }[aba])(corpo, p);
  }

  /* ---------- ativar perfil (admin) ---------- */
  function ativar() {
    const p = perfil(), subs = (p.config.subnichos || []).map(s => s.nome);
    const d = document.querySelector('#dlg'); d.oninput = null;
    d.innerHTML = `<h2 style="margin-top:0">${p.emoji} Rodada: ${esc(p.nome)}</h2>
      <p class="lead">O turno da madrugada passa a varrer só este perfil. Os outros param.</p>
      <label>Por quantos dias?</label>
      <select id="adias">${[3, 7, 14, 30].map(n => `<option value="${n}" ${n === 7 ? 'selected' : ''}>${n} dias</option>`).join('')}</select>
      <label>Foco (deixe tudo desmarcado para todos os sub-nichos)</label>
      <div class="chips" id="afoco">${subs.map(s => `<button type="button" class="chip ${(p.foco || []).includes(s) ? 'on' : ''}" data-s="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div style="display:flex;gap:8px;margin-top:16px"><button id="aok" style="flex:1">Ativar</button><button class="alt" id="ano">Cancelar</button></div>`;
    d.querySelectorAll('#afoco .chip').forEach(b => b.onclick = () => b.classList.toggle('on'));
    d.querySelector('#ano').onclick = () => d.close();
    d.querySelector('#aok').onclick = async () => {
      const foco = [...d.querySelectorAll('#afoco .chip.on')].map(b => b.dataset.s);
      const r = await C.sb.rpc('hz_espiao_ativar', { p_perfil: p.id, p_dias: Number(d.querySelector('#adias').value), p_foco: foco });
      if (r.error) return C.toast(r.error.message);
      d.close(); C.toast(`Espião trabalhando em ${p.nome}`); tela(el, C);
    };
    d.showModal();
  }

  /* ---------- moldes ---------- */
  async function telaMoldes(corpo, p) {
    const r = await C.sb.from('hz_espiao_moldes').select('*').eq('perfil', p.id).neq('status', 'descartado').order('created_at', { ascending: false }).limit(60);
    const ms = r.data || [];
    if (!ms.length) { corpo.innerHTML = `<div class="empty">Nenhum molde ainda para ${esc(p.nome)}.<br>${p.ativo ? 'O turno da madrugada traz os primeiros.' : 'Ative o perfil para o turno da madrugada trabalhar nele.'} Também dá para analisar uma referência agora mesmo.</div>`; return; }
    corpo.innerHTML = ms.map(m => `<div class="card" data-id="${m.id}">
      <div class="top"><div><h3>${esc(m.titulo || 'Molde')}</h3><div class="rz">${esc(m.marca || '')}${m.subnicho ? ' · ' + esc(m.subnicho) : ''} · ${dataBR(m.created_at)}</div></div>${m.nota ? `<b style="color:var(--gold);font-size:18px">${m.nota}/10</b>` : ''}</div>
      <div class="tags"><span class="tag b">${FONTE[m.fonte] || esc(m.fonte)}</span>${m.status === 'salvo' ? '<span class="tag g">⭐ salvo</span>' : ''}${m.criado_por === 'madrugada' ? '<span class="tag">🌙 madrugada</span>' : ''}</div>
      ${m.gancho ? `<p><b>Gancho:</b> ${esc(m.gancho)}</p>` : ''}
      <details><summary style="cursor:pointer;color:var(--neon);font-weight:700;margin:6px 0">Ver o molde completo</summary>
        ${m.resumo ? `<p>${esc(m.resumo)}</p>` : ''}
        ${[['Ritmo', m.ritmo], ['Cores', m.cores], ['Cortes', m.cortes], ['Por que funciona', m.por_que_funciona], ['Sinais de performance', m.sinais]].filter(x => x[1]).map(([k, v]) => `<p><b>${k}:</b> ${esc(v)}</p>`).join('')}
        ${(m.estrutura || []).length ? `<div class="note">${m.estrutura.map(e => `<div style="margin:4px 0"><b>${esc(e.tempo)}</b> · ${esc(e.bloco)}: ${esc(e.o_que_acontece)}</div>`).join('')}</div>` : ''}
        ${m.url ? `<p><a href="${esc(m.url)}" target="_blank" rel="noopener" style="color:var(--neon)">Abrir referência ↗</a></p>` : ''}
      </details>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
        <button class="sm" data-act="rot">🎬 Gerar roteiro</button>
        ${m.status !== 'salvo' ? '<button class="sm alt" data-act="salvar">⭐ Salvar molde</button>' : ''}
        <button class="sm alt" data-act="desc">Descartar</button>
      </div></div>`).join('');
    corpo.onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const m = ms.find(x => x.id == b.closest('.card').dataset.id);
      if (b.dataset.act === 'salvar' || b.dataset.act === 'desc') {
        const r = await C.sb.from('hz_espiao_moldes').update({ status: b.dataset.act === 'salvar' ? 'salvo' : 'descartado' }).eq('id', m.id);
        if (r.error) return C.toast(r.error.message);
        C.toast(b.dataset.act === 'salvar' ? 'Molde salvo' : 'Descartado'); return telaMoldes(corpo, p);
      }
      pedirRoteiro(p, m);
    };
  }

  function pedirRoteiro(p, m) {
    const d = document.querySelector('#dlg'); d.oninput = null;
    d.innerHTML = `<h2 style="margin-top:0">🎬 Roteiro no padrão</h2>
      <p class="lead">${m ? `Molde: <b>${esc(m.titulo)}</b>` : 'Sem molde: a IA usa o melhor padrão do sub-nicho.'}</p>
      <label>Sub-nicho</label><select id="rsub">${(p.config.subnichos || []).map(s => `<option ${m?.subnicho === s.nome ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select>
      <label>Pedido (opcional)</label><textarea id="rped" placeholder="Ex.: lançamento da coleção de verão; mostrar o biquíni vermelho; chamar para o WhatsApp"></textarea>
      <div class="msg" id="rmsg"></div>
      <div style="display:flex;gap:8px;margin-top:12px"><button id="rok" style="flex:1">Gerar com IA</button><button class="alt" id="rno">Fechar</button></div>`;
    d.querySelector('#rno').onclick = () => d.close();
    d.querySelector('#rok').onclick = async ev => {
      const b = ev.target; b.disabled = true; b.textContent = 'Escrevendo…'; d.querySelector('#rmsg').textContent = '';
      try {
        const molde = m ? { titulo: m.titulo, gancho: m.gancho, ritmo: m.ritmo, cores: m.cores, cortes: m.cortes, estrutura: m.estrutura, por_que_funciona: m.por_que_funciona } : null;
        const sub = d.querySelector('#rsub').value;
        const x = await ia({ modo: 'roteiro', perfil: p.id, subnicho: sub, molde, pedido: d.querySelector('#rped').value });
        const r = await C.sb.from('hz_espiao_roteiros').insert({ perfil: p.id, molde_id: m?.id ?? null, subnicho: x.subnicho || sub, titulo: x.titulo || 'Roteiro', gancho: x.gancho, cenas: x.cenas || [], legenda: x.legenda, cta: x.cta, o_que_filmar: x.o_que_filmar, edicao: x.edicao });
        if (r.error) throw new Error(r.error.message);
        d.close(); C.toast('Roteiro pronto'); aba = 'roteiros'; filtroRot = 'ativos'; desenhar();
      } catch (er) { d.querySelector('#rmsg').textContent = er.message; d.querySelector('#rmsg').className = 'msg err'; b.disabled = false; b.textContent = 'Gerar com IA'; }
    };
    d.showModal();
  }

  /* ---------- roteiros ---------- */
  async function telaRoteiros(corpo, p) {
    const r = await C.sb.from('hz_espiao_roteiros').select('*').eq('perfil', p.id).order('created_at', { ascending: false }).limit(80);
    const todos = r.data || [];
    const filtra = f => f === 'ativos' ? todos.filter(x => !['publicado', 'descartado'].includes(x.status)) : todos.filter(x => x.status === f);
    const rs = filtra(filtroRot);
    corpo.innerHTML = `<div class="tabs" style="margin-bottom:10px">${[['ativos', 'Para gravar'], ...ROT_ST.slice(3)].map(([k, n]) => `<button class="sm ${k === filtroRot ? '' : 'alt'}" data-f="${k}">${n} (${filtra(k).length})</button>`).join(' ')}
      <button class="sm alt" id="rnovo">➕ Roteiro sem molde</button></div>
    ${rs.length ? rs.map(x => `<div class="card" data-id="${x.id}">
      <div class="top"><div><h3>${esc(x.titulo)}</h3><div class="rz">${esc(x.subnicho || '')} · ${dataBR(x.created_at)}${x.criado_por === 'madrugada' ? ' · 🌙' : ''}</div></div>
      <select class="rst" style="width:auto;min-height:36px;padding:4px 8px">${ROT_ST.map(([k, n]) => `<option value="${k}" ${k === x.status ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      ${x.gancho ? `<p><b>Gancho (0–3s):</b> ${esc(x.gancho)}</p>` : ''}
      <details><summary style="cursor:pointer;color:var(--neon);font-weight:700;margin:6px 0">Ver roteiro completo</summary>
        ${(x.cenas || []).map(c => `<div class="note" style="margin:6px 0"><b>${esc(c.tempo)}</b>${c.fala ? `<br>🗣️ ${esc(c.fala)}` : ''}${c.tela ? `<br>📱 ${esc(c.tela)}` : ''}${c.corte ? `<br>✂️ ${esc(c.corte)}` : ''}</div>`).join('')}
        ${[['🎥 O que filmar', x.o_que_filmar], ['🎛️ Edição', x.edicao], ['✍️ Legenda', x.legenda], ['👉 CTA', x.cta]].filter(y => y[1]).map(([k, v]) => `<p><b>${k}:</b><br>${esc(v).replace(/\n/g, '<br>')}</p>`).join('')}
        <label>Resultado depois de publicado</label><textarea class="rres" placeholder="Visualizações, mensagens, vendas… isso ensina o próximo molde">${esc(x.resultado || '')}</textarea>
      </details>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="sm alt" data-act="copiar">📋 Copiar / enviar</button><button class="sm alt" data-act="salvarres">Salvar resultado</button></div>
    </div>`).join('') : '<div class="empty">Nenhum roteiro aqui.</div>'}`;
    corpo.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filtroRot = b.dataset.f; telaRoteiros(corpo, p); });
    corpo.querySelector('#rnovo').onclick = () => pedirRoteiro(p, null);
    corpo.querySelectorAll('.rst').forEach(s => s.onchange = async () => {
      const r = await C.sb.from('hz_espiao_roteiros').update({ status: s.value }).eq('id', s.closest('.card').dataset.id);
      C.toast(r.error ? r.error.message : 'Status atualizado'); telaRoteiros(corpo, p);
    });
    corpo.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
      const card = b.closest('.card'), x = todos.find(y => y.id == card.dataset.id);
      if (b.dataset.act === 'salvarres') {
        const r = await C.sb.from('hz_espiao_roteiros').update({ resultado: card.querySelector('.rres').value }).eq('id', x.id);
        return C.toast(r.error ? r.error.message : 'Resultado salvo');
      }
      const txt = `🎬 ${x.titulo}\n\nGANCHO (0–3s): ${x.gancho || ''}\n\n${(x.cenas || []).map(c => `[${c.tempo}]\nFala: ${c.fala || '—'}\nTela: ${c.tela || '—'}\nCorte: ${c.corte || '—'}`).join('\n\n')}\n\nO QUE FILMAR:\n${x.o_que_filmar || ''}\n\nEDIÇÃO:\n${x.edicao || ''}\n\nLEGENDA:\n${x.legenda || ''}\n\nCTA: ${x.cta || ''}`;
      if (navigator.share) { try { await navigator.share({ title: x.titulo, text: txt }); return; } catch (_) { /* cancelado: copia */ } }
      try { await navigator.clipboard.writeText(txt); C.toast('Roteiro copiado'); } catch (_) { C.toast('Não foi possível copiar'); }
    });
  }

  /* ---------- analisar referência (IA) ---------- */
  function telaAnalisar(corpo, p) {
    corpo.innerHTML = `<p class="lead">Viu um vídeo ou anúncio que está performando? Descreva aqui e a IA faz a engenharia reversa e salva o molde em <b>${esc(p.nome)}</b>.</p>
      <label>Link (opcional)</label><input id="nurl" placeholder="https://www.instagram.com/reel/…">
      <label>Sub-nicho</label><select id="nsub">${(p.config.subnichos || []).map(s => `<option>${esc(s.nome)}</option>`).join('')}</select>
      <label>O que acontece no vídeo</label>
      <textarea id="ntxt" style="min-height:160px" placeholder="Cole a legenda, o texto que aparece na tela e o que é falado. Descreva os primeiros 3 segundos, os cortes, as cores e quantos likes/comentários tinha."></textarea>
      <div class="note">🎥 Tem a gravação de tela? Mande no chat com o Claude: ele assiste, transcreve e grava o molde aqui.</div>
      <div class="msg" id="nmsg"></div>
      <button id="nok" style="width:100%;margin-top:10px">🔍 Fazer engenharia reversa</button>
      <div id="nres"></div>`;
    corpo.querySelector('#nok').onclick = async ev => {
      const b = ev.target, msg = corpo.querySelector('#nmsg'); b.disabled = true; b.textContent = 'Analisando…'; msg.textContent = '';
      const url = corpo.querySelector('#nurl').value.trim() || null, sub = corpo.querySelector('#nsub').value;
      try {
        const x = await ia({ modo: 'decompor', perfil: p.id, subnicho: sub, url, texto: corpo.querySelector('#ntxt').value });
        const nota = Number(x.nota);
        const r = await C.sb.from('hz_espiao_moldes').insert({ perfil: p.id, subnicho: x.subnicho || sub, fonte: 'manual', url, marca: x.marca, titulo: x.titulo || 'Referência', resumo: x.resumo, gancho: x.gancho, ritmo: x.ritmo, cores: x.cores, cortes: x.cortes, estrutura: x.estrutura || [], por_que_funciona: x.por_que_funciona, sinais: x.sinais, nota: nota >= 1 && nota <= 10 ? Math.round(nota) : null });
        if (r.error) throw new Error(/duplicate/.test(r.error.message) ? 'Esse link já foi analisado neste perfil.' : r.error.message);
        C.toast('Molde salvo'); aba = 'moldes'; desenhar();
      } catch (er) { msg.textContent = er.message; msg.className = 'msg err'; b.disabled = false; b.textContent = '🔍 Fazer engenharia reversa'; }
    };
  }

  /* ---------- configuração do perfil ---------- */
  function telaConfig(corpo, p) {
    const c = p.config || {}, ro = admin() ? '' : 'readonly';
    const subs = (c.subnichos || []).map(s => [s.nome, s.tipo, s.foco, s.angulo].map(v => v || '').join(' | ')).join('\n');
    const campo = (id, rot, v, ajuda = '') => `<label>${rot}</label><input id="${id}" value="${esc(v)}" ${ro}>${ajuda ? `<small style="color:var(--mute)">${ajuda}</small>` : ''}`;
    const lista = (id, rot, arr, ph) => `<label>${rot} <small>(um por linha)</small></label><textarea id="${id}" ${ro} placeholder="${esc(ph)}">${esc((arr || []).join('\n'))}</textarea>`;
    corpo.innerHTML = `${admin() ? '' : '<div class="note">Só o administrador edita a configuração.</div>'}
      <label>Nome do perfil</label><input id="cnome" value="${esc(p.nome)}" ${ro}>
      ${campo('cmarca', 'Marca', c.marca)}${campo('cobj', 'Objetivo', c.objetivo)}${campo('cpub', 'Público / região', c.publico)}${campo('ctom', 'Tom de voz', c.tom)}
      <label>Sub-nichos <small>(um por linha: nome | tipo | foco | ângulo)</small></label><textarea id="csubs" style="min-height:150px" ${ro}>${esc(subs)}</textarea>
      ${lista('cpal', 'Palavras-chave da busca', c.palavras_chave, 'moda praia\nfardamento')}
      ${lista('ccon', 'Concorrentes para espionar', c.concorrentes, '@perfil_do_concorrente ou nome da página no Facebook')}
      ${lista('cref', 'Referências que você admira (qualquer nicho)', c.referencias, '@perfil ou link')}
      ${lista('cres', 'Restrições (o Espião nunca faz)', c.restricoes, '')}
      ${lista('cmet', 'Como medir sucesso', c.metricas, '')}
      ${admin() ? '<button id="csalvar" style="width:100%;margin-top:14px">Salvar configuração</button>' : ''}`;
    const bs = corpo.querySelector('#csalvar'); if (!bs) return;
    bs.onclick = async () => {
      const v = id => corpo.querySelector(id).value.trim();
      const subnichos = linhas(v('#csubs')).map(l => { const [nome, tipo, foco, angulo] = l.split('|').map(s => s.trim()); const ant = (c.subnichos || []).find(s => s.nome === nome) || {}; return { ...ant, nome, tipo: tipo || '', foco: foco || '', angulo: angulo || '' }; }).filter(s => s.nome);
      const config = { ...c, marca: v('#cmarca'), objetivo: v('#cobj'), publico: v('#cpub'), tom: v('#ctom'), subnichos,
        palavras_chave: linhas(v('#cpal')), concorrentes: linhas(v('#ccon')), referencias: linhas(v('#cref')), restricoes: linhas(v('#cres')), metricas: linhas(v('#cmet')) };
      const r = await C.sb.from('hz_espiao_perfis').update({ nome: v('#cnome') || p.nome, config, atualizado_em: new Date().toISOString() }).eq('id', p.id);
      if (r.error) return C.toast(r.error.message);
      C.toast('Configuração salva'); tela(el, C);
    };
  }

  return { tela };
})();
