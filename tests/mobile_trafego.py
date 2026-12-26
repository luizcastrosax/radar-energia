"""Gestor de Tráfego no celular (Supabase simulado). PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers python3 tests/mobile_trafego.py <pasta das imagens> <foto1> <foto2>"""
import json, re, sys, threading, functools, http.server, pathlib
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
FOTOS = sys.argv[2:4]
R = pathlib.Path(__file__).resolve().parent.parent; OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/trafego'); OUT.mkdir(exist_ok=True)
N = lambda i, nome, mod, cid='Brasil': dict(id=i, nome=nome, modelo=mod, oferta='Análise gratuita da conta de luz' if mod == 'energia' else 'Encontro em 10 de janeiro', cidade=cid, raio=None, whatsapp='5582999990000', destino='https://exemplo.com/?c=x', ticket=None, margem=None, fechamento=None, custo_alvo=None, ordem=i)
CM = lambda i, n, r, nome: dict(id=i, negocio_id=n, rede=r, nome=nome, status='ativa', verba_dia=6, inicio='2026-12-25', externo_id=str(i))
T = {'gt_negocios': [N(1, 'iGreen Energia', 'energia'), N(2, 'iGreen Summit', 'evento', 'Maceió')], 'gt_campanhas': [CM(1, 1, 'google', 'Energia · Pesquisa Brasil'), CM(2, 1, 'meta', 'Energia · WhatsApp Brasil'), CM(3, 2, 'google', 'Summit · Pesquisa Maceió')],
 'gt_metricas': [dict(campanha_id=1, dia='2026-12-25', gasto=6.75, impressoes=113, cliques=9, contatos=2), dict(campanha_id=2, dia='2026-12-25', gasto=7.6, impressoes=272, cliques=3, contatos=1)], 'gt_planos': [], 'gt_criativos': [],
 'gt_contatos': [dict(id=1, captacao_id=1, negocio_id=1, campanha_id=1, rede='google', canal='formulario', nome='CLIENTE <b>TESTE</b>', whatsapp='5511999990000', email=None, cidade='Ribeirão Preto', uf='SP', detalhes={'tipo': 'PF', 'valor_fatura': 83400, 'enviou_fatura': False}, notas=None, etapa='novo', valor_venda=None, chegou_em='2026-12-25T18:30:00Z')],
 'gt_config': [dict(id=1, dolar=5.66, atualizado_em='2026-12-26T06:20:00Z', redes={})], 'profiles': [{'papel': 'admin'}]}
H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
ARQ = {}
def multi(q):
    b = q.post_data_buffer; lim = b[:b.index(b'\r\n')]; return max((p.split(b'\r\n\r\n', 1)[1].rsplit(b'\r\n', 1)[0] for p in b.split(lim) if b'\r\n\r\n' in p), key=len)
def rota(route):
    q = route.request; u = urlparse(q.url); tab = u.path.split('/')[-1]; obj = 'vnd.pgrst.object' in (q.headers.get('accept') or '')
    def ok(d, s=200): route.fulfill(status=s, headers={**H, 'content-type': 'application/json'}, body=json.dumps(d))
    if q.method == 'OPTIONS': return ok({})
    if tab == 'gt_absorver': return ok(0)
    if '/storage/v1/object/public/' in u.path:
        k = u.path.split('/criativos/')[1]; return route.fulfill(status=200, headers={**H, 'content-type': 'video/mp4' if k.endswith('mp4') else 'image/jpeg'}, body=ARQ[k])
    if '/storage/v1/object/criativos/' in u.path:
        ARQ[u.path.split('/criativos/')[1]] = multi(q); return ok({'Key': 'x'})
    if tab not in T: return ok({}, 200)
    ident = parse_qs(u.query).get('id', [''])[0].replace('eq.', '')
    if q.method == 'PATCH':
        for x in T[tab]:
            if str(x['id']) == ident: x.update(json.loads(q.post_data))
        return ok([])
    if q.method == 'POST':
        d = {'id': len(T[tab]) + 1, 'status': 'rascunho', 'detalhes': {}, 'chegou_em': '2026-12-26T06:00:00Z', **json.loads(q.post_data)}; T[tab].append(d); return ok(d if obj else [d], 201)
    ok(T[tab][0] if obj else T[tab])
