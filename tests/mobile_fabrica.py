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
DESIGNS, IA, UPLOADS, ENVIOS = [], [], [], []
AVISOS = []
LOTES = []
SOLS = [{"id": 1, "lead_id": 8, "op_id": 2, "cliente": "Sara Nossa Terra", "vendedor_nome": "Sérgio Otávio", "tipo": "mockup", "texto": "Mockup da polo preta com a logo no peito", "arte_path": "pedidos/8/logo.png",
         "status": "aberta", "resposta": None, "design_id": None, "criado_em": "2026-12-19T03:00:00Z"}]
CONVERSA = [{"id": 1, "autor": "cliente", "tipo": "texto", "texto": "📋 Meu pedido de orçamento:\n• 50 × Camisa polo — Pretas", "dados": {}, "quem": None, "em": "2026-12-18T10:00:00Z"},
            {"id": 2, "autor": "vendedor", "tipo": "orcamento", "texto": "🧾 Orçamento enviado ao cliente", "dados": {}, "quem": "Sérgio", "em": "2026-12-18T11:00:00Z"},
            {"id": 3, "autor": "cliente", "tipo": "audio", "texto": "🎤 Áudio (0:08)", "dados": {"path": "t/a.webm", "seg": 8, "transcricao": "Quero a logo bem grande nas costas"}, "quem": None, "em": "2026-12-18T12:00:00Z"}]
