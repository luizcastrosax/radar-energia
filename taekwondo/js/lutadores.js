// Adversários e atletas: lista numerada por categoria, perfil, ficha técnica e histórico.
import { sb, q, $, $$, app, esc, ic, foto, topo, vazio, campo, opcoes, formulario, confirmar, aviso, folha, fechar, tituloFolha, reduzirFoto, linkAtleta, compartilhar, zap, selo, dataBR, eu } from './nucleo.js?v=202612170200';
import { CLASSES, pesos, FICHA } from './catalogo.js?v=202612170200';
import { marcasDe, resumo, boneco, linhasTec } from './estatistica.js?v=202612170200';
import { novaLuta } from './lutas.js?v=202612170200';

const guarda = t => 'tk-filtro-' + t;
const lerFiltro = t => { try { return JSON.parse(localStorage.getItem(guarda(t))) || {}; } catch { return {}; } };
const CAMPOS = 'id,tipo,nome,equipe,foto,sexo,classe,categoria,ordem,uf';

export async function telaLista(tipo) {
  const adv = tipo === 'adversario', todos = await q(sb.from('tk_lutadores').select(CAMPOS).eq('tipo', tipo).order('ordem', { nullsFirst: false }).order('nome'));
  const f = { sexo: 'M', classe: 'Adulto', categoria: '-58kg', ...lerFiltro(tipo) };
  app.innerHTML = topo(adv ? 'Adversários' : 'Meus atletas', '', `<button class="bt pri" id="novo">${ic('mais').replace('class="i"', 'class="i" width="18"')}Cadastrar</button>`) + '<div class="seg" id="cls" aria-label="Classe"></div><div class="filtros"></div><div id="res"></div>';
  const pinta = () => {
    const ps = [...new Set([...pesos(f.sexo, f.classe), ...todos.filter(l => l.sexo === f.sexo && l.classe === f.classe).map(l => l.categoria)])];
    if (f.categoria !== 'todas' && !ps.includes(f.categoria)) f.categoria = 'todas';
    const n = c => todos.filter(l => l.sexo === f.sexo && l.classe === f.classe && (c === 'todas' || l.categoria === c)).length;
    $('.filtros').innerHTML = [['sexo', 'Sexo', [['M', 'Masculino'], ['F', 'Feminino']]], ['categoria', 'Categoria', [['todas', `Todas (${n('todas')})`], ...ps.map(p => [p, n(p) ? `${p} (${n(p)})` : p])]]].map(([k, r, o]) => `<label class="filtro"><span>${r}</span><select data-k="${k}">${opcoes(o, f[k])}</select></label>`).join('');
    $('#cls').innerHTML = CLASSES.map(c => { const t = todos.filter(l => l.sexo === f.sexo && l.classe === c).length; return `<button data-c="${c}" aria-pressed="${c === f.classe}">${c}${t ? ` (${t})` : ''}</button>`; }).join('');
    const troca = (k, v) => { f[k] = v; try { localStorage.setItem(guarda(tipo), JSON.stringify(f)); } catch {} pinta(); };
    $$('#cls button').forEach(b => b.onclick = () => troca('classe', b.dataset.c));
    $$('.filtros select').forEach(s => s.onchange = () => troca(s.dataset.k, s.value));
    const ls = todos.filter(l => l.sexo === f.sexo && l.classe === f.classe && (f.categoria === 'todas' || l.categoria === f.categoria));
    $('#res').innerHTML = ls.length ? `<ol class="lista">${ls.map((l, i) => `<li class="linha"><a class="item cresce" href="#/l/${l.id}"><span class="ord">${String(l.ordem ?? i + 1).padStart(2, '0')}</span>${foto(l)}<span class="cresce"><b>${esc(l.nome)}</b><span class="fraco peq">${esc([l.equipe, l.uf].filter(Boolean).join(', ') || 'Sem equipe')}${f.categoria === 'todas' ? `, ${esc(l.categoria)}` : ''}</span></span></a>${adv ? '' : `<button class="bt azul" data-lk="${l.id}" aria-label="Enviar link de ${esc(l.nome)}">Enviar link</button>`}</li>`).join('')}</ol>`
      : vazio(adv ? 'Nenhum adversário nesta categoria' : 'Nenhum atleta nesta categoria', adv ? 'Cadastre quem seus atletas podem enfrentar.' : 'Cadastre o atleta para gerar o link dele.');
    $$('[data-lk]').forEach(b => b.onclick = async () => { b.disabled = true; try { abrirLink(await q(sb.from('tk_lutadores').select('*').eq('id', b.dataset.lk).single())); } catch (x) { aviso(x.message); } b.disabled = false; });
  };
  pinta(); $('#novo').onclick = () => editar({ tipo, sexo: f.sexo, classe: f.classe, categoria: f.categoria === 'todas' ? '' : f.categoria });
}

