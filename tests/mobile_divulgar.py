"""Teste do módulo Divulgação e das páginas de captura (Supabase simulado).
Uso: PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/mobile_divulgar.py"""
import json, os, re, sys
from urllib.parse import urlparse, parse_qs
sys.path.insert(0, os.path.dirname(__file__))
import mobile as M
from playwright.sync_api import sync_playwright

CAMPS = [
    {"id": "summit", "nome": "iGreen Summit Maceió", "produto": "summit", "ativa": True, "ordem": 1, "titulo": "iGreen Summit Maceió", "subtitulo": "Encontro presencial.", "cta": "Quero participar", "criativo_url": "divulgacao/criativos/2027-01-summit.jpg", "criativo_ref": "2027-01", "evento_data": "2027-01-10", "evento_inicio": "Check-in 14h · Início 14h30", "evento_local": "Local a definir", "regiao": "Maceió (prioridade) e Alagoas", "whatsapp": "5582999990000", "mensagem_whatsapp": "Olá! Quero saber do Summit.", "meta_status": "nao_criada", "google_status": "nao_criada"},
    {"id": "telecom", "nome": "iGreen Telecom · Portabilidade", "produto": "telecom", "ativa": True, "ordem": 2, "titulo": "Mude de plano. Mantenha seu número.", "subtitulo": "Compare.", "cta": "Comparar meu plano", "criativo_url": "divulgacao/criativos/telecom.jpg", "criativo_ref": "base", "regiao": "Todo o Brasil", "whatsapp": None, "mensagem_whatsapp": "Olá!", "meta_status": "nao_criada", "google_status": "nao_criada"},
    {"id": "energia", "nome": "iGreen Energy · Desconto", "produto": "energia", "ativa": True, "ordem": 3, "titulo": "Quanto dá pra economizar na conta de luz?", "subtitulo": "Análise grátis.", "cta": "Pedir minha análise", "criativo_url": "divulgacao/criativos/energia.jpg", "criativo_ref": "base", "regiao": "Todo o Brasil", "whatsapp": None, "mensagem_whatsapp": "Olá!", "meta_status": "nao_criada", "google_status": "nao_criada"},
]
CFG = {"id": 1, "meta_pixel_id": None, "google_tag_id": None, "google_conversao_label": None}
UPD = []


def rota(route, req):
    u = urlparse(req.url); q = parse_qs(u.query); p = u.path; tab = p.split("/")[-1]
    obj = "vnd.pgrst.object" in (req.headers.get("accept") or "")
    if req.method == "OPTIONS":
        return M.supabase(route, req)
    if tab == "campanhas":
        if req.method == "PATCH":
            UPD.append(json.loads(req.post_data)); return M.resp(route, None, 204)
        d = CAMPS
        if "id" in q: d = [c for c in d if "eq." + c["id"] == q["id"][0]]
        return M.resp(route, (d[0] if d else None) if obj else d)
    if tab == "marketing_config":
        if req.method == "PATCH": CFG.update(json.loads(req.post_data)); return M.resp(route, None, 204)
        return M.resp(route, CFG if obj else [CFG])
    if p.endswith("/rpc/resumo_divulgacao"):
        return M.resp(route, [{"campanha": c["campanha"], "canal": c.get("utm_source") or "direto", "total": 1, "ultimos7": 1} for c in M.CAPS if c.get("campanha")])
    return M.supabase(route, req)


