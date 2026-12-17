// Fila de lutas e cadastro de vídeo.
import { sb, q, $, $$, app, esc, topo, vazio, campo, opcoes, formulario, fechar, aviso, selo, dataBR, lerTempo, ic } from './nucleo.js?v=202612170200';
import { lerLink, guardarLocal } from './video.js?v=202612170200';
export async function telaLutas() {
  const ls = await q(sb.from('tk_lutas').select('id,titulo,evento,data,status,origem,criado_em,lutador:tk_lutadores!tk_lutas_lutador_id_fkey(nome,tipo)').order('criado_em', { ascending: false }).limit(300));
  let f = 'todas'; const F = [['todas', 'Todas'], ['recebida', 'Novas'], ['em_analise', 'Em análise'], ['concluida', 'Analisadas']];
  app.innerHTML = topo('Lutas', '', `<button class="bt pri" id="novo">${ic('mais').replace('class="i"', 'class="i" width="18"')}Adicionar</button>`) + '<div class="seg"></div><div id="res"></div>';
  const pinta = () => {
    $('.seg').innerHTML = F.map(([k, r]) => `<button data-k="${k}" aria-pressed="${k === f}">${r}${k === 'todas' ? '' : ` ${ls.filter(l => l.status === k).length}`}</button>`).join('');
    $$('.seg button').forEach(b => b.onclick = () => { f = b.dataset.k; pinta(); });
    const v = ls.filter(l => f === 'todas' || l.status === f);
    $('#res').innerHTML = v.length ? `<ul class="lista">${v.map(itemLuta).join('')}</ul>` : vazio('Nenhuma luta aqui', f === 'todas' ? 'Adicione a primeira ou envie o link para um atleta mandar a dele.' : 'Mude o filtro para ver as outras.');
  };
  pinta(); $('#novo').onclick = () => novaLuta();
}
export const itemLuta = l => `<li><a class="item" href="#/luta/${l.id}"><span class="cresce"><b>${esc(l.titulo)}</b><span class="fraco peq">${esc([l.lutador?.nome, l.origem === 'atleta' ? 'enviada pelo atleta' : '', dataBR(l.data)].filter(Boolean).join(', '))}</span></span>${selo(l.status)}</a></li>`;

export async function novaLuta(quem, ed) {
  let todos; try { todos = await q(sb.from('tk_lutadores').select('id,nome,tipo,categoria').order('nome')); } catch (e) { return aviso(e.message); }
  if (!todos.length) return aviso('Cadastre um lutador antes de adicionar a luta');
  const grupo = t => todos.filter(l => l.tipo === t).map(l => [l.id, `${l.nome} (${l.categoria})`]), sel = (nome, v, extra = '') => `<select name="${nome}">${extra}<optgroup label="Adversários">${opcoes(grupo('adversario'), v)}</optgroup><optgroup label="Meus atletas">${opcoes(grupo('meu'), v)}</optgroup></select>`;
  let arq = null; const l = ed || {};
  const f = formulario(ed ? 'Dados da luta' : 'Adicionar luta', `
    <label class="campo"><span>Quem você vai estudar</span>${sel('lutador_id', l.lutador_id || quem?.id)}</label>
    <label class="campo"><span>Contra quem</span>${sel('oponente_id', l.oponente_id, '<option value="">Outro (digitar nome)</option>')}</label>
    <div id="on">${campo('Nome do oponente', 'oponente_nome', l.oponente_nome)}</div>
    ${ed ? '' : `${campo('Link do vídeo', 'url', '', { tipo: 'url', max: 500, ph: 'YouTube ou Google Drive' })}<label class="linha" style="margin-top:10px"><span class="fraco">ou</span><span class="bt cresce" id="na">Usar vídeo do aparelho</span><input type="file" accept="video/*" hidden id="arq"></label><p class="peq fraco" style="margin-top:6px">Com YouTube ou arquivo do aparelho, tocar num lance leva o vídeo até ele.</p>`}
    <div class="duas">${campo('Campeonato', 'evento', l.evento)}${campo('Data', 'data', l.data, { tipo: 'date' })}</div>`, ed ? 'Salvar' : 'Adicionar e analisar', async d => {
    if (d.lutador_id === d.oponente_id) throw new Error('Escolha dois lutadores diferentes.');
    const n = id => todos.find(x => x.id === id)?.nome, op = n(d.oponente_id) || d.oponente_nome.trim() || 'oponente';
    const r = { lutador_id: d.lutador_id, oponente_id: d.oponente_id || null, oponente_nome: d.oponente_id ? null : d.oponente_nome.trim() || null, titulo: `${n(d.lutador_id)} x ${op}`.slice(0, 160), evento: d.evento.trim() || null, data: d.data || null };
    if (ed) { if (ed.origem === 'atleta') delete r.titulo; await q(sb.from('tk_lutas').update(r).eq('id', ed.id)); fechar(); aviso('Luta salva'); window.dispatchEvent(new Event('hashchange')); return; }
    if (arq) Object.assign(r, { fonte: 'arquivo', arquivo_nome: arq.name.slice(0, 200) });
    else { const k = lerLink(d.url); if (!k) throw new Error('Cole um link do YouTube ou do Google Drive, ou escolha um vídeo do aparelho.'); Object.assign(r, { fonte: k.fonte, url: k.url }); }
    const s = await q(sb.from('tk_lutas').insert(r).select().single()); if (arq) guardarLocal(s.id, arq);
    fechar(); location.hash = '#/luta/' + s.id;
  });
  const op = f.elements.oponente_id, v = () => { $('#on', f).hidden = !!op.value; }; op.onchange = v; v();
  if (!ed) $('#arq', f).onchange = e => { arq = e.target.files[0] || null; $('#na', f).textContent = arq ? arq.name : 'Usar vídeo do aparelho'; };
}
