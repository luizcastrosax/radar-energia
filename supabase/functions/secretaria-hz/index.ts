// Radar Horizontal · Secretária de licitações (IA)
// Recebe o TEXTO do edital (o celular extrai do PDF), pede à IA o dossiê estruturado e devolve JSON.
// Só para quem tem o módulo secretaria. A chave da IA fica no cofre config_privada (admin cadastra pelo app).
// Aceita 3 IAs, reconhecidas pela chave: Gemini (AIza…, tem cota grátis), GPT (sk-…/sk-proj-…) e Claude (sk-ant-…).
// POST { modo: "analisar" | "juntar", texto, obs?, parte?, de? }  ->  { ok, dados }
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// Modelo de cada IA (dá para trocar gravando "ia_modelo" no cofre config_privada).
const MODELOS: Record<string, string> = { claude: "claude-sonnet-5-5", gpt: "gpt-6.1-terra", gemini: "gemini-3.5-flash" };
const GEMINI_RESERVA = "gemini-2.5-flash";
const NOME: Record<string, string> = { claude: "Claude (Anthropic)", gpt: "GPT (OpenAI)", gemini: "Gemini (Google)" };
const PAINEL: Record<string, string> = { claude: "platform.claude.com", gpt: "platform.openai.com", gemini: "aistudio.google.com" };

function provedorDaChave(k: string) {
  if (k.startsWith("AIza")) return "gemini";
  if (k.startsWith("sk-ant-")) return "claude";
  if (k.startsWith("sk-")) return "gpt";
  return "";
}

type Resp = { texto: string; entrada?: number; saida?: number; cortado: boolean; modelo: string };
class ErroIA extends Error { constructor(public status: number, msg: string) { super(msg); } }

async function chamarClaude(chave: string, modelo: string, sistema: string, usuario: string): Promise<Resp> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": chave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: modelo, max_tokens: 16000, system: sistema, messages: [{ role: "user", content: usuario }] }),
    signal: AbortSignal.timeout(140_000),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErroIA(r.status, out?.error?.message ?? `HTTP ${r.status}`);
  const texto = (out.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  return { texto, entrada: out.usage?.input_tokens, saida: out.usage?.output_tokens, cortado: out.stop_reason === "max_tokens", modelo };
}

async function chamarGPT(chave: string, modelo: string, sistema: string, usuario: string): Promise<Resp> {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${chave}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: modelo, max_completion_tokens: 32000, response_format: { type: "json_object" },
      messages: [{ role: "system", content: sistema }, { role: "user", content: usuario }],
    }),
    signal: AbortSignal.timeout(140_000),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErroIA(r.status, out?.error?.message ?? `HTTP ${r.status}`);
  const c = out.choices?.[0];
  return { texto: c?.message?.content ?? "", entrada: out.usage?.prompt_tokens, saida: out.usage?.completion_tokens, cortado: c?.finish_reason === "length", modelo };
}

async function chamarGemini(chave: string, modelo: string, sistema: string, usuario: string): Promise<Resp> {
  const pedir = (m: string) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": chave, "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sistema }] },
      contents: [{ role: "user", parts: [{ text: usuario }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: 32768, temperature: 0.2 },
    }),
    signal: AbortSignal.timeout(140_000),
  });
  let r = await pedir(modelo);
  if (r.status === 404 && modelo !== GEMINI_RESERVA) { modelo = GEMINI_RESERVA; r = await pedir(modelo); }  // modelo aposentado: usa a reserva
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErroIA(r.status, out?.error?.message ?? `HTTP ${r.status}`);
  const c = out.candidates?.[0];
  if (!c) throw new ErroIA(400, out?.promptFeedback?.blockReason ? `bloqueado pelo Google (${out.promptFeedback.blockReason})` : "o Gemini não devolveu resposta");
  const texto = (c.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("");
  return { texto, entrada: out.usageMetadata?.promptTokenCount, saida: out.usageMetadata?.candidatesTokenCount, cortado: c.finishReason === "MAX_TOKENS", modelo };
}

