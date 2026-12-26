// Início, entrada, saída, pátio, venda e histórico de veículos.
import * as B from './base.js';
import * as Ap from './aparelho.js';
import { corpoAbrir } from './gestao.js';
import { S, api, admin, agora, atualizar, aviso, folha, fecharFolha, campo, dinheiro, escolha, marcar, selecao, vazio, ops, pode, regraDe, local } from './nucleo.js';
const { esc, reais } = B;
export const MOD = 'maxlength="60" data-modelo autocomplete="off" autocorrect="off" spellcheck="false" role="combobox" aria-expanded="false" aria-autocomplete="list"';
export const acha = id => S.dados.patio.find(m => m.id === Number(id)) || S.cache.hist?.find(m => m.id === Number(id));
export const guarda = m => { S.cache.hist = [m, ...(S.cache.hist || []).filter(x => x.id !== m.id)]; return m; };
const total = m => m.estadia == null ? null : Number(m.estadia) + B.somaItens(m);
export const aReceber = () => S.dados.patio.reduce((s, m) => s + (total(m) || 0), 0);
const doTipo = k => S.dados.patio.filter(m => m.categoria === k).length;
const soma = o => Object.values(o || {}).reduce((s, v) => s + Number(v), 0);

// ── Início ──
export function telaInicio() {
  const d = S.dados, c = d.caixa, ver = local.get('p10_olho') !== 'fechado', v = x => ver ? reais(x) : '••••', r = c?.recebido || {}, rec = aReceber();
  const desp = Number(c?.despesas || 0), tot = c ? Number(c.fundo || 0) + soma(r) + rec - desp : 0;
  const tile = (k, n, ic, a, selo = '') => `<button class="tile ${k}" ${a}>${B.svg(ic)}<span>${n}</span>${selo}</button>`;
  return `${d.pendentes ? `<div class="recado"><p><strong>${d.pendentes === 1 ? '1 funcionário espera' : `${d.pendentes} funcionários esperam`} a sua liberação.</strong></p><button class="bt mini" data-a="ir" data-tela="equipe">Ver cadastro</button></div>` : ''}
  ${d.avisos ? `<div class="recado"><p><strong>${d.avisos === 1 ? '1 aviso de vencimento' : `${d.avisos} avisos de vencimento`} para enviar.</strong></p><button class="bt mini" data-a="ir" data-tela="avisos">Ver avisos</button></div>` : ''}<section class="painel"><div class="painel-topo"><button data-a="olho" aria-label="${ver ? 'Esconder' : 'Mostrar'} valores">${B.svg(ver ? 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6' : 'M3 3l18 18M10 6c7-1 12 6 12 6l-3 3M6 8c-3 2-4 4-4 4s4 6 10 6l3-.5')}</button><strong>${esc(d.usuario.nome)}</strong></div>
    <div class="painel-meio">${c?.oculto || !c ? `<div class="contas centro"><p>${c ? 'Caixa aberto' : 'Caixa fechado'}</p></div>` : `<dl class="contas"><div><dt>Caixa inicial</dt><dd>${v(c.fundo)}</dd></div><div><dt>Dinheiro</dt><dd>${v(r.dinheiro || 0)}</dd></div><div><dt>Cartão | Pix</dt><dd>${v(Number(r.debito || 0) + Number(r.credito || 0) + Number(r.pix || 0))}</dd></div><div><dt>A receber</dt><dd>${v(rec)}</dd></div><div><dt>Despesas</dt><dd>${v(desp)}</dd></div><div class="total"><dt>Total</dt><dd>${v(tot)}</dd></div></dl>`}
      <div class="contagem"><button data-a="ir" data-tela="patio"><strong>${d.patio.length}</strong><span>Estacionados</span></button><button data-a="saidas-caixa"><strong>${c?.saidas ?? '–'}</strong><span>Saída(s)</span></button><p>${['carro', 'grande', 'moto'].map(k => `<span title="${B.CAT[k]}">${B.svg(B.icone[k])}${doTipo(k)}</span>`).join('')}</p></div></div></section>
  <section class="tiles">${tile('t-ent', 'Entrada', 'M10 4h9v16h-9M3 12h11M10 8l4 4-4 4', 'data-a="ir" data-tela="entrada"')}${tile('t-sai', 'Saída', 'M14 4H5v16h9M9 12h11M16 8l4 4-4 4', 'data-a="ir" data-tela="saida"')}${tile('t-pat', 'Pátio', 'M3 17l2-6h9l2 6v3H3zM5 20v1M14 20v1M19 21v-9M19 12a4 4 0 1 0-.01-8 4 4 0 0 0 0 8M18 9.500V6h1.500a1 1 0 0 1 0 2H18', 'data-a="ir" data-tela="patio"')}${tile('t-cai', 'Caixa', 'M4 11h16v9H4zM8 11V5h6v6M10 7h2M7 14h2M11 14h2M15 14h2M7 17h10', 'data-a="ir" data-tela="caixa"', d.mens?.atraso ? `<b class="selo" title="Mensalistas em atraso">${d.mens.atraso}</b>` : '')}<button class="aba-venda" data-a="ir" data-tela="venda">Venda</button></section>
  <div class="pe-inicio">${ops().caixa_ativo || c ? `<button class="bt escuro" data-a="${c ? 'fechar-caixa' : 'abrir-caixa'}">${c ? 'Fechar caixa' : 'Abrir caixa'}</button>` : ''}<button class="link-imp" data-a="ir" data-tela="impressora">${esc(Ap.statusImp())}</button></div>`;
}

