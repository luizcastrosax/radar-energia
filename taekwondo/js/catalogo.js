// Vocabulário do Taekwondo: categorias, golpes e exercícios. Ajustes de regra ficam só aqui.
export const CLASSES = ['Cadete', 'Juvenil', 'Sub 21', 'Adulto', 'Master'];
const K = (a, m) => [...a.map(x => `-${x}kg`), `+${m}kg`];
export const PESOS = {
  M: { Cadete: K([33, 37, 41, 45, 49, 53, 57, 61, 65], 65), Juvenil: K([45, 48, 51, 55, 59, 63, 68, 73, 78], 78), Adulto: K([54, 58, 63, 68, 74, 80, 87], 87) },
  F: { Cadete: K([29, 33, 37, 41, 44, 47, 51, 55, 59], 59), Juvenil: K([42, 44, 46, 49, 52, 55, 59, 63, 68], 68), Adulto: K([46, 49, 53, 57, 62, 67, 73], 73) }
};
// Sub 21 e Master usam a tabela de pesos do Adulto
for (const x of ['M', 'F']) PESOS[x]['Sub 21'] = PESOS[x].Master = PESOS[x].Adulto;
export const pesos = (s, c) => PESOS[s]?.[c] || PESOS.M.Adulto;

export const SITUACOES = [['ataque', 'Ataque'], ['contra', 'Contra-ataque'], ['antecipa', 'Antecipação'], ['induz', 'Indução'], ['defesa', 'Defesa'], ['falta', 'Falta']];
export const SIT = Object.fromEntries(SITUACOES);
// Pontuação WT 2026: soco 1, meio 2, cabeça 3, giratório no meio 4, giratório na cabeça 6.
const GOLPES = [
  { a: 'Bandal', alvo: 'meio', p: 2 }, { a: 'Perna da frente', alvo: 'meio', p: 2 }, { a: 'Empurrão (miro)', alvo: 'meio', p: 2 },
  { a: 'Dolio alto', alvo: 'cabeca', p: 3 }, { a: 'Frente na cabeça', alvo: 'cabeca', p: 3 }, { a: 'Machado (neryo)', alvo: 'cabeca', p: 3 },
  { a: 'Costas (tuit)', alvo: 'meio', p: 4 }, { a: 'Giratório alto', alvo: 'cabeca', p: 6 }, { a: 'Soco', alvo: 'meio', p: 1 }
];
export const PAINEL = {
  ataque: GOLPES, contra: GOLPES, antecipa: GOLPES, induz: GOLPES,
  defesa: ['Defesa alta', 'Defesa baixa', 'Saída para trás', 'Saída lateral', 'Corte com a perna', 'Clinche'].map(a => ({ a, p: 0 })),
  falta: ['Saiu da área', 'Queda', 'Agarrou', 'Passividade', 'Outra falta'].map(a => ({ a, p: 0 }))
};
export const FICHA = [['defesa_alta', 'Defesa alta'], ['defesa_baixa', 'Defesa baixa'], ['saidas', 'Formas de saída e contra-ataque'], ['ataques', 'Formas de ataque'], ['fortes', 'Pontos fortes'], ['fracos', 'Pontos fracos'], ['como_ganha', 'Como ganhou as lutas ao longo dos anos'], ['notas', 'Anotações']];
export const PLANO = [['ataques', 'Ataques', 'O que entra nele e em que distância'], ['contra', 'Contra-ataques na falha', 'Quando ele erra, responder com…'], ['antecipa', 'Antecipações na falha', 'O sinal que ele dá antes e o golpe que corta'], ['induz', 'Induzir a falha', 'Como provocar o erro dele'], ['notas', 'Anotação', '']];
// Sugestões iniciais. O professor edita livremente antes de enviar.
export const EXERCICIOS = [
  { nome: 'Guarda alta com raquete', dose: '4 x 1 min', como: 'Parceiro alterna dolio alto lento nos dois lados. Bloquear sem baixar a outra mão.' },
  { nome: 'Corte com a perna da frente', dose: '5 x 30 s por perna', como: 'Parceiro avança em bandal. Subir o joelho e cortar antes de ele encostar.' },
  { nome: 'Saída e resposta', dose: '4 x 1 min', como: 'Um passo para trás no ataque do parceiro e bandal na volta, sem pausa.' },
  { nome: 'Saída lateral com dolio', dose: '3 x 8 por lado', como: 'Sair em diagonal da linha de ataque e chutar enquanto o parceiro ainda avança.' },
  { nome: 'Reação ao sinal', dose: '5 x 40 s', como: 'Professor mostra a raquete sem avisar. Chutar no menor tempo possível e voltar à guarda.' },
  { nome: 'Finta e ataque', dose: '4 x 1 min', como: 'Finta de perna da frente, esperar a reação e entrar com o segundo golpe.' },
  { nome: 'Controle de distância na borda', dose: '4 x 1 min', como: 'Começar a um passo da linha e sair girando, sem pisar fora.' },
  { nome: 'Sequência de três chutes', dose: '5 x 20 s', como: 'Bandal, bandal e dolio alto na raquete, mantendo a base entre os golpes.' }
];
