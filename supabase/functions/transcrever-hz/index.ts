// Radar Horizontal · transcrição dos áudios da conversa
// Chamada pelo banco (gatilho em hz_mensagens, tipo "audio", via pg_net) com o segredo x-hz-segredo.
// Usa a mesma chave de IA do app (cofre config_privada): Gemini ouve o áudio direto; GPT usa a transcrição da OpenAI.
// O Claude não recebe áudio: nesse caso o áudio fica sem texto e a mensagem avisa.
// Grava em hz_mensagens.dados: transcricao (texto) ou transcricao_erro (motivo).
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GEMINI = ["gemini-3.5-flash", "gemini-2.5-flash"];
const OPENAI = ["gpt-4o-mini-transcribe", "whisper-1"];
const PEDIDO = "Transcreva este áudio de um cliente de uma fábrica de camisas, em português do Brasil, exatamente como foi falado. " +
  "Corrija só a pontuação. Não resuma, não comente e não invente nada. Se não houver fala, responda apenas: (sem fala).";
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

function provedor(k: string) {
  if (k.startsWith("AIza") || k.startsWith("AQ.")) return "gemini";
  if (k.startsWith("sk-ant-")) return "claude";
  if (k.startsWith("sk-")) return "gpt";
  return "";
}
function base64(b: Uint8Array) { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }

async function gemini(chave: string, audio: Uint8Array, mime: string) {
  for (const m of GEMINI) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": chave, "content-type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: PEDIDO }, { inline_data: { mime_type: mime, data: base64(audio) } }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 4096 } }),
      signal: AbortSignal.timeout(90_000),
    });
    const out = await r.json().catch(() => ({}));
    if (r.status === 404) continue;
    if (!r.ok) throw new Error(out?.error?.message ?? `HTTP ${r.status}`);
    return (out.candidates?.[0]?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? "").join("").trim();
  }
  throw new Error("modelo do Gemini indisponível");
}
async function openai(chave: string, audio: Uint8Array, mime: string, ext: string) {
  for (const m of OPENAI) {
    const f = new FormData();
    f.append("file", new Blob([audio], { type: mime }), `audio.${ext}`); f.append("model", m); f.append("language", "pt"); f.append("prompt", PEDIDO);
    const r = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${chave}` }, body: f, signal: AbortSignal.timeout(90_000) });
    const out = await r.json().catch(() => ({}));
    if (r.status === 404 || /model/i.test(out?.error?.message ?? "") && m !== OPENAI.at(-1)) continue;
    if (!r.ok) throw new Error(out?.error?.message ?? `HTTP ${r.status}`);
    return String(out.text ?? "").trim();
  }
  throw new Error("modelo de transcrição indisponível");
}

Deno.serve(async (req) => {
  const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
  let falhou: ((motivo: string) => unknown) | null = null;
  try {
    const { data: cofre } = await adm.from("config_privada").select("chave,valor").in("chave", ["push_segredo", "ia_api_key", "ia_provedor", "anthropic_api_key"]);
    const cf: Record<string, string> = Object.fromEntries((cofre ?? []).map((c: { chave: string; valor: string }) => [c.chave, c.valor]));
    if (!cf.push_segredo || req.headers.get("x-hz-segredo") !== cf.push_segredo) return json({ ok: false }, 401);
    const { id } = await req.json();
    const { data: m } = await adm.from("hz_mensagens").select("id,tipo,dados").eq("id", id).maybeSingle();
    if (!m || m.tipo !== "audio" || !m.dados?.path) return json({ ok: true, nada: "mensagem" });
    const grava = (extra: Record<string, unknown>) => adm.from("hz_mensagens").update({ dados: { ...m.dados, ...extra } }).eq("id", m.id);
    falhou = (motivo) => grava({ transcricao_erro: "falha", transcricao_motivo: motivo.slice(0, 300) });

    const chave = cf.ia_api_key || cf.anthropic_api_key || "";
    const prov = chave ? (cf.ia_provedor || provedor(chave)) : "";
    if (!prov) { await grava({ transcricao_erro: "sem_ia" }); return json({ ok: true, nada: "sem IA" }); }
    if (prov === "claude") { await grava({ transcricao_erro: "claude" }); return json({ ok: true, nada: "Claude não transcreve áudio" }); }

    const { data: arq, error } = await adm.storage.from("hz-audios").download(m.dados.path);
    if (error || !arq) { await grava({ transcricao_erro: "arquivo" }); return json({ ok: false, erro: "arquivo" }, 404); }
    const audio = new Uint8Array(await arq.arrayBuffer());
    const ext = String(m.dados.path).split(".").pop() || "webm";
    const mime = (arq.type || `audio/${ext === "m4a" ? "mp4" : ext}`).split(";")[0];
    const texto = prov === "gemini" ? await gemini(chave, audio, mime) : await openai(chave, audio, mime, ext);
    await grava({ transcricao: texto.slice(0, 4000) || "(sem fala)", transcricao_erro: null });
    await adm.from("hz_ia_uso").insert({ quem: null, tokens_entrada: null, tokens_saida: null, modelo: `${prov}:transcricao` });
    return json({ ok: true });
  } catch (e) {
    const motivo = String((e as Error).message ?? e);
    if (falhou) await falhou(motivo);
    return json({ ok: false, erro: motivo }, 500);
  }
});
