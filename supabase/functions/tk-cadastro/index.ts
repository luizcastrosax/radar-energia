// Blackbelt The Mayors · cadastro do professor pelo link de convite, sem e-mail de confirmação.
// Sem convite válido, nada é criado. Conta que já existe nunca é alterada: a pessoa entra com a senha que tem.
// POST { convite, email, senha, nome } -> { ok } | { ok:false, erro, ja_tem_conta? }
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown) =>
  new Response(JSON.stringify(o), { headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json();
    const convite = String(b.convite ?? "").trim();
    const email = String(b.email ?? "").trim().toLowerCase();
    const senha = String(b.senha ?? "");
    const nome = String(b.nome ?? "").trim().slice(0, 80);
    if (!/^[0-9a-f]{32}$/.test(convite)) return json({ ok: false, erro: "Link de convite inválido." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, erro: "E-mail inválido." });
    if (senha.length < 8) return json({ ok: false, erro: "A senha precisa ter pelo menos 8 caracteres." });
    if (!nome) return json({ ok: false, erro: "Informe seu nome." });

    const adm = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: c } = await adm.from("tk_convites").select("usado_por,expira_em").eq("codigo", convite).maybeSingle();
    if (!c) return json({ ok: false, erro: "Este convite não existe. Peça um novo ao administrador." });
    if (c.usado_por) return json({ ok: false, erro: "Este convite já foi usado. Peça um novo ao administrador." });
    if (new Date(c.expira_em) < new Date()) return json({ ok: false, erro: "Este convite venceu. Peça um novo ao administrador." });

    const { data: existe } = await adm.rpc("tk_usuario_existe", { p_email: email });
    if (existe) return json({ ok: false, ja_tem_conta: true, erro: "Este e-mail já tem conta. Toque em “Já tenho conta” e entre com a sua senha." });
    const { error } = await adm.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { app: "taekwondo", nome } });
    if (error) return json({ ok: false, erro: /weak|password/i.test(error.message) ? "Senha fraca. Misture letras e números." : "Não foi possível criar a conta. Tente de novo." });
    return json({ ok: true });
  } catch (_e) {
    return json({ ok: false, erro: "Não foi possível criar a conta. Tente de novo." });
  }
});
