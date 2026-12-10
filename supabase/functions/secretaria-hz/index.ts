// Radar Horizontal · Secretária de licitações (IA)
// Recebe o TEXTO do edital (o celular extrai do PDF), pede à IA o dossiê estruturado e devolve JSON.
// Só para a equipe ativa (hz_is_ativo). A chave da IA fica no cofre config_privada (admin cadastra pelo app).
// POST { modo: "analisar" | "juntar", texto, obs?, parte?, de? }  ->  { ok, dados }
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const MODELO = "claude-sonnet-5-5";
const MAX_TEXTO = 450_000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const PAPEL = `Você é a secretária executiva de licitações da T-Shirt Horizontal, fábrica de camisas, fardamento e confecção em Maceió/AL (ME/EPP no Simples Nacional). Lê editais com olhar de contador e de advogado de licitações (Lei 14.133/2021, LC 123/2006). Missão: o dono não pode errar nada.
Regras: seja literal e precisa; copie números, datas, quantidades e exigências exatamente como estão; indique a página ("arquivo · pág. N", conforme as marcações [arquivo · pág. N] do texto) de cada informação; se algo não estiver no documento, deixe vazio ou null; nunca invente.
Em "riscos", aponte armadilhas reais para uma confecção: prazos curtos, amostra, especificação de tecido difícil, lote com itens que não são vestuário, exigência de capital ou patrimônio, garantia, multas altas, entrega distante, pagamento longo, registro de preços sem garantia de compra.
Em "perguntas", escreva pedidos de esclarecimento prontos para enviar ao pregoeiro sobre pontos ambíguos.
Em "tarefas", faça o checklist em ordem cronológica, do cadastro ao pagamento, com prazos concretos.
"resumo_whatsapp": até 900 caracteres, português simples, para a equipe.`;

const FORMATO = `Responda SOMENTE com um objeto JSON válido, sem texto antes ou depois, neste formato:
{"orgao":"","numero":"","processo":"","modalidade":"","criterio":"","registro_precos":false,"objeto":"","valor_total_estimado":null,"plataforma":"","uasg_ou_codigo":"",
"datas":[{"evento":"","data":"AAAA-MM-DD","hora":"HH:MM","obs":"","pagina":""}],
"itens":[{"item":"","lote":"","descricao":"","especificacao":"tecido, gramatura, cor, gola, estampa, tamanhos","quantidade":null,"unidade":"","valor_unit_estimado":null,"exclusivo_me_epp":false,"pagina":""}],
"habilitacao":{"juridica":[],"fiscal_trabalhista":[],"economico_financeira":[],"tecnica":[],"declaracoes":[]},
"amostra":{"exige":false,"prazo":"","como":"","pagina":""},
"entrega":{"prazo":"","local":"","condicoes":"","pagina":""},
"pagamento":{"prazo":"","condicoes":"","pagina":""},
"garantia":"","me_epp":"","reajuste":"","penalidades":[],
"riscos":[{"nivel":"alto|medio|baixo","ponto":"","por_que":"","pagina":""}],
"perguntas":[],
"tarefas":[{"tarefa":"","quando":""}],
"veredito":{"participar":"sim|talvez|nao","motivo":""},
"resumo_whatsapp":""}`;

function extrairJSON(t: string) {
  const ini = t.indexOf("{"), fim = t.lastIndexOf("}");
  if (ini < 0 || fim < ini) throw new Error("a IA não devolveu o dossiê no formato esperado");
  return JSON.parse(t.slice(ini, fim + 1));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    // 1) quem está pedindo precisa ser da equipe ativa
    const auth = req.headers.get("Authorization") ?? "";
    const eu = createClient(URL_, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: ativo } = await eu.rpc("hz_tem_modulo", { p_modulo: "secretaria" });
    if (!ativo) return json({ ok: false, erro: "A Secretária não está liberada para o seu usuário." }, 403);
    const { data: userData } = await eu.auth.getUser();

    // 2) chave da IA, no cofre
    const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const { data: k } = await adm.from("config_privada").select("valor").eq("chave", "anthropic_api_key").maybeSingle();
    if (!k?.valor) return json({ ok: false, erro: "A chave da IA ainda não foi cadastrada (Admin → Secretária).", sem_chave: true }, 412);

    const corpo = await req.json();
    const texto = String(corpo.texto ?? "");
    if (!texto.trim()) return json({ ok: false, erro: "Nenhum texto recebido." }, 400);
    if (texto.length > MAX_TEXTO) return json({ ok: false, erro: "Parte grande demais; o app divide automaticamente." }, 413);

    const obs = corpo.obs ? `Observação do dono: ${String(corpo.obs).slice(0, 500)}\n` : "";
    const instr = corpo.modo === "juntar"
      ? `${obs}Abaixo estão extrações parciais (JSON) do MESMO edital, feitas parte por parte. Junte tudo num único dossiê, sem repetir itens nem documentos, mantendo as páginas citadas e escolhendo o veredito final.`
      : `${obs}${corpo.de > 1 ? `Esta é a PARTE ${corpo.parte} de ${corpo.de} dos documentos. Extraia só o que está nesta parte.` : ""}`;

    // 3) IA
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": k.valor, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODELO, max_tokens: 16000, system: PAPEL,
        messages: [{ role: "user", content: `${instr}\n\n${FORMATO}\n\n=== DOCUMENTOS ===\n${texto}` }],
      }),
      signal: AbortSignal.timeout(140_000),
    });
    const out = await r.json();
    if (!r.ok) {
      const m = out?.error?.message ?? `HTTP ${r.status}`;
      const amigavel = r.status === 401 ? "A chave da IA foi recusada. Cadastre uma chave válida em Admin → Secretária."
        : r.status === 429 ? "Muitas análises seguidas. Espere um minuto e tente de novo."
        : /credit|billing/i.test(m) ? "A conta da IA está sem crédito. Adicione crédito no console da Anthropic." : `Falha na IA: ${m}`;
      return json({ ok: false, erro: amigavel }, 502);
    }
    const textoIA = (out.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
    await adm.from("hz_ia_uso").insert({ quem: userData?.user?.id ?? null, tokens_entrada: out.usage?.input_tokens, tokens_saida: out.usage?.output_tokens, modelo: MODELO });
    return json({ ok: true, dados: extrairJSON(textoIA), truncado: out.stop_reason === "max_tokens" });
  } catch (e) {
    const m = String((e as Error).message ?? e);
    return json({ ok: false, erro: /timeout|aborted/i.test(m) ? "A IA demorou demais nesta parte. Tente de novo ou envie menos anexos." : m }, 500);
  }
});
