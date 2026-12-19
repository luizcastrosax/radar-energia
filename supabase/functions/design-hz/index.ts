// Horizontal Fábrica · Design com IA (mesma chave de IA do app, cofre config_privada; precisa ser do Gemini)
// POST { modo: "mockup",  imagem, mime, peca, cor, posicao, obs? } -> { ok, path, url }   (imagem gerada fica em hz-artes/design/)
// POST { modo: "separar", imagem, mime }                         -> { ok, itens: [{ label, box_2d }] }  (o recorte e o fundo transparente são feitos no aparelho)
// Só para quem tem o módulo "fabrica" (ou é administrador).
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const IMAGEM = ["gemini-3.1-flash-image", "gemini-3-pro-image", "gemini-2.5-flash-image"];
const SEGMENTA = ["gemini-3.5-flash-lite", "gemini-3.5-flash"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
class ErroIA extends Error { constructor(public status: number, msg: string) { super(msg); } }

const PECAS: Record<string, string> = {
  camiseta: "short-sleeve crew-neck T-shirt", gola_v: "short-sleeve V-neck T-shirt", polo: "short-sleeve polo shirt with collar and buttons",
  regata: "sleeveless tank top", manga_longa: "long-sleeve sports dry-fit shirt", babylook: "women's fitted baby-look T-shirt", dryfit: "short-sleeve sports dry-fit shirt",
};
const POSICOES: Record<string, string> = {
  peito: "small, on the left chest (wearer's left), about 9 cm wide", frente: "large, centered on the front", costas: "large, centered on the back (show the back of the garment)",
  frente_costas: "small on the left chest on the front AND large centered on the back; show the front and the back of the same garment side by side",
};

function pedidoMockup(peca: string, cor: string, posicao: string, obs: string) {
  return `Create a photorealistic e-commerce product mockup photo of a ${PECAS[peca] ?? PECAS.camiseta} in ${cor || "white"} fabric.
Print the attached artwork on the garment: ${POSICOES[posicao] ?? POSICOES.frente}.
The artwork must stay EXACTLY as provided: do not redraw, restyle, simplify, translate or change any of its text, letters, colors, shapes or proportions. Keep transparent areas transparent (the fabric shows through).
The print follows the fabric folds and lighting naturally, like real DTF/sublimation printing.
Garment on an invisible mannequin, front view${posicao === "costas" ? " from the back" : ""}, soft even studio light, plain light-gray background, realistic fabric texture.
No people, no extra logos, no watermark, no added text, no labels. Square image.${obs ? `\nExtra instructions from the factory (Portuguese): ${obs.slice(0, 400)}` : ""}`;
}
const PEDIDO_SEGMENTA = `Detect each distinct graphic element of this artwork: logos, emblems, illustrations, icons and each separate block of text. Ignore the plain background.
Output a JSON list where each entry has the 2D bounding box in the key "box_2d" as [ymin, xmin, ymax, xmax] normalized to 0-1000, and a short label in Brazilian Portuguese in the key "label" (e.g. "logo", "texto: NOME", "ilustração"). Boxes must be tight around each element.`;

async function gemini(chave: string, modelos: string[], corpo: Record<string, unknown>) {
  let ultimo: ErroIA | null = null;
  for (const m of modelos) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST", headers: { "x-goog-api-key": chave, "content-type": "application/json" }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(modelos === SEGMENTA ? 60_000 : 120_000),
    });
    const out = await r.json().catch(() => ({}));
    if (r.ok) return { out, modelo: m };
    ultimo = new ErroIA(r.status, out?.error?.message ?? `HTTP ${r.status}`);
    if (r.status === 404 || (r.status === 429 && /limit: 0/.test(ultimo.message))) continue;   // modelo indisponível nesta conta: tenta o próximo
    throw ultimo;
  }
  throw ultimo ?? new ErroIA(500, "nenhum modelo disponível");
}
function amigavel(e: ErroIA, modo: string) {
  const m = e.message;
  if (e.status === 401 || e.status === 403 || /api key not valid/i.test(m)) return "A chave do Gemini foi recusada. Cadastre uma chave válida no Radar: Admin → Trocar a IA / a chave.";
  if (e.status === 429 && /limit: 0/.test(m)) return modo === "mockup"
    ? "A geração de mockup precisa do faturamento ativado na chave do Gemini (aistudio.google.com → Billing). No plano grátis o Google não libera os modelos de imagem."
    : "O plano grátis do Gemini não libera este recurso. Ative o faturamento em aistudio.google.com → Billing.";
  if (e.status === 429) return "Limite de uso do Gemini atingido por agora. Espere alguns minutos e tente de novo.";
  if (/safety|blocked|PROHIBITED/i.test(m)) return "O Google recusou esta imagem (filtro de conteúdo). Tente outra arte.";
  return `Falha no Gemini: ${m}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const eu = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
    const { data: pode } = await eu.rpc("hz_tem_modulo", { p_modulo: "fabrica" });
    if (!pode) return json({ ok: false, erro: "O Design é da Fábrica: peça ao administrador para liberar o acesso." }, 403);
    const { data: u } = await eu.auth.getUser();
    const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const { data: cofre } = await adm.from("config_privada").select("chave,valor").in("chave", ["ia_api_key", "ia_provedor"]);
    const cf: Record<string, string> = Object.fromEntries((cofre ?? []).map((c: { chave: string; valor: string }) => [c.chave, c.valor]));
    const chave = cf.ia_api_key ?? "";
    const gem = cf.ia_provedor === "gemini" || chave.startsWith("AIza") || chave.startsWith("AQ.");
    if (!chave || !gem) return json({ ok: false, erro: "O Design usa o Gemini. Cadastre uma chave do Gemini no Radar: Admin → Trocar a IA / a chave." }, 412);

    const c = await req.json();
    const img = String(c.imagem ?? ""), mime = String(c.mime ?? "image/png");
    if (!img || img.length > 9_000_000 || !/^image\/(png|jpeg|webp)$/.test(mime)) return json({ ok: false, erro: "Envie uma imagem PNG, JPG ou WEBP de até 6 MB." }, 400);
    const parteImg = { inline_data: { mime_type: mime, data: img } };

    if (c.modo === "mockup") {
      let r;
      try {
        r = await gemini(chave, IMAGEM, { contents: [{ role: "user", parts: [{ text: pedidoMockup(String(c.peca ?? ""), String(c.cor ?? "").slice(0, 60), String(c.posicao ?? ""), String(c.obs ?? "")) }, parteImg] }],
          generationConfig: { responseModalities: ["IMAGE", "TEXT"] } });
      } catch (e) { if (e instanceof ErroIA) return json({ ok: false, erro: amigavel(e, "mockup") }, 502); throw e; }
      const partes = r.out.candidates?.[0]?.content?.parts ?? [];
      const p = partes.find((x: { inlineData?: { data: string } }) => x.inlineData?.data);
      if (!p) return json({ ok: false, erro: r.out.promptFeedback?.blockReason ? "O Google recusou esta imagem (filtro de conteúdo)." : "A IA não devolveu imagem. Tente de novo." }, 502);
      const bytes = Uint8Array.from(atob(p.inlineData.data), ch => ch.charCodeAt(0));
      const tipo = p.inlineData.mimeType || "image/png", ext = tipo.includes("jpeg") ? "jpg" : "png";
      const path = `design/${crypto.randomUUID()}.${ext}`;
      const up = await adm.storage.from("hz-artes").upload(path, bytes, { contentType: tipo });
      if (up.error) throw new Error(up.error.message);
      const s = await adm.storage.from("hz-artes").createSignedUrl(path, 3600);
      await adm.from("hz_ia_uso").insert({ quem: u?.user?.id ?? null, tokens_entrada: r.out.usageMetadata?.promptTokenCount ?? null, tokens_saida: r.out.usageMetadata?.candidatesTokenCount ?? null, modelo: `gemini:${r.modelo}:mockup` });
      return json({ ok: true, path, url: s.data?.signedUrl });
    }

    if (c.modo === "separar") {
      let r;
      try {
        r = await gemini(chave, SEGMENTA, { contents: [{ role: "user", parts: [parteImg, { text: PEDIDO_SEGMENTA }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.1 } });
      } catch (e) { if (e instanceof ErroIA) return json({ ok: false, erro: amigavel(e, "separar") }, 502); throw e; }
      const t = (r.out.candidates?.[0]?.content?.parts ?? []).filter((x: { thought?: boolean }) => !x.thought).map((x: { text?: string }) => x.text ?? "").join("");
      const ini = t.indexOf("["), fim = t.lastIndexOf("]");
      let itens: unknown[] = [];
      try { itens = JSON.parse(t.slice(ini, fim + 1)); } catch { return json({ ok: false, erro: "A IA não conseguiu separar os elementos desta imagem. Tente uma imagem mais nítida." }, 502); }
      itens = (itens as { box_2d?: number[] }[]).filter(x => Array.isArray(x.box_2d) && x.box_2d.length === 4).slice(0, 24);
      await adm.from("hz_ia_uso").insert({ quem: u?.user?.id ?? null, tokens_entrada: r.out.usageMetadata?.promptTokenCount ?? null, tokens_saida: r.out.usageMetadata?.candidatesTokenCount ?? null, modelo: `gemini:${r.modelo}:separar` });
      return json({ ok: true, itens });
    }
    return json({ ok: false, erro: "Modo inválido." }, 400);
  } catch (e) {
    const m = String((e as Error).message ?? e);
    return json({ ok: false, erro: /timeout|aborted/i.test(m) ? "A IA demorou demais. Tente de novo." : m }, 500);
  }
});