export function editar(l, depois) {
  let nova = l.foto || null; const adv = l.tipo === 'adversario';
  const form = formulario(l.id ? 'Editar cadastro' : adv ? 'Novo adversário' : 'Novo atleta', `
    <label class="linha" style="margin-top:14px;cursor:pointer"><span id="ft">${foto(l)}</span><span class="bt">Escolher foto</span><input type="file" accept="image/*" hidden id="arq"></label>
    ${campo('Nome', 'nome', l.nome, { req: 1, max: 120 })}${campo('Equipe', 'equipe', l.equipe)}
    <div class="duas">${campo('Sexo', 'sexo', l.sexo || 'M', { ops: [['M', 'Masculino'], ['F', 'Feminino']] })}${campo('Classe', 'classe', l.classe || 'Adulto', { ops: CLASSES })}</div>
    <label class="campo"><span>Categoria</span><select name="categoria"></select></label>
    <label class="campo" id="outra" hidden><span>Qual categoria?</span><input name="outra" maxlength="20" placeholder="-58kg"></label>
    <div class="duas">${campo('Estado', 'uf', l.uf, { max: 30, ph: 'AL' })}${campo('Posição na lista', 'ordem', l.ordem, { tipo: 'number', attr: 'min="1" max="999" inputmode="numeric"', ph: '1' })}</div>
    ${campo('Base', 'base', l.base || '', { ops: [['', 'Não informada'], 'Direita atrás', 'Esquerda atrás', 'Troca de base'] })}`, l.id ? 'Salvar' : adv ? 'Cadastrar' : 'Cadastrar e gerar link', async d => {
    const cat = d.categoria === '*' ? d.outra.trim() : d.categoria; if (!cat) throw new Error('Informe a categoria.');
    const r = { tipo: l.tipo, nome: d.nome.trim(), equipe: d.equipe.trim() || null, foto: nova, sexo: d.sexo, classe: d.classe, categoria: cat, uf: d.uf.trim() || null, ordem: d.ordem ? +d.ordem : null, base: d.base || null };
    const s = l.id ? await q(sb.from('tk_lutadores').update(r).eq('id', l.id).select().single()) : await q(sb.from('tk_lutadores').insert({ ...r, criado_por: eu.perfil.id }).select().single());
    fechar(); aviso(l.id ? 'Cadastro salvo' : `${s.nome} cadastrado`);
    if (depois) depois(s); else if (l.id) window.dispatchEvent(new Event('hashchange')); else { location.hash = '#/l/' + s.id; if (s.tipo === 'meu') window.addEventListener('tk-tela', () => abrirLink(s), { once: true }); }
  });
  const cat = form.elements.categoria, enche = v => { const ps = pesos(form.elements.sexo.value, form.elements.classe.value); if (v && v !== '*' && !ps.includes(v)) ps.push(v); cat.innerHTML = opcoes([...ps, ['*', 'Outra']], v || ps[0]); $('#outra', form).hidden = cat.value !== '*'; };
  enche(l.categoria); form.elements.sexo.onchange = form.elements.classe.onchange = () => enche(cat.value); cat.onchange = () => { $('#outra', form).hidden = cat.value !== '*'; };
  $('#arq', form).onchange = async e => { const a = e.target.files[0]; if (!a) return; try { nova = await reduzirFoto(a); $('#ft', form).innerHTML = foto({ foto: nova }); } catch (x) { aviso(x.message); } };
}