function erroAmigavel(prov: string, status: number, m: string) {
  const ia = NOME[prov] ?? "IA";
  if (status === 401 || status === 403 || /api key not valid|invalid.*key|incorrect api key/i.test(m))
    return `A chave do ${ia} foi recusada. Cadastre uma chave válida em Admin → Secretária.`;
  if (/credit|billing|insufficient_quota|exceeded your current quota|balance/i.test(m) && prov !== "gemini")
    return `A conta do ${ia} está sem crédito. Adicione crédito em ${PAINEL[prov]}.`;
  if (status === 429 || /RESOURCE_EXHAUSTED|rate limit|quota/i.test(m))
    return prov === "gemini"
      ? "A cota grátis do Gemini acabou por agora (limite por minuto ou por dia). Espere alguns minutos, ou amanhã, e tente de novo."
      : "Muitas análises seguidas. Espere um minuto e tente de novo.";
  if (status === 404) return `O modelo de IA não foi encontrado no ${ia}. Avise o suporte do app.`;
  return `Falha no ${ia}: ${m}`;
}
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
    const { data: cofre } = await adm.from("config_privada").select("chave,valor").in("chave", ["ia_api_key", "ia_provedor", "ia_modelo", "anthropic_api_key"]);
    const cf: Record<string, string> = Object.fromEntries((cofre ?? []).map((c: { chave: string; valor: string }) => [c.chave, c.valor]));
    const chave = cf.ia_api_key || cf.anthropic_api_key || "";
    const prov = cf.ia_provedor || provedorDaChave(chave);
    if (!chave || !prov) return json({ ok: false, erro: "A chave da IA ainda não foi cadastrada (Admin → Secretária).", sem_chave: true }, 412);

    const corpo = await req.json();
    const texto = String(corpo.texto ?? "");
    if (!texto.trim()) return json({ ok: false, erro: "Nenhum texto recebido." }, 400);
    if (texto.length > MAX_TEXTO) return json({ ok: false, erro: "Parte grande demais; o app divide automaticamente." }, 413);

    const obs = corpo.obs ? `Observação do dono: ${String(corpo.obs).slice(0, 500)}\n` : "";
    const instr = corpo.modo === "juntar"
      ? `${obs}Abaixo estão extrações parciais (JSON) do MESMO edital, feitas parte por parte. Junte tudo num único dossiê, sem repetir itens nem documentos, mantendo as páginas citadas e escolhendo o veredito final.`
      : `${obs}${corpo.de > 1 ? `Esta é a PARTE ${corpo.parte} de ${corpo.de} dos documentos. Extraia só o que está nesta parte.` : ""}`;

    // 3) IA escolhida pelo dono (Gemini, GPT ou Claude)
    const usuario = `${instr}\n\n${FORMATO}\n\n=== DOCUMENTOS ===\n${texto}`;
    const modelo = cf.ia_modelo || MODELOS[prov];
    let resp: Resp;
    try {
      resp = prov === "gemini" ? await chamarGemini(chave, modelo, PAPEL, usuario)
        : prov === "gpt" ? await chamarGPT(chave, modelo, PAPEL, usuario)
        : await chamarClaude(chave, modelo, PAPEL, usuario);
    } catch (e) {
      if (e instanceof ErroIA) return json({ ok: false, erro: erroAmigavel(prov, e.status, e.message) }, 502);
      throw e;
    }
    await adm.from("hz_ia_uso").insert({ quem: userData?.user?.id ?? null, tokens_entrada: resp.entrada ?? null, tokens_saida: resp.saida ?? null, modelo: `${prov}:${resp.modelo}` });
    return json({ ok: true, dados: extrairJSON(resp.texto), truncado: resp.cortado, ia: prov });
  } catch (e) {
    const m = String((e as Error).message ?? e);
    return json({ ok: false, erro: /timeout|aborted/i.test(m) ? "A IA demorou demais nesta parte. Tente de novo ou envie menos anexos." : m }, 500);
  }
});
