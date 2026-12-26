// Começo e fim do dia: quem chega primeiro abre o caixa; no horário definido, o app chama para fechar.
import * as B from './base.js';
import { S, admin, agora, folha, fecharFolha, ops, local } from './nucleo.js';
import { corpoAbrir, corpoFechar } from './gestao.js';

const VOLTA = 10 * 60e3, SONECA = 30 * 60e3;
let chegou = false, saiuEm = 0;
export const marcarAcesso = () => { chegou = true; };
const hora = () => /^([01]\d|2[0-3]):[0-5]\d$/.test(ops().fecha_hora) ? ops().fecha_hora : '18:00';
const mexe = () => admin() || !ops().caixa_so_admin;
const presa = on => document.getElementById('folha').classList.toggle('presa', on);
const chave = c => `p10_soneca_${c.id}`;

// Passou da hora de fechar? Vale também para o caixa que ficou aberto de um dia para o outro.
export function passouDaHora(c, t = agora()) {
  const hoje = B.dataCurta(t), abriu = B.dataCurta(c.aberto_em), limite = hora();
  if (hoje !== abriu) return 'ontem';
  return B.hora(t) >= limite && B.hora(c.aberto_em) < limite ? 'hoje' : '';
}
function pedirAbertura() {
  const u = S.dados.ultimo_caixa, hoje = u && B.dataCurta(u.fechado_em) === B.dataCurta(agora()), livre = admin() || hoje;
  if (!mexe()) return folha('Caixa fechado', '<p>O caixa de hoje ainda não foi aberto. Só o administrador pode abrir.</p><button class="bt largo" data-a="fechar">Entendi</button>');
  folha(hoje ? 'O caixa está fechado' : 'Abra o caixa do dia', `${corpoAbrir('Abrir caixa')}${livre ? '<button class="bt claro largo" data-a="fechar">Agora não, só consultar</button>' : '<button class="link" data-a="sair">Sair da conta</button>'}`);
  presa(!livre);
}
function pedirFechamento(c, quando) {
  folha(quando === 'ontem' ? 'Feche o caixa anterior' : 'Fim do dia: feche o caixa', `${quando === 'ontem' ? `<p class="recado-cx">O caixa aberto em ${B.diaHora(c.aberto_em)} ainda não foi fechado.</p>` : ''}${corpoFechar()}<button class="bt claro largo" data-a="soneca">Ainda não, lembrar em 30 minutos</button>`).dataset.fim = c.id;
}
export const soneca = fecharFolha;
export function vigiar() {
  const d = document.getElementById('folha'); if (!S.dados || S.teste || !ops().caixa_ativo) { chegou = false; return; }
  const c = S.dados.caixa;
  if (c) {
    chegou = false; if (d.open && d.classList.contains('presa')) fecharFolha();
    if (d.open || !ops().fecha_auto || !mexe() || !['inicio', 'caixa', 'patio'].includes(S.tela)) return;
    const q = passouDaHora(c); if (q && Number(local.get(chave(c)) || 0) < agora()) pedirFechamento(c, q);
  } else if (chegou && !d.open && ops().abre_auto) { chegou = false; pedirAbertura(); }
}
document.getElementById('folha').addEventListener('cancel', e => { if (e.currentTarget.classList.contains('presa')) e.preventDefault(); });
// Fechar o aviso por qualquer caminho vale como "lembrar em 30 minutos".
document.getElementById('folha').addEventListener('close', e => { const id = e.currentTarget.dataset.fim; delete e.currentTarget.dataset.fim; if (id) local.set(chave({ id }), String(agora() + SONECA)); });
document.addEventListener('visibilitychange', () => { if (document.hidden) saiuEm = Date.now(); else if (saiuEm && Date.now() - saiuEm > VOLTA) chegou = true; });
