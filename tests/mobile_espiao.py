"""Radar Horizontal · teste do Espião no celular (Playwright, Supabase simulado).
Uso: python tests/mobile_espiao.py  (reaproveita o simulador de tests/mobile_hz.py)"""
import json, os, re, sys
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mobile_hz as M

SHOTS = os.path.join(M.RAIZ, "out", "shots_espiao"); os.makedirs(SHOTS, exist_ok=True)
CFG_H = {"marca": "T-Shirt Horizontal", "objetivo": "Vender", "publico": "AL e PE", "tom": "Praiano",
         "subnichos": [{"nome": "Moda praia", "tipo": "B2C", "foco": "biquíni", "angulo": "corpo real"}, {"nome": "Corridas", "tipo": "B2B", "foco": "kit atleta", "angulo": "lembrança"}],
         "palavras_chave": ["moda praia"], "concorrentes": [], "referencias": [], "restricoes": ["Não copiar arte"], "metricas": ["Vendas"]}
PERFIS = [{"id": "evolucao", "nome": "Equipe Evolução", "emoji": "✝️", "descricao": "", "config": {**CFG_H, "subnichos": [{"nome": "Evangelismo"}]}, "ativo": False, "ativo_ate": None, "foco": []},
          {"id": "horizontal", "nome": "T-Shirt Horizontal", "emoji": "👕", "descricao": "", "config": CFG_H, "ativo": True, "ativo_ate": "2026-12-17", "foco": []},
          {"id": "igreen", "nome": "iGreen Energy", "emoji": "⚡", "descricao": "", "config": {**CFG_H, "subnichos": [{"nome": "Residencial"}]}, "ativo": False, "ativo_ate": None, "foco": []}]
MOLDES = [{"id": 1, "perfil": "horizontal", "subnicho": "Moda praia", "fonte": "biblioteca_anuncios", "url": "https://x/1", "marca": "Marca X", "titulo": "Provador em 3 cortes",
           "resumo": "Modelo troca 3 biquínis", "gancho": "Mão puxa a cortina do provador", "ritmo": "12s, corte a cada 1,5s", "cores": "quente", "cortes": "jump cut na batida",
           "estrutura": [{"tempo": "0-3s", "bloco": "Gancho", "o_que_acontece": "cortina abre"}], "por_que_funciona": "curiosidade", "sinais": "ativo há 60 dias", "nota": 8, "status": "novo", "criado_por": "madrugada", "created_at": "2026-12-10T06:00:00Z"}]
ROTEIROS, IA, RPC, UPD = [], [], [], []
ROT_IA = {"titulo": "Provador Horizontal", "subnicho": "Moda praia", "gancho": "Cortina abre", "cenas": [{"tempo": "0-3s", "fala": "Qual você leva?", "tela": "QUAL VOCÊ LEVA?", "corte": "seco"}],
          "legenda": "Verão chegou #modapraia", "cta": "Chama no WhatsApp", "o_que_filmar": "3 looks no provador", "edicao": "cortes na batida"}
MOLDE_IA = {"titulo": "Antes e depois", "subnicho": "Moda praia", "marca": "Y", "resumo": "r", "gancho": "g", "ritmo": "r", "cores": "c", "cortes": "c", "estrutura": [], "por_que_funciona": "p", "sinais": "s", "nota": 7}

base_sb = M.supabase
def sb(route, req):
    u = urlparse(req.url); q = parse_qs(u.query); p = u.path; m = req.method; tab = p.split("/")[-1]
    if m == "OPTIONS": return base_sb(route, req)
    if p.endswith("/rpc/hz_espiao_ativar"):
        a = json.loads(req.post_data); RPC.append(a)
        for x in PERFIS: x["ativo"] = x["id"] == a["p_perfil"]; x["foco"] = a["p_foco"] if x["ativo"] else []
        return M.resp(route, None, 204)
    if tab == "hz_espiao_perfis":
        if m == "PATCH": UPD.append(json.loads(req.post_data)); return M.resp(route, None, 204)
        return M.resp(route, PERFIS)
    if tab == "hz_espiao_rodadas": return M.resp(route, [{"perfil": "horizontal", "resumo": "Biblioteca de Anúncios: 14 anúncios", "moldes": 1, "roteiros": 0, "created_at": "2026-12-10T06:10:00Z"}])
    if tab == "hz_espiao_moldes":
        if m == "PATCH": [x.update(json.loads(req.post_data)) for x in MOLDES]; return M.resp(route, None, 204)
        if m == "POST": MOLDES.insert(0, {**json.loads(req.post_data), "id": len(MOLDES) + 1, "status": "novo", "criado_por": "app", "created_at": "2026-12-10T19:00:00Z"}); return M.resp(route, None, 201)
        per = q.get("perfil", ["eq.horizontal"])[0][3:]
        return M.resp(route, [x for x in MOLDES if x["perfil"] == per and x["status"] != "descartado"])
    if tab == "hz_espiao_roteiros":
        if m == "POST": ROTEIROS.insert(0, {**json.loads(req.post_data), "id": len(ROTEIROS) + 1, "status": "rascunho", "criado_por": "app", "created_at": "2026-12-10T19:00:00Z"}); return M.resp(route, None, 201)
        if m == "PATCH": [x.update(json.loads(req.post_data)) for x in ROTEIROS]; return M.resp(route, None, 204)
        return M.resp(route, ROTEIROS)
    if p.startswith("/functions/v1/espiao-hz"):
        c = json.loads(req.post_data); IA.append(c)
        return M.resp(route, {"ok": True, "dados": ROT_IA if c["modo"] == "roteiro" else MOLDE_IA})
    return base_sb(route, req)