def main():
    M.servir(); erros = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), rota)
        ctx.route(re.compile(r"https://(connect\.facebook\.net|www\.googletagmanager\.com|wa\.me)/.*"), lambda r, q: r.fulfill(status=200, body=""))
        pub = ctx.new_page(); pub.on("pageerror", lambda e: erros.append("lp: " + str(e)))
        # 1. Summit vindo do Meta
        pub.goto("http://127.0.0.1:8765/divulgacao/?c=summit&utm_source=meta&utm_medium=pago&utm_campaign=summit-2027-01&fbclid=ABC")
        pub.wait_for_selector("text=Quero participar"); pub.wait_for_timeout(300)
        assert "10 de janeiro" in pub.inner_text("body"), pub.inner_text("body")[:300]
        pub.screenshot(path=f"{M.SHOTS}/d1_summit.png", full_page=True)
        pub.fill("#nm", "Maria Teste"); pub.fill("#zp", "(82) 98888-7777"); pub.select_option("#ac", "2")
        pub.click("button.cta"); pub.wait_for_timeout(200); assert not M.CAPS, "enviou sem consentimento"
        pub.check("#ok"); pub.click("button.cta"); pub.wait_for_selector("text=Recebido")
        c = M.CAPS[-1]
        assert c["campanha"] == "summit-2027-01" and c["utm_source"] == "meta" and c["clique_id"] == "ABC" and c["produto"] == "summit" and c["detalhe"]["acompanhantes"] == 2, c
        assert pub.locator("a.zap").count() == 1
        pub.screenshot(path=f"{M.SHOTS}/d2_ok.png")
        # 2. Telecom vindo do Google
        pub.goto("http://127.0.0.1:8765/divulgacao/?c=telecom&utm_source=google&utm_medium=cpc&gclid=G1"); pub.wait_for_selector("#op")
        pub.screenshot(path=f"{M.SHOTS}/d3_telecom.png", full_page=True)
        pub.fill("#nm", "João"); pub.fill("#zp", "11977776666"); pub.fill("#cd", "São Paulo"); pub.select_option("#uf", "SP"); pub.select_option("#op", "TIM"); pub.fill("#ln", "3"); pub.check("#ok"); pub.click("button.cta"); pub.wait_for_selector("text=Recebido")
        c = M.CAPS[-1]; assert c["campanha"] == "telecom" and c["detalhe"]["operadora"] == "TIM" and c["detalhe"]["linhas"] == 3 and c["clique_id"] == "G1", c
        assert pub.locator("a.zap").count() == 0, "sem número cadastrado não deve aparecer botão"
        # 3. Energia com fatura
        pub.goto("http://127.0.0.1:8765/divulgacao/?c=energia"); pub.wait_for_selector("#vl")
        pub.fill("#nm", "Ana"); pub.fill("#zp", "81999990000"); pub.fill("#cd", "Recife"); pub.select_option("#uf", "PE"); pub.fill("#vl", "480,50"); pub.check("#ok"); pub.click("button.cta"); pub.wait_for_selector("text=Recebido")
        c = M.CAPS[-1]; assert c["valor_fatura"] == 480.5 and c["produto"] == "energia", c
        # 3b. Energia com o link direto da iGreen configurado
        CFG["link_igreen_fatura"] = "https://green.igreenenergy.com.br/autoconexao/?id=95334&desc=min"
        pub.goto("http://127.0.0.1:8765/divulgacao/?c=energia&utm_source=google"); pub.wait_for_selector("#vl")
        assert pub.locator("#fa").count() == 0, "não deveria pedir upload com o link iGreen"
        pub.fill("#nm", "Bia"); pub.fill("#zp", "82988887777"); pub.fill("#cd", "Maceió"); pub.fill("#vl", "300"); pub.check("#ok"); pub.click("button.cta"); pub.wait_for_selector("text=Falta só a sua conta")
        assert pub.get_attribute("#ig", "href") == CFG["link_igreen_fatura"]; assert M.CAPS[-1]["nome"] == "Bia"
        pub.screenshot(path=f"{M.SHOTS}/d3b_igreen.png")
        # Captar do app mostra o link iGreen
        pcap = ctx.new_page(); pcap.on("pageerror", lambda e: erros.append("cap: " + str(e)))
        pcap.goto("http://127.0.0.1:8765/index.html"); pcap.wait_for_selector("#f")
        pcap.evaluate("s => localStorage.setItem('sb-ekhfnkwmphktbjqxlfub-auth-token', s)", M.sessao())
        pcap.goto("http://127.0.0.1:8765/index.html?x=2#captar"); pcap.wait_for_selector("#cpi")
        assert "autoconexao/?id=95334" in pcap.inner_text("body")
        pcap.screenshot(path=f"{M.SHOTS}/d3c_captar.png"); pcap.evaluate("localStorage.clear()"); pcap.close()
        # Página pública ?ref sem upload e com botão iGreen
        pr = ctx.new_page(); pr.on("pageerror", lambda e: erros.append("ref: " + str(e)))
        pr.goto("http://127.0.0.1:8765/index.html?ref=" + M.ME_ID if hasattr(M, "ME_ID") else "http://127.0.0.1:8765/index.html?ref=00000000-0000-0000-0000-000000000000"); pr.wait_for_selector("#vl")
        assert pr.locator("#fa").count() == 0
        pr.fill("#nm", "Loja Y"); pr.fill("#zp", "82977776666"); pr.fill("#vl", "900"); pr.check("#ok"); pr.click("#f button[type=submit], #f > button"); pr.wait_for_selector("text=Falta só a sua conta")
        pr.close()
        CFG.pop("link_igreen_fatura")
        # 4. Módulo no app
        pg = ctx.new_page(); pg.on("pageerror", lambda e: erros.append("app: " + str(e)))
        pg.goto("http://127.0.0.1:8765/index.html"); pg.wait_for_selector("#f")
        pg.evaluate("s => localStorage.setItem('sb-ekhfnkwmphktbjqxlfub-auth-token', s)", M.sessao())
        pg.goto("http://127.0.0.1:8765/index.html?x=1#divulgar"); pg.wait_for_selector("text=Plano no Meta")
        assert pg.locator("#camps .card").count() == 3
        pg.screenshot(path=f"{M.SHOTS}/d4_modulo.png")
        pg.locator("#camps .card").first.locator("summary").first.click(); pg.wait_for_timeout(200)
        assert "10/01" in pg.locator("#camps .card").first.inner_text(), "data não entrou no texto do Meta"
        pg.screenshot(path=f"{M.SHOTS}/d5_plano.png", full_page=True)
        pg.fill("#px", "123456789012345"); pg.fill("#gt", "aw-999"); pg.click("#svcfg"); pg.wait_for_timeout(200)
        assert CFG["meta_pixel_id"] == "123456789012345" and CFG["google_tag_id"] == "AW-999", CFG
        pg.locator("#camps .card").first.locator("button[data-a=ed]").click(); pg.wait_for_selector("#cdt")
        pg.fill("#clo", "Hotel X, Pajuçara"); pg.fill("#czp", "(82) 99999-1111"); pg.click("#sv"); pg.wait_for_timeout(300)
        assert UPD and UPD[-1]["evento_local"] == "Hotel X, Pajuçara" and UPD[-1]["whatsapp"] == "5582999991111", UPD
        # 5. Captar mostra a campanha e leva ao CRM com origem certa
        pg.click("nav.bar button[data-r=captar]"); pg.wait_for_selector("text=iGreen Summit")
        pg.screenshot(path=f"{M.SHOTS}/d6_captar.png")
        pg.locator(".card", has_text="Maria Teste").locator("button[data-a=crm]").click(); pg.wait_for_timeout(400)
        l = M.LEADS[-1]; assert l["origem"] == "anuncio" and l["campanha"] == "summit-2027-01" and l["tipo"] == "licenciado", l
        b.close()
    print("ERROS:", erros or "nenhum"); print("OK: 3 páginas de captura, módulo, rastreio, edição do Summit e Captar → CRM")
    if erros: sys.exit(1)


if __name__ == "__main__":
    main()