export async function telaPerfil(id, aba = 'numeros') {
  const [l, hist, lutas, mk] = await Promise.all([q(sb.from('tk_lutadores').select('*').eq('id', id).maybeSingle()), q(sb.from('tk_historico').select('*').eq('lutador_id', id).order('ano', { ascending: false })), q(sb.from('tk_lutas').select('*').or(`lutador_id.eq.${id},oponente_id.eq.${id}`).order('criado_em', { ascending: false })), marcasDe(id)]);
  if (!l) { app.innerHTML = topo('Cadastro não encontrado', '#/') + '<p class="fraco">Ele pode ter sido excluído.</p>'; return; }
  const meu = l.tipo === 'meu', v = hist.filter(h => h.resultado === 'V').length, abas = [['numeros', 'Números'], ['ficha', 'Ficha'], ['historico', 'Histórico'], ['videos', 'Vídeos'], ['planos', meu ? 'Adversários' : 'Meu plano']];
  app.innerHTML = `<header class="topo"><a class="ic" href="#/${meu ? 'atletas' : 'adversarios'}" aria-label="Voltar">${ic('volta')}</a><span class="cresce"></span><button class="ic" id="ed" aria-label="Editar cadastro">${ic('lapis')}</button><button class="ic" id="ex" aria-label="Excluir cadastro">${ic('lixo')}</button></header>
    <div class="perfil ${meu ? 'meu' : ''}">${foto(l)}<div class="cresce"><h1>${esc(l.nome)}</h1><p class="fraco">${esc([l.equipe, l.uf].filter(Boolean).join(', ') || 'Sem equipe')}</p><p>${esc(l.classe)} ${l.sexo === 'F' ? 'feminino' : 'masculino'}, ${esc(l.categoria)}</p></div></div>
    ${meu ? '<button class="bt azul cheio" id="lk" style="margin-top:16px">Enviar link do atleta</button>' : ''}
    <div class="abas" role="tablist">${abas.map(([k, r]) => `<button role="tab" data-a="${k}" aria-selected="${k === aba}">${r}</button>`).join('')}</div><div id="aba"></div>`;
  $('#ed').onclick = () => editar(l);
  $('#ex').onclick = async () => { if (await confirmar(`Excluir ${l.nome}?`, 'A ficha, o histórico, os vídeos e as marcações dele serão apagados. Não dá para desfazer.', 'Excluir')) { try { await q(sb.from('tk_lutadores').delete().eq('id', id)); aviso('Cadastro excluído'); location.hash = meu ? '#/atletas' : '#/adversarios'; } catch (e) { aviso(e.message); } } };
  if (meu) $('#lk').onclick = () => abrirLink(l);
  const T = { numeros, ficha, historico, videos, planos }, mostra = k => { $$('.abas button').forEach(b => b.setAttribute('aria-selected', b.dataset.a === k)); history.replaceState(null, '', `#/l/${id}/${k}`); T[k](); };
  $$('.abas button').forEach(b => b.onclick = () => mostra(b.dataset.a));
  const el = $('#aba');

  function numeros() {
    const r = resumo(mk.dele), falhas = [...r.linhas].filter(x => x.no).sort((a, b) => b.no - a.no), tot = hist.length;
    el.innerHTML = (r.total ? `<div class="raiox">${boneco(r, meu ? '#2f75ea' : '#e23b45')}<div class="pilha"><div><span class="num">${Math.round(r.ok / r.total * 100)}%</span> de acerto<div class="barra"><i style="width:${r.ok / r.total * 100}%"></i></div></div><p><b>${r.cabeca}</b> pontos na cabeça<br><b>${r.meio}</b> pontos no meio<br><b>${r.faltas}</b> ${r.faltas === 1 ? 'falta cometida' : 'faltas cometidas'}</p></div></div>
      <section class="secao"><h2>O que ele mais usa</h2>${linhasTec(r.linhas)}</section>${falhas.length ? `<section class="secao"><h2>Onde ele falha</h2>${falhas.slice(0, 5).map(x => `<div class="lance"><span class="num txtno" style="min-width:34px">${x.no}</span><span>${esc(x.acao)}</span></div>`).join('')}</section>` : ''}`
      : vazio('Ainda sem números', 'Eles aparecem sozinhos conforme você marca os lances nos vídeos.', '<button class="bt pri" id="nl">Adicionar luta</button>'))
      + (tot ? `<section class="secao"><h2>Resultados registrados</h2><p><span class="num">${Math.round(v / tot * 100)}%</span> de vitórias em ${tot} ${tot === 1 ? 'luta' : 'lutas'}: ${v} ${v === 1 ? 'vitória' : 'vitórias'} e ${tot - v} ${tot - v === 1 ? 'derrota' : 'derrotas'}.</p></section>` : '');
    $('#nl')?.addEventListener('click', () => novaLuta(l));
  }
  function ficha() {
    el.innerHTML = `<button class="bt" id="ef">Editar ficha</button><dl class="ficha">${FICHA.map(([k, r]) => `<dt>${r}</dt><dd class="${l.ficha[k] ? '' : 'sem'}">${esc(l.ficha[k] || 'Não preenchido')}</dd>`).join('')}</dl>`;
    $('#ef').onclick = () => formulario('Ficha técnica', FICHA.map(([k, r]) => campo(r, k, l.ficha[k], { area: 1 })).join(''), 'Salvar ficha', async d => { l.ficha = d; await q(sb.from('tk_lutadores').update({ ficha: d }).eq('id', id)); fechar(); aviso('Ficha salva'); ficha(); });
  }
  function historico() {
    const anos = [...new Set(hist.map(h => h.ano))].sort((a, b) => b - a);
    el.innerHTML = `<button class="bt" id="nh">Adicionar resultado</button>` + (anos.length ? anos.map(a => { const hs = hist.filter(h => h.ano === a); return `<section class="secao"><h2>${a}</h2><ul class="lista">${hs.map(h => `<li><button class="item" data-h="${h.id}"><span class="selo ${h.resultado === 'V' ? 'ok' : ''}">${h.resultado === 'V' ? 'Venceu' : 'Perdeu'}</span><span class="cresce"><b>${esc(h.oponente || 'Oponente não informado')}${h.placar ? ` (${esc(h.placar)})` : ''}</b><span class="fraco peq">${esc([h.evento, h.como].filter(Boolean).join('. '))}</span></span></button></li>`).join('')}</ul></section>`; }).join('') : `<div style="margin-top:16px">${vazio('Nenhum resultado registrado', 'Anote ano a ano contra quem lutou e como ganhou ou perdeu.')}</div>`);
    const form = (h = {}) => {
      const f = formulario(h.id ? 'Editar resultado' : 'Novo resultado', `<div class="duas">${campo('Ano', 'ano', h.ano || new Date().getFullYear(), { tipo: 'number', req: 1, attr: 'min="1980" max="2100" inputmode="numeric"' })}${campo('Resultado', 'resultado', h.resultado || 'V', { ops: [['V', 'Venceu'], ['D', 'Perdeu']] })}</div>${campo('Campeonato', 'evento', h.evento)}${campo('Oponente', 'oponente', h.oponente)}${campo('Placar', 'placar', h.placar, { ph: '2 x 1', max: 30 })}${campo('Como ganhou ou perdeu', 'como', h.como, { area: 1, ph: 'Ex.: virou no 3º round com chute na cabeça' })}`, 'Salvar', async d => {
        const r = { ...d, ano: +d.ano, lutador_id: id }; if (!(r.ano >= 1980 && r.ano <= 2100)) throw new Error('Confira o ano.');
        const s = h.id ? await q(sb.from('tk_historico').update(r).eq('id', h.id).select().single()) : await q(sb.from('tk_historico').insert(r).select().single());
        h.id ? Object.assign(h, s) : hist.unshift(s); fechar(); aviso('Resultado salvo'); historico();
      });
      if (h.id) { f.insertAdjacentHTML('beforeend', '<button type="button" class="bt perigo cheio" style="margin-top:10px">Excluir resultado</button>'); f.lastChild.onclick = async () => { try { await q(sb.from('tk_historico').delete().eq('id', h.id)); hist.splice(hist.indexOf(h), 1); fechar(); aviso('Resultado excluído'); historico(); } catch (e) { aviso(e.message); } }; }
    };
    $('#nh').onclick = () => form(); $$('[data-h]', el).forEach(b => b.onclick = () => form(hist.find(h => h.id === b.dataset.h)));
  }
  function videos() {
    el.innerHTML = `<button class="bt" id="nv">Adicionar luta</button>${lutas.length ? `<ul class="lista" style="margin-top:10px">${lutas.map(x => `<li><a class="item" href="#/luta/${x.id}"><span class="cresce"><b>${esc(x.titulo)}</b><span class="fraco peq">${esc([x.evento, dataBR(x.data)].filter(Boolean).join(', '))}</span></span>${selo(x.status)}</a></li>`).join('')}</ul>` : `<div style="margin-top:16px">${vazio('Nenhuma luta em vídeo', 'Use um link do YouTube, do Google Drive ou um arquivo do aparelho.')}</div>`}`;
    $('#nv').onclick = () => novaLuta(l);
  }
  async function planos() {
    el.innerHTML = '<p class="fraco">Carregando…</p>';
    try {
      const [ops, conf] = await Promise.all([q(sb.from('tk_lutadores').select(CAMPOS).eq('tipo', meu ? 'adversario' : 'meu').eq('sexo', l.sexo).order('nome')), q(sb.from('tk_confrontos').select('meu_id,adversario_id').eq(meu ? 'meu_id' : 'adversario_id', id))]);
      const tem = new Set(conf.map(c => meu ? c.adversario_id : c.meu_id)), ord = [...ops].sort((a, b) => tem.has(b.id) - tem.has(a.id) || (b.categoria === l.categoria) - (a.categoria === l.categoria));
      el.innerHTML = ord.length ? `<p class="fraco">${meu ? 'Escolha o adversário para montar o plano de luta.' : 'Escolha qual atleta seu vai enfrentar este adversário.'}</p><ul class="lista">${ord.map(o => `<li><a class="item" href="#/duelo/${meu ? id : o.id}/${meu ? o.id : id}">${foto(o)}<span class="cresce"><b>${esc(o.nome)}</b><span class="fraco peq">${esc([o.equipe, o.categoria].filter(Boolean).join(', '))}</span></span>${tem.has(o.id) ? '<span class="selo ok">Plano pronto</span>' : ''}</a></li>`).join('')}</ul>` : vazio(meu ? 'Nenhum adversário cadastrado' : 'Nenhum atleta seu cadastrado', 'Cadastre para montar o plano de luta.', `<a class="bt pri" href="#/${meu ? 'adversarios' : 'atletas'}">Ir para o cadastro</a>`);
    } catch (e) { el.innerHTML = `<p class="erro">${esc(e.message)}</p>`; }
  }
  mostra(T[aba] ? aba : 'numeros');
}