// ── Seleção de serviços, produtos, cor e avarias (usada na entrada, na ficha e na venda) ──
const novoRasc = () => ({ serv: {}, prod: {}, avarias: { itens: [], texto: '' }, fotos: [] });
S.ent = novoRasc();
const precoServ = (s, cat) => s['p_' + cat] ?? s.preco;
const resumo = () => { const e = S.ent, cat = document.querySelector('#f-entrada [name=categoria]:checked')?.value || 'carro', sv = S.dados.servicos.filter(s => e.serv[s.id] != null), pr = S.dados.produtos.filter(p => e.prod[p.id]);
  const p = document.getElementById('r-prod'), q = document.getElementById('r-serv'), a = document.getElementById('r-ava'), f = document.getElementById('r-foto');
  if (p) p.innerHTML = `<span><strong>Produto(s)</strong><small>${pr.length ? esc(pr.map(x => `${e.prod[x.id]} ${x.nome}`).join(', ')) : 'Nenhum produto selecionado'}</small></span><b>${reais(pr.reduce((s, x) => s + x.valor * e.prod[x.id], 0))}</b>`;
  if (q) q.innerHTML = `<span><strong>Serviços</strong><small>${sv.length ? esc(sv.map(x => x.nome).join(', ')) : 'Nenhum serviço selecionado'}</small></span><b>${reais(sv.reduce((s, x) => s + Number(precoServ(x, cat) ?? (e.serv[x.id] || 0)), 0))}</b>`;
  if (a) a.textContent = Ap.avariasTexto(e.avarias) || 'Nenhuma avaria registrada'; if (f) f.innerHTML = e.fotos.map(x => `<img src="${x.dado}" alt="Foto ${x.tipo === 'avaria' ? 'da avaria' : 'do veículo'}">`).join('');
};
export { resumo };
export function escolherServicos(alvo) {
  const cat = alvo ? acha(alvo).categoria : document.querySelector('#f-entrada [name=categoria]:checked')?.value || 'carro', e = alvo ? { serv: {} } : S.ent;
  folha('Selecionar serviços', S.dados.servicos.length ? `<form data-f="sel-serv" data-alvo="${alvo || ''}">${S.dados.servicos.map(s => { const v = precoServ(s, cat); return `<div class="opcao"><label><input type="checkbox" name="s${s.id}" ${e.serv[s.id] != null ? 'checked' : ''}><span><strong>${esc(s.nome)}</strong><small>${esc(s.descricao)}</small></span></label>${v == null ? `<input class="curto" name="v${s.id}" inputmode="decimal" placeholder="R$" aria-label="Valor de ${esc(s.nome)}" value="${esc(e.serv[s.id] || '')}">` : `<b>${reais(v)}</b>`}</div>`; }).join('')}<button class="bt largo">Confirmar</button></form>` : vazio('Nenhum serviço cadastrado.', admin() ? 'Cadastre em Administração › Serviços e preços.' : 'O administrador faz o cadastro.'));
}
export function escolherProdutos(alvo) {
  const e = alvo ? { prod: {} } : S.ent, l = S.dados.produtos;
  folha('Selecionar produtos', l.length ? `<form data-f="sel-prod" data-alvo="${alvo || ''}">${l.map(p => `<div class="opcao"><span><strong>${esc(p.nome)}</strong><small>${reais(p.valor)} · estoque ${p.estoque}</small></span><div class="qtd"><button type="button" data-a="menos" aria-label="Menos ${esc(p.nome)}">−</button><input name="p${p.id}" data-codigo="${esc(p.codigo)}" inputmode="numeric" value="${e.prod[p.id] || 0}" aria-label="Quantidade de ${esc(p.nome)}"><button type="button" data-a="mais-um" aria-label="Mais ${esc(p.nome)}">+</button></div></div>`).join('')}<button class="bt largo">Confirmar</button></form>` : vazio('Nenhum produto cadastrado.', admin() ? 'Cadastre em Administração › Produtos e preços.' : 'O administrador faz o cadastro.'));
}
export async function selServ(p, alvo) {
  const l = S.dados.servicos.filter(s => p['s' + s.id]).map(s => ({ id: s.id, preco: B.numero(p['v' + s.id]), nome: s.nome, falta: 'v' + s.id in p }));
  for (const s of l) if (s.falta && s.preco == null) throw new Error(`Informe o valor de ${s.nome}.`);
  if (alvo) { if (l.length) guarda(await api('extra', { id: +alvo, servicos: l.map(({ id, preco }) => ({ id, preco })) })); await atualizar(); return saida(alvo); }
  S.ent.serv = Object.fromEntries(l.map(s => [s.id, s.preco ?? ''])); fecharFolha(); resumo();
}
export async function selProd(p, alvo) {
  const l = S.dados.produtos.map(x => ({ id: x.id, qtd: parseInt(p['p' + x.id], 10) || 0, nome: x.nome, est: x.estoque })).filter(x => x.qtd > 0);
  for (const x of l) if (x.qtd > x.est) throw new Error(`Só há ${x.est} de ${x.nome} no estoque.`);
  if (alvo) { if (l.length) guarda(await api('extra', { id: +alvo, produtos: l.map(({ id, qtd }) => ({ id, qtd })) })); await atualizar(); return saida(alvo); }
  S.ent.prod = Object.fromEntries(l.map(x => [x.id, x.qtd])); fecharFolha(); if (S.tela === 'venda') contaVenda(); else resumo();
}
const PARTES = ['Para-choque dianteiro', 'Para-choque traseiro', 'Capô', 'Teto', 'Porta-malas', 'Porta dianteira esquerda', 'Porta dianteira direita', 'Porta traseira esquerda', 'Porta traseira direita', 'Para-lama esquerdo', 'Para-lama direito', 'Retrovisor esquerdo', 'Retrovisor direito', 'Farol', 'Lanterna', 'Vidro', 'Rodas e pneus'];
export function avarias() {
  const a = S.ent.avarias; folha('Registro de avarias', `<form data-f="avarias">${ops().avarias_completo ? PARTES.map((p, i) => { const t = a.itens.find(x => x.parte === p)?.tipo; return `<div class="opcao"><span><strong>${p}</strong></span><select name="a${i}" aria-label="${p}">${['', 'Riscado', 'Amassado', 'Quebrado', 'Faltando'].map(x => `<option ${x === t ? 'selected' : ''} value="${x}">${x || 'Sem avaria'}</option>`).join('')}</select></div>`; }).join('') : ''}<label class="campo"><span>Descrição</span><textarea name="texto" rows="3" maxlength="300">${esc(a.texto)}</textarea></label><button class="bt largo">Confirmar avarias</button></form>`);
}
export function salvarAvarias(p) { S.ent.avarias = { itens: PARTES.map((x, i) => ({ parte: x, tipo: p['a' + i] })).filter(x => x.tipo), texto: (p.texto || '').trim() }; fecharFolha(); resumo(); }

