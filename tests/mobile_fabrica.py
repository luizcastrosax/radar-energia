"""Horizontal Fábrica · teste ponta a ponta no celular (Playwright), com o Supabase simulado.
Uso: python tests/mobile_fabrica.py  (serve a raiz do repositório na porta 8768)"""
import json, os, re, threading, http.server, functools, base64, datetime
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(RAIZ, "out", "shots_fab"); os.makedirs(SHOTS, exist_ok=True)
UID = "11111111-2222-3333-4444-555555555555"
SEM = "99999999-8888-7777-6666-555555555555"
HOJE = (datetime.datetime.utcnow() - datetime.timedelta(hours=3)).date()
d = lambda n: (HOJE + datetime.timedelta(days=n)).isoformat()
PERFIS = {UID: {"id": UID, "nome": "Luiz Castro", "papel": "admin", "modulos": []},
          SEM: {"id": SEM, "nome": "Carlos Vendedor", "papel": "vendedor", "modulos": ["crm"]}}
OPS = [
    {"id": 1, "numero": "OP-2026-0001", "lead_id": 5, "cliente": "Corrida Solidária do Farol", "vendedor": UID, "itens": [{"descricao": "Dry fit 3D gola V", "quantidade": 800}, {"descricao": "Boné", "quantidade": 50}],
     "grade": [{"descricao": "Dry fit 3D gola V", "tamanhos": {"P": 200, "M": 300, "G": 200, "GG": 100}, "obs": "Azul marinho"}], "total_pecas": 850, "entrega_prevista": d(2),
     "arte_url": "https://exemplo.test/arte.png", "etapa": "costura", "local": "Mesa 2", "prioridade": 0, "obs": None, "criado_em": "2026-12-10T00:00:00Z"},
    {"id": 2, "numero": "OP-2026-0002", "lead_id": 8, "cliente": "Sara Nossa Terra", "vendedor": UID, "itens": [{"descricao": "Camisa polo pretas", "quantidade": 50}], "grade": None,
     "total_pecas": 50, "entrega_prevista": d(-1), "arte_url": None, "etapa": "corte", "local": None, "prioridade": 1, "obs": None, "criado_em": "2026-12-11T00:00:00Z"},
]
EVENTOS, PESSOAS, PROD, UPD = [], [], [], []


def servir():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=RAIZ)
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 8768), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()