function abrirLink(l) {
  const url = linkAtleta(l.token), txt = `Olá, ${l.nome.split(' ')[0]}! Este é o seu link para enviar suas lutas e receber as análises. Ele é só seu, não repasse:`, c = l.consentimento;
  const d = folha(`${tituloFolha('Link de ' + l.nome)}<p class="fraco" style="margin:8px 0 16px">Quem tem este link vê as lutas e os relatórios deste atleta. Envie só para ele ou para o responsável.</p><div class="pilha"><a class="bt azul cheio" target="_blank" rel="noopener" href="${esc(zap(txt + ' ' + url))}">Enviar pelo WhatsApp</a><button class="bt cheio" id="cp">Copiar ou compartilhar</button><button class="bt perigo cheio" id="tr">Trocar o link</button></div>
    <p class="peq fraco" style="margin-top:16px">${c ? (c.maior ? 'Autorização de imagem aceita pelo atleta' : `Autorização dada por ${esc(c.responsavel)}${c.parentesco ? ` (${esc(c.parentesco)})` : ''}`) + `, em ${new Date(c.em).toLocaleDateString('pt-BR')}.` : 'A autorização de imagem ainda não foi aceita. O link pede isso no primeiro acesso.'}</p>`);
  $('#cp', d).onclick = () => compartilhar('Link do atleta', txt, url);
  $('#tr', d).onclick = async () => { if (await confirmar('Trocar o link?', 'O link atual para de funcionar na hora. Você vai precisar enviar o novo.', 'Trocar link')) { try { const t = crypto.randomUUID().replace(/-/g, ''); await q(sb.from('tk_lutadores').update({ token: t }).eq('id', l.id)); l.token = t; aviso('Link trocado'); abrirLink(l); } catch (e) { aviso(e.message); } } };
}
