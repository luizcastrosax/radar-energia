// Radar Horizontal · licitações abertas no PNCP (Portal Nacional de Contratações Públicas, Lei 14.133)
// Procura, em AL e PE, compras públicas com proposta em aberto cujo objeto fala de camisa, fardamento,
// uniforme, abadá, vestuário… e grava em hz_licitacoes (sem apagar o status/anotações da equipe).
//
// O PNCP é lento e responde 429 a rajadas; a função tem 150 s de vida. Por isso trabalha em fatias:
// cada chamada processa as próximas combinações estado × modalidade até ~100 s e guarda onde parou
// (hz_estado), inclusive a página. O agendamento chama a cada 6 min, às 07h e às 13h de Maceió.
import { createClient } from "npm:@supabase/supabase-js@2";

const API = "https://pncp.gov.br/api/consulta/v1/contratacoes/proposta";
// 6 pregão eletrônico, 8 dispensa, 7 pregão presencial, 4/5 concorrência, 9 inexigibilidade, 12 credenciamento
const MODALIDADES = [6, 8, 7, 4, 5, 9, 12];
const TAREFAS = ["AL", "PE"].flatMap((uf) => MODALIDADES.map((m) => ({ uf, m })));
const ORCAMENTO_MS = 100_000;
const TERMOS: [string, RegExp][] = [
  ["camisa", /\bcamis(a|as|eta|etas|aria)\b/],
  ["fardamento", /\bfard(a|as|amento|amentos)\b/],
  ["uniforme", /\buniformes?\b/],
  ["abadá", /\babadas?\b/],
  ["vestuário", /\bvestuario/],
  ["jaleco", /\bjalecos?\b/],
  ["colete", /\bcoletes?\b/],
  ["malha/confecção", /\b(confeccao|confeccoes) de (camis|unif|fard|roupa|vestuar|peca)/],
  ["boné", /\bbones?\b/],
];
const FORA = /\b(colete balistico|coletes balisticos|uniformizacao de jurisprudencia|tarifa uniforme)\b/;

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const norm = (s: string) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ymd = (d: Date) => d.toISOString().slice(0, 10).replaceAll("-", "");
const iso = (s?: string) => (s ? (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "-03:00") : null); // PNCP manda hora de Brasília
const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

// deno-lint-ignore no-explicit-any
async function buscar(uf: string, mod: number, dataFinal: string, prazo: number, inicio = 1): Promise<{ lidas: any[]; parou: number | null }> {
  // deno-lint-ignore no-explicit-any
  const todos: any[] = [];
  for (let pagina = inicio; pagina <= 40; pagina++) {
    const u = `${API}?dataFinal=${dataFinal}&codigoModalidadeContratacao=${mod}&uf=${uf}&pagina=${pagina}&tamanhoPagina=50`;
    let r: Response | null = null;
    for (let t = 0; t < 4; t++) {
      if (Date.now() > prazo) return { lidas: todos, parou: pagina };   // continua desta página na próxima chamada
      try {
        r = await fetch(u, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(30000) });
        if (r.status === 204 || r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) break;
        if (r.status === 429) await pausa(1000 * Math.min(10, Number(r.headers.get("retry-after")) || 3 * (t + 1)));
      } catch (_) { /* tenta de novo */ }
      await pausa(700 * (t + 1));
    }
    if (!r || r.status === 204) break;
    if (!r.ok) throw new Error(`PNCP ${uf}/${mod}: HTTP ${r.status} ${(await r.text()).slice(0, 80)}`);
    const j = await r.json();
    todos.push(...(j.data ?? []));
    if (!j.paginasRestantes || j.paginasRestantes <= 0) break;
    await pausa(500);
  }
  return { lidas: todos, parou: null };
}