// ── Entrada ──
export function telaEntrada(vaga = S.vaga || '') {
  const d = S.dados, o = ops(), ocup = new Set(d.patio.filter(m => m.categoria !== 'moto').map(m => m.vaga)), livres = Array.from({ length: d.config.vagas }, (_, i) => i + 1).filter(n => !ocup.has(n));
  const usados = new Set(d.patio.map(m => m.prisma)), modos = [['hora', 'Rotativo'], ['mensalista', 'Mensalista'], ...(d.tarifas.some(t => t.pernoite != null) ? [['pernoite', 'Pernoite']] : [])];
  return `<form id="f-entrada" data-f="entrada" class="ficha-form" novalidate autocomplete="off">
  <div class="ent-topo"><div><strong>${B.num5(S.teste ? 0 : d.proximo_numero)}</strong><span>Nº de controle</span></div><label class="placa-campo"><span class="so-leitor">Placa</span><input name="placa" autocapitalize="characters" spellcheck="false" maxlength="10" placeholder="Placa"></label>${o.ocr_placa ? `<button type="button" class="bt-ic" data-a="ler-placa" aria-label="Ler a placa com a câmera">${B.svg('M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6')}</button>` : ''}</div><p class="dica" id="dica-placa"></p>
  ${escolha('Categoria do veículo', 'categoria', Object.entries(B.CAT), 'carro')}
  ${o.modelo_cor ? `<div class="linha-cor">${campo('Modelo', 'modelo', '', MOD)}<label class="campo"><span>Cor</span><div class="cor-sel"><i class="cor" id="cor-am"></i><select name="cor"><option value="">Sem cor</option>${Object.keys(B.CORES).map(c => `<option value="${c}">${c[0].toUpperCase() + c.slice(1)}</option>`).join('')}</select></div></label></div>` : ''}
  ${o.foto_carro ? `<div class="bloco"><span><strong>Foto do veículo</strong><small id="r-foto" class="fotos"></small></span><label class="bt-ic" aria-label="Tirar foto do veículo">${B.svg('M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6')}<input type="file" accept="image/*" capture="environment" data-foto="carro"></label></div>` : ''}
  <div class="bloco"><div id="r-prod" class="bloco-in"></div><button type="button" class="bt-ic" data-a="sel-produtos" aria-label="Selecionar produtos">${B.svg('M3 9h18l-2 11H5zM8 9l4-6 4 6')}</button></div>
  <div class="bloco col"><div id="r-serv" class="bloco-in"></div><div class="dois">${campo('Nome', 'nome', '', 'maxlength="80"')}${campo('Celular', 'whatsapp', '', 'type="tel" inputmode="tel" placeholder="(82) 99999-9999"')}</div><button type="button" class="bt escuro largo" data-a="sel-servicos">Selecionar serviços</button></div>
  ${o.avarias ? `<div class="bloco"><span><strong>Avarias</strong><small id="r-ava"></small></span><button type="button" class="bt claro" data-a="avarias">Registrar</button>${o.foto_avarias ? `<label class="bt-ic" aria-label="Fotografar avaria">${B.svg('M4 8h3l2-3h6l2 3h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6')}<input type="file" accept="image/*" capture="environment" data-foto="avaria"></label>` : ''}</div>` : ''}
  <div class="dois">${selecao('Cobrança', 'modalidade', modos, 'hora')}${d.convenios.length ? selecao('Convênio', 'convenio', [['', 'Nenhum'], ...d.convenios.map(c => [c.id, c.nome])]) : ''}${selecao('Vaga', 'vaga', [['', 'Sem vaga definida'], ...livres.map(n => [n, n])], vaga)}${o.prismas_ativo ? selecao('Prisma', 'prisma', [['', 'Nenhum'], ...Array.from({ length: o.prismas }, (_, i) => i + 1).filter(n => !usados.has(n)).map(n => [n, n])]) : ''}</div>
  ${o.cartao_qr && !o.prismas_ativo ? `<div class="dois">${campo('Cartão QR Code', 'prisma', '', 'inputmode="numeric" placeholder="Nº do cartão"')}<button type="button" class="bt claro alinha" data-a="ler-cartao">Ler cartão</button></div>` : ''}
  <p class="nota" id="regra"></p>${o.obs_ativo ? campo('Observações', 'obs', '', 'maxlength="300"') : ''}
  <div class="pe-fixo"><button class="bt largo">Entrar</button></div></form>`;
}
export const resumoPreco = () => { const f = document.getElementById('f-entrada'); if (!f) return; const c = S.dados.convenios.find(x => String(x.id) === f.convenio?.value), m = f.modalidade.value;
  document.getElementById('regra').textContent = c ? (c.valor_fixo != null ? `Convênio: ${reais(c.valor_fixo)} por entrada` : c.pct > 0 ? `Convênio: ${Number(c.pct)}% de desconto na tabela` : 'Convênio na tabela normal') + (c.cobrar_cliente ? ', pago pelo cliente.' : ', pago pelo convênio.') : B.regraPreco(m, regraDe(f.categoria.value)) || 'Preço ainda não cadastrado: o valor será digitado na saída.'; const x = document.getElementById('cor-am'); if (x) x.style.background = B.CORES[f.cor.value] || 'none'; resumo(); };
let ultimaBusca = '';
// O que veio do cadastro sai do formulário quando a placa muda, para o ticket de um cliente nunca ir para outro.
let doCadastro = {};
const tiraCadastro = f => { for (const [n, v] of Object.entries(doCadastro)) if (f[n]?.value === v) f[n].value = n === 'categoria' ? 'carro' : n === 'modalidade' ? 'hora' : ''; if (Object.keys(doCadastro).length) resumoPreco(); doCadastro = {}; };
export async function placaDigitada(i) {
  const p = B.limpaPlaca(i.value); if (i.value !== p) i.value = p; const dica = document.getElementById('dica-placa'), f = i.form; if (!dica) return;
  if (p === ultimaBusca) return; tiraCadastro(f); dica.textContent = ''; dica.classList.remove('achou'); if (p.length < 7) { ultimaBusca = ''; return; } ultimaBusca = p;
  if (S.dados.patio.some(m => m.placa === p)) { dica.textContent = 'Este veículo já está no pátio.'; return; }
  try {
    const r = await api('buscar_placa', { placa: p }); if (!i.isConnected || B.limpaPlaca(i.value) !== p) return;
    const k = r.mensalista, a = r.cadastro, u = r.ultima || (a && { ...a, antigo: true }), novo = a?.editado_em && (!r.ultima || a.editado_em > r.ultima.entrada) ? a : null, pr = r.promo, põe = (n, v) => { v = String(v ?? ''); if (v && f[n] && !f[n].value) { f[n].value = v; doCadastro[n] = f[n].value; } };
    for (const n of ['modelo', 'cor', 'nome']) põe(n, k?.[n] || novo?.[n] || u?.[n] || a?.[n]); põe('whatsapp', B.fone(k?.whatsapp || novo?.whatsapp || u?.whatsapp || a?.whatsapp));
    if (k || u) { f.categoria.value = doCadastro.categoria = (k || novo || u).categoria; } if (k) f.modalidade.value = doCadastro.modalidade = 'mensalista';
    if (k?.vaga && [...f.vaga.options].some(o => o.value === String(k.vaga))) põe('vaga', k.vaga);
    dica.classList.toggle('achou', !!(k || u));
    dica.textContent = k ? `Mensalista: ${k.nome}${k.atrasos ? ` · ${k.atrasos} pagamento(s) em atraso` : ''}` : u ? `Cliente conhecido${novo?.nome || u.nome ? `: ${novo?.nome || u.nome}` : ''}. ${u.antigo ? 'Primeira visita no Parada 10.' : `Última visita em ${B.dia(u.entrada)}.`}${ops().promo_ativa && pr ? pr.gratis ? ' Este acesso é GRÁTIS pela promoção.' : ` Acesso ${pr.n} de ${ops().promo_acessos}.` : ''}` : B.placaPadrao(p) ? 'Primeira vez aqui. Os dados ficam guardados para a próxima.' : 'Placa fora do padrão brasileiro. Confira.'; resumoPreco();
  } catch { /* a busca é só um atalho */ }
}
const cam = (t, dica, bt = '') => folha(t, `<div class="camera"><video playsinline muted></video><div class="mira"></div></div><p class="nota">${dica}</p>${bt}`).querySelector('video');
export async function lerPlaca() { const v = cam('Reconhecer placa', 'Encaixe a placa na moldura e toque em Ler. Confira sempre o resultado.', '<button class="bt largo" data-a="capturar-placa">Ler placa</button>'); await Ap.abreCamera(v); }
export async function capturarPlaca() { const v = document.querySelector('.camera video'); aviso('Lendo a placa…'); const p = await Ap.lerPlaca(v); if (!document.querySelector('.camera')) return; if (!p) throw new Error('Não consegui ler. Aproxime, evite reflexo ou digite a placa.'); fecharFolha(); const i = document.querySelector('#f-entrada [name=placa]'); i.value = p; aviso(`Li ${B.placaBonita(p)}. Confira antes de entrar.`); placaDigitada(i); }
export async function lerCartao() { const v = cam('Ler cartão', 'Aponte para o QR Code do cartão.'); await Ap.lerQr(v, t => { fecharFolha(); const n = /^P10C:(\d+)$/.exec(t)?.[1]; if (!n) return aviso('Este não é um cartão do estacionamento.', true); document.querySelector('#f-entrada [name=prisma]').value = n; }); }
export async function juntarFoto(i) { const a = i.files[0], t = i.dataset.foto; i.value = ''; if (!a) return; if (S.ent.fotos.length >= 8) throw new Error('O limite é de 8 fotos.'); S.ent.fotos.push({ tipo: t, dado: await Ap.reduzir(a) }); resumo(); aviso('Foto anexada.'); }
export async function salvarEntrada(p) {
  const e = S.ent, m = await api('entrada', { ...p, servicos: Object.entries(e.serv).map(([id, preco]) => ({ id: +id, preco: B.numero(preco) })), produtos: Object.entries(e.prod).map(([id, qtd]) => ({ id: +id, qtd })), avarias: e.avarias.itens.length || e.avarias.texto ? e.avarias : {} });
  let falhou = false; for (const f of e.fotos) try { await api('foto', { id: m.id, ...f }); m.fotos++; } catch { falhou = true; }
  guarda(m); S.ent = novoRasc(); S.vaga = ''; ultimaBusca = ''; doCadastro = {}; await atualizar(); if (falhou) aviso('A entrada foi salva, mas uma foto não subiu.', true);
  if (ops().imprimir_entrada && Ap.imp.modo()) imprimirMov(m.id).catch(x => aviso(x.message, true));
  if (ops().permanecer_cadastro) { S.ir('entrada', true); zapSozinho(m, ops().imprimir_entrada && Ap.imp.modo()); return aviso(`${B.placaBonita(m.placa)} entrou com o nº ${B.num5(m.numero)}.`); }
  S.ir('inicio', true); folha('Entrada registrada', `<div class="feito">${B.placaHtml(m.placa, 'grande')}<p>Nº ${B.num5(m.numero)} · ${B.hora(m.entrada)}${m.vaga ? ` · vaga ${m.vaga}` : ''}</p></div>${botoesEnvio(m)}<button class="bt claro largo" data-a="ir" data-tela="entrada">Registrar outra entrada</button>`); zapSozinho(m, ops().imprimir_entrada && Ap.imp.modo());
}

