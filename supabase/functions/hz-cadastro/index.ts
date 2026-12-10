// Radar Horizontal · cadastro do funcionário pelo link de convite, SEM e-mail de confirmação.
// O convite (código secreto que o admin mandou no WhatsApp) já prova que a pessoa foi chamada,
// então a conta nasce confirmada e o app entra direto. Sem convite válido, nada é criado.
// POST { convite, email, senha, nome, whatsapp }  ->  { ok } | { ok:false, erro, ja_tem_conta? }
import { createClient } from "npm:@supabase/supabase-js@2";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, erro: "método inválido" }, 405);
  try {
    const b = await req.json();
    const convite = String(b.convite ?? "").trim();
    const email = String(b.email ?? "").trim().toLowerCase();
    const senha = String(b.senha ?? "");
    const nome = String(b.nome ?? "").trim().slice(0, 80);
    const whatsapp = String(b.whatsapp ?? "").replace(/\D/g, "").slice(0, 15);
    if (!/^[0-9a-f]{12,64}$/i.test(convite)) return json({ ok: false, erro: "Link de convite inválido." }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, erro: "E-mail inválido." }, 400);
    if (senha.length < 6) return json({ ok: false, erro: "A senha precisa ter pelo menos 6 caracteres." }, 400);
    if (!nome) return json({ ok: false, erro: "Informe seu nome." }, 400);

    const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const { data: c } = await adm.from("hz_convites").select("codigo,usado_por,expira_em").eq("codigo", convite).maybeSingle();
    if (!c) return json({ ok: false, erro: "Este convite não existe ou foi cancelado. Peça um novo ao administrador." }, 404);
    if (new Date(c.expira_em) < new Date()) return json({ ok: false, erro: "Este convite venceu. Peça um novo ao administrador." }, 410);

    const meta = { app: "horizontal", convite, nome, whatsapp };
    // já existe conta com esse e-mail?
    const { data: achado } = await adm.rpc("hz_usuario_por_email", { p_email: email });
    const existente = Array.isArray(achado) ? achado[0] : achado;
    if (existente?.id) {
      if (c.usado_por && c.usado_por !== existente.id) return json({ ok: false, erro: "Este convite já foi usado por outra pessoa. Peça um novo ao administrador." }, 409);
      if (existente.confirmado) return json({ ok: false, ja_tem_conta: true, erro: "Você já tem conta com este e-mail. Use “Já tenho conta” e entre com sua senha." }, 409);
      // conta criada antes e nunca confirmada (o link do e-mail falhou): confirma e grava a nova senha
      const { error } = await adm.auth.admin.updateUserById(existente.id, { password: senha, email_confirm: true, user_metadata: meta });
      if (error) return json({ ok: false, erro: error.message }, 400);
      return json({ ok: true });
    }
    if (c.usado_por) return json({ ok: false, erro: "Este convite já foi usado. Peça um novo ao administrador." }, 409);
    const { error } = await adm.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: meta });
    if (error) return json({ ok: false, erro: /weak|password/i.test(error.message) ? "Senha fraca. Use pelo menos 6 caracteres, misturando letras e números." : error.message }, 400);
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, erro: String((e as Error).message ?? e) }, 500);
  }
});
