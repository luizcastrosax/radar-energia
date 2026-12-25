// Pátio, entrada, ficha do veículo, saída e histórico.
import * as B from './base.js';
import { S, api, admin, agora, atualizar, aviso, folha, fecharFolha, instalado, adiado, campo, dinheiro, escolha, vazio } from './nucleo.js';
const { esc, reais } = B;
const acha = id => S.dados.patio.find(m => m.id === Number(id)) || S.cache.hist?.find(m => m.id === Number(id));
const total = m => m.estadia == null ? null : Number(m.estadia) + B.somaServicos(m);
const semPreco = () => S.dados.tarifas.every(t => ['hora1', 'fixo', 'diaria', 'pernoite'].every(k => t[k] == null));

function mapa() {
  const d = S.dados, ocup = new Map(d.patio.filter(m => m.vaga).map(m => [m.vaga, m])), res = new Map(d.reservadas.map(r => [r.vaga, r.nome]));
  return `<div class="mapa" role="group" aria-label="Mapa de vagas">${Array.from({ length: d.config.vagas }, (_, i) => {
    const n = i + 1, m = ocup.get(n), r = res.get(n);
    return m ? `<button class="vaga cheia ${m.chamado_em ? 'chama' : ''}" data-a="ficha" data-id="${m.id}" aria-label="Vaga ${n}, ocupada por ${m.placa}"><small>${n}</small><b>${esc(m.placa.slice(-4))}</b></button>`
      : `<button class="vaga ${r ? 'reserva' : ''}" data-a="nova" data-vaga="${n}" aria-label="Vaga ${n}, ${r ? 'reservada para ' + esc(r) : 'livre'}"><b>${n}</b>${r ? '<small>mensal</small>' : ''}</button>`;
  }).join('')}</div>`;
}
export function lista() {
  const q = B.limpaPlaca(S.busca), t = S.busca.trim().toLowerCase();
  const l = S.dados.patio.filter(m => !t || (q && m.placa.includes(q)) || m.modelo.toLowerCase().includes(t) || String(m.numero) === t).sort((a, b) => (b.chamado_em ? 1 : 0) - (a.chamado_em ? 1 : 0));
  if (!l.length) return t ? vazio('Nenhum veículo encontrado no pátio.', 'Se ele já saiu, procure em Mais › Histórico.') : vazio('Pátio vazio.', 'Toque em Nova entrada para registrar o primeiro veículo.');
  return `<ul class="linhas">${l.map(m => `<li><button data-a="ficha" data-id="${m.id}" class="linha ${m.chamado_em ? 'chama' : ''}">${B.placaHtml(m.placa)}
    <span class="meio"><strong>${esc(m.modelo || B.CAT[m.categoria])}</strong><small>${m.chamado_em ? `Cliente a caminho desde ${B.hora(m.chamado_em)}` : `${B.duracao(m.entrada, agora())}${m.vaga ? ` · vaga ${m.vaga}` : ''} · ${B.MODO[m.modalidade].toLowerCase()}`}</small></span>
    <span class="fim">${m.modalidade === 'mensalista' && !m.servicos.length ? 'Mensal' : reais(total(m))}</span></button></li>`).join('')}</ul>`;
}
export function telaPatio() {
  const d = S.dados, carros = d.patio.filter(m => m.categoria !== 'moto').length, motos = d.patio.length - carros, livres = Math.max(0, d.config.vagas - carros);
  return `<header class="topo"><div><h1>Pátio</h1><p>${carros} de ${d.config.vagas} vagas ocupadas${motos ? ` · ${motos} moto${motos > 1 ? 's' : ''}` : ''}</p></div><div class="livres ${livres ? '' : 'lotado'}"><strong>${livres || 'Lotado'}</strong>${livres ? `<span>livre${livres > 1 ? 's' : ''}</span>` : ''}</div></header>
  ${admin() && d.pendentes ? `<div class="recado"><p><strong>${d.pendentes === 1 ? '1 funcionário espera' : `${d.pendentes} funcionários esperam`} a sua liberação.</strong></p><button class="bt mini" data-a="ir" data-tela="equipe">Ver cadastro</button></div>` : ''}
  ${!instalado() && !adiado.sim() ? '<div class="recado baixar"><p><strong>Baixe o Parada 10 neste aparelho.</strong> Abre como aplicativo, com ícone próprio.</p><button class="bt mini" data-a="instalar">Baixar aplicativo</button><button class="bt mini fantasma" data-a="adiar">Agora não</button></div>' : ''}
  ${semPreco() ? `<div class="recado"><p><strong>Os preços ainda não foram cadastrados.</strong> Até lá, o valor é digitado em cada saída.</p>${admin() && !S.teste ? '<button class="bt mini" data-a="ir" data-tela="precos">Cadastrar preços</button>' : ''}</div>` : ''}
  <div class="busca"><input id="busca" type="search" placeholder="Buscar placa, modelo ou nº do ticket" aria-label="Buscar no pátio" value="${esc(S.busca)}" autocomplete="off" autocapitalize="characters"><button class="bt" data-a="nova">Nova entrada</button></div>
  <div class="patio-grade"><section class="asfalto">${mapa()}</section><section id="lista">${lista()}</section></div>`;
}