// ── WhatsApp e impressão ──
// Mensagens no modelo do estacionamento: saudação, dados, promoção, texto livre, endereço, boas-vindas e nome.
const ola = m => `Olá${m.nome ? `, *${m.nome.trim()}*` : ''}! Tudo bem?`;
const promocao = m => { const o = ops(); if (!o.promo_ativa || m.acesso_n == null) return []; return ['', '*>> Promoção <<*', `A cada ${o.promo_acessos} acessos, ganhe 01 acesso gratuito!`, m.promo_gratis ? '*Parabéns! Este acesso é gratuito.*' : `Número de acessos: ${m.acesso_n}`]; };
const bloco = t => t ? ['', t] : [];
const linkZap = (m, t) => ops().zap_link ? ['', t, B.linkTicket(m)] : [];
export const textoEntrada = m => { const c = S.dados.config, o = ops(); return [ola(m), '', `O seu veículo de placa ${B.placaZap(m.placa)} está em nosso estacionamento.`, '', `Data: ${B.dataCurta(m.entrada)}`, `Hora: ${B.horaCheia(m.entrada)}`, ...(m.modelo ? [`Modelo: ${m.modelo}`] : []), `Número: ${B.num5(m.numero)}`,
  ...promocao(m), ...bloco(c.msg_entrada), ...bloco(c.endereco && `Endereço: ${c.endereco}`), ...linkZap(m, 'Acompanhe o valor pelo celular:'), ...bloco(o.boas_vindas), ...(o.boas_vindas ? [] : ['']), `*${c.nome}*`].join('\n'); };
export const textoSaida = m => { const c = S.dados.config; return [ola(m), '', `O seu veículo de placa ${B.placaZap(m.placa)} saiu do nosso estacionamento.`, '', `Entrada: ${B.dataCurta(m.entrada)} - ${B.horaCheia(m.entrada)}`, `Saída: ${B.dataCurta(m.saida)} - ${B.horaCheia(m.saida)}`, `Permanência: ${B.tempoCheio(m.entrada, m.saida)}`, ...(m.modelo ? [`Modelo: ${m.modelo}`] : []), `Número: ${B.num5(m.numero)}`,
  ...m.servicos.map(s => `${s.nome}: ${reais(s.preco)}`), ...m.produtos.map(s => `${s.qtd} ${s.nome}: ${reais(s.preco * s.qtd)}`), ...(Number(m.desconto) ? [`Desconto: ${reais(m.desconto)}`] : []), `*Valor: ${reais(m.total)}${m.forma ? ` (${B.FORMA[m.forma]})` : m.pago ? '' : ' (a pagar)'}*`,
  ...promocao(m), ...bloco(c.msg_saida), ...linkZap(m, 'Comprovante:'), '', 'Obrigado pela preferência!', `*${c.nome}*`].join('\n'); };
export const zap = id => { const m = acha(id); if (!m.whatsapp) return editar(id); B.abrirZap(m.whatsapp, m.status === 'aberto' ? textoEntrada(m) : textoSaida(m), ops().zap_business); };
// No celular, a conversa do cliente abre sozinha com o ticket pronto. Se for imprimir, a impressão vem primeiro e o botão continua na tela.
const zapSozinho = (m, imprimindo) => { if (ops().zap_ativo && ops().zap_auto && m.whatsapp && !imprimindo && B.celular()) B.abrirZap(m.whatsapp, m.status === 'aberto' ? textoEntrada(m) : textoSaida(m), ops().zap_business, true); };
export async function imprimirMov(id) { const m = acha(id); await Ap.imprimir(m.status === 'aberto' ? await Ap.docEntrada(m, m.convenio ? '' : B.regraPreco(m.modalidade, regraDe(m.categoria))) : await Ap.docSaida(m, m.status === 'cancelado' ? 'COMPROVANTE DE CANCELAMENTO' : undefined)); }
const botoesEnvio = m => `${ops().zap_ativo && m.status !== 'cancelado' ? `<button class="bt zap largo" data-a="zap" data-id="${m.id}">${m.whatsapp ? (m.status === 'aberto' ? 'Enviar ticket' : 'Enviar comprovante') + ' no WhatsApp' : 'Incluir WhatsApp do cliente'}</button>` : ''}<button class="bt escuro largo" data-a="imprimir" data-id="${m.id}">Imprimir ${m.status === 'aberto' ? 'ticket' : 'comprovante'}</button>`;
export const partilhar = id => { const m = acha(id); folha('Ticket ' + B.num5(m.numero), `<div class="feito">${B.placaHtml(m.placa, 'grande')}${Ap.qrSvg(B.linkTicket(m))}<p class="nota">O cliente pode ler este QR Code com a câmera do celular.</p></div>${botoesEnvio(m)}<button class="bt claro largo" data-a="ver-ticket" data-id="${m.id}">Ver como o cliente vê</button>`); };
export const verTicket = id => { const m = acha(id); folha('Tela do cliente', `<p class="nota">É esta a tela que abre no celular do cliente. O botão funciona de verdade: o aviso chega no pátio.</p><iframe class="celular" title="Ticket do cliente" src="${esc(B.linkTicket(m))}"></iframe>`); };

