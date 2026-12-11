"""Teste ponta a ponta no celular (Playwright), com o Supabase simulado.
Uso: python tests/mobile.py  (serve a pasta na porta 8765)"""
import json, os, re, sys, threading, http.server, functools, time, base64
from urllib.parse import urlparse, parse_qs, unquote
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(RAIZ, "out", "shots"); os.makedirs(SHOTS, exist_ok=True)
UID = "11111111-2222-3333-4444-555555555555"
EMP = [
    {"cnpj": "12345678000190", "razao_social": "PAO QUENTE LTDA", "nome_fantasia": "PADARIA PAO QUENTE", "segmento": "Padarias", "porte": "EPP", "municipio": "Maceio", "bairro": "Ponta Verde", "logradouro": "Rua Do Sol", "numero": "100", "complemento": "", "cep": "57035000", "telefone1": "558233334444", "telefone2": "", "whatsapp": None, "tipo_contato": 2, "email": "contato@pao.com", "consumo_estimado": 5000, "faixa": 5, "data_inicio": "2015-03-10", "matriz": True},
    {"cnpj": "22345678000190", "razao_social": "SUPERMERCADO BOM PRECO LTDA", "nome_fantasia": "", "segmento": "Supermercados", "porte": "Demais", "municipio": "Maceio", "bairro": "Farol", "logradouro": "Av Fernandes Lima", "numero": "900", "complemento": "", "cep": "57050000", "telefone1": "558299998888", "telefone2": "558230301111", "whatsapp": "5582999998888", "tipo_contato": 1, "email": "", "consumo_estimado": 30000, "faixa": 6, "data_inicio": "2001-01-01", "matriz": True},
]
LEADS, CAPS, CHAMADAS = [], [], []
PERFIL = {"id": UID, "nome": "Luiz Castro", "email": "luiz@x.com", "whatsapp": "82999990000", "papel": "admin", "created_at": "2026-12-01T00:00:00Z"}


def servir():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RAIZ)
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()


def resp(route, corpo, status=200, extra=None):
    hdr = {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "Content-Range"}
    hdr.update(extra or {})
    route.fulfill(status=status, headers=hdr, body=json.dumps(corpo) if corpo is not None else "")


def supabase(route, req):
    u = urlparse(req.url); q = parse_qs(u.query); p = u.path; m = req.method
    CHAMADAS.append((m, p, u.query))
    if m == "OPTIONS":
        return route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"})
    obj = "vnd.pgrst.object" in (req.headers.get("accept") or "")
    if p.startswith("/rest/v1/rpc/"):
        fn = p.split("/")[-1]
        return resp(route, {"resumo_municipios": [{"municipio": "Maceio", "total": 2}, {"municipio": "Arapiraca", "total": 1}],
                            "cnpjs_em_atendimento": [{"cnpj": l["cnpj"], "meu": True} for l in LEADS],
                            "nome_licenciado": "Luiz",
                            "contagem_contato": [{"tipo_contato": 1, "total": 1}, {"tipo_contato": 2, "total": 1}],
                            "resumo_admin": {"empresas": 2, "al": 2, "pe": 0, "excluidas": 0, "leads": len(LEADS), "fechados": 0, "captacoes": len(CAPS), "base": "2026-11"}}.get(fn))
    tab = p.split("/")[-1]
    if tab == "profiles":
        if m == "PATCH": PERFIL.update(json.loads(req.post_data)); return resp(route, None, 204)
        todos = [PERFIL, {**PERFIL, "id": "x", "nome": "Ana Licenciada", "email": "ana@x.com", "papel": "pendente"}]
        if "id" in q: todos = [t for t in todos if "eq." + t["id"] == q["id"][0]]
        return resp(route, todos[0] if obj else todos)
    if tab == "empresas":
        dados = EMP
        if "segmento" in q: dados = [e for e in dados if "eq." + e["segmento"] == q["segmento"][0]]
        if "tipo_contato" in q: dados = [e for e in dados if "eq." + str(e["tipo_contato"]) == q["tipo_contato"][0]]
        if m == "HEAD": return resp(route, None, 200, {"Content-Range": f"*/{len(EMP)}"})
        return resp(route, dados, 200, {"Content-Range": f"0-{max(0,len(dados)-1)}/{len(dados)}"})
    if tab == "leads":
        if m == "POST":
            for r in (lambda d: d if isinstance(d, list) else [d])(json.loads(req.post_data)):
                LEADS.append({**r, "id": len(LEADS) + 1, "updated_at": "2026-12-10T00:00:00Z", "created_at": "2026-12-10T00:00:00Z", "proximo_contato": None, "notas": None, "valor_fatura": r.get("valor_fatura"), "contato": None})
            return resp(route, None, 201)
        if m == "PATCH":
            i = int(q["id"][0][3:]); [l.update(json.loads(req.post_data)) for l in LEADS if l["id"] == i]; return resp(route, None, 204)
        return resp(route, LEADS)
    if tab == "captacoes":
        if m == "POST": CAPS.append({**json.loads(req.post_data), "id": len(CAPS) + 1, "status": "nova", "created_at": "2026-12-10T00:00:00Z"}); return resp(route, None, 201)
        if m == "PATCH": return resp(route, None, 204)
        return resp(route, CAPS)
    if tab in ("importacoes", "optout"):
        return resp(route, [] if m == "GET" else None, 200 if m == "GET" else 201)
    if p.startswith("/storage/v1/object/faturas"):
        return resp(route, {"Key": p.split("/object/")[1], "Id": "1"})
    if p.startswith("/auth/v1/"):
        return resp(route, {"id": UID, "email": "luiz@x.com"})
    return resp(route, {"message": "nao simulado " + p}, 404)


