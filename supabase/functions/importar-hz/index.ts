// Radar Horizontal · importa o pacote CRIPTOGRAFADO gerado pelo robô (tools/receita_hz.py).
// Mesma chave do Radar Energia (cofre config_privada); dados no ramo "dados-hz" e tabela hz_empresas.
// GET ?parte=N      -> abre a parte N e grava no banco (upsert, preserva "excluida")
// GET ?finalizar=1  -> se todas as linhas da base nova chegaram, remove as antigas e reaplica exclusões LGPD
// A chave privada fica no cofre interno (tabela config_privada, sem acesso público). Ninguém mais abre o pacote.
import { createClient } from "npm:@supabase/supabase-js@2";

const REPO = Deno.env.get("DADOS_HZ_URL") ??
  "https://raw.githubusercontent.com/luizcastrosax/radar-energia/dados-hz/";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

async function baixar(nome: string): Promise<Uint8Array> {
  const r = await fetch(REPO + nome + "?t=" + Date.now(), { cache: "no-store" });
  if (!r.ok) throw new Error(`${nome}: HTTP ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

function pemParaBytes(pem: string): Uint8Array {
  const b64 = pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

async function chaveAES(): Promise<CryptoKey> {
  const { data, error } = await db.from("config_privada").select("valor").eq("chave", "import_private_key").single();
  if (error || !data) throw new Error("chave privada ausente no cofre");
  const priv = await crypto.subtle.importKey(
    "pkcs8", pemParaBytes(data.valor),
    { name: "RSA-OAEP", hash: "SHA-256" }, false, ["decrypt"],
  );
  const embrulho = Uint8Array.from(atob(new TextDecoder().decode(await baixar("empresas.key")).trim()), (c) => c.charCodeAt(0));
  const bruta = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, priv, embrulho);
  return crypto.subtle.importKey("raw", bruta, "AES-GCM", false, ["decrypt"]);
}

async function abrirParte(n: number, chave: CryptoKey): Promise<Record<string, unknown>[]> {
  const bin = await baixar(`parte_${String(n).padStart(3, "0")}.bin`);
  const gz = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bin.slice(0, 12) }, chave, bin.slice(12));
  const texto = await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  return JSON.parse(texto);
}

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const meta = JSON.parse(new TextDecoder().decode(await baixar("meta.json")));

    if (url.searchParams.has("finalizar")) {
      const { count } = await db.from("hz_empresas").select("cnpj", { count: "exact", head: true })
        .eq("base_ref", meta.base_ref);
      if ((count ?? 0) < meta.total) {
        return json({ ok: false, erro: "base incompleta", chegaram: count, esperado: meta.total }, 409);
      }
      const { count: removidos, error } = await db.from("hz_empresas").delete({ count: "exact" })
        .neq("base_ref", meta.base_ref);
      if (error) throw error;
      await db.rpc("hz_reaplicar_optout");
      await db.from("hz_importacoes").update({
        status: "concluida", importados: count, removidos, concluido_em: new Date().toISOString(),
      }).eq("base_ref", meta.base_ref).eq("status", "rodando");
      return json({ ok: true, base: meta.base_ref, total: count, removidos });
    }

    const n = Number(url.searchParams.get("parte") ?? "0");
    if (!(n >= 0 && n < meta.partes)) return json({ ok: false, erro: "parte inválida", partes: meta.partes }, 400);
    if (n === 0) {
      await db.from("hz_importacoes").insert({ base_ref: meta.base_ref, total: meta.total });
    }
    const linhas = await abrirParte(n, await chaveAES());
    const agora = new Date().toISOString();
    for (let i = 0; i < linhas.length; i += 1000) {
      const lote = linhas.slice(i, i + 1000).map((l) => ({ ...l, atualizado_em: agora }));
      const { error } = await db.from("hz_empresas").upsert(lote, { onConflict: "cnpj" });
      if (error) throw error;
    }
    return json({ ok: true, parte: n, de: meta.partes, linhas: linhas.length });
  } catch (e) {
    return json({ ok: false, erro: String((e as Error).message ?? e) }, 500);
  }
});