// ── Pátio ──
export function lista() {
  const t = S.busca.trim().toUpperCase(), q = B.limpaPlaca(t), o = S.ordem || 'entrada', por = S.buscaPor || 'placa';
  const l = S.dados.patio.filter(m => !t || (por === 'placa' ? m.placa.includes(q) || m.modelo.toUpperCase().includes(t) : String(m.numero).includes(String(parseInt(t, 10) || t)))).sort((a, b) => (b.chamado_em ? 1 : 0) - (a.chamado_em ? 1 : 0) || (o === 'entrada' ? new Date(a.entrada) - new Date(b.entrada) : o === 'recente' ? new Date(b.entrada) - new Date(a.entrada) : o === 'numero' ? a.numero - b.numero : String(a[o]).localeCompare(String(b[o]))));
  if (!l.length) return t ? vazio('Nenhum veículo encontrado.', 'Confira a placa ou o número.') : vazio('Pátio vazio.', 'Os veículos aparecem aqui depois da entrada.');
  return `<ul class="linhas patio">${l.map(m => `<li class="${m.chamado_em ? 'chama' : ''}"><button class="linha" data-a="saida" data-id="${m.id}"><span class="meio"><strong><b>${esc(B.placaBonita(m.placa))}</b> ${esc(m.modelo)}</strong><span class="sub">${B.num5(m.numero)} ${B.svg(B.icone[m.categoria])}${B.cor(m.cor)}${m.vaga ? `<em>Vaga ${m.vaga}</em>` : ''}${m.modalidade === 'mensalista' ? '<em>Mensal</em>' : ''}${m.convenio ? `<em>${esc(m.convenio)}</em>` : ''}</span><small>${m.chamado_em ? `Cliente a caminho desde ${B.hora(m.chamado_em)}` : `${B.diaHora(m.entrada)} · ${B.duracao(m.entrada, agora())}`}</small>${ops().obs_no_patio && m.obs ? `<small class="obs">${esc(m.obs)}</small>` : ''}</span></button>
    <div class="lado"><button data-a="partilhar" data-id="${m.id}" aria-label="Enviar ticket de ${esc(m.placa)}">${B.svg('M12 5H4v15h15v-7M10 14c0-5 3-8 8-8M14 2l5 4-5 4')}</button>${pode('func_cancela') ? `<button data-a="cancelar" data-id="${m.id}" aria-label="Cancelar entrada de ${esc(m.placa)}">${B.svg('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6')}</button>` : ''}</div></li>`).join('')}</ul>`;
}
function mapa() {
  const d = S.dados, ocup = new Map(d.patio.filter(m => m.vaga).map(m => [m.vaga, m])), res = new Map(d.reservadas.map(r => [r.vaga, r.nome]));
  return `<div class="asfalto"><div class="mapa" role="group" aria-label="Mapa de vagas">${Array.from({ length: d.config.vagas }, (_, i) => { const n = i + 1, m = ocup.get(n), r = res.get(n); return m ? `<button class="vaga cheia ${m.chamado_em ? 'chama' : ''}" data-a="saida" data-id="${m.id}" aria-label="Vaga ${n}, ocupada por ${m.placa}"><small>${n}</small><b>${esc(m.placa.slice(-4))}</b></button>` : `<button class="vaga ${r ? 'reserva' : ''}" data-a="entrar-vaga" data-vaga="${n}" aria-label="Vaga ${n}, ${r ? 'reservada para ' + esc(r) : 'livre'}"><b>${n}</b>${r ? '<small>mensal</small>' : ''}</button>`; }).join('')}</div></div>`;
}
export const telaPatio = () => `<div class="patio-topo">${escolha('Buscar por', 'por', [['placa', 'Placa'], ['numero', 'Nº']], S.buscaPor || 'placa')}<input id="busca" type="search" aria-label="Buscar no pátio" placeholder="${S.buscaPor === 'numero' ? '00001' : 'ABC1D23'}" value="${esc(S.busca)}" autocomplete="off" autocapitalize="characters"></div>
  <div class="patio-ordem">${selecao('Ordenar por', 'ordem', [['entrada', 'Data/Hora de entrada'], ['recente', 'Mais recentes'], ['placa', 'Placa'], ['modelo', 'Modelo'], ['numero', 'Nº de controle']], S.ordem || 'entrada')}<button class="bt claro" data-a="mapa" aria-pressed="${!!S.mapa}">${S.mapa ? 'Ver lista' : 'Mapa de vagas'}</button></div>${S.mapa ? mapa() : ''}<div id="lista">${lista()}</div>`;

