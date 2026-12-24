"""Teste da aba Condomínios (Supabase simulado). Uso: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/mobile_condos.py"""
import json, os, re, sys
from urllib.parse import urlparse, parse_qs, unquote
sys.path.insert(0, os.path.dirname(__file__))
import mobile as M
from playwright.sync_api import sync_playwright

CONDOS = [
    {"cnpj": "33000000000101", "razao_social": "CONDOMINIO DO EDIFICIO MAR AZUL", "nome_fantasia": "", "segmento": "Condomínios", "porte": "N/I", "municipio": "Maceio", "bairro": "Ponta Verde", "logradouro": "Av Alvaro Otacilio", "numero": "100", "complemento": "", "cep": "", "telefone1": "558299887766", "telefone2": "", "whatsapp": "5582999887766", "tipo_contato": 1, "email": "", "consumo_estimado": 5000, "data_inicio": "2001-01-01", "uf": "AL"},
    {"cnpj": "33000000000202", "razao_social": "CONDOMINIO RESIDENCIAL JATIUCA", "nome_fantasia": "", "segmento": "Condomínios", "porte": "N/I", "municipio": "Maceio", "bairro": "Jatiuca", "logradouro": "Rua X", "numero": "5", "complemento": "", "cep": "", "telefone1": "558233221100", "telefone2": "", "whatsapp": None, "tipo_contato": 2, "email": "adm@cond.com", "consumo_estimado": 5000, "data_inicio": "2001-01-01", "uf": "AL"},
]

def rota(route, req):
    u = urlparse(req.url); q = parse_qs(u.query); p = u.path
    if p.endswith("/rpc/municipios_segmento"):
        return M.resp(route, [{"municipio": "Maceio", "total": 2}, {"municipio": "Arapiraca", "total": 0}])
    if p.endswith("/empresas") and q.get("segmento", [""])[0] == "eq.Condomínios":
        d = CONDOS
        if "tipo_contato" in q: d = [c for c in d if "eq." + str(c["tipo_contato"]) == q["tipo_contato"][0]]
        if "bairro" in q: termo = unquote(q["bairro"][0]).replace("ilike.", "").strip("%*").lower(); d = [c for c in d if termo in c["bairro"].lower()]
        if req.method == "HEAD": return M.resp(route, None, 200, {"Content-Range": f"*/{len(d)}"})
        return M.resp(route, d, 200, {"Content-Range": f"0-{max(0,len(d)-1)}/{len(d)}"})
    return M.supabase(route, req)

def main():
    M.servir(); erros = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(); ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), rota)
        abertos = []
        ctx.route(re.compile(r"https://wa\.me/.*"), lambda r, q: (abertos.append(q.url), r.fulfill(status=200, body="")))
        pg = ctx.new_page(); pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("popup", lambda p: p.close())
        pg.goto("http://127.0.0.1:8765/index.html"); pg.wait_for_selector("#f")
        pg.evaluate("s => localStorage.setItem('sb-ekhfnkwmphktbjqxlfub-auth-token', s)", M.sessao())
        pg.goto("http://127.0.0.1:8765/index.html?x=1#condos"); pg.wait_for_selector("text=Mensagem ao síndico")
        pg.wait_for_timeout(400)
        assert "WhatsApp (1)" in pg.inner_text("#cabas") and "Ligação (1)" in pg.inner_text("#cabas"), pg.inner_text("#cabas")
        assert "Edifício Mar Azul" in pg.inner_text("#clista")
        pg.screenshot(path=f"{M.SHOTS}/c1_condos.png")
        pg.click("button[data-a=zap]"); pg.wait_for_timeout(500)
        assert M.LEADS and M.LEADS[-1]["status"] == "contatado" and M.LEADS[-1]["segmento"] == "Condomínios", M.LEADS
        url = unquote(" ".join(abertos)); assert "síndico" in url and "Mar Azul" in url, url
        pg.click("#cabas button[data-t='2']"); pg.wait_for_selector("button[data-a=tel]")
        pg.locator("button[data-a=crm]").first.click(); pg.wait_for_timeout(300)
        assert M.LEADS[-1]["status"] == "novo"
        pg.fill("#cba", "ponta"); pg.click("#cbs"); pg.wait_for_selector("text=1 condomínio")
        pg.locator("summary").first.click(); pg.fill("#cmw", "Oi {condominio}, aqui é {meu_nome}"); pg.click("#csv")
        assert pg.evaluate("localStorage.getItem('radar_msg_condo')") == "Oi {condominio}, aqui é {meu_nome}"
        pg.screenshot(path=f"{M.SHOTS}/c2_msgs.png", full_page=True)
        b.close()
    print("ERROS:", erros or "nenhum"); print("OK: aba Condomínios, abas de contato, mensagem ao síndico, CRM, bairro e mensagens editáveis")
    if erros: sys.exit(1)

if __name__ == "__main__":
    main()
