// Ticket que o cliente abre pelo WhatsApp.
import { pixCopia, qrSvg } from './aparelho.js';
import { rpc, esc, reais, hora, dia, diaHora, duracao, placaHtml, CAT, MODO, FORMA, somaItens, regraPreco, num5, cor } from './base.js';
const alvo = document.getElementById('ticket'), codigo = location.hash.slice(1);
let ocupado = false;
const pix = (k, v) => { if (!(v > 0) || (!k.pix && !k.pix_copia)) return ''; const c = k.pix_copia || pixCopia({ chave: k.pix, tipo: k.pix_tipo, nome: k.nome, valor: v }); return `<details class="tk-qr"><summary>Pagar com Pix</summary>${qrSvg(c)}<textarea readonly rows="3" aria-label="Pix copia e cola">${esc(c)}</textarea><p>Mostre o comprovante na saída. O valor muda com o tempo.</p></details>`; };
function pinta(k) {
  const abertos = [...alvo.querySelectorAll('details')].map(d => d.open);
  const m = k.mov, fechado = m.status === 'fechado', srv = somaItens(m), agora = m.estadia == null ? null : Number(m.estadia) + srv;
  alvo.innerHTML = `<header class="tk-topo"><img src="${k.logo && /^data:image\//.test(k.logo) ? esc(k.logo) : 'icone.svg'}" alt="" height="44"><div><strong>${esc(k.nome)}</strong><span>${fechado ? 'Recibo' : 'Ticket'} nº ${num5(m.numero)}</span></div></header>
  <section class="tk-papel">${placaHtml(m.placa, 'grande')}
    <p class="tk-carro">${esc([m.modelo || CAT[m.categoria], m.cor].filter(Boolean).join(' '))}${m.vaga ? ` · vaga ${m.vaga}` : ''}</p>
    <div class="tk-valor"><span>${fechado ? (m.pago ? 'Total pago' : 'Total a pagar') : m.modalidade === 'mensalista' && !srv ? 'Mensalista' : 'Valor até agora'}</span><strong>${fechado ? reais(m.total) : m.modalidade === 'mensalista' && !srv ? 'Incluído' : agora == null ? 'Consulte no caixa' : reais(agora)}</strong></div>
    <dl><div><dt>Entrada</dt><dd>${diaHora(m.entrada)}</dd></div>
      ${fechado ? `<div><dt>Saída</dt><dd>${diaHora(m.saida)}</dd></div>` : ''}
      <div><dt>Permanência</dt><dd>${duracao(m.entrada, fechado ? m.saida : k.agora)}</dd></div>
      <div><dt>Cobrança</dt><dd>${m.promo_gratis ? 'Grátis pela promoção' : MODO[m.modalidade]}</dd></div>
      ${m.convenio ? `<div><dt>Convênio</dt><dd>${esc(m.convenio)}</dd></div>` : ''}${m.servicos.map(s => `<div><dt>${esc(s.nome)}</dt><dd>${reais(s.preco)}</dd></div>`).join('')}${m.produtos.map(s => `<div><dt>${s.qtd} ${esc(s.nome)}</dt><dd>${reais(s.preco * s.qtd)}</dd></div>`).join('')}
      ${Number(m.desconto) ? `<div><dt>Desconto</dt><dd>− ${reais(m.desconto)}</dd></div>` : ''}
      ${m.forma ? `<div><dt>Pagamento</dt><dd>${FORMA[m.forma]}</dd></div>` : ''}</dl>
    ${fechado ? '' : `<p class="nota">${m.convenio || m.promo_gratis ? '' : esc(regraPreco(m.modalidade, k.regra))}</p>`}</section>
  ${k.boas_vindas && !fechado ? `<p class="tk-fim">${esc(k.boas_vindas)}</p>` : ''}${fechado ? '' : `<details class="tk-qr"><summary>Mostrar QR Code na saída</summary>${qrSvg(location.href)}</details>`}${pix(k, fechado ? (m.pago ? 0 : m.total) : agora)}
  ${fechado ? '<p class="tk-fim">Obrigado pela preferência. Boa viagem!</p>' : m.chamado_em
    ? `<p class="tk-aviso">Avisamos a equipe às ${hora(m.chamado_em)} que você está a caminho.</p><button class="bt claro" id="avisar">Avisar de novo</button>`
    : '<button class="bt" id="avisar">Estou indo buscar o carro</button>'}
  <p class="tk-erro" id="erro" role="alert"></p>
  <footer>${k.endereco ? `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(k.endereco)}" target="_blank" rel="noopener">${esc(k.endereco)}</a>` : ''}${k.telefone ? `<a href="tel:${esc(k.telefone.replace(/[^\d+]/g, ''))}">${esc(k.telefone)}</a>` : ''}</footer>`;
  alvo.querySelectorAll('details').forEach((d, i) => { d.open = !!abertos[i]; });
  const b = document.getElementById('avisar'); if (b) b.onclick = () => { b.disabled = true; carrega(true); };
}
async function carrega(avisar = false) {
  if (ocupado && !avisar) return; ocupado = true;
  try {
    const k = await rpc('p10_ticket', { codigo, avisar });
    if (k.erro) alvo.innerHTML = `<section class="tk-papel"><h1>${esc(k.erro)}</h1><p>Peça à equipe do estacionamento para reenviar o link.</p></section>`; else pinta(k);
  } catch (e) {
    const x = document.getElementById('erro'); if (x) { x.textContent = e.message; const b = document.getElementById('avisar'); if (b) b.disabled = false; }
    else alvo.innerHTML = `<section class="tk-papel"><h1>${esc(e.message)}</h1></section>`;
  } finally { ocupado = false; }
}
carrega(); setInterval(() => { if (!document.hidden) carrega(); }, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) carrega(); });