// ── Saída ──
export const telaSaida = () => `<div class="camera grande"><video playsinline muted></video><div class="mira quad"></div></div><p class="centro">Posicione o QR Code do ticket para leitura.</p><form class="em-linha cartao" data-f="achar">${campo('Placa ou nº de controle', 'q', '', 'autocapitalize="characters" autocomplete="off"')}<button class="bt">Buscar</button></form><button class="bt claro largo" data-a="ir" data-tela="patio">Escolher no pátio</button>`;
export function porTexto(t) {
  t = String(t).trim(); const cod = /#([a-f0-9]{20})$/.exec(t)?.[1], cart = /^P10C:(\d+)$/.exec(t)?.[1], q = B.limpaPlaca(t);
  return S.dados.patio.find(m => cod ? m.codigo === cod : cart ? m.prisma === +cart : m.placa === q || (/^\d+$/.test(t) && m.numero === +t));
}
export async function ligarSaida() { const v = document.querySelector('.camera.grande video'); if (!v) return; try { await Ap.lerQr(v, t => { const m = porTexto(t); if (m) saida(m.id).catch(e => aviso(e.message, true)); else { aviso('Este ticket não está no pátio.', true); setTimeout(ligarSaida, 1500); } }); } catch (e) { const c = document.querySelector('.camera.grande'); if (c) c.innerHTML = `<p>${esc(e.message)}</p>`; } }
let sim = null;
export async function saida(id) {
  sim = await api('simular', { id: Number(id) }); if (!sim) { fecharFolha(); await atualizar(); throw new Error('Este veículo já saiu do pátio.'); }
  const m = guarda(sim.mov), o = ops(), desc = o.valor_menor && (admin() || o.func_valor_menor), modos = ['hora', 'fixo', 'diaria', 'pernoite'].filter(k => k === 'hora' || k === m.modalidade || sim.valores[k] != null);
  folha('Saída · nº ' + B.num5(m.numero), `<form id="f-saida" data-f="saida" data-id="${id}" novalidate autocomplete="off"><div class="feito">${B.placaHtml(m.placa, 'grande')}<p>${esc([B.CAT[m.categoria], m.modelo, m.cor].filter(Boolean).join(' · '))}</p></div>
  ${m.chamado_em ? `<div class="recado"><p><strong>Cliente a caminho.</strong> Avisou às ${B.hora(m.chamado_em)}.</p></div>` : ''}
  <dl class="dados"><div><dt>Entrada</dt><dd>${B.diaHora(m.entrada)}${o.exibir_func_entrada ? ` · ${esc(m.op_entrada || '')}` : ''}</dd></div><div><dt>Permanência</dt><dd>${B.duracao(m.entrada, agora())}</dd></div>${m.vaga ? `<div><dt>Vaga</dt><dd>${m.vaga}</dd></div>` : ''}${m.prisma ? `<div><dt>Prisma</dt><dd>${m.prisma}</dd></div>` : ''}${o.exibir_cliente && (m.nome || m.whatsapp) ? `<div><dt>Cliente</dt><dd>${esc(m.nome)} ${B.fone(m.whatsapp)}</dd></div>` : ''}${m.convenio ? `<div><dt>Convênio</dt><dd>${esc(m.convenio)}</dd></div>` : ''}${m.obs ? `<div><dt>Observações</dt><dd>${esc(m.obs)}</dd></div>` : ''}${Ap.avariasTexto(m.avarias) ? `<div><dt>Avarias</dt><dd>${esc(Ap.avariasTexto(m.avarias))}</dd></div>` : ''}</dl>
  ${o.alterar_cobranca && m.modalidade !== 'mensalista' ? escolha('Forma de cobrança', 'modalidade', modos.map(k => [k, B.MODO[k]]), m.modalidade) : `<input type="hidden" name="modalidade" value="${m.modalidade}">`}
  <div id="manual">${dinheiro('Valor da estadia', 'valor_manual', '', '', 'O preço ainda não está na tabela.')}</div><dl class="dados" id="conta"></dl>
  <div class="acoes"><button type="button" class="bt claro" data-a="sel-servicos" data-id="${id}">Incluir serviço</button><button type="button" class="bt claro" data-a="sel-produtos" data-id="${id}">Incluir produto</button><button type="button" class="bt claro" data-a="editar" data-id="${id}">Editar dados</button>${m.fotos ? `<button type="button" class="bt claro" data-a="fotos" data-id="${id}">Ver fotos</button>` : ''}</div>
  <div id="pagar">${escolha('Forma de pagamento', 'forma', [...Object.entries(B.FORMA), ...(o.receber_depois ? [['depois', 'Pagar depois']] : [])], '')}
  <div class="dois">${dinheiro('Valor recebido', 'recebido')}${desc ? dinheiro('Desconto', 'desconto') : ''}</div><p class="troco" id="t-valor"></p><div id="pix" class="feito" hidden></div></div>
  <div class="dois">${campo('Nome do cliente', 'nome', m.nome, 'maxlength="80"')}${o.imp_doc ? campo('CPF/CNPJ', 'doc', '', 'inputmode="numeric" maxlength="20"') : ''}</div>${marcar('Imprimir comprovante', 'imprimir', o.imprimir_saida)}<button class="bt largo" id="confirma">Confirmar saída</button></form>`);
  conta();
}
export function conta() {
  const f = document.getElementById('f-saida'); if (!f || !sim) return null;
  const m = sim.mov, modo = f.modalidade.value, auto = sim.valores[modo], man = Number(B.numero(f.valor_manual.value) || 0), est = auto == null ? man : Number(auto), it = B.somaItens(m), desc = Number(B.numero(f.desconto?.value) || 0), tot = Math.round((est + it - desc) * 100) / 100;
  document.getElementById('manual').hidden = auto != null;
  document.getElementById('conta').innerHTML = `<div><dt>Estadia</dt><dd>${modo === 'mensalista' ? 'Mensalista' : m.promo_gratis ? 'Grátis (promoção)' : m.convenio && Number(m.valor_convenio) ? `Convênio paga ${reais(m.valor_convenio)}` : reais(est)}</dd></div>${m.servicos.map(s => `<div><dt>${esc(s.nome)}</dt><dd>${reais(s.preco)} <button type="button" class="link" data-a="tirar" data-id="${m.id}" data-serv="${s.id}">Remover</button></dd></div>`).join('')}${m.produtos.map(s => `<div><dt>${s.qtd} ${esc(s.nome)}</dt><dd>${reais(s.preco * s.qtd)} <button type="button" class="link" data-a="tirar" data-id="${m.id}" data-prod="${s.id}">Remover</button></dd></div>`).join('')}${desc ? `<div><dt>Desconto</dt><dd>− ${reais(desc)}</dd></div>` : ''}<div class="total"><dt>Total</dt><dd>${reais(tot)}</dd></div>`;
  document.getElementById('pagar').hidden = tot <= 0; const fm = f.forma.value, din = fm === 'dinheiro', rec = B.numero(f.recebido.value); f.recebido.closest('.campo').hidden = !din;
  document.getElementById('t-valor').textContent = din && rec != null ? (Number(rec) >= tot ? `Troco: ${reais(Number(rec) - tot)}` : `Faltam ${reais(tot - Number(rec))}`) : '';
  mostraPix(document.getElementById('pix'), fm === 'pix' && tot > 0, tot);
  document.getElementById('confirma').textContent = tot > 0 ? fm === 'depois' ? `Liberar e cobrar ${reais(tot)} depois` : `Receber ${reais(tot)} e liberar` : 'Liberar veículo'; return { tot, manual: auto == null, din, rec };
}
function mostraPix(x, on, tot) { const chv = on ? String(tot) : ''; if (x.dataset.v === chv) return; x.dataset.v = chv; x.hidden = !on; if (!on) return; const c = Ap.pixAtual(tot); x.innerHTML = c ? `${Ap.qrSvg(c)}<p class="nota">O cliente lê com o app do banco. Confira se o valor caiu antes de liberar.</p>` : `<p class="nota">${admin() ? 'Cadastre a chave Pix em Outras configurações para mostrar o QR Code aqui.' : 'A chave Pix ainda não foi cadastrada.'}</p>`; }
const pedirCaixa = volta => { S.cache.voltar = volta; folha('Abra o caixa', `<p><strong>Para receber, o caixa precisa estar aberto.</strong></p>${corpoAbrir('Abrir caixa e continuar')}`); };
export { pedirCaixa };
export const precisaCaixa = () => !S.dados.caixa && ops().caixa_ativo;
export async function salvarSaida(id, p) {
  const c = conta(); if (c.manual && B.numero(p.valor_manual) == null) throw new Error('Informe o valor da estadia.');
  if (c.tot < 0) throw new Error('O desconto é maior que o total.'); if (c.tot > 0 && !p.forma) throw new Error('Escolha a forma de pagamento.');
  if (c.tot > 0 && c.din && !ops().nao_informar_recebido) { if (c.rec == null) throw new Error('Informe o valor recebido.'); if (Number(c.rec) < c.tot) throw new Error('O valor recebido é menor que o total.'); }
  if (c.tot > 0 && precisaCaixa()) return pedirCaixa(id);
  const r = await api('saida', { id: +id, modalidade: p.modalidade, forma: p.forma, desconto: B.numero(p.desconto), valor_manual: B.numero(p.valor_manual), recebido: c.din ? B.numero(p.recebido) : null, nome: p.nome, doc: p.doc, total_visto: c.tot });
  if (r.mudou) { await saida(id); const f = document.getElementById('f-saida'); f.forma.value = p.forma || ''; conta(); return aviso(`O valor mudou enquanto a tela estava aberta. Novo total: ${reais(r.total)}.`, true); }
  const m = guarda(r.mov); await atualizar(); if (S.tela === 'saida') S.ir('inicio', true);
  folha('Saída registrada', `<div class="feito">${B.placaHtml(m.placa, 'grande')}<p>${Number(m.total) ? m.pago ? `${reais(m.total)} em ${B.FORMA[m.forma]}` : `${reais(m.total)} para receber depois` : 'Liberado sem cobrança'}</p></div>${botoesEnvio(m).replace('Imprimir comprovante', p.imprimir && ops().imp_2via ? 'Imprimir 2ª via' : 'Imprimir comprovante')}<button class="bt fantasma largo" data-a="fechar">Concluir</button>`);
  zapSozinho(m, p.imprimir); if (p.imprimir) await imprimirMov(m.id);
}
export const cancelar = id => { const m = acha(id); folha('Cancelar carro', `<form data-f="cancelar" data-id="${id}"><p>Deseja cancelar a entrada de <strong>${esc(B.placaBonita(m.placa))}</strong>?</p>${dinheiro('Recebeu algum valor?', 'recebido', '', '', 'Se não recebeu, deixe em branco.')}${escolha('Se recebeu, como?', 'forma', Object.entries(B.FORMA), 'dinheiro')}${marcar('Imprimir comprovante de cancelamento', 'imprimir', false)}<div class="acoes"><button type="button" class="bt claro" data-a="fechar">Não</button><button class="bt perigo">Sim, cancelar</button></div></form>`); };
export function editar(id) {
  const m = acha(id), ocup = new Set(S.dados.patio.filter(x => x.id !== m.id && x.categoria !== 'moto').map(x => x.vaga));
  folha('Editar dados', `<form data-f="editar" data-id="${id}">${campo('Placa', 'placa', m.placa, 'data-placa autocapitalize="characters" maxlength="10"')}<div class="dois">${campo('Modelo', 'modelo', m.modelo, MOD)}${selecao('Cor', 'cor', [['', 'Sem cor'], ...Object.keys(B.CORES).map(c => [c, c[0].toUpperCase() + c.slice(1)])], m.cor)}${campo('Nome', 'nome', m.nome, 'maxlength="80"')}${campo('Celular', 'whatsapp', B.fone(m.whatsapp), 'type="tel"')}</div>${selecao('Vaga', 'vaga', [['', 'Sem vaga definida'], ...Array.from({ length: S.dados.config.vagas }, (_, i) => i + 1).filter(n => !ocup.has(n)).map(n => [n, n])], m.vaga)}${campo('Observações', 'obs', m.obs, `maxlength="300" ${pode('func_edita_obs') ? '' : 'readonly'}`)}<button class="bt largo">Salvar alterações</button></form>`);
}
export async function fotos(id) { const l = await api('foto', { id: +id }); folha('Fotos do veículo', l.length ? `<div class="galeria">${l.map(f => `<figure><img src="${esc(f.dado)}" alt=""><figcaption>${f.tipo === 'avaria' ? 'Avaria' : 'Veículo'}</figcaption></figure>`).join('')}</div>` : vazio('Nenhuma foto.', 'As fotos ficam guardadas por 60 dias.')); }