def main():
    M.servir(); erros = []
    base = "http://127.0.0.1:8766/horizontal/index.html"
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), sb)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and erros.append(m.text))
        pg.goto(base); pg.evaluate("s => localStorage.setItem('radar-horizontal-auth', s)", M.sessao())
        pg.goto(base + "?x=1#buscar"); pg.wait_for_selector("text=Quem compra camisa?")
        # Espião NÃO aparece na barra: fica dentro do Mais
        assert not pg.locator("nav.bar button[data-r=espiao]").is_visible(), "Espião apareceu na barra"
        pg.click("nav.bar button[data-r=mais]"); pg.wait_for_selector("#dlg [data-m=espiao]")
        pg.screenshot(path=f"{SHOTS}/01_mais.png")
        pg.click("#dlg [data-m=espiao]"); pg.wait_for_selector("text=Provador em 3 cortes")
        assert "ativo" in pg.inner_text("#eperf .chip.on"), "perfil ativo não destacado"
        pg.screenshot(path=f"{SHOTS}/02_moldes.png", full_page=True)
        pg.click("text=Ver o molde completo"); pg.wait_for_selector("text=ativo há 60 dias")
        # gerar roteiro a partir do molde
        pg.click("[data-act=rot]"); pg.fill("#rped", "coleção verão"); pg.click("#rok"); pg.wait_for_selector("text=Provador Horizontal")
        assert IA[-1]["modo"] == "roteiro" and IA[-1]["molde"]["gancho"] == "Mão puxa a cortina do provador"
        pg.click("text=Ver roteiro completo"); pg.wait_for_selector("text=3 looks no provador")
        pg.screenshot(path=f"{SHOTS}/03_roteiro.png", full_page=True)
        # analisar referência
        pg.click("[data-a=analisar]"); pg.fill("#nurl", "https://www.instagram.com/reel/abc"); pg.fill("#ntxt", "Modelo abre a cortina, 3 biquínis, 40 mil likes")
        pg.screenshot(path=f"{SHOTS}/04_analisar.png", full_page=True)
        pg.click("#nok"); pg.wait_for_selector("text=Antes e depois")
        assert IA[-1]["modo"] == "decompor" and MOLDES[0]["url"] == "https://www.instagram.com/reel/abc"
        # configuração e troca de perfil
        pg.click("[data-a=config]"); pg.wait_for_selector("#csubs")
        pg.fill("#ccon", "@concorrente1\n@concorrente2"); pg.click("#csalvar"); pg.wait_for_timeout(400)
        assert UPD and UPD[-1]["config"]["concorrentes"] == ["@concorrente1", "@concorrente2"] and UPD[-1]["config"]["subnichos"][0]["nome"] == "Moda praia"
        pg.click("#eperf .chip[data-p=igreen]"); pg.wait_for_selector("text=Este perfil está parado")
        pg.click("#eativar"); pg.select_option("#adias", "14"); pg.click("#afoco .chip"); pg.click("#aok")
        pg.wait_for_selector("text=O turno da madrugada está trabalhando em")
        assert RPC[-1] == {"p_perfil": "igreen", "p_dias": 14, "p_foco": ["Residencial"]}
        pg.screenshot(path=f"{SHOTS}/05_igreen_ativo.png", full_page=True)
        b.close()
    erros = [e for e in erros if "nao simulado" not in e and "404" not in e]
    if erros: print("ERROS:", *erros, sep="\n"); sys.exit(1)
    print("ESPIÃO OK")

if __name__ == "__main__":
    main()