S = http.server.ThreadingHTTPServer(('127.0.0.1', 0), type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None, '__init__': lambda s, *a, **k: http.server.SimpleHTTPRequestHandler.__init__(s, *a, directory=str(R), **k)})); threading.Thread(target=S.serve_forever, daemon=True).start()
sess = json.dumps({'access_token': 'x.eyJleHAiOjk5OTk5OTk5OTl9.y', 'refresh_token': 'r', 'expires_at': 9999999999, 'expires_in': 3600, 'token_type': 'bearer', 'user': {'id': 'u1'}})
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, service_workers='block'); pg = c.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e))); c.route('**/*.supabase.co/**', rota); c.route('**/fonts.g*/**', lambda r: r.abort())
    base = f'http://127.0.0.1:{S.server_port}/trafego/'
    pg.goto(base); pg.wait_for_selector('text=Entrar'); pg.screenshot(path=OUT / 'entrar.png')
    c.add_init_script("globalThis.GT_CODEC='vp9'")  # o Chromium de teste não tem H.264
    c.add_init_script(f"localStorage.setItem('sb-ekhfnkwmphktbjqxlfub-auth-token', {json.dumps(sess)})")
    def tela(n):
        larg = pg.evaluate('document.documentElement.scrollWidth'); assert larg <= 390, (n, larg); pg.screenshot(path=OUT / f'{n}.png', full_page=True)
    pg.goto('about:blank'); pg.goto(base + '#painel'); pg.wait_for_selector('text=Campanha por campanha'); assert 'R$ 14,35' in pg.inner_text('#app').replace('\xa0', ' '); tela('painel')
    pg.click('nav a[href="#contatos"]'); pg.wait_for_selector('text=CLIENTE <b>TESTE</b>'); assert 'confirme o valor' in pg.inner_text('#app'); tela('contatos')
    assert 'wa.me/5511999990000' in pg.get_attribute('[data-zap]', 'href')
    pg.click('#fc [data-k="2"]'); assert 'A rede contou' in pg.inner_text('#app')
    pg.click('#add'); pg.fill('[name=nome]', 'Maria do Zap'); pg.fill('[name=whatsapp]', '82 98888-7777'); pg.screenshot(path=OUT / 'add.png'); pg.click('dialog [type=submit]'); pg.wait_for_selector('article >> text=Maria do Zap'); assert T['gt_contatos'][-1]['campanha_id'] == 2 and T['gt_contatos'][-1]['whatsapp'] == '5582988887777'
    pg.select_option('[data-et]', 'fechado'); pg.wait_for_selector('dialog[open]'); pg.fill('[name=valor_venda]', '1.250,50'); pg.click('dialog [type=submit]'); pg.wait_for_timeout(300); assert T['gt_contatos'][-1]['valor_venda'] == 1250.5
    pg.click('nav a[href="#negocios"]'); pg.click('[data-ed="1"]'); pg.fill('[name=ticket]', '200'); pg.fill('[name=margem]', '50'); pg.fill('[name=fechamento]', '10'); assert '5,00' in pg.inner_text('#conta'); pg.screenshot(path=OUT / 'negocio.png'); pg.click('dialog [type=submit]'); pg.wait_for_selector('text=Limite'); tela('negocios')
    pg.click('nav a[href="#planos"]'); pg.click('a[href="#novo"]'); pg.fill('[name=verba]', '30'); tela('novo'); pg.click('#f [type=submit]'); pg.wait_for_selector('text=Plano por rede'); assert 'pelo menos R$ 115' in pg.inner_text('#app'), pg.inner_text('#app'); tela('plano')
    pg.click('#sv'); pg.click('#ap'); pg.wait_for_selector('text=publica o plano 1'); pg.click('nav a[href="#planos"]'); pg.wait_for_selector('text=Aprovado'); tela('planos')
    pg.click('text=Abrir'); pg.wait_for_selector('text=Criar os criativos'); pg.click('text=Criar os criativos'); pg.wait_for_selector('#tela')
    pg.set_input_files('#fotos', FOTOS); pg.wait_for_selector('#mini img'); pg.wait_for_timeout(300); tela('criar')
    for e in ('foto', 'bloco', 'cartaz'):
        pg.click(f'#est [data-k={e}]')
        for v in ('meta-feed', 'meta-tela', 'google-horizontal', 'google-quadrado'):
            pg.click(f'#ver [data-k={v}]'); pg.wait_for_timeout(60); pg.locator('#tela').screenshot(path=OUT / f'arte-{e}-{v}.png')
    pg.click('#est [data-k=foto]'); pg.click('#f [type=submit]'); pg.wait_for_selector('text=usa o criativo 1', timeout=400000); tela('criativo')
    for k, v in ARQ.items(): (OUT / k.split('/')[-1]).write_bytes(v)
    assert len(T['gt_criativos'][0]['arquivos']) == 10, T['gt_criativos'][0]['arquivos']
    pg.fill('[name=u]', 'https://youtube.com/shorts/abcdefghijk?x=1'); pg.click('#yt button'); pg.wait_for_timeout(300); assert T['gt_criativos'][0]['youtube'] == 'https://youtu.be/abcdefghijk'
    pg.click('nav a[href="#criativos"]'); pg.wait_for_selector('.criativo'); tela('criativos'); pg.goto(base + '#redes'); pg.wait_for_selector('text=Como publicar em cada rede'); tela('redes')
    erros = [e for e in erros if 'localStorage' not in e]; assert not erros, erros; b.close(); print('PASS mobile')