// ── Histórico ──
export const linhaMov = m => `<li><button class="linha" data-a="ver-mov" data-id="${m.id}"><span class="meio"><strong><b>${esc(B.placaBonita(m.placa))}</b> ${esc(m.modelo)}</strong><small>Entrada: ${B.diaHora(m.entrada)}${m.op_entrada ? ` · ${esc(m.op_entrada)}` : ''}</small><small>${m.status === 'cancelado' ? 'Cancelado' : 'Saída'}: ${B.diaHora(m.saida)}${m.op_saida ? ` · ${esc(m.op_saida)}` : ''} · ${B.duracao(m.entrada, m.saida)}</small></span><span class="fim">${m.status === 'cancelado' ? 'Cancelado' : reais(m.total)}<small>${m.status === 'cancelado' ? '' : m.pago ? B.FORMA[m.forma] || (m.modalidade === 'mensalista' ? 'Mensal' : m.convenio ? 'Convênio' : m.promo_gratis ? 'Promoção' : '') : 'A receber'}</small></span></button></li>`;
export function verMov(id) {
  const m = acha(id); if (!m) return; if (m.status === 'aberto') return saida(id); const o = ops(), pago = m.status === 'fechado' && Number(m.total) > 0 && m.pago;
  folha('Nº ' + B.num5(m.numero), `<div class="feito">${B.placaHtml(m.placa, 'grande')}<p>${esc([m.modelo, m.cor].filter(Boolean).join(' · '))}</p></div><dl class="dados"><div><dt>Entrada</dt><dd>${B.diaHora(m.entrada)} · ${esc(m.op_entrada || '')}</dd></div><div><dt>${m.status === 'cancelado' ? 'Cancelado' : 'Saída'}</dt><dd>${B.diaHora(m.saida)} · ${esc(m.op_saida || '')}</dd></div>${m.nome ? `<div><dt>Cliente</dt><dd>${esc(m.nome)}</dd></div>` : ''}${m.status === 'fechado' ? `<div><dt>Estadia</dt><dd>${reais(m.estadia)}</dd></div>` : ''}${m.servicos.map(s => `<div><dt>${esc(s.nome)}</dt><dd>${reais(s.preco)}</dd></div>`).join('')}${m.produtos.map(s => `<div><dt>${s.qtd} ${esc(s.nome)}</dt><dd>${reais(s.preco * s.qtd)}</dd></div>`).join('')}${Number(m.desconto) ? `<div><dt>Desconto</dt><dd>− ${reais(m.desconto)}</dd></div>` : ''}${m.convenio ? `<div><dt>Convênio ${esc(m.convenio)}</dt><dd>${reais(m.valor_convenio)}</dd></div>` : ''}${m.motivo ? `<div><dt>Motivo</dt><dd>${esc(m.motivo)}</dd></div>` : ''}<div class="total"><dt>Total</dt><dd>${reais(m.total)}</dd></div><div><dt>Pagamento</dt><dd>${m.pago ? B.FORMA[m.forma] || 'Sem cobrança' : 'Pendente'}</dd></div></dl>${botoesEnvio(m)}<div class="acoes">${m.fotos ? `<button class="bt claro" data-a="fotos" data-id="${id}">Ver fotos</button>` : ''}${pago && pode('func_altera_forma') ? `<button class="bt claro" data-a="mudar-forma" data-id="${id}">Alterar pagamento</button>` : ''}${admin() && m.status === 'fechado' ? `<button class="bt claro" data-a="corrigir" data-id="${id}" data-tipo="reabrir">Desfazer saída</button>${o.admin_exclui && (!o.exclui_so_dono || S.dados.usuario.dono) ? `<button class="bt perigo" data-a="corrigir" data-id="${id}" data-tipo="excluir">Excluir do caixa</button>` : ''}` : ''}</div>`);
}
export const mudarForma = id => folha('Alterar pagamento', `<form data-f="mudar-forma" data-id="${id}">${escolha('Forma correta', 'forma', Object.entries(B.FORMA), acha(id).forma)}<button class="bt largo">Salvar</button></form>`);
export const corrigir = (id, tipo) => { const m = acha(id), ab = tipo === 'reabrir'; folha(ab ? 'Desfazer saída' : 'Excluir do caixa', `<p>${ab ? `O veículo ${esc(m.placa)} volta ao pátio` : `O registro de ${esc(m.placa)} sai do histórico de saídas`} e ${reais(m.pago ? m.total : 0)} é estornado do caixa. Fica anotado no relatório.</p><form data-f="corrigir" data-id="${id}" data-tipo="${tipo}">${campo('Motivo', 'motivo', '', 'maxlength="200" required')}<button class="bt perigo largo">${ab ? 'Desfazer saída' : 'Excluir do caixa'}</button></form>`); };
const linhaCaixa = c => `<li><button class="linha" data-a="abrir-hist" data-id="${c.id}"><span class="meio"><strong>Aberto: ${B.diaHora(c.aberto_em)}</strong><small>Por: ${esc(c.usuario)}</small>${c.fechado_em ? `<strong class="fechou">Fechado: ${B.diaHora(c.fechado_em)}</strong><small>Por: ${esc(c.fechado_por || c.usuario)}</small>` : '<strong class="aberto">Caixa aberto</strong>'}</span><span class="fim">${reais(soma(c.recebido))}<small>${c.saidas} saída(s)</small></span></button></li>`;
export const telaHistorico = () => { const l = S.cache.caixas || []; return `<h2 class="centro">Escolha o caixa para acessar o histórico</h2>${l.length ? `<ul class="linhas">${l.map(linhaCaixa).join('')}</ul>` : vazio('Nenhum caixa ainda.', 'Os caixas aparecem aqui depois de abertos.')}`; };
export const telaMovs = () => { const l = (S.cache.hist || []).filter(m => m.status !== 'aberto'); return l.length ? `<p class="centro nota">${l.length} registro(s)</p><ul class="linhas">${l.map(linhaMov).join('')}</ul>` : vazio('Nenhuma saída neste caixa.', ''); };
export const telaPlaca = () => { const l = S.cache.placa?.l, ano = S.dados.hoje.slice(0, 4); return `<form class="em-linha cartao" data-f="placa">${campo('Placa', 'placa', S.cache.placa?.p || '', 'data-placa autocapitalize="characters" autocomplete="off" maxlength="10" placeholder="ABC1D23"')}<button class="bt escuro">Consultar</button></form>${l ? `<p class="direita"><strong>Número de acessos em ${ano}:</strong> ${l.filter(m => m.status === 'fechado').length}</p>${l.length ? `<ul class="linhas">${l.map(linhaMov).join('')}</ul>` : vazio('Nenhum acesso desta placa no ano.', 'Confira se digitou certo.')}` : ''}`; };

