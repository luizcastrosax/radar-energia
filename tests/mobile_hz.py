"""Radar Horizontal · teste ponta a ponta no celular (Playwright), com o Supabase simulado.
Uso: python tests/mobile_hz.py  (serve a raiz do repositório na porta 8766)"""
import json, os, re, sys, threading, http.server, functools, base64
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(RAIZ, "out", "shots_hz"); os.makedirs(SHOTS, exist_ok=True)
UID = "11111111-2222-3333-4444-555555555555"
EMP = [
    {"cnpj": "12345678000190", "razao_social": "IGREJA EVANGELICA VIDA NOVA", "nome_fantasia": "COMUNIDADE VIDA NOVA", "segmento": "Igrejas e ministérios", "porte": "Demais", "publico": False, "municipio": "Maceio", "bairro": "Jatiuca", "logradouro": "Rua Do Sol", "numero": "100", "complemento": "", "telefone1": "558233334444", "telefone2": "", "email": "contato@vidanova.org", "potencial": 300, "faixa": 3, "matriz": True},
    {"cnpj": "22345678000190", "razao_social": "MARATONA MACEIO EVENTOS ESPORTIVOS LTDA", "nome_fantasia": "CORRE MACEIO", "segmento": "Corridas e eventos esportivos", "porte": "EPP", "publico": False, "municipio": "Maceio", "bairro": "Ponta Verde", "logradouro": "Av Alvaro Otacilio", "numero": "900", "complemento": "", "telefone1": "558299998888", "telefone2": "", "email": "", "potencial": 1000, "faixa": 4, "matriz": True},
    {"cnpj": "32345678000190", "razao_social": "MUNICIPIO DE ARAPIRACA", "nome_fantasia": "", "segmento": "Órgãos públicos e secretarias", "porte": "Demais", "publico": True, "municipio": "Arapiraca", "bairro": "Centro", "logradouro": "Rua X", "numero": "1", "complemento": "", "telefone1": "558235220000", "telefone2": "", "email": "", "potencial": 1500, "faixa": 5, "matriz": True},
]
LIC = [{"id": "12345678000190-1-000010/2026", "uf": "AL", "municipio": "Arapiraca", "orgao": "MUNICIPIO DE ARAPIRACA", "cnpj_orgao": "12345678000190", "unidade": "Secretaria de Educação", "objeto": "Registro de preços para aquisição de fardamento escolar (camisas de malha PV) para alunos da rede municipal", "modalidade": "Pregão - Eletrônico", "situacao": "Divulgada no PNCP", "valor_estimado": 845000.5, "abertura": "2026-12-01T08:00:00-03:00", "encerramento": "2026-12-12T09:00:00-03:00", "publicada": "2026-12-01T10:00:00-03:00", "link_origem": "https://www.gov.br/compras", "link_pncp": "https://pncp.gov.br/app/editais/12345678000190/2026/10", "termos": ["camisa", "fardamento"], "status": "nova", "notas": None, "visto_em": "2026-12-10T10:00:00Z"}]
LEADS, PEDS, CHAMADAS, LIC_UPD, GRADE = [], [], [], [], []
CONFIG = [{"chave": "telefone", "valor": "(82) 99625-4745"}, {"chave": "email", "valor": "lojashorizontal@outlook.com"}, {"chave": "instagram", "valor": "@horizontalmodapraia"},
          {"chave": "cidade", "valor": "Maceió/AL"}, {"chave": "validade_dias", "valor": "7"}, {"chave": "entrada_pct", "valor": "50"},
          {"chave": "condicoes", "valor": "Será dado início à fabricação após o envio das artes com os tamanhos.\nNão nos responsabilizamos por eventuais erros na arte após a aprovação do cliente."},
          {"chave": "pix_chave", "valor": "12345678000190"}, {"chave": "pix_nome", "valor": "Horizontal Confeccoes"}, {"chave": "pix_cidade", "valor": "MACEIO"}]
