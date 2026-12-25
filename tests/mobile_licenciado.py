"""Teste da página de apresentação da licença e do Captar (Supabase simulado)."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
import mobile as M
from playwright.sync_api import sync_playwright
CFG = {"id": 1, "link_igreen_fatura": "https://green.igreenenergy.com.br/autoconexao/?id=95334&desc=min", "link_igreen_licenciado": "https://expansao.igreenenergy.com.br/?id=95334&checkout=true&tipolicenca=CONNECT", "videos_licenciado": {"principal": "https://youtu.be/AAAAAAAAAAA", "depoimentos": [{"url": "https://www.youtube.com/watch?v=BBBBBBBBBBB"}, {"url": "https://youtube.com/shorts/CCCCCCCCCCC"}]}}
def rota(route, req):
    u = req.url
    if "/rest/v1/marketing_config" in u: return M.resp(route, CFG if "vnd.pgrst.object" in (req.headers.get("accept") or "") else [CFG])
    if "/rest/v1/campanhas" in u: return M.resp(route, {"whatsapp": "5582996212238"} if "vnd.pgrst.object" in (req.headers.get("accept") or "") else [])
    return M.supabase(route, req)
def main():
    M.servir(); erros = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(); ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), rota)
        p = ctx.new_page(); p.on("pageerror", lambda e: erros.append(str(e)))
        p.goto("http://127.0.0.1:8765/licenciado/?utm_source=meta"); p.wait_for_timeout(800)
        assert p.get_attribute("#ativar2", "href") == CFG["link_igreen_licenciado"], p.get_attribute("#ativar2", "href")
        assert p.evaluate("[...document.querySelectorAll('main > section')].pop().id") == "licenca"
        assert p.locator("#deps .video").count() == 2 and "AAAAAAAAAAA" in (p.get_attribute("#vprin", "style") or "")
        p.click("#vprin"); p.wait_for_timeout(200); assert "embed/AAAAAAAAAAA" in p.inner_html("#vprin")
        p.screenshot(path=f"{M.SHOTS}/l1_topo.png"); p.screenshot(path=f"{M.SHOTS}/l2_full.png", full_page=True)
        p.fill("#nm", "Carlos Lima"); p.fill("#zp", "82988887777"); p.check("#ok"); p.click("#f button"); p.wait_for_selector("text=Recebido")
        c = M.CAPS[-1]; assert c["produto"] == "licenciado" and c["campanha"] == "licenciado" and c["utm_source"] == "meta", c
        a = ctx.new_page(); a.on("pageerror", lambda e: erros.append("app: " + str(e)))
        a.goto("http://127.0.0.1:8765/index.html"); a.wait_for_selector("#f")
        a.evaluate("s => localStorage.setItem('sb-ekhfnkwmphktbjqxlfub-auth-token', s)", M.sessao())
        a.goto("http://127.0.0.1:8765/index.html?x=1#captar"); a.wait_for_selector("#cpa")
        t = a.inner_text("body"); assert "licenciado/?ref=" in t and "tipolicenca=CONNECT" in t and "licença connect" in t.lower() and "Carlos" in t, t[:600]
        a.click("text=Vídeos da apresentação"); a.wait_for_timeout(300); assert a.input_value("#vd2") == "https://youtube.com/shorts/CCCCCCCCCCC"
        a.screenshot(path=f"{M.SHOTS}/l3_captar.png", full_page=True)
        b.close()
    print("ERROS:", erros or "nenhum"); assert not erros
    print("OK: apresentação da licença, captação e Captar")
main()