// deno-lint-ignore no-explicit-any
function filtrar(lidas: any[], agora: string) {
  const linhas = [];
  for (const c of lidas) {
    const id = c.numeroControlePNCP;
    if (!id) continue;
    const texto = norm(`${c.objetoCompra} ${c.informacaoComplementar ?? ""}`);
    if (FORA.test(texto)) continue;
    const termos = TERMOS.filter(([, re]) => re.test(texto)).map(([n]) => n);
    if (!termos.length) continue;
    const cnpj = c.orgaoEntidade?.cnpj ?? "";
    linhas.push({
      id,
      uf: c.unidadeOrgao?.ufSigla ?? null,
      municipio: c.unidadeOrgao?.municipioNome ?? null,
      orgao: c.orgaoEntidade?.razaosocial ?? c.orgaoEntidade?.razaoSocial ?? null,
      cnpj_orgao: cnpj || null,
      unidade: c.unidadeOrgao?.nomeUnidade ?? null,
      objeto: c.objetoCompra ?? null,
      modalidade: c.modalidadeNome ?? null,
      situacao: c.situacaoCompraNome ?? null,
      valor_estimado: c.valorTotalEstimado ?? null,
      abertura: iso(c.dataAberturaProposta),
      encerramento: iso(c.dataEncerramentoProposta),
      publicada: iso(c.dataPublicacaoPncp),
      link_origem: c.linkSistemaOrigem ?? null,
      link_pncp: cnpj && c.anoCompra && c.sequencialCompra
        ? `https://pncp.gov.br/app/editais/${cnpj}/${c.anoCompra}/${c.sequencialCompra}` : null,
      termos,
      visto_em: agora,
    });
  }
  return linhas;
}

Deno.serve(async () => {
  const inicio = Date.now();
  const prazo = inicio + ORCAMENTO_MS;
  const agora = new Date().toISOString();
  const { data: est } = await db.from("hz_estado").select("valor").eq("chave", "pncp").maybeSingle();
  // deno-lint-ignore no-explicit-any
  let s: any = est?.valor ?? {};
  if (!s.log || s.proxima == null || s.proxima >= TAREFAS.length) {
    const { data: log } = await db.from("hz_importacoes")
      .insert({ fonte: "pncp", base_ref: agora.slice(0, 10), total: 0, importados: 0 }).select("id").single();
    s = { proxima: 0, log: log?.id, lidas: 0, camisaria: 0, erros: [] };
  }
  const dataFinal = ymd(new Date(Date.now() + 180 * 864e5));
  const feitas: string[] = [];
  while (s.proxima < TAREFAS.length && Date.now() < prazo - 15_000) {
    const { uf, m } = TAREFAS[s.proxima];
    try {
      const { lidas, parou } = await buscar(uf, m, dataFinal, prazo, s.pagina ?? 1);
      const linhas = filtrar(lidas, agora);
      if (linhas.length) {
        const { error } = await db.from("hz_licitacoes").upsert(linhas, { onConflict: "id" });
        if (error) throw error;
      }
      s.lidas += lidas.length; s.camisaria += linhas.length;
      if (parou) { s.pagina = parou; break; }   // tempo acabou no meio: guarda a página e segue na próxima chamada
    } catch (e) {
      s.erros.push(String((e as Error).message ?? e).slice(0, 120));
    }
    feitas.push(`${uf}/${m}`);
    s.proxima++; s.pagina = 1;
    await pausa(400);
  }
  const fim = s.proxima >= TAREFAS.length;
  await db.from("hz_estado").upsert({ chave: "pncp", valor: s, atualizado_em: new Date().toISOString() });
  await db.from("hz_importacoes").update({
    status: fim ? (s.erros.length ? (s.erros.length < TAREFAS.length ? "parcial" : "erro") : "concluida") : "rodando",
    total: s.lidas, importados: s.camisaria,
    detalhe: (fim ? "" : `${s.proxima}/${TAREFAS.length} consultas feitas`) + (s.erros.length ? (fim ? "" : " · ") + s.erros.join(" | ") : "") || null,
    concluido_em: fim ? new Date().toISOString() : null,
  }).eq("id", s.log);
  return json({ ok: true, feitas, proxima: s.proxima, de: TAREFAS.length, lidas: s.lidas, camisaria: s.camisaria, erros: s.erros, ms: Date.now() - inicio });
});