def sessao():
    tok = "e30." + base64.urlsafe_b64encode(json.dumps({"sub": UID, "exp": 4102444800, "role": "authenticated"}).encode()).decode().rstrip("=") + ".x"
    return json.dumps({"access_token": tok, "refresh_token": "r", "expires_at": 4102444800, "expires_in": 3600, "token_type": "bearer", "user": {"id": UID, "email": "luiz@x.com", "aud": "authenticated", "role": "authenticated"}})


def main():
    servir()
    erros = []
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), supabase)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and erros.append(m.text))
        pg.on("popup", lambda p: p.close())
        # 1. tela de login sem sessão
        pg.goto("http://127.0.0.1:8765/index.html"); pg.wait_for_selector("text=Entrar")
        pg.screenshot(path=f"{SHOTS}/01_login.png")
        # 2. com sessão
        pg.evaluate("s => localStorage.setItem('sb-ekhfnkwmphktbjqxlfub-auth-token', s)", sessao())
        pg.goto("http://127.0.0.1:8765/index.html?x=1#buscar"); pg.wait_for_selector("text=Escolha o estado")
        pg.wait_for_timeout(400); pg.screenshot(path=f"{SHOTS}/02_estados.png")
        pg.click("button.uf[data-uf=AL]"); pg.wait_for_selector("#mun option[value=Maceio]", state="attached")
        pg.click("text=Padarias"); pg.click("button.fx[data-f='0']")
        pg.screenshot(path=f"{SHOTS}/03_filtros.png", full_page=True)
        pg.click("#ok"); pg.wait_for_selector("text=Resultados")
        assert pg.locator(".card").count() == 0, "padaria é fixo: não pode estar na aba WhatsApp"
        pg.click("#abas button[data-t='2']"); pg.wait_for_selector(".card button[data-a=tel]")
        pg.click("text=Voltar aos filtros"); pg.click("#segs .chip[data-s='']"); pg.click("#ok"); pg.wait_for_selector(".card")
        assert pg.locator(".card").count() == 1 and pg.locator("#abas").inner_text().count("(1)") == 2
        pg.click("#abas button[data-t='2']"); pg.wait_for_selector(".card button[data-a=tel]")
        pg.click("#abas button[data-t='1']"); pg.wait_for_selector(".card button[data-a=zap]")
        pg.screenshot(path=f"{SHOTS}/04_resultados.png")
        pg.locator(".card").nth(0).locator("button[data-a=zap]").click(); pg.wait_for_timeout(500)
        assert len(LEADS) == 1 and LEADS[0]["status"] == "contatado" and LEADS[0]["telefone"] == "5582999998888", LEADS
        pg.click("#abas button[data-t='2']"); pg.wait_for_selector(".card button[data-a=crm]")
        pg.locator(".card").nth(0).locator("button[data-a=crm]").click(); pg.wait_for_selector("text=No seu CRM")
        assert len(LEADS) == 2
        # 3. CRM
        pg.click("nav.bar button[data-r=crm]"); pg.wait_for_selector("text=Meu CRM"); pg.wait_for_selector(".card")
        pg.screenshot(path=f"{SHOTS}/05_crm.png")
        pg.locator(".card").first.locator("button[data-a=ed]").click()
        pg.select_option("#es", "proposta"); pg.fill("#ev", "4.850,90"); pg.click("#sv"); pg.wait_for_timeout(400)
        assert any(l.get("valor_fatura") == 4850.9 and l["status"] == "proposta" for l in LEADS), LEADS
        # 4. Captar (licenciado) e formulário público
        pg.click("nav.bar button[data-r=captar]"); pg.wait_for_selector("text=Captar com a fatura")
        pg.screenshot(path=f"{SHOTS}/06_captar.png")
        pub = ctx.new_page(); pub.on("pageerror", lambda e: erros.append(str(e)))
        pub.goto(f"http://127.0.0.1:8765/index.html?ref={UID}"); pub.wait_for_selector("text=Economize na conta de luz")
        pub.fill("#nm", "Academia Força Total"); pub.fill("#zp", "(82) 98888-7777"); pub.fill("#cd", "Maceió")
        pub.fill("#vl", "3.200,00")
        f = os.path.join(RAIZ, "out", "fatura.png"); open(f, "wb").write(open(os.path.join(RAIZ, "icon-192.png"), "rb").read())
        pub.set_input_files("#fa", f)
        pub.screenshot(path=f"{SHOTS}/07_publico.png", full_page=True)
        pub.click("button:has-text('Enviar para simulação')"); pub.wait_for_timeout(300)
        assert not CAPS, "enviou sem consentimento"
        pub.check("#ok"); pub.click("button:has-text('Enviar para simulação')"); pub.wait_for_selector("text=Recebido")
        assert CAPS and CAPS[0]["valor_fatura"] == 3200 and CAPS[0]["fatura_path"].startswith(UID + "/") and CAPS[0]["consentimento"] is True, CAPS
        pg.click("nav.bar button[data-r=crm]"); pg.click("nav.bar button[data-r=captar]"); pg.wait_for_selector("text=Academia Força Total")
        pg.click("button[data-a=crm]"); pg.wait_for_timeout(400)
        assert LEADS[-1]["captacao_id"] == 1 and LEADS[-1]["valor_fatura"] == 3200
        # 5. Admin e conta
        pg.click("nav.bar button[data-r=admin]"); pg.wait_for_selector("text=Aguardando liberação")
        pg.screenshot(path=f"{SHOTS}/08_admin.png", full_page=True)
        pg.click("nav.bar button[data-r=conta]"); pg.wait_for_selector("text=Minha conta")
        # 6. exclusão
        pub.goto("http://127.0.0.1:8765/index.html?sair"); pub.fill("#cn", "12.345.678/0001-90"); pub.click("button:has-text('Pedir exclusão')"); pub.wait_for_selector("text=Pronto")
        b.close()
    erros = [e for e in erros if "favicon" not in e]
    print("ERROS:", erros or "nenhum")
    print("OK: login, busca com filtros, CRM, proposta, captação com consentimento e fatura, admin, exclusão")
    if erros: sys.exit(1)


if __name__ == "__main__":
    main()
