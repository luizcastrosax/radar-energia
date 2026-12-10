// Radar Horizontal · arquivos de uma licitação no PNCP (edital, termo de referência, anexos)
// O navegador não consegue baixar direto do PNCP (bloqueio entre sites), então esta função faz a ponte.
// GET ?compra=CNPJ/ANO/SEQUENCIAL   -> lista de arquivos
// GET ?url=https://pncp.gov.br/...   -> o arquivo (até 30 MB)
// Só para a equipe ativa.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Expose-Headers": "content-disposition, content-type, x-nome",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const eu = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false },
    });
    const { data: ativo } = await eu.rpc("hz_tem_modulo", { p_modulo: "secretaria" });
    if (!ativo) return json({ ok: false, erro: "A Secretária não está liberada para o seu usuário." }, 403);

    const u = new URL(req.url);
    const compra = u.searchParams.get("compra");
    if (compra) {
      const m = compra.match(/^(\d{14})\/(\d{4})\/(\d{1,7})$/);
      if (!m) return json({ ok: false, erro: "compra inválida" }, 400);
      const r = await fetch(`https://pncp.gov.br/api/pncp/v1/orgaos/${m[1]}/compras/${m[2]}/${m[3]}/arquivos`, {
        headers: { Accept: "application/json" }, signal: AbortSignal.timeout(30000),
      });
      if (r.status === 204 || r.status === 404) return json({ ok: true, arquivos: [] });
      if (!r.ok) return json({ ok: false, erro: `PNCP respondeu ${r.status}` }, 502);
      // deno-lint-ignore no-explicit-any
      const lista = (await r.json() as any[]).filter((a) => a.statusAtivo !== false).map((a) => ({
        titulo: a.titulo || a.tipoDocumentoNome || "Documento", tipo: a.tipoDocumentoNome || "",
        url: a.url || a.uri, data: a.dataPublicacaoPncp || null,
      })).filter((a) => typeof a.url === "string" && a.url.startsWith("https://pncp.gov.br/"));
      return json({ ok: true, arquivos: lista });
    }

    const alvo = u.searchParams.get("url") ?? "";
    if (!alvo.startsWith("https://pncp.gov.br/")) return json({ ok: false, erro: "endereço não permitido" }, 400);
    const r = await fetch(alvo, { signal: AbortSignal.timeout(60000) });
    if (!r.ok || !r.body) return json({ ok: false, erro: `PNCP respondeu ${r.status}` }, 502);
    const tam = Number(r.headers.get("content-length") || 0);
    if (tam > 30 * 1024 * 1024) return json({ ok: false, erro: "arquivo maior que 30 MB: baixe pelo site do PNCP" }, 413);
    const disp = r.headers.get("content-disposition") ?? "";
    const nome = decodeURIComponent((disp.match(/filename\*?=(?:UTF-8'')?"?([^";]+)/i)?.[1] ?? "documento").trim());
    return new Response(r.body, {
      headers: { ...CORS, "Content-Type": r.headers.get("content-type") ?? "application/octet-stream", "x-nome": encodeURIComponent(nome) },
    });
  } catch (e) {
    return json({ ok: false, erro: String((e as Error).message ?? e) }, 500);
  }
});