TOKEN = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
PERFIL = {"id": UID, "nome": "Luiz Castro", "email": "luiz@x.com", "whatsapp": "82999990000", "papel": "admin", "created_at": "2026-12-01T00:00:00Z"}


def servir():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RAIZ)
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 8766), h)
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
        return resp(route, {"hz_entrar": PERFIL,
                            "hz_resumo_municipios": [{"municipio": "Maceio", "total": 2}, {"municipio": "Arapiraca", "total": 1}],
                            "hz_resumo_segmentos": [{"segmento": e["segmento"], "total": 1} for e in EMP],
                            "hz_cnpjs_em_atendimento": [{"cnpj": l["cnpj"], "meu": True} for l in LEADS if l.get("cnpj")],
                            "hz_nome_vendedor": "Luiz",
                            "hz_proximo_orcamento": "HZ-2026-0001",
                            "hz_grade_abrir": {"cliente": "Corrida Solidária do Farol", "vendedor": "Luiz", "grade": None, "itens": (LEADS[-1].get("itens") if LEADS else None) or []},
                            "hz_grade_salvar": (GRADE.append(json.loads(req.post_data)) or True) if fn == "hz_grade_salvar" else None,
                            "hz_resumo_admin": {"empresas": 3, "al": 3, "pe": 0, "excluidas": 0, "leads": len(LEADS), "fechados": 0, "pedidos": len(PEDS), "licitacoes": 1, "base": "2026-11"}}.get(fn))
    tab = p.split("/")[-1]
    if tab == "hz_perfis":
        if m == "PATCH": return resp(route, None, 204)
        return resp(route, [PERFIL, {**PERFIL, "id": "x", "nome": "Ana Vendedora", "email": "ana@x.com", "papel": "pendente"}])
    if tab == "hz_empresas":
        dados = EMP
        if "segmento" in q:
            v = q["segmento"][0]
            if v.startswith("eq."): dados = [e for e in dados if e["segmento"] == v[3:]]
        if m == "HEAD": return resp(route, None, 200, {"Content-Range": f"*/{len(EMP)}"})
        return resp(route, dados, 200, {"Content-Range": f"0-{max(0,len(dados)-1)}/{len(dados)}"})
    if tab == "hz_licitacoes":
        if m == "PATCH": LIC_UPD.append(json.loads(req.post_data)); [l.update(json.loads(req.post_data)) for l in LIC]; return resp(route, None, 204)
        if m == "HEAD": return resp(route, None, 200, {"Content-Range": "*/1"})
        return resp(route, LIC[:1] if "limit" in q and q["limit"][0] == "1" else LIC)
    if tab == "hz_leads":
        if m == "POST":
            for r in (lambda d: d if isinstance(d, list) else [d])(json.loads(req.post_data)):
                LEADS.append({**r, "token": TOKEN, "id": len(LEADS) + 1, "updated_at": "2026-12-10T00:00:00Z", "created_at": "2026-12-10T00:00:00Z", "proximo_contato": None, "contato": r.get("contato")})
            return resp(route, None, 201)
        if m == "PATCH":
            i = int(q["id"][0][3:]); [l.update(json.loads(req.post_data)) for l in LEADS if l["id"] == i]; return resp(route, None, 204)
        return resp(route, LEADS)
    if tab == "hz_pedidos":
        if m == "POST": PEDS.append({**json.loads(req.post_data), "id": len(PEDS) + 1, "status": "nova", "created_at": "2026-12-10T00:00:00Z"}); return resp(route, None, 201)
        if m == "PATCH": [x.update(json.loads(req.post_data)) for x in PEDS]; return resp(route, None, 204)
        if m == "HEAD": return resp(route, None, 200, {"Content-Range": f"*/{len(PEDS)}"})
        return resp(route, PEDS)
    if tab == "hz_config":
        return resp(route, CONFIG if m == "GET" else None, 200 if m == "GET" else 201)
    if tab in ("hz_importacoes", "optout"):
        return resp(route, [] if m == "GET" else None, 200 if m == "GET" else 201)
    if p.startswith("/storage/v1/object/hz-artes"):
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
    base = "http://127.0.0.1:8766/horizontal/index.html"
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), supabase)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and erros.append(m.text))
        pg.on("popup", lambda p: p.close())
        # 1. login
        pg.goto(base); pg.wait_for_selector("text=Acesso da equipe comercial")
        pg.screenshot(path=f"{SHOTS}/01_login.png")
        # 2. com sessão: estados e filtros
        pg.evaluate("s => localStorage.setItem('radar-horizontal-auth', s)", sessao())
        pg.goto(base + "?x=1#buscar"); pg.wait_for_selector("text=Quem compra camisa?")
        pg.wait_for_timeout(400); pg.screenshot(path=f"{SHOTS}/02_estados.png", full_page=True)
        pg.click("button.uf[data-uf=AL]"); pg.wait_for_selector("#mun option[value=Maceio]", state="attached")
        pg.wait_for_timeout(300)
        pg.screenshot(path=f"{SHOTS}/03_filtros.png", full_page=True)
        pg.click("#segs .chip:has-text('Corridas')"); pg.click("#ok"); pg.wait_for_selector("text=Resultados")
        assert pg.locator(".card").count() == 1, "filtro de segmento falhou"
        pg.click("text=Voltar aos filtros"); pg.click("#segs .chip[data-s='']"); pg.click("#ok"); pg.wait_for_selector("text=Resultados")
        assert pg.locator(".card").count() == 3
        pg.screenshot(path=f"{SHOTS}/04_resultados.png", full_page=True)
        pg.locator(".card").nth(0).locator("button[data-a=crm]").click(); pg.wait_for_selector("text=No seu CRM")
        msgs = []
        ctx.on("page", lambda p: msgs.append(p.url))
        pg.locator(".card").nth(1).locator("button[data-a=zap]").click(); pg.wait_for_timeout(600)
        assert len(LEADS) == 2 and LEADS[1]["status"] == "contatado", LEADS
        # 3. licitações
        pg.click("nav.bar button[data-r=licitacoes]"); pg.wait_for_selector("text=fardamento escolar")
        pg.screenshot(path=f"{SHOTS}/05_licitacoes.png", full_page=True)
        pg.click("button[data-a=crm]"); pg.wait_for_timeout(500)
        assert LEADS[-1]["licitacao_id"] == LIC[0]["id"] and LEADS[-1]["valor_pedido"] == 845000.5, LEADS[-1]
        assert LIC_UPD and LIC_UPD[0]["status"] == "participando", LIC_UPD
        # 4. CRM
        pg.click("nav.bar button[data-r=crm]"); pg.wait_for_selector("text=Meu CRM"); pg.wait_for_selector(".card")
        pg.screenshot(path=f"{SHOTS}/06_crm.png", full_page=True)
        pg.locator(".card").first.locator("button[data-a=ed]").click()
        pg.select_option("#es", "orcamento"); pg.select_option("#epr", "Dry fit / esportiva"); pg.fill("#eq", "1.200"); pg.fill("#ev", "21.600,00"); pg.click("#sv"); pg.wait_for_timeout(400)
        assert any(l.get("quantidade") == 1200 and l.get("valor_pedido") == 21600 and l["status"] == "orcamento" for l in LEADS), LEADS
        # 5. orçamento público
        pg.click("nav.bar button[data-r=orcamentos]"); pg.wait_for_selector("text=Pedidos de orçamento")
        pub = ctx.new_page(); pub.on("pageerror", lambda e: erros.append(str(e)))
        pub.goto(f"{base}?ref={UID}"); pub.wait_for_selector("text=Orçamento de camisas")
        pub.click("#tp .chip:has-text('Evento ou corrida')")
        pub.fill("#nm", "Corrida Solidária do Farol"); pub.fill("#ct", "Marcos"); pub.fill("#zp", "(82) 98888-7777"); pub.fill("#cd", "Maceió")
        pub.locator("#its .ip").nth(0).select_option("Dry fit / esportiva"); pub.locator("#its .iq").nth(0).fill("800")
        pub.locator("#its .id").nth(0).fill("camisa dry 3D gola V, estampa DTF")
        pub.click("#addit"); pub.locator("#its .ip").nth(1).select_option("Boné"); pub.locator("#its .iq").nth(1).fill("50")
        f = os.path.join(RAIZ, "out", "arte.png"); open(f, "wb").write(open(os.path.join(RAIZ, "horizontal", "icon-192.png"), "rb").read())
        pub.set_input_files("#ar", f)
        pub.screenshot(path=f"{SHOTS}/07_publico.png", full_page=True)
        pub.click("button:has-text('Pedir orçamento')"); pub.wait_for_timeout(300)
        assert not PEDS, "enviou sem consentimento"
        pub.check("#ok"); pub.click("button:has-text('Pedir orçamento')"); pub.wait_for_selector("text=Recebido")
        assert PEDS and PEDS[0]["quantidade"] == 850 and len(PEDS[0]["itens"]) == 2 and PEDS[0]["itens"][1]["produto"] == "Boné" and PEDS[0]["tipo"] == "Evento ou corrida" and PEDS[0]["arte_path"].startswith(UID + "/"), PEDS
        pg.click("nav.bar button[data-r=crm]"); pg.click("nav.bar button[data-r=orcamentos]"); pg.wait_for_selector("text=Corrida Solidária do Farol")
        pg.screenshot(path=f"{SHOTS}/08_orcamentos.png", full_page=True)
        pg.click("button[data-a=crm]"); pg.wait_for_timeout(400)
        assert LEADS[-1]["pedido_id"] == 1 and LEADS[-1]["quantidade"] == 850 and len(LEADS[-1]["itens"]) == 2 and LEADS[-1]["segmento"] == "Corridas e eventos esportivos", LEADS[-1]
        # 6. orçamento em PDF a partir do pedido (2 peças)
        pg.click("nav.bar button[data-r=crm]"); pg.wait_for_selector("text=Corrida Solidária do Farol")
        card = pg.locator(".card", has_text="Corrida Solidária do Farol")
        card.locator("button[data-a=orc]").click(); pg.wait_for_selector("#oit .card")
        pg.locator("#oit .ov").nth(0).fill("50,00"); pg.locator("#oit .ov").nth(1).fill("25")
        pg.click("#oadd"); pg.locator("#oit .od").nth(2).fill("44 pares de meião"); pg.locator("#oit .od").nth(2).fill("pares de meião"); pg.locator("#oit .oq").nth(2).fill("44"); pg.locator("#oit .ov").nth(2).fill("17")
        assert pg.inner_text("#otot").replace("\xa0", " ") == "R$ 41.998,00", pg.inner_text("#otot")
        pg.screenshot(path=f"{SHOTS}/10_editor_orcamento.png", full_page=True)
        pg.click("#og"); pg.wait_for_selector("text=pronto")
        pdf = pg.evaluate("async () => { const r = await fetch(document.querySelector('#dl').href); const b = new Uint8Array(await r.arrayBuffer()); let s=''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }")
        import base64 as b64; open(os.path.join(RAIZ, "out", "orcamento_teste.pdf"), "wb").write(b64.b64decode(pdf))
        l = LEADS[-1]; assert l["orcamento_num"] == "HZ-2026-0001" and l["valor_pedido"] == 41998 and l["status"] == "orcamento" and len(l["itens"]) == 3, l
        pg.screenshot(path=f"{SHOTS}/11_pdf_pronto.png")
        pg.click("#fc"); pg.wait_for_selector("text=Orçamento HZ-2026-0001")
        # 7. medidas, grade e Pix
        card = pg.locator(".card", has_text="Corrida Solidária do Farol")
        card.locator("button[data-a=med]").click(); pg.wait_for_selector("text=Tabelas de medidas")
        assert pg.locator("#dlg input[value=tshirt-gola-v]").is_checked(), "não sugeriu a tabela da gola V"
        pg.screenshot(path=f"{SHOTS}/12_medidas.png"); pg.click("#fc")
        card.locator("button[data-a=grade]").click(); pg.wait_for_selector("text=preenche os tamanhos")
        assert TOKEN in pg.inner_text("#dlg .link"); pg.click("#fc")
        card.locator("button[data-a=pix]").click(); pg.wait_for_selector("text=Pix copia e cola")
        pix = pg.inner_text("#pc"); assert pix.startswith("000201") and "br.gov.bcb.pix" in pix and "540820999.00" in pix, pix
        pg.screenshot(path=f"{SHOTS}/13_pix.png"); pg.click("#pz"); pg.wait_for_timeout(400)
        assert LEADS[-1].get("entrada") == 20999 and LEADS[-1]["status"] == "negociando", LEADS[-1]
        pg.click("#fc")
        gp = ctx.new_page(); gp.on("pageerror", lambda e: erros.append(str(e)))
        gp.goto(f"{base}?grade={TOKEN}"); gp.wait_for_selector("text=Grade de tamanhos")
        assert gp.locator("a:has-text('Tabela de medidas')").count() >= 1
        gp.locator(".gi").nth(0).locator("input[data-t=M]").fill("300"); gp.locator(".gi").nth(0).locator("input[data-t=G]").fill("500")
        gp.locator(".gi").nth(1).locator("input[data-t=M]").fill("50")
        gp.screenshot(path=f"{SHOTS}/14_grade_publica.png", full_page=True)
        gp.click("button:has-text('Enviar grade')"); gp.wait_for_selector("text=Grade recebida")
        g = GRADE[0]["p_grade"]; assert g[0]["tamanhos"] == {"M": 300, "G": 500} and g[1]["tamanhos"] == {"M": 50}, g
        # 8. guia e custos
        pg.click("nav.bar button[data-r=guia]"); pg.wait_for_selector("text=Guia de licitações")
        pg.click("summary:has-text('Formar o preço')"); pg.wait_for_selector("#c_min"); pg.wait_for_timeout(200)
        assert pg.inner_text("#c_min").startswith("R$"), pg.inner_text("#c_min")
        pg.click("summary:has-text('Preparar a empresa')"); pg.wait_for_selector("text=Pasta de documentos")
        pg.locator("#docsBox input[data-k=fgts]").check(); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{SHOTS}/15_guia.png", full_page=False)
        pg.click("nav.bar button[data-r=custos]"); pg.wait_for_selector("text=Custos de fabricação")
        pg.fill("#k_qtd", "200"); pg.wait_for_timeout(200)
        res = pg.inner_text("#kres"); assert "200 peças" in res, res
        pg.click("#kaddav"); pg.locator("[data-av='3'][data-c='0']").fill("Zíper"); pg.locator("[data-av='3'][data-c='1']").fill("1,50"); pg.wait_for_timeout(200)
        pg.screenshot(path=f"{SHOTS}/16_custos.png", full_page=True)
        print("CUSTOS:", pg.inner_text("#kres").replace("\n", " | "))
        # 9. admin, conta, exclusão
        pg.click("nav.bar button[data-r=admin]"); pg.wait_for_selector("text=Aguardando liberação")
        pg.wait_for_selector("text=Dados da empresa e Pix"); pg.screenshot(path=f"{SHOTS}/09_admin.png", full_page=True)
        pg.click("nav.bar button[data-r=conta]"); pg.wait_for_selector("text=Minha conta")
        pub.goto(base + "?sair"); pub.fill("#cn", "12.345.678/0001-90"); pub.click("button:has-text('Pedir exclusão')"); pub.wait_for_selector("text=Pronto")
        b.close()
    erros = [e for e in erros if "favicon" not in e]
    print("ERROS:", erros or "nenhum")
    print("OK: orçamento em PDF, medidas, grade pública, Pix copia e cola;", end=" ")
    print("login, busca por segmento, WhatsApp, licitações → CRM, CRM com pedido, orçamento público com arte e consentimento, admin, exclusão")
    if erros: sys.exit(1)


if __name__ == "__main__":
    main()