// ── Venda ──
export function telaVenda() { const desc = ops().valor_menor && (admin() || ops().func_valor_menor); return `<form id="f-venda" data-f="venda" class="ficha-form" autocomplete="off"><p id="v-itens">Nenhum produto selecionado</p><button type="button" class="bt escuro largo" data-a="sel-produtos">Selecionar produtos</button><p class="centro grandao">Total <span id="v-total">${reais(0)}</span></p>${escolha('Forma de pagamento', 'forma', Object.entries(B.FORMA), 'dinheiro')}<div class="dois">${dinheiro('Valor recebido', 'recebido')}${desc ? dinheiro('Desconto', 'desconto') : ''}</div><p class="troco" id="v-troco"></p><div id="v-pix" class="feito" hidden></div>${campo('Nome do cliente (opcional)', 'cliente', '', 'maxlength="80"')}${marcar('Imprimir comprovante', 'imprimir', false)}<button class="bt largo">Registrar venda</button><button type="button" class="bt escuro largo" data-a="ir" data-tela="inicio">Cancelar</button></form>`; }
export function contaVenda() {
  const f = document.getElementById('f-venda'); if (!f) return null; const l = S.dados.produtos.filter(p => S.ent.prod[p.id]), tot = Math.round((l.reduce((s, p) => s + p.valor * S.ent.prod[p.id], 0) - Number(B.numero(f.desconto?.value) || 0)) * 100) / 100, din = f.forma.value === 'dinheiro', rec = B.numero(f.recebido.value);
  document.getElementById('v-itens').textContent = l.length ? l.map(p => `${S.ent.prod[p.id]} ${p.nome}`).join(', ') : 'Nenhum produto selecionado'; document.getElementById('v-total').textContent = reais(tot); f.recebido.closest('.campo').hidden = !din;
  document.getElementById('v-troco').textContent = din && rec != null && l.length ? Number(rec) >= tot ? `Troco: ${reais(rec - tot)}` : `Faltam ${reais(tot - rec)}` : ''; mostraPix(document.getElementById('v-pix'), f.forma.value === 'pix' && tot > 0, tot); return { l, tot, din, rec };
}
export async function salvarVenda(p) {
  const c = contaVenda(); if (!c.l.length) throw new Error('Selecione pelo menos um produto.'); if (c.din && !ops().nao_informar_recebido && (c.rec == null || Number(c.rec) < c.tot)) throw new Error(c.rec == null ? 'Informe o valor recebido.' : 'O valor recebido é menor que o total.');
  if (precisaCaixa()) return pedirCaixa(null);
  const v = await api('venda', { itens: c.l.map(x => ({ id: x.id, qtd: S.ent.prod[x.id] })), forma: p.forma, desconto: B.numero(p.desconto), recebido: c.din ? B.numero(p.recebido) : null, cliente: p.cliente }); S.ent = novoRasc(); await atualizar(); S.ir('inicio', true); aviso(`Venda de ${reais(v.total)} registrada.`); if (p.imprimir) await Ap.imprimir(await Ap.docVenda(v));
}