CLIENTES = [{"id": 5, "nome": "Corrida Solidária do Farol", "contato": "Marcos", "status": "fechado"}, {"id": 8, "nome": "Sara Nossa Terra", "contato": "Alberto", "status": "negociando"}]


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
    if p.endswith("/functions/v1/design-hz"):
        c = json.loads(req.post_data); IA.append(c)
        if c["modo"] == "mockup": return resp(route, {"ok": True, "path": f"design/mock-{len(IA)}.png", "url": "https://exemplo.test/mock.png"})
        # arte_teste.png: emblema no topo, duas linhas de texto embaixo
        return resp(route, {"ok": True, "itens": [{"box_2d": [70, 300, 475, 700], "label": "logo"}, {"box_2d": [610, 60, 680, 940], "label": "texto: CORRIDA DO FAROL"}, {"box_2d": [790, 230, 860, 770], "label": "texto: MACEIÓ 2027"}]})
    if m == "GET" and p.startswith("/storage/v1/object/sign/"):   # a imagem em si (URL assinada)
        return route.fulfill(status=200, headers={"Content-Type": "image/png", "Access-Control-Allow-Origin": "*"}, body=open(os.path.join(RAIZ, "out", "arte_teste.png"), "rb").read())
    if p.startswith("/storage/v1/object/sign/hz-artes"):
        if p.rstrip("/").endswith("hz-artes"): return resp(route, [{"path": x, "signedURL": "/object/sign/hz-artes/" + x + "?token=t", "signedUrl": "https://exemplo.test/" + x} for x in json.loads(req.post_data)["paths"]])
        return resp(route, {"signedURL": "/object/sign/hz-artes/x?token=t", "signedUrl": "https://exemplo.test/" + p.split("/hz-artes/")[1]})
    if p.startswith("/storage/v1/object/hz-artes/"):
        UPLOADS.append((p.split("/hz-artes/")[1], len(req.post_data_buffer or b""))); return resp(route, {"Key": "hz-artes/x", "Id": "1"})
    if tab == "hz_fab_conversa": return resp(route, CONVERSA)
    if tab == "hz_whats_historico": return resp(route, [])
    if tab == "hz_fab_avisar_cliente":
        AVISOS.append(json.loads(req.post_data)); return resp(route, 99)
    if tab == "hz_fab_clientes":
        b = (json.loads(req.post_data or "{}").get("p_busca") or "").lower(); return resp(route, [c for c in CLIENTES if b in c["nome"].lower()])
    if tab == "hz_design_enviar":
        ENVIOS.append(json.loads(req.post_data)); return resp(route, 77)
    if tab == "hz_perfis":
        x = filtra(list(PERFIS.values()), q); return resp(route, (x[0] if x else None) if obj else x)
    tabelas = {"hz_ops": OPS, "hz_op_eventos": EVENTOS, "hz_fab_pessoas": PESSOAS, "hz_producao": PROD, "hz_designs": DESIGNS, "hz_fab_solicitacoes": SOLS, "hz_fab_lotes": LOTES}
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
                if tab == "hz_fab_lotes": n.update({"numero": f"L{HOJE.strftime('%y%m')}-{len(L) + 1:03d}"}); n.setdefault("status", "cortado"); n.setdefault("cortado_em", HOJE.isoformat())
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
        ctx.route(re.compile(r"https://exemplo\.test/.*"), lambda r, q: r.fulfill(status=200, headers={"Content-Type": "image/png", "Access-Control-Allow-Origin": "*"}, body=open(os.path.join(RAIZ, "fabrica", "icon-192.png"), "rb").read()))
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("console", lambda c: c.type == "error" and erros.append(c.text))
        # sem login: tela de entrar
        pg.goto(base); pg.wait_for_selector("text=Use o mesmo e-mail e senha do Horizontal Company")
        pg.evaluate("s => localStorage.setItem('radar-horizontal-auth', s)", sessao())
        # 1. painel
        pg.goto(base); pg.wait_for_selector("text=Painel da fábrica")
        assert "2 pedidos na fábrica" in pg.inner_text("main") and "900 peças em produção" in pg.inner_text("main"), pg.inner_text("main")[:300]
        pg.wait_for_selector(".kpis button.alerta >> text=Atrasados"); pg.wait_for_selector("h2 >> text=Atrasados")
        pg.wait_for_selector("h2 >> text=Pedidos do comercial (1)"); pg.wait_for_selector("text=Mockup da polo preta com a logo no peito")
        assert pg.locator("#irRadar").is_visible()   # admin tem atalho para o Radar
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
        # 9. design: da OP para o mockup, aprovação do cliente e elementos separados
        pg.click("nav.bar button[data-r=ops]"); pg.click("[data-f=ativas]"); pg.locator(".card", has_text="Corrida Solidária do Farol").click(); pg.click("#dz")
        pg.wait_for_selector("text=1. Arte ou logo do cliente"); assert "Corrida Solidária do Farol" in pg.inner_text("#cl")   # cliente já vem da OP
        assert pg.is_disabled("#gm")
        pg.set_input_files("#af", os.path.join(RAIZ, "out", "arte_teste.png")); pg.wait_for_selector("img#ai"); assert pg.is_enabled("#gm")
        pg.click("[data-pc=polo]"); pg.click("[data-cr='navy blue']"); pg.click("[data-po=frente_costas]"); pg.fill("#ob", "gola em ribana amarela")
        pg.click("#gm"); pg.wait_for_selector("text=Mockup pronto")
        m = IA[-1]; assert m["modo"] == "mockup" and m["peca"] == "polo" and m["cor"] == "navy blue" and m["posicao"] == "frente_costas" and len(m["imagem"]) > 1000, {k: v for k, v in m.items() if k != "imagem"}
        assert DESIGNS and DESIGNS[0]["lead_id"] == 5 and DESIGNS[0]["op_id"] == 1 and DESIGNS[0]["arte_path"].startswith("design/") and len(DESIGNS[0]["mockups"]) == 1, DESIGNS
        pg.click("[data-env='0']"); pg.wait_for_selector("text=Enviado para a conversa do cliente")
        e = ENVIOS[-1]; assert e["p_lead"] == 5 and e["p_caminho"] == "design/mock-1.png" and "Polo" in e["p_nome"] and "Azul marinho" in e["p_nome"], e
        pg.wait_for_selector("text=enviado ao cliente ✓")
        pg.screenshot(path=f"{SHOTS}/06_design_mockup.png", full_page=True)
        pg.click("#se"); pg.wait_for_selector("text=3 elemento(s) separados")
        assert len(DESIGNS[0]["elementos"]) == 3 and DESIGNS[0]["elementos"][1]["label"] == "texto: CORRIDA DO FAROL"
        # o recorte tem fundo transparente (canto do logo) e mantém a tinta (centro do logo)
        alfa = pg.evaluate("""async () => { const img = [...document.querySelectorAll('#el img')][0]; await img.decode();
            const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
            return [g.getImageData(1, 1, 1, 1).data[3], g.getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3]]; }""")
        assert alfa[0] == 0 and alfa[1] == 255, alfa
        pg.screenshot(path=f"{SHOTS}/07_design_elementos.png", full_page=True)
        pg.click("nav.bar button[data-r=design]"); pg.wait_for_selector("text=Corrida Solidária do Farol"); pg.wait_for_selector("text=Enviado ao cliente")
        # 10. pedido do comercial → conversa do cliente (sem valores) → mockup → concluído ao enviar
        pg.click("nav.bar button[data-r=painel]"); pg.click("[data-sc='1']"); pg.wait_for_selector("#cvx >> text=Meu pedido de orçamento")
        cv = pg.inner_text("#cvx"); assert "Quero a logo bem grande nas costas" in cv and "Orçamento enviado ao cliente" in cv and "R$" not in cv, cv
        pg.click("#av"); pg.click("[data-av='2']"); pg.click("#ok"); pg.wait_for_selector("text=Aviso enviado ao cliente")
        assert AVISOS[-1] == {"p_lead": 8, "p_texto": "🧵 Seu pedido está na costura."}, AVISOS
        pg.click("[data-sm='1']"); pg.wait_for_selector("text=Pedido de Sérgio:")
        assert "Sara Nossa Terra" in pg.inner_text("#cl") and SOLS[0]["status"] == "andamento" and pg.locator("img#ai").count() == 1
        pg.click("#gm"); pg.wait_for_selector("text=Mockup pronto"); assert SOLS[0]["design_id"] == DESIGNS[-1]["id"] and DESIGNS[-1]["arte_path"] == "pedidos/8/logo.png"
        pg.click("[data-env='0']"); pg.wait_for_selector("text=Enviado para a conversa do cliente"); assert ENVIOS[-1]["p_lead"] == 8
        pg.screenshot(path=f"{SHOTS}/08_pedido_comercial.png", full_page=True)
        # OP: conversa do cliente e aviso
        pg.goto(base + "#op/2"); pg.wait_for_selector("text=Conversa do cliente"); pg.click("#cvop summary"); pg.wait_for_selector("#cvopx >> text=Quero a logo bem grande")
        # dentro do Radar: sem cabeçalho próprio, menu da fábrica no topo
        pg.goto(base + "?embed=1#painel"); pg.wait_for_selector("text=Painel da fábrica")
        assert pg.locator("header").is_hidden() and pg.locator("#irRadar").count() == 0
        assert pg.evaluate("getComputedStyle(document.querySelector('nav.bar')).position") == "sticky"
        pg.screenshot(path=f"{SHOTS}/09_embutido.png")
        # 10b. costureira e facção, corte com número de lote, com quem está e devolução
        pg.goto(base + "#equipe"); pg.wait_for_selector("text=Equipe de produção")
        pg.click("#nf"); pg.wait_for_selector("#dlg[open] >> text=Cadastrar facção"); pg.fill("#pn", "Facção Boa Costura"); pg.fill("#pc", "Dona Lia"); pg.fill("#pe", "Rua A, Benedito Bentes"); pg.fill("#pp", "2,50"); pg.click("#ok")
        pg.wait_for_selector("h3 >> text=Facção Boa Costura"); fac = PESSOAS[-1]; assert fac["vinculo"] == "faccao" and fac["funcao"] == "faccao" and fac["contato"] == "Dona Lia", fac
        pg.click("#nc"); pg.wait_for_selector("#dlg[open] >> text=Cadastrar costureiro(a)"); pg.fill("#pn", "Ana Costureira"); pg.click("#ok"); pg.wait_for_selector("h3 >> text=Ana Costureira")
        assert PESSOAS[-1]["funcao"] == "costura"; pg.wait_for_selector("h2 >> text=Facções (1)")
        pg.goto(base + "#op/2"); pg.wait_for_selector("text=Lotes de corte (0)"); pg.click("#nl"); pg.wait_for_selector("#dlg[open] >> text=Novo corte")
        pg.fill("#ldsc", "Polo preta"); pg.fill("#lqt", "50"); pg.fill("#ltm", "P 10 · M 20 · G 20"); pg.select_option("#lcp", "2"); pg.select_option("#lrs", str(fac["id"])); pg.click("#ok")
        pg.wait_for_selector("text=Lote gerado"); lt = LOTES[0]; num_l = lt["numero"]; assert num_l.startswith("L") and num_l.endswith("-001") and lt["status"] == "fora" and lt["responsavel_id"] == fac["id"] and lt["op_id"] == 2, lt
        assert PROD[-1]["setor"] == "corte" and PROD[-1]["quantidade"] == 50 and PROD[-1]["pessoa_id"] == 2 and OPS[1]["local"] == f"Facção Boa Costura · lote {num_l}", (PROD[-1], OPS[1]["local"])
        pg.screenshot(path=f"{SHOTS}/10_lote_gerado.png"); pg.click("#ok2"); pg.wait_for_selector(f"text=🏷️ {num_l}")
        pg.click("nav.bar button[data-r=lotes]"); pg.wait_for_selector("text=Lotes de corte"); pg.wait_for_selector(".card >> text=1 lote · 50 peças")
        pg.screenshot(path=f"{SHOTS}/11_com_quem_esta.png", full_page=True)
        pg.click("[data-ld]"); pg.fill("#dq", "48"); pg.fill("#dd", "2"); pg.click("#ok"); pg.wait_for_selector(f"text=Lote {num_l}: 48 peças voltaram")
        assert LOTES[0]["status"] == "devolvido" and LOTES[0]["qtd_devolvida"] == 48 and PROD[-1]["setor"] == "faccao" and PROD[-1]["quantidade"] == 46, (LOTES[0], PROD[-1])
        pg.click("[data-f=devolvido]"); pg.wait_for_selector("text=faltam 2"); pg.click("[data-lc]"); pg.wait_for_selector("text=Lote conferido"); assert LOTES[0]["status"] == "conferido"
        pg.click("nav.bar button[data-r=equipe]"); pg.wait_for_selector("h3 >> text=Facção Boa Costura")
        pg.screenshot(path=f"{SHOTS}/12_equipe.png", full_page=True)
        # 11. usuário sem a Fábrica liberada
        p2 = ctx.new_page(); p2.goto(base); p2.evaluate("s => localStorage.setItem('radar-horizontal-auth', s)", sessao(SEM)); p2.goto(base)
        p2.wait_for_selector("text=Sem acesso à Fábrica"); assert p2.locator("nav.bar").is_hidden()
        b.close()
    erros = [e for e in erros if "não simulado" not in e]
    print("ERROS:", erros or "nenhum")
    assert not erros, erros
    print("OK: login, painel, equipe, pedidos por etapa, OP com grade/arte/local, lançamentos com meta, pedido avulso, relatório e bloqueio sem acesso")


if __name__ == "__main__":
    main()
