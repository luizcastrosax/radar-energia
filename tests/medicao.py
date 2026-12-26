"""Medição da página de captura: nada carrega antes do aceite. python3 tests/medicao.py"""
import json, sys, os, threading, http.server, pathlib
from playwright.sync_api import sync_playwright
R = str(pathlib.Path(__file__).resolve().parent.parent); H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None, '__init__': lambda s, *a, **k: http.server.SimpleHTTPRequestHandler.__init__(s, *a, directory=R, **k)})); threading.Thread(target=S.serve_forever, daemon=True).start()
CAMP = dict(id='telecom', nome='Telecom', produto='telecom', ativa=True, titulo='T', subtitulo='S', cta='Enviar', criativo_url='divulgacao/criativos/telecom.jpg', criativo_ref='base', whatsapp='5582999990000', mensagem_whatsapp='Olá!')
def caso(p, pixel, acao):
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}); pg = c.new_page(); fb = []; erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
    def sb(r):
        t = r.request.url.split('?')[0].split('/')[-1]; r.fulfill(status=201 if r.request.method == 'POST' else 200, headers={**H, 'content-type': 'application/json'}, body=json.dumps(CAMP if t == 'campanhas' else dict(id=1, meta_pixel_id=pixel, google_tag_id=None) if t == 'marketing_config' else []))
    c.route('**/*.supabase.co/**', sb); c.route('**/connect.facebook.net/**', lambda r: (fb.append(1), r.fulfill(body='', content_type='text/javascript'))); c.route('**/fonts.g*/**', lambda r: r.abort())
    pg.goto(f'http://127.0.0.1:{S.server_port}/divulgacao/?c=telecom&utm_source=teste'); pg.wait_for_selector('#f'); assert not fb, 'carregou antes do aceite'
    assert pg.locator('#medicao').count() == (1 if pixel else 0)
    if acao: pg.screenshot(path='/tmp/medicao.png'); pg.click(f'#medicao [data-v={acao}]'); pg.wait_for_timeout(300)
    assert len(fb) == (1 if acao == 'sim' else 0)
    pg.fill('#nm', 'Teste'); pg.fill('#zp', '82999990000'); pg.fill('#cd', 'Maceió'); pg.check('#ok'); pg.click('#f .cta'); pg.wait_for_selector('text=Recebido')
    if acao == 'sim': q = pg.evaluate("fbq.queue.map(a=>Array.from(a))"); assert ['track', 'PageView'] in q and any(x[:2] == ['track', 'Lead'] for x in q), q
    if acao: pg.reload(); pg.wait_for_selector('#f'); pg.wait_for_timeout(300); assert pg.locator('#medicao').count() == 0 and len(fb) == (2 if acao == 'sim' else 0)
    assert not erros, erros; b.close()
with sync_playwright() as p:
    caso(p, None, None); caso(p, '123456789012345', 'nao'); caso(p, '123456789012345', 'sim'); print('PASS medição')
