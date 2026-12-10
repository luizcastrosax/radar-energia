// Radar Horizontal · Espião de conteúdo (IA)
// Usa a MESMA chave de IA da Secretária (cofre config_privada): Gemini, GPT ou Claude.
// Só para quem tem o módulo "espiao".
// POST { modo: "decompor", perfil, subnicho?, url?, texto }   -> { ok, dados: molde }
// POST { modo: "roteiro",  perfil, subnicho?, molde?, pedido? } -> { ok, dados: roteiro }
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

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const PAPEL = `Você é o Espião de conteúdo: estrategista de vídeo curto e de anúncios (Reels, TikTok, Shorts, Meta Ads) que faz engenharia reversa do que performa.
Regras: copie a ESTRUTURA (gancho, ritmo, sequência, tipo de corte, cores, prova, CTA), nunca a arte, a marca, a foto ou o texto de terceiros.
Seja concreto: tempos em segundos, falas prontas, tomadas que dá para gravar com celular. Português do Brasil.
Respeite todas as restrições do perfil. Se faltar informação, assuma o mais provável e diga o que assumiu em "observacoes".`;

const F_MOLDE = `Responda SOMENTE com JSON válido:
{"titulo":"","subnicho":"","marca":"","resumo":"","gancho":"o que prende nos 3 primeiros segundos e por quê","ritmo":"duração total, cortes por segundo, pausas","cores":"paleta, luz, contraste","cortes":"tipos de corte, legendas, transições, sons",
"estrutura":[{"tempo":"0-3s","bloco":"Gancho","o_que_acontece":""}],
"por_que_funciona":"gatilho psicológico e lógica de venda","sinais":"evidências de performance citadas no material","nota":7,"observacoes":""}`;

const F_ROTEIRO = `Responda SOMENTE com JSON válido:
{"titulo":"","subnicho":"","gancho":"frase/ação dos primeiros 3 segundos",
"cenas":[{"tempo":"0-3s","fala":"","tela":"o que aparece / texto na tela","corte":"tipo de corte ou transição"}],
"legenda":"legenda do post com hashtags","cta":"chamada para ação","o_que_filmar":"lista de tomadas para gravar com o celular","edicao":"instruções de edição: ritmo, cores, legendas, música","observacoes":""}`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const eu = createClient(URL_, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: ativo } = await eu.rpc("hz_tem_modulo", { p_modulo: "espiao" });
    if (!ativo) return json({ ok: false, erro: "O Espião não está liberado para o seu usuário." }, 403);
    const { data: userData } = await eu.auth.getUser();

    const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const { data: cofre } = await adm.from("config_privada").select("chave,valor").in("chave", ["ia_api_key", "ia_provedor", "ia_modelo", "anthropic_api_key"]);
    const cf: Record<string, string> = Object.fromEntries((cofre ?? []).map((c: { chave: string; valor: string }) => [c.chave, c.valor]));
    const chave = cf.ia_api_key || cf.anthropic_api_key || "";
    const prov = cf.ia_provedor || provedorDaChave(chave);
    if (!chave || !prov) return json({ ok: false, erro: "A chave da IA ainda não foi cadastrada (Admin → Secretária). O turno da madrugada continua funcionando sem ela.", sem_chave: true }, 412);

    const c = await req.json();
    const { data: perfil } = await adm.from("hz_espiao_perfis").select("id,nome,config,foco").eq("id", String(c.perfil ?? "")).maybeSingle();
    if (!perfil) return json({ ok: false, erro: "Perfil não encontrado." }, 400);
    const ctx = `=== PERFIL: ${perfil.nome} ===\n${JSON.stringify(perfil.config)}\n${c.subnicho ? `Sub-nicho: ${String(c.subnicho).slice(0, 120)}\n` : ""}`;

    let usuario: string;
    if (c.modo === "decompor") {
      const texto = String(c.texto ?? "").slice(0, 60_000);
      if (!texto.trim()) return json({ ok: false, erro: "Descreva o vídeo/anúncio ou cole a legenda e a transcrição." }, 400);
      usuario = `${ctx}\nFaça a engenharia reversa deste vídeo/anúncio de referência${c.url ? ` (${String(c.url).slice(0, 300)})` : ""}:\n\n${texto}\n\n${F_MOLDE}`;
    } else if (c.modo === "roteiro") {
      const molde = c.molde ? JSON.stringify(c.molde).slice(0, 20_000) : "(sem molde: use o melhor padrão conhecido para este sub-nicho)";
      usuario = `${ctx}\n=== MOLDE A SEGUIR ===\n${molde}\n${c.pedido ? `\nPedido do dono: ${String(c.pedido).slice(0, 800)}\n` : ""}\nEscreva um roteiro NOVO para a marca do perfil, no mesmo padrão do molde (mesmo gancho, ritmo e estrutura), com o produto/mensagem do perfil.\n\n${F_ROTEIRO}`;
    } else return json({ ok: false, erro: "Modo inválido." }, 400);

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
    await adm.from("hz_ia_uso").insert({ quem: userData?.user?.id ?? null, tokens_entrada: resp.entrada ?? null, tokens_saida: resp.saida ?? null, modelo: `${prov}:${resp.modelo}:espiao` });
    const t = resp.texto, ini = t.indexOf("{"), fim = t.lastIndexOf("}");
    if (ini < 0 || fim < ini) return json({ ok: false, erro: "A IA não devolveu no formato esperado. Tente de novo." }, 502);
    return json({ ok: true, dados: JSON.parse(t.slice(ini, fim + 1)), ia: prov });
  } catch (e) {
    const m = String((e as Error).message ?? e);
    return json({ ok: false, erro: /timeout|aborted/i.test(m) ? "A IA demorou demais. Tente de novo." : m }, 500);
  }
});