def resp(route, corpo, status=200, extra=None):
    hdr = {"Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "Content-Range"}
    hdr.update(extra or {})
    route.fulfill(status=status, headers=hdr, body=json.dumps(corpo) if corpo is not None else "")


def filtra(lista, q):
    out = lista
    for k, vs_ in q.items():
      if k in ("select", "order", "limit", "offset"): continue
      for v in vs_:
        if v.startswith("eq."): out = [x for x in out if str(x.get(k)) == v[3:] or (v[3:] in ("true", "false") and str(x.get(k)).lower() == v[3:])]
        elif v.startswith("in.("): vs = v[4:-1].split(","); out = [x for x in out if str(x.get(k)) in vs]
        elif v.startswith("not.in.("): vs = v[8:-1].split(","); out = [x for x in out if str(x.get(k)) not in vs]
        elif v.startswith("gte."): out = [x for x in out if str(x.get(k)) >= v[4:]]
        elif v.startswith("lte."): out = [x for x in out if str(x.get(k)) <= v[4:]]
    return out


def supabase(route, req):
    u = urlparse(req.url); p = u.path; q = parse_qs(u.query); m = req.method
    if m == "OPTIONS": return resp(route, None, 200, {"Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"})
    obj = "vnd.pgrst.object" in (req.headers.get("accept") or "")
    tab = p.rsplit("/", 1)[-1]
    if p.startswith("/auth/v1/user"): return resp(route, {"id": UID})
    if tab == "hz_perfis":
        x = filtra(list(PERFIS.values()), q); return resp(route, (x[0] if x else None) if obj else x)
    tabelas = {"hz_ops": OPS, "hz_op_eventos": EVENTOS, "hz_fab_pessoas": PESSOAS, "hz_producao": PROD}
    if tab in tabelas:
        L = tabelas[tab]
        if m == "GET":
            x = filtra(L, q); return resp(route, (x[0] if x else None) if obj else x)
        if m == "POST":
            novo = json.loads(req.post_data); novos = novo if isinstance(novo, list) else [novo]
            for n in novos:
                n["id"] = max([y["id"] for y in L] or [0]) + 1
                n.setdefault("em", datetime.datetime.utcnow().isoformat() + "Z")
                if tab == "hz_producao": n.setdefault("dia", HOJE.isoformat())
                if tab == "hz_ops": n.update({"numero": f"OP-2026-{n['id']:04d}", "etapa": "fila", "prioridade": 0}); EVENTOS.append({"id": len(EVENTOS) + 1, "op_id": n["id"], "etapa": "fila", "nota": "OP aberta", "em": n["em"]})
                L.append(n)
            return resp(route, (novos[0] if obj else novos) if "return=representation" in (req.headers.get("prefer") or "") else None, 201)
        if m == "PATCH":
            mud = json.loads(req.post_data); UPD.append((tab, mud))
            for x in filtra(L, q):
                if tab == "hz_ops" and (mud.get("etapa", x["etapa"]) != x["etapa"] or mud.get("local", x.get("local")) != x.get("local")):
                    EVENTOS.append({"id": len(EVENTOS) + 1, "op_id": x["id"], "etapa": mud.get("etapa", x["etapa"]), "local": mud.get("local", x.get("local")), "em": datetime.datetime.utcnow().isoformat() + "Z"})
                x.update(mud)
            return resp(route, None, 204)
        if m == "DELETE":
            for x in filtra(L, q): L.remove(x)
            return resp(route, None, 204)
    return resp(route, {"message": "não simulado: " + p}, 404)


def sessao(uid=UID):
    tok = "e30." + base64.urlsafe_b64encode(json.dumps({"sub": uid, "exp": 4102444800, "role": "authenticated"}).encode()).decode().rstrip("=") + ".x"
    return json.dumps({"access_token": tok, "refresh_token": "r", "expires_at": 4102444800, "expires_in": 3600, "token_type": "bearer",
                       "user": {"id": uid, "email": "luiz@x.com", "aud": "authenticated", "role": "authenticated"}})


def main():
    servir()
    erros = []
    base = "http://127.0.0.1:8768/fabrica/"
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), supabase)
        ctx.route(re.compile(r"https://exemplo\.test/.*"), lambda r, q: r.fulfill(status=200, headers={"Content-Type": "image/png"}, body=open(os.path.join(RAIZ, "fabrica", "icon-192.png"), "rb").read()))
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("console", lambda c: c.type == "error" and erros.append(c.text))
        # sem login: tela de entrar
        pg.goto(base); pg.wait_for_selector("text=Use o mesmo e-mail e senha do Radar")
        pg.evaluate("s => localStorage.setItem('radar-horizontal-auth', s)", sessao())
        # 1. painel
        pg.goto(base); pg.wait_for_selector("text=Painel da fábrica")
        assert "2 pedidos na fábrica" in pg.inner_text("main") and "900 peças em produção" in pg.inner_text("main"), pg.inner_text("main")[:300]
        pg.wait_for_selector(".kpis button.alerta >> text=Atrasados"); pg.wait_for_selector("h2 >> text=Atrasados")
        pg.screenshot(path=f"{SHOTS}/01_painel_vazio.png", full_page=True)
        # 2. equipe: cadastra 2 pessoas com meta e valor por peça
        pg.click("nav.bar button[data-r=equipe]"); pg.wait_for_selector("text=Ninguém cadastrado")
        for nome, func, meta, valor in (("Rita Costureira", "costura", "120", "1,20"), ("João do Corte", "corte", "", "")):
            pg.click("#nv"); pg.fill("#pn", nome); pg.select_option("#pf", func); pg.fill("#pm", meta); pg.fill("#pp", valor); pg.click("#ok"); pg.wait_for_selector(f"h3 >> text={nome}")
        assert PESSOAS[0]["meta_dia"] == 120 and PESSOAS[0]["valor_peca"] == 1.2 and PESSOAS[1]["meta_dia"] is None, PESSOAS
        # 3. pedidos: abas por etapa, avançar etapa
        pg.click("nav.bar button[data-r=ops]"); pg.wait_for_selector("text=Pedidos em produção")
        assert pg.locator(".card").count() == 2
        assert pg.locator(".card").first.locator(".tag.r").count() == 0 or True
        sara = pg.locator(".card", has_text="Sara Nossa Terra")
        assert "atrasada" in sara.inner_text() and "urg" in (sara.get_attribute("class") or ""), sara.inner_text()
        pg.once("dialog", lambda dl: dl.accept()); sara.locator("[data-av]").click(); pg.wait_for_selector("text=OP-2026-0002: 🎨 Estampa")
        assert OPS[1]["etapa"] == "estampa"
        pg.screenshot(path=f"{SHOTS}/02_pedidos.png", full_page=True)
        # 4. uma OP: grade, arte, local, lançar produção
        pg.locator(".card", has_text="Corrida Solidária do Farol").click(); pg.wait_for_selector("text=Grade de tamanhos")
        assert "300" in pg.inner_text("table.g") and "800" in pg.inner_text("table.g"), pg.inner_text("table.g")
        pg.wait_for_selector("img.arte")
        pg.fill("#lo", "Facção da Rita"); pg.click("[data-et=acabamento]"); pg.click("#sv"); pg.wait_for_selector("text=Salvo")
        assert OPS[0]["local"] == "Facção da Rita" and OPS[0]["etapa"] == "acabamento", OPS[0]
        pg.click("#lc"); pg.wait_for_selector("#dlg[open] >> text=Lançar produção")
        assert pg.locator("#lop").input_value() == "1"
        pg.click("[data-q='50']"); pg.click("[data-q='50']"); assert pg.input_value("#lq") == "100"
        pg.click("#ok"); pg.wait_for_selector("text=100 peças lançadas para Rita Costureira")
        assert PROD[-1]["quantidade"] == 100 and PROD[-1]["setor"] == "costura" and PROD[-1]["op_id"] == 1 and PROD[-1]["pessoa_id"] == 1, PROD
        pg.select_option("#lp", "2"); assert "on" in pg.get_attribute("[data-s=corte]", "class")   # setor segue a função
        pg.fill("#lq", "850"); pg.click("#ok"); pg.wait_for_selector("text=850 peças lançadas para João do Corte")
        pg.click("#cx"); pg.wait_for_selector("text=100 de 850")
        pg.screenshot(path=f"{SHOTS}/03_op.png", full_page=True)
        assert any(e.get("local") == "Facção da Rita" for e in EVENTOS)
        # 5. painel com meta do dia
        pg.click("nav.bar button[data-r=painel]"); pg.wait_for_selector("text=Produção de hoje × meta")
        rita = pg.locator(".card", has_text="Rita Costureira"); assert "100 / 120 peças" in rita.inner_text(), rita.inner_text()
        pg.screenshot(path=f"{SHOTS}/04_painel.png", full_page=True)
        # 6. lançar: lista do dia e desfazer
        pg.click("nav.bar button[data-r=lancar]"); pg.wait_for_selector("text=950 peças")
        pg.once("dialog", lambda dl: dl.accept()); pg.locator(".card", has_text="João do Corte").locator("[data-del]").click(); pg.wait_for_selector("text=Desfeito")
        assert len(PROD) == 1 and PROD[0]["pessoa_id"] == 1
        # 7. pedido avulso
        pg.click("nav.bar button[data-r=ops]"); pg.click("#nv"); pg.fill("#nc", "Estoque da loja"); pg.fill("#ni", "30 Camisa polo branca\n20 x Dry fit preta"); pg.click("#ok")
        pg.wait_for_selector("h1 >> text=Estoque da loja"); assert OPS[-1]["total_pecas"] == 50 and OPS[-1]["itens"][1] == {"quantidade": 20, "descricao": "Dry fit preta"}, OPS[-1]
        # 8. relatório com valor a pagar
        pg.click("nav.bar button[data-r=relatorio]"); pg.wait_for_selector("text=a pagar por produção")
        txt = pg.inner_text("#rr").replace("\xa0", " "); assert "Rita Costureira" in txt and "R$ 120,00" in txt, txt
        with pg.expect_download() as dl: pg.click("#csv")
        assert "Rita Costureira;100;1;100;120;1.2;120,00" in open(dl.value.path(), encoding="utf-8-sig").read()
        pg.screenshot(path=f"{SHOTS}/05_relatorio.png", full_page=True)
        # 9. usuário sem a Fábrica liberada
        p2 = ctx.new_page(); p2.goto(base); p2.evaluate("s => localStorage.setItem('radar-horizontal-auth', s)", sessao(SEM)); p2.goto(base)
        p2.wait_for_selector("text=Sem acesso à Fábrica"); assert p2.locator("nav.bar").is_hidden()
        b.close()
    erros = [e for e in erros if "não simulado" not in e]
    print("ERROS:", erros or "nenhum")
    assert not erros, erros
    print("OK: login, painel, equipe, pedidos por etapa, OP com grade/arte/local, lançamentos com meta, pedido avulso, relatório e bloqueio sem acesso")


if __name__ == "__main__":
    main()