const resumoPreco = () => { const f = document.querySelector('#f-entrada'); if (!f) return; const c = f.categoria.value, m = f.modalidade.value, t = S.dados.tarifas.find(x => x.categoria === c); document.getElementById('regra').textContent = B.regraPreco(m, t, S.dados.config.tolerancia) || 'Preço ainda não cadastrado: o valor será digitado na saída.'; };
export function nova({ vaga = '' } = {}) {
  const ocup = new Set(S.dados.patio.filter(m => m.categoria !== 'moto').map(m => m.vaga));
  const livres = Array.from({ length: S.dados.config.vagas }, (_, i) => i + 1).filter(n => !ocup.has(n));
  const padrao = S.dados.tarifas[0], modo = ['hora', 'fixo', 'diaria'].find(k => padrao[k === 'hora' ? 'hora1' : k] != null) || 'hora';
  const d = folha('Nova entrada', `<form id="f-entrada" data-f="entrada" novalidate>
    <label class="campo placa-campo"><span>Placa</span><input name="placa" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="10" placeholder="ABC1D23" required><small id="dica-placa"></small></label>
    <div class="dois">${campo('Modelo e cor', 'modelo', '', 'maxlength="60" placeholder="Onix prata" autocomplete="off"')}${campo('WhatsApp do cliente', 'whatsapp', '', 'type="tel" inputmode="tel" placeholder="(82) 99999-9999" autocomplete="off"')}</div>
    ${escolha('Veículo', 'categoria', Object.entries(B.CAT), 'carro')}
    ${escolha('Cobrança', 'modalidade', Object.entries(B.MODO), modo)}<p class="nota" id="regra"></p>
    <div class="dois"><label class="campo"><span>Vaga</span><select name="vaga"><option value="">Sem vaga definida</option>${livres.map(n => `<option ${String(n) === String(vaga) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${campo('Observação', 'obs', '', 'maxlength="300" placeholder="Risco na porta, chave na portaria" autocomplete="off"')}</div>
    <button class="bt largo">Registrar entrada</button></form>`);
  d.querySelector('[name=placa]').focus(); resumoPreco();
}
let ultimaBusca = '';
export async function placaDigitada(i) {
  const p = B.limpaPlaca(i.value); if (i.value !== p) i.value = p;
  const dica = document.getElementById('dica-placa'), f = i.form; if (!dica) return;
  dica.textContent = ''; if (p.length < 7 || p === ultimaBusca) { ultimaBusca = p; return; }
  ultimaBusca = p;
  if (S.dados.patio.some(m => m.placa === p)) { dica.textContent = 'Este veículo já está no pátio.'; return; }
  try {
    const r = await api('buscar_placa', { placa: p }); if (B.limpaPlaca(i.value) !== p || !i.isConnected) return;
    const k = r.mensalista, u = r.ultima, põe = (n, v) => { if (v && !f[n].value) f[n].value = v; }, tel = v => v ? v.replace(/^55/, '') : '';
    põe('modelo', u?.modelo); põe('whatsapp', tel(k?.whatsapp || u?.whatsapp)); if (k || u) f.categoria.value = (k || u).categoria;
    if (k) { f.modalidade.value = 'mensalista'; if (k.vaga && !f.vaga.value && [...f.vaga.options].some(o => o.value === String(k.vaga))) f.vaga.value = k.vaga; }
    else if (u && u.modalidade !== 'mensalista') f.modalidade.value = u.modalidade;
    dica.textContent = k ? `Mensalista: ${k.nome}` : u ? `Cliente conhecido. Última visita em ${B.dia(u.entrada)}.` : B.placaPadrao(p) ? 'Primeira visita.' : 'Placa fora do padrão brasileiro. Confira antes de registrar.';
    resumoPreco();
  } catch { /* a busca é só um atalho; a entrada segue sem ela */ }
}
export { resumoPreco };

const textoEntrada = m => { const c = S.dados.config, t = { ...S.dados.tarifas.find(x => x.categoria === m.categoria) };
  return [`*${c.nome}*`, `Ticket nº ${m.numero}`, '', `Placa: ${B.placaBonita(m.placa)}${m.modelo ? ` (${m.modelo})` : ''}`, `Entrada: ${B.diaHora(m.entrada)}`, m.vaga && `Vaga: ${m.vaga}`, B.regraPreco(m.modalidade, t, c.tolerancia), '', 'Acompanhe o valor e avise quando vier buscar o carro:', B.linkTicket(m), c.msg_entrada && '\n' + c.msg_entrada].filter(x => x || x === '').join('\n'); };
const textoSaida = m => { const c = S.dados.config;
  return [`*${c.nome}*`, `Recibo do ticket nº ${m.numero}`, '', `Placa: ${B.placaBonita(m.placa)}`, `Entrada: ${B.diaHora(m.entrada)}`, `Saída: ${B.diaHora(m.saida)}`, ...m.servicos.map(s => `${s.nome}: ${reais(s.preco)}`), Number(m.desconto) ? `Desconto: ${reais(m.desconto)}` : null, `Total: ${reais(m.total)}${m.forma ? ` (${B.FORMA[m.forma]})` : ''}`, '', B.linkTicket(m), c.msg_saida && '\n' + c.msg_saida].filter(x => x || x === '').join('\n'); };
const botoesZap = m => m.whatsapp ? `<button class="bt zap largo" data-a="zap" data-id="${m.id}">${m.status === 'aberto' ? 'Enviar ticket' : 'Enviar recibo'} no WhatsApp</button>` : `<p class="nota">Sem WhatsApp cadastrado. ${m.status === 'aberto' ? 'Inclua o número em Editar dados para enviar o ticket.' : ''}</p>`;
export const guarda = m => { S.cache.hist = [m, ...(S.cache.hist || []).filter(x => x.id !== m.id)]; };
export const zap = id => { const m = acha(id); B.abrirZap(m.whatsapp, m.status === 'aberto' ? textoEntrada(m) : textoSaida(m)); };

export async function salvarEntrada(p) {
  const m = await api('entrada', p); guarda(m);
  folha('Entrada registrada', `<div class="feito">${B.placaHtml(m.placa, 'grande')}<p>Ticket nº ${m.numero} · ${B.hora(m.entrada)}${m.vaga ? ` · vaga ${m.vaga}` : ''}</p></div>${botoesZap(m)}<button class="bt claro largo" data-a="nova">Registrar outra entrada</button><button class="bt fantasma largo" data-a="fechar">Voltar ao pátio</button>`);
  await atualizar();
}
export function ficha(id) {
  const m = acha(id); if (!m) return fecharFolha();
  const aberto = m.status === 'aberto', srv = S.dados.servicos;
  folha(`Ticket nº ${m.numero}`, `<div class="feito">${B.placaHtml(m.placa, 'grande')}<p>${esc(m.modelo || B.CAT[m.categoria])}${m.vaga ? ` · vaga ${m.vaga}` : ''}</p></div>
  ${m.chamado_em && aberto ? `<div class="recado"><p><strong>Cliente a caminho.</strong> Avisou às ${B.hora(m.chamado_em)}.</p></div>` : ''}
  <dl class="dados"><div><dt>Entrada</dt><dd>${B.diaHora(m.entrada)} · ${esc(m.op_entrada || '')}</dd></div>${m.saida ? `<div><dt>${m.status === 'cancelado' ? 'Cancelado' : 'Saída'}</dt><dd>${B.diaHora(m.saida)} · ${esc(m.op_saida || '')}</dd></div>` : ''}
  <div><dt>Permanência</dt><dd>${B.duracao(m.entrada, m.saida || agora())}</dd></div>
  <div><dt>${B.MODO[m.modalidade]}</dt><dd>${m.modalidade === 'mensalista' ? 'Incluído' : reais(m.estadia)}</dd></div>
  ${m.servicos.map(s => `<div><dt>${esc(s.nome)}</dt><dd>${reais(s.preco)}${aberto ? ` <button class="link" data-a="tirar-servico" data-id="${m.id}" data-s="${s.id}">Remover</button>` : ''}</dd></div>`).join('')}
  ${Number(m.desconto) ? `<div><dt>Desconto</dt><dd>− ${reais(m.desconto)}</dd></div>` : ''}${m.motivo ? `<div><dt>Motivo</dt><dd>${esc(m.motivo)}</dd></div>` : ''}
  <div class="total"><dt>${aberto ? 'Total agora' : m.status === 'cancelado' ? 'Cancelado' : 'Total pago'}</dt><dd>${m.status === 'cancelado' ? '—' : reais(aberto ? total(m) : m.total)}</dd></div>
  ${m.obs ? `<div><dt>Observação</dt><dd>${esc(m.obs)}</dd></div>` : ''}</dl>
  ${aberto ? `<button class="bt largo" data-a="saida" data-id="${m.id}">Registrar saída</button>` : ''}${m.status === 'cancelado' ? '' : botoesZap(m)}
  ${aberto && srv.length ? `<form class="em-linha" data-f="servico" data-id="${m.id}"><label class="campo"><span>Lavagem ou serviço</span><select name="servico">${srv.map(s => `<option value="${s.id}" data-preco="${s.preco ?? ''}">${esc(s.nome)} (${reais(s.preco)})</option>`).join('')}</select></label>${dinheiro('Valor', 'preco', '', srv[0].preco == null ? '' : 'disabled')}<button class="bt claro">Incluir</button></form>` : ''}
  <div class="acoes">${m.status === 'cancelado' ? '' : `<button class="bt claro" data-a="ver-ticket" data-id="${m.id}">Ver como o cliente vê</button>`}${aberto ? `<button class="bt claro" data-a="editar" data-id="${m.id}">Editar dados</button>` : ''}
  ${admin() && m.status !== 'cancelado' ? `<button class="bt perigo" data-a="corrigir" data-id="${m.id}">${aberto ? 'Cancelar entrada' : 'Desfazer saída'}</button>` : ''}</div>`);
}
export const verTicket = id => { const m = acha(id); folha('Tela do cliente', `<p class="nota">É esta a tela que abre no celular do cliente. O botão funciona de verdade: o aviso chega no pátio.</p><iframe class="celular" title="Ticket do cliente" src="${esc(B.linkTicket(m))}"></iframe><button class="bt claro largo" data-a="ficha" data-id="${m.id}">Voltar à ficha</button>`); };
export function editar(id) {
  const m = acha(id), ocup = new Set(S.dados.patio.filter(x => x.id !== m.id && x.categoria !== 'moto').map(x => x.vaga));
  folha('Editar dados', `<form data-f="editar" data-id="${id}">${campo('Placa', 'placa', m.placa, 'data-placa autocapitalize="characters" maxlength="10" autocomplete="off" required')}${campo('Modelo e cor', 'modelo', m.modelo, 'maxlength="60"')}${campo('WhatsApp do cliente', 'whatsapp', m.whatsapp.replace(/^55/, ''), 'type="tel"')}
  <label class="campo"><span>Vaga</span><select name="vaga"><option value="">Sem vaga definida</option>${Array.from({ length: S.dados.config.vagas }, (_, i) => i + 1).filter(n => !ocup.has(n)).map(n => `<option ${n === m.vaga ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${campo('Observação', 'obs', m.obs, 'maxlength="300"')}<button class="bt largo">Salvar alterações</button></form>`);
}
export const corrigir = id => { const m = acha(id), ab = m.status === 'aberto'; folha(ab ? 'Cancelar entrada' : 'Desfazer saída', `<p>${ab ? `O veículo ${esc(m.placa)} sai do pátio sem cobrança.` : `O veículo ${esc(m.placa)} volta ao pátio e ${reais(m.total)} é estornado do caixa.`} Fica registrado no seu painel.</p><form data-f="corrigir" data-id="${id}" data-tipo="${ab ? 'cancelar' : 'reabrir'}">${campo('Motivo', 'motivo', '', 'maxlength="200" required')}<button class="bt perigo largo">${ab ? 'Cancelar entrada' : 'Desfazer saída'}</button></form>`); };

// ── Saída ──
let sim = null;
export async function saida(id) {
  sim = await api('simular', { id: Number(id) });
  if (!sim) { fecharFolha(); await atualizar(); throw new Error('Este veículo já saiu do pátio.'); }
  const m = sim.mov, podeDesconto = admin() || S.dados.config.desconto_operador;
  folha('Registrar saída', `<form id="f-saida" data-f="saida" data-id="${id}" novalidate><div class="feito">${B.placaHtml(m.placa, 'grande')}<p>${esc(m.modelo || B.CAT[m.categoria])} · ${B.duracao(m.entrada, agora())}</p></div>
  ${m.modalidade === 'mensalista' ? '<input type="hidden" name="modalidade" value="mensalista">' : escolha('Cobrança', 'modalidade', ['hora', 'fixo', 'diaria', 'pernoite'].map(k => [k, B.MODO[k]]), m.modalidade)}
  <div id="manual">${dinheiro('Valor da estadia', 'valor_manual', '', '', 'Este preço ainda não está na tabela.')}</div>
  <dl class="dados" id="conta"></dl>
  ${podeDesconto ? `<details><summary>Dar desconto</summary><div class="dois">${dinheiro('Desconto', 'desconto')}${campo('Motivo', 'motivo', '', 'maxlength="200"')}</div></details>` : ''}
  <div id="pagar">${escolha('Pagamento', 'forma', Object.entries(B.FORMA), '')}<div id="troco" hidden>${dinheiro('Recebido em dinheiro', 'recebido')}<p class="nota" id="t-valor"></p></div></div>
  <button class="bt largo" id="confirma">Confirmar saída</button></form>`);
  conta();
}
export function conta() {
  const f = document.getElementById('f-saida'); if (!f || !sim) return null;
  const m = sim.mov, modo = f.modalidade.value, auto = sim.valores[modo], man = Number(B.numero(f.valor_manual.value) || 0), est = auto == null ? man : Number(auto), srv = B.somaServicos(m), desc = Number(B.numero(f.desconto?.value) || 0), tot = Math.round((est + srv - desc) * 100) / 100;
  document.getElementById('manual').hidden = auto != null;
  document.getElementById('conta').innerHTML = `<div><dt>Estadia</dt><dd>${modo === 'mensalista' ? 'Incluída' : reais(est)}</dd></div>${m.servicos.map(s => `<div><dt>${esc(s.nome)}</dt><dd>${reais(s.preco)}</dd></div>`).join('')}${desc ? `<div><dt>Desconto</dt><dd>− ${reais(desc)}</dd></div>` : ''}<div class="total"><dt>Total</dt><dd>${reais(tot)}</dd></div>`;
  document.getElementById('pagar').hidden = tot <= 0;
  const din = f.forma.value === 'dinheiro'; document.getElementById('troco').hidden = !din;
  const rec = B.numero(f.recebido.value); document.getElementById('t-valor').textContent = din && rec != null ? (Number(rec) >= tot ? `Troco: ${reais(Number(rec) - tot)}` : `Faltam ${reais(tot - Number(rec))}`) : '';
  document.getElementById('confirma').textContent = tot > 0 ? `Receber ${reais(tot)} e liberar` : 'Liberar veículo';
  return { tot, manual: auto == null };
}
export async function salvarSaida(id, p) {
  const c = conta(); const corpo = { id: Number(id), modalidade: p.modalidade, forma: p.forma, desconto: B.numero(p.desconto), motivo: p.motivo, valor_manual: B.numero(p.valor_manual) };
  if (c.manual && corpo.valor_manual == null) throw new Error('Informe o valor da estadia.');
  if (c.tot > 0 && !p.forma) throw new Error('Escolha a forma de pagamento.');
  if (c.tot < 0) throw new Error('O desconto é maior que o total.');
  if (c.tot > 0 && !S.dados.caixa) { S.cache.voltar = id; return folha('Abra o seu caixa', `<p>Para receber, primeiro informe quanto há de troco na gaveta.</p><form data-f="abrir-caixa">${dinheiro('Dinheiro na gaveta', 'valor', '', '', 'Se não houver, deixe em branco.')}<button class="bt largo">Abrir caixa e continuar</button></form>`); }
  corpo.total_visto = c.tot; const r = await api('saida', corpo);
  if (r.mudou) { await saida(id); document.getElementById('f-saida').forma.value = p.forma || ''; conta(); return aviso(`O valor mudou enquanto a tela estava aberta. Novo total: ${reais(r.total)}.`, true); }
  guarda(r.mov); folha('Saída registrada', `<div class="feito">${B.placaHtml(r.mov.placa, 'grande')}<p>${Number(r.mov.total) ? `${reais(r.mov.total)} em ${B.FORMA[r.mov.forma]}` : 'Liberado sem cobrança'}</p></div>${botoesZap(r.mov)}<button class="bt fantasma largo" data-a="fechar">Voltar ao pátio</button>`);
  await atualizar();
}

// ── Histórico ──
export async function carregaHistorico(p = {}) { S.cache.hp = p; S.cache.hist = await api('historico', p); }
export const telaHistorico = () => { const p = S.cache.hp || {}, h = (S.cache.hist || []).filter(m => m.status !== 'aberto'); return `<header class="topo"><div><h1>Histórico</h1><p>Últimas 100 saídas do filtro</p></div></header>
  <form class="em-linha filtro" data-f="historico">${campo('Placa', 'placa', p.placa || '', 'data-placa autocomplete="off" maxlength="10"')}${campo('Dia da saída', 'dia', p.dia || '', 'type="date"')}<button class="bt claro">Buscar</button></form>
  ${h.length ? `<ul class="linhas">${h.map(m => `<li><button class="linha" data-a="ficha" data-id="${m.id}">${B.placaHtml(m.placa)}<span class="meio"><strong>${esc(m.modelo || B.CAT[m.categoria])}</strong><small>${B.diaHora(m.saida)} · ficou ${B.duracao(m.entrada, m.saida)}</small></span><span class="fim">${m.status === 'cancelado' ? 'Cancelado' : reais(m.total)}</span></button></li>`).join('')}</ul>` : vazio('Nenhuma saída encontrada.', 'Mude a placa ou o dia da busca.')}`; };
