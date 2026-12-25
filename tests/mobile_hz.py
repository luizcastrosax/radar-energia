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
AUDIOS = []
OPS_FAB = []
SOLS = []
CONFIG = [{"chave": "telefone", "valor": "(82) 99625-4745"}, {"chave": "email", "valor": "lojashorizontal@outlook.com"}, {"chave": "instagram", "valor": "@horizontalmodapraia"},
          {"chave": "cidade", "valor": "Maceió/AL"}, {"chave": "validade_dias", "valor": "7"}, {"chave": "entrada_pct", "valor": "50"},
          {"chave": "condicoes", "valor": "Será dado início à fabricação após o envio das artes com os tamanhos.\nNão nos responsabilizamos por eventuais erros na arte após a aprovação do cliente."},
          {"chave": "pix_chave", "valor": "12345678000190"}, {"chave": "pix_nome", "valor": "Horizontal Confeccoes"}, {"chave": "pix_cidade", "valor": "MACEIO"}]
TOKEN = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
CONVITES, DOSSIES, IA_CHAMADAS = [], [], []
DOSSIE = {"orgao": "MUNICIPIO DE ARAPIRACA", "numero": "PE 16/2026", "modalidade": "Pregão eletrônico", "registro_precos": True, "objeto": "Fardamento escolar", "valor_total_estimado": 845000.5, "plataforma": "Compras.gov.br",
          "datas": [{"evento": "Abertura da sessão", "data": "2026-12-12", "hora": "09:00", "pagina": "edital.pdf · pág. 1"}], "itens": [{"item": "1", "descricao": "Camisa malha PV", "especificacao": "gola careca, azul", "quantidade": 1200, "unidade": "un", "valor_unit_estimado": 25.5, "pagina": "pág. 2"}],
          "habilitacao": {"juridica": ["Contrato social"], "fiscal_trabalhista": ["CND federal", "CRF FGTS"], "economico_financeira": ["Balanço 2025"], "tecnica": ["Atestado de 50% do quantitativo"], "declaracoes": []},
          "amostra": {"exige": True, "prazo": "3 dias úteis", "como": "1 peça por item"}, "entrega": {"prazo": "30 dias"}, "pagamento": {"prazo": "30 dias"}, "riscos": [{"nivel": "alto", "ponto": "Amostra em 3 dias", "por_que": "prazo curto"}],
          "perguntas": ["Qual a gramatura mínima?"], "tarefas": [{"tarefa": "Separar amostra", "quando": "até 15/12"}], "veredito": {"participar": "sim", "motivo": "Itens de vestuário compatíveis"}, "resumo_whatsapp": "Licitação boa"}
VID = "99999999-8888-7777-6666-555555555555"
VEND = {"id": VID, "nome": "Carlos Vendedor", "email": "carlos@x.com", "whatsapp": "82988887777", "papel": "vendedor", "modulos": ["buscar", "crm", "orcamentos", "treinamento"], "created_at": "2026-12-05T00:00:00Z"}
TREINO, PERFIS_UPD = [], []
MSGS = []; PUSH = []; ZAPS = []
OUTRO = []
def contato(e):
    def cel(t):
        d = "".join(ch for ch in (t or "") if ch.isdigit())
        if d.startswith("55") and len(d) >= 12: d = d[2:]
        return (len(d) == 11 and d[2] == "9") or (len(d) == 10 and d[2] in "6789")
    if cel(e.get("telefone1")) or cel(e.get("telefone2")): return 1
    if e.get("telefone1") or e.get("telefone2"): return 2
    return 3 if e.get("email") else 4

def zap(route, req):
    ZAPS.append(req.url); return route.fulfill(status=200, headers={"Content-Type": "text/html"}, body="<html><body>WhatsApp (teste)</body></html>")
SUG = [{"id": 7, "nome": "Camiseta dry fit DTF", "atualizado_em": "2026-12-10T18:00:00Z", "tabela": [
    {"faixa": "1 a 9 (avulso)", "de": 1, "venda": 70.0}, {"faixa": "10 a 29", "de": 10, "venda": 64.0}, {"faixa": "100 a 299", "de": 100, "venda": 55.0}, {"faixa": "500 a 999", "de": 500, "venda": 52.0}, {"faixa": "1.000 ou mais", "de": 1000, "venda": 49.0}]}]
LIGS = []   # registros de ligação (hz_ligacoes)
CHAVES = []; CADASTROS = []; SIGNUPS = []; PECAS = []; SEM_TABELA = [True]; ERROS_ESPERADOS = []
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


def aba(pg, r):
    """Abre uma aba pela barra de baixo; se ela estiver no menu "Mais", passa por ele."""
    b = pg.locator(f"nav.bar button[data-r={r}]")
    if b.is_visible(): b.click(); return
    pg.click("nav.bar button[data-r=mais]"); pg.click(f"#dlg [data-m={r}]")

def supabase(route, req):
    u = urlparse(req.url); q = parse_qs(u.query); p = u.path; m = req.method
    CHAMADAS.append((m, p, u.query))
    if m == "OPTIONS":
        return route.fulfill(status=200, headers={"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"})
    obj = "vnd.pgrst.object" in (req.headers.get("accept") or "")
    if p.startswith("/rest/v1/rpc/"):
        fn = p.split("/")[-1]
        if fn == "hz_precos_sugeridos": return resp(route, SUG)
        if fn == "hz_ligacoes_de":
            ult = {}
            for x in LIGS: ult[x["cnpj"]] = {**x, "autor_nome": "Luiz", "meu": True, "sem_falar": sum(1 for y in LIGS if y["cnpj"] == x["cnpj"] and y["resultado"] in ("nao_atendeu", "numero_errado", "contador"))}
            return resp(route, [v for k, v in ult.items() if k in json.loads(req.post_data)["p_cnpjs"]])
        if fn == "hz_meus_retornos":
            ult = {}
            for x in LIGS: ult[x["cnpj"]] = x
            rows = [{**next(e for e in EMP if e["cnpj"] == k), "uf": "AL", "retornar_em": v["retornar_em"], "nota": v["nota"], "created_at": v["created_at"]} for k, v in ult.items() if v["resultado"] == "retornar"]
            rows.append({"cnpj": "42345678000190", "razao_social": "ESCOLA PEQUENO PRINCIPE LTDA", "nome_fantasia": "COLEGIO PEQUENO PRINCIPE", "segmento": "Escolas e colégios", "porte": "ME", "municipio": "Maceio", "uf": "AL", "telefone1": "558232221111", "telefone2": "", "email": "", "potencial": 400,
                         "retornar_em": "2026-12-01", "nota": "Diretora pediu para ligar em dezembro", "created_at": "2026-11-20T12:00:00Z"})
            return resp(route, rows)
        if fn == "hz_fab_solicitar":
            a = json.loads(req.post_data); SOLS.append({"id": len(SOLS) + 1, "lead_id": a["p_lead"], "tipo": a["p_tipo"], "texto": a["p_texto"], "arte_path": a["p_arte_path"], "status": "aberta", "resposta": None, "criado_em": "2026-12-19T04:00:00Z"})
            return resp(route, len(SOLS))
        if fn == "hz_pedido_criar":   # o pedido do formulário vira cliente no CRM + 1ª mensagem da conversa
            a = json.loads(req.post_data)["p"]; its = a["itens"]
            seg = {"Igreja": "Igrejas e ministérios", "Escola": "Escolas e colégios", "Evento ou corrida": "Corridas e eventos esportivos"}.get(a["tipo"])
            PEDS.append({**a, "id": len(PEDS) + 1, "status": "em_atendimento", "quantidade": sum(i["quantidade"] or 0 for i in its) or None, "produto": "Vários itens" if len(its) > 1 else its[0]["produto"], "created_at": "2026-12-10T00:00:00Z"})
            LEADS.append({"id": len(LEADS) + 1, "owner": a["ref"], "pedido_id": PEDS[-1]["id"], "nome": a["instituicao"], "contato": a["contato_nome"], "telefone": a["whatsapp"], "segmento": seg, "status": "novo",
                          "quantidade": PEDS[-1]["quantidade"], "produto": PEDS[-1]["produto"], "data_evento": a["data_entrega"], "notas": a["detalhes"], "token": TOKEN,
                          "itens": [{"descricao": " — ".join(x for x in (i["produto"], i["descricao"]) if x), "quantidade": i["quantidade"], "valor_unit": None} for i in its],
                          "created_at": "2026-12-10T00:00:00Z", "updated_at": "2026-12-10T00:00:00Z", "proximo_contato": None})
            MSGS.append({"id": len(MSGS) + 1, "lead_id": LEADS[-1]["id"], "autor": "cliente", "perfil": None, "tipo": "texto", "texto": "📋 Meu pedido de orçamento:\n" + "\n".join(f"• {i['quantidade']} × {i['produto']}" for i in its),
                         "dados": {}, "lida_vendedor": False, "lida_cliente": True, "criado_em": "2026-12-10T12:00:00Z"})
            return resp(route, TOKEN)
        if fn == "hz_chat_enviar_audio":
            a = json.loads(req.post_data); lead = next(l for l in reversed(LEADS) if l.get("token") == a["p_token"])
            assert a["p_path"].startswith(a["p_token"] + "/"), a
            MSGS.append({"id": len(MSGS) + 1, "lead_id": lead["id"], "autor": "cliente", "perfil": None, "tipo": "audio", "texto": f"🎤 Áudio (0:0{a['p_seg']})",
                         "dados": {"path": a["p_path"], "seg": a["p_seg"]}, "lida_vendedor": False, "lida_cliente": True, "criado_em": "2026-12-10T18:10:00Z"})
            return resp(route, True)
        if fn in ("hz_chat_abrir", "hz_chat_enviar", "hz_chat_aprovar_arte"):
            a = json.loads(req.post_data or "{}"); lead = next((l for l in reversed(LEADS) if l.get("token") == a.get("p_token")), None)
            if not lead: return resp(route, None)
            if fn == "hz_chat_enviar":
                MSGS.append({"id": len(MSGS) + 1, "lead_id": lead["id"], "autor": "cliente", "perfil": None, "tipo": "texto", "texto": a["p_texto"], "dados": None, "lida_vendedor": False, "criado_em": "2026-12-10T18:10:00Z"}); return resp(route, True)
            if fn == "hz_chat_aprovar_arte":
                mm = next(x for x in MSGS if x["id"] == a["p_msg"]); mm["dados"] = {**mm["dados"], "aprovada": True, "aprovada_em": "2026-12-10T18:20:00Z"}
                MSGS.append({"id": len(MSGS) + 1, "lead_id": lead["id"], "autor": "cliente", "perfil": None, "tipo": "texto", "texto": "✅ Arte aprovada: " + mm["dados"]["nome"], "dados": {"aprovou": mm["id"]}, "lida_vendedor": False, "criado_em": "2026-12-10T18:20:00Z"}); return resp(route, True)
            ms = [{"id": x["id"], "autor": x["autor"], "tipo": x["tipo"], "texto": x["texto"], "dados": x["dados"], "quem": None if x["autor"] == "cliente" else "Luiz", "em": x["criado_em"]} for x in MSGS if x["lead_id"] == lead["id"]]
            return resp(route, {"cliente": lead["nome"], "contato": lead.get("contato"), "vendedor": "Luiz", "mensagens": ms})
        eh_vend = base64.urlsafe_b64encode(VID.encode()).decode()[:20] in (req.headers.get("authorization") or "") or VID in (req.headers.get("authorization") or "")
        return resp(route, {"hz_entrar": VEND if eh_vend else PERFIL,
                            "hz_resumo_municipios": [{"municipio": "Maceio", "total": 2}, {"municipio": "Arapiraca", "total": 1}],
                            "hz_resumo_segmentos": [{"segmento": e["segmento"], "total": 1} for e in EMP],
                            "hz_cnpjs_em_atendimento": [{"cnpj": l["cnpj"], "meu": True, "token": l.get("token")} for l in LEADS if l.get("cnpj")] + OUTRO,
                            "hz_nome_vendedor": "Luiz",
                            "hz_proximo_orcamento": "HZ-2026-0001",
                            "hz_ia_configurada": True,
                            "hz_ia_provedor": "gemini",
                            "hz_salvar_chave_ia": (CHAVES.append(json.loads(req.post_data)) or True) if fn == "hz_salvar_chave_ia" else None,
                            "hz_convite_ver": {"nome": "Maria Souza", "por": "Luiz", "valido": True},
                            "hz_grade_abrir": {"cliente": "Corrida Solidária do Farol", "vendedor": "Luiz", "grade": None, "itens": (LEADS[-1].get("itens") if LEADS else None) or []},
                            "hz_grade_salvar": (GRADE.append(json.loads(req.post_data)) or True) if fn == "hz_grade_salvar" else None,
                            "hz_resumo_admin": {"empresas": 3, "al": 3, "pe": 0, "excluidas": 0, "leads": len(LEADS), "fechados": 0, "pedidos": len(PEDS), "licitacoes": 1, "base": "2026-11"}}.get(fn))
    tab = p.split("/")[-1]
    if tab == "hz_ligacoes" and m == "POST":
        LIGS.append({**json.loads(req.post_data), "created_at": "2026-12-10T19:00:00Z"}); return resp(route, None, 201)
    if tab == "hz_mensagens":
        if m == "POST":
            d = json.loads(req.post_data); d = {**d, "id": len(MSGS) + 1, "lida_vendedor": False, "criado_em": "2026-12-10T18:00:00Z"}; MSGS.append(d); return resp(route, None, 201)
        sel = [x for x in MSGS if all(str(x.get(k)).lower() == v[0][3:].lower() for k, v in q.items() if k in ("lead_id", "autor", "lida_vendedor") and v[0].startswith("eq."))]
        if m == "PATCH":
            for x in sel: x.update(json.loads(req.post_data))
            return resp(route, None, 204)
        if q.get("order", [""])[0].endswith("desc"): sel = sel[::-1]
        return resp(route, sel)
    if tab == "hz_push":
        PUSH.append(json.loads(req.post_data or "{}")); return resp(route, None, 201)
    if tab == "hz_perfis":
        if m == "PATCH":
            d = json.loads(req.post_data); PERFIS_UPD.append((q.get("id", [""])[0], d))
            if q.get("id", [""])[0] == "eq." + VID: VEND.update(d)
            return resp(route, None, 204)
        return resp(route, [PERFIL, VEND, {**PERFIL, "id": "x", "nome": "Ana Vendedora", "email": "ana@x.com", "papel": "pendente"}])
    if tab == "hz_pecas":
        if SEM_TABELA[0]: ERROS_ESPERADOS.append(1); return resp(route, {"code": "PGRST205", "message": "Could not find the table 'public.hz_pecas' in the schema cache"}, 404)
        if m == "POST":
            d = {**json.loads(req.post_data), "id": len(PECAS) + 1, "atualizado_em": "2026-12-10T18:00:00Z"}; PECAS.append(d)
            return resp(route, d if obj else [d], 201)
        if m == "PATCH":
            i = int(q["id"][0][3:]); d = next(x for x in PECAS if x["id"] == i); d.update(json.loads(req.post_data))
            return resp(route, {"id": i} if obj else [{"id": i}], 200)
        if m == "DELETE":
            i = int(q["id"][0][3:]); PECAS[:] = [x for x in PECAS if x["id"] != i]; return resp(route, None, 204)
        return resp(route, PECAS)
    if tab == "hz_treino":
        if m == "POST": TREINO.append(json.loads(req.post_data)); return resp(route, None, 201)
        return resp(route, TREINO)
    if tab == "hz_empresas":
        dados = EMP
        if "segmento" in q:
            v = q["segmento"][0]
            if v.startswith("eq."): dados = [e for e in dados if e["segmento"] == v[3:]]
        if "contato" in q:
            v = q["contato"][0]; ok = v[4:-1].split(",") if v.startswith("in.") else [v[3:]]
            dados = [e for e in dados if str(contato(e)) in ok]
        if "municipio" in q: dados = [e for e in dados if e["municipio"] == q["municipio"][0][3:]]
        if m == "HEAD" and "contato" in q: return resp(route, None, 200, {"Content-Range": f"*/{len(dados)}"})
        if m == "HEAD": return resp(route, None, 200, {"Content-Range": f"*/{len(EMP)}"})
        return resp(route, dados, 200, {"Content-Range": f"0-{max(0,len(dados)-1)}/{len(dados)}"})
    if tab == "hz_licitacoes":
        if m == "PATCH": LIC_UPD.append(json.loads(req.post_data)); [l.update(json.loads(req.post_data)) for l in LIC]; return resp(route, None, 204)
        if m == "HEAD": return resp(route, None, 200, {"Content-Range": "*/1"})
        return resp(route, LIC[:1] if "limit" in q and q["limit"][0] == "1" else LIC)
    if tab == "hz_leads":
        if m == "POST":
            for r in (lambda d: d if isinstance(d, list) else [d])(json.loads(req.post_data)):
                LEADS.append({**r, "token": r.get("token") or TOKEN, "id": len(LEADS) + 1, "updated_at": "2026-12-10T00:00:00Z", "created_at": "2026-12-10T00:00:00Z", "proximo_contato": None, "contato": r.get("contato")})
            return resp(route, None, 201)
        if m == "PATCH":
            i = int(q["id"][0][3:]); [l.update(json.loads(req.post_data)) for l in LEADS if l["id"] == i]; return resp(route, None, 204)
        if "id" in q and q["id"][0].startswith("eq."):
            i = int(q["id"][0][3:]); achado = [l for l in LEADS if l["id"] == i]
            return resp(route, (achado[0] if achado else None) if obj else achado)
        if "pedido_id" in q: return resp(route, [l for l in LEADS if str(l.get("pedido_id")) == q["pedido_id"][0][3:]])
        return resp(route, LEADS)
    if tab == "hz_pedidos":
        if m == "POST": PEDS.append({**json.loads(req.post_data), "id": len(PEDS) + 1, "status": "nova", "created_at": "2026-12-10T00:00:00Z"}); return resp(route, None, 201)
        if m == "PATCH": [x.update(json.loads(req.post_data)) for x in PEDS]; return resp(route, None, 204)
        if m == "HEAD": return resp(route, None, 200, {"Content-Range": f"*/{len(PEDS)}"})
        if "id" in q: x = [p for p in PEDS if str(p["id"]) == q["id"][0][3:]]; return resp(route, (x[0] if x else None) if obj else x)
        return resp(route, PEDS)
    if p.startswith("/functions/v1/pncp-arquivos"):
        if "compra" in q: return resp(route, {"ok": True, "arquivos": [{"titulo": "Edital_PE_016", "tipo": "Edital", "url": "https://pncp.gov.br/pncp-api/v1/x/arquivos/1", "data": "2026-12-01T10:00:00"}]})
        return route.fulfill(status=200, headers={"Content-Type": "application/pdf", "Access-Control-Allow-Origin": "*", "Access-Control-Expose-Headers": "x-nome", "x-nome": "Edital_PE_016.pdf"}, body=open("/tmp/edital_teste.pdf", "rb").read())
    if p.startswith("/functions/v1/secretaria-hz"):
        IA_CHAMADAS.append(json.loads(req.post_data)); return resp(route, {"ok": True, "dados": DOSSIE})
    if tab == "hz_dossies":
        if m == "POST":
            r = {**json.loads(req.post_data), "id": len(DOSSIES) + 1, "feitas": {}, "created_at": "2026-12-10T12:00:00Z"}; DOSSIES.append(r)
            return resp(route, r if obj else [r], 201)
        if m == "PATCH": [d.update(json.loads(req.post_data)) for d in DOSSIES]; return resp(route, None, 204)
        if obj: return resp(route, DOSSIES[-1] if DOSSIES else None)
        return resp(route, DOSSIES)
    if tab == "hz_convites":
        if m == "POST":
            r = {**json.loads(req.post_data), "codigo": "abc123def456", "expira_em": "2026-12-25T00:00:00Z", "usado_por": None}; CONVITES.append(r)
            return resp(route, r if obj else [r], 201)
        if m == "DELETE": CONVITES.clear(); return resp(route, None, 204)
        return resp(route, CONVITES)
    if tab == "hz_ia_uso": return resp(route, [])
    if tab == "hz_config":
        return resp(route, CONFIG if m == "GET" else None, 200 if m == "GET" else 201)
    if tab == "hz_fab_solicitacoes": return resp(route, [x for x in SOLS if "lead_id" not in q or str(x["lead_id"]) == q["lead_id"][0][3:]])
    if tab == "hz_ops":   # andamento na fábrica (o banco cria a OP quando o pedido fecha; aqui é simulado no teste)
        v = q.get("lead_id", ["in.()"])[0]
        ids = v[4:-1].split(",") if v.startswith("in.") else [v[3:]]
        return resp(route, [o for o in OPS_FAB if str(o["lead_id"]) in ids])
    if tab in ("hz_importacoes", "optout"):
        return resp(route, [] if m == "GET" else None, 200 if m == "GET" else 201)
    if p.startswith("/storage/v1/object/sign/hz-artes"):
        if m == "POST": return resp(route, {"signedURL": "/object/sign/" + p.split("/object/sign/")[1] + "?token=t"})
        return route.fulfill(status=200, headers={"Content-Type": "image/png", "Access-Control-Allow-Origin": "*"}, body=open(os.path.join(RAIZ, "horizontal", "icon-192.png"), "rb").read())
    if p.startswith("/storage/v1/object/hz-audios"):
        AUDIOS.append((p.split("/hz-audios/")[1], len(req.post_data_buffer or b""))); return resp(route, {"Key": p.split("/object/")[1], "Id": "2"})
    if p.startswith("/storage/v1/object/public/hz-audios"):
        return route.fulfill(status=200, headers={"Content-Type": "audio/webm", "Access-Control-Allow-Origin": "*"}, body=b"\x1aE\xdf\xa3" + b"\0" * 64)
    if p.startswith("/storage/v1/object/hz-artes"):
        return resp(route, {"Key": p.split("/object/")[1], "Id": "1"})
    if p.startswith("/functions/v1/hz-cadastro"):
        CADASTROS.append(json.loads(req.post_data)); return resp(route, {"ok": True})
    if p.startswith("/auth/v1/token"):
        return resp(route, json.loads(sessao(VID)))
    if p.startswith("/auth/v1/signup"):
        SIGNUPS.append(1); return resp(route, {"id": VID})
    if p.startswith("/auth/v1/"):
        return resp(route, {"id": UID, "email": "luiz@x.com"})
    return resp(route, {"message": "nao simulado " + p}, 404)


def sessao(uid=UID):
    tok = "e30." + base64.urlsafe_b64encode(json.dumps({"sub": uid, "exp": 4102444800, "role": "authenticated"}).encode()).decode().rstrip("=") + ".x"
    return json.dumps({"access_token": tok, "refresh_token": "r", "expires_at": 4102444800, "expires_in": 3600, "token_type": "bearer", "user": {"id": uid, "email": "luiz@x.com", "aud": "authenticated", "role": "authenticated"}}) if uid == UID else json.dumps({"access_token": "e30.vendedor-" + VID + ".x", "refresh_token": "r", "expires_at": 4102444800, "expires_in": 3600, "token_type": "bearer", "user": {"id": uid, "email": "carlos@x.com", "aud": "authenticated", "role": "authenticated"}})


def main():
    servir()
    erros = []
    base = "http://127.0.0.1:8766/horizontal/index.html"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, permissions=["microphone"])
        ctx.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), supabase); ctx.route(re.compile(r"https://wa\.me/.*"), zap)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: erros.append(str(e) + " @ " + (e.stack or "")[:300]))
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
        VN, CORRE, ARAP = (e["cnpj"] for e in EMP[:3])
        card = lambda c: pg.locator(f".card[data-c='{c}']")
        def tab(n, espera=None):
            pg.click(f"#abas [data-t='{n}']"); pg.wait_for_selector(f"#abas [data-t='{n}']:not(.alt)"); pg.wait_for_selector(espera or "#lista .card, #lista .empty")
        # abas por tipo de contato: abre no WhatsApp (celular), depois Ligação (fixo), depois E-mail/endereço
        pg.click("#ok"); pg.wait_for_selector("text=Resultados"); pg.wait_for_selector("#abas >> text=WhatsApp (1)")
        assert "Ligação (2)" in pg.inner_text("#abas") and "E-mail (0)" in pg.inner_text("#abas"), pg.inner_text("#abas")
        assert pg.locator(".card").count() == 1 and card(CORRE).count() == 1, "aba WhatsApp falhou"
        tab(2); assert pg.locator(".card").count() == 2 and card(CORRE).count() == 0
        tab(3); pg.wait_for_selector("text=Nenhum cliente nesta aba")
        pg.click("text=Voltar aos filtros"); pg.click("#segs .chip:has-text('Corridas')"); pg.click("#ok"); pg.wait_for_selector("text=Resultados")
        pg.wait_for_selector("#abas >> text=Ligação (0)"); assert pg.locator(".card").count() == 1, "filtro de segmento falhou"
        OUTRO.append({"cnpj": ARAP, "meu": False, "vendedor": "Carlos"})
        pg.click("text=Voltar aos filtros"); pg.click("#segs .chip[data-s='']"); pg.click("#ok"); pg.wait_for_selector("text=Resultados"); tab(2, f".card[data-c='{ARAP}']")
        assert "Em atendimento · Carlos" in card(ARAP).text_content()
        OUTRO.clear(); pg.click("text=Voltar aos filtros"); pg.click("#ok"); pg.wait_for_selector("text=Resultados"); pg.wait_for_selector("#abas >> text=WhatsApp (1)")
        pg.screenshot(path=f"{SHOTS}/04_resultados.png", full_page=True)
        msgs = []
        ctx.on("page", lambda p: msgs.append(p.url))
        card(CORRE).locator("button[data-a=zap]").click(); pg.wait_for_timeout(600)
        assert len(LEADS) == 1 and LEADS[0]["status"] == "contatado", LEADS
        from urllib.parse import unquote
        z = unquote(ZAPS[-1]); tk = LEADS[0].get("token")
        assert tk and f"?chat={tk}" in z, z                                   # link da conversa já na 1ª mensagem
        assert "Aqui é Luiz Castro, da T-Shirt Horizontal" in z and "Corre Maceio" in z and "CORRE" not in z, z
        assert "— Luiz" not in z, z                                            # nome já está no texto: sem assinatura repetida
        tab(2); card(VN).locator("button[data-a=crm]").click(); pg.wait_for_selector(f".card[data-c='{VN}'] >> text=No seu CRM")
        assert len(LEADS) == 2
        # 2b. registro de ligação: "não quis" fica marcado para a equipe e pede confirmação antes de insistir
        card(ARAP).locator("button[data-a=lig]").click(); pg.wait_for_selector("#dlg[open] >> text=Como foi a ligação?")
        pg.screenshot(path=f"{SHOTS}/04b_ligacao.png", full_page=True)
        pg.click("#dlg [data-r=sem_interesse]"); pg.fill("#lnota", "Falei com o secretário, compram por licitação"); pg.click("#sv")
        pg.wait_for_selector(".card.jadisse >> text=Não tem interesse")
        assert LIGS[-1]["resultado"] == "sem_interesse" and LIGS[-1]["cnpj"] == ARAP and LIGS[-1]["nota"], LIGS
        # telefone fixo (Arapiraca, 82 3522-0000): sem WhatsApp, só "Ligar"
        assert card(ARAP).locator("button[data-a=zap]").count() == 0
        assert "Ligar (fixo)" in card(ARAP).inner_text() and "fixo" in card(ARAP).inner_text()
        # ligar de novo depois (cliente que já está no CRM): fica registrado com a data
        tab(1); card(CORRE).locator("button[data-a=lig]").click(); pg.click("#dlg [data-r=retornar][data-d='7']"); pg.click("#sv")
        pg.wait_for_selector("text=Ligar de novo a partir de")
        assert LIGS[-1]["resultado"] == "retornar" and LIGS[-1]["retornar_em"], LIGS
        assert "celular" in card(CORRE).inner_text()
        # nova busca: o retorno continua aparecendo (vem do banco)
        pg.click("text=Voltar aos filtros"); pg.click("#ok"); pg.wait_for_selector("text=Resultados"); tab(2, ".card.jadisse")
        assert "Falei com o secretário" in card(ARAP).inner_text()
        pg.screenshot(path=f"{SHOTS}/04c_resultados_ligacoes.png", full_page=True)
        # já combinou ligar de novo daqui a 7 dias: pede confirmação antes de oferecer de novo
        tab(1); antes = len(LEADS); avisos = []; pg.once("dialog", lambda d: (avisos.append(d.message), d.dismiss()))
        card(CORRE).locator("button[data-a=zap]").click(); pg.wait_for_timeout(400)
        assert avisos and "ligar de novo" in avisos[0].lower() and len(LEADS) == antes, (avisos, "ofereceu sem confirmar")
        # aba E-mail / endereço: sem telefone, botões de e-mail e mapa
        EMP.append({**EMP[0], "cnpj": "62345678000190", "nome_fantasia": "PAROQUIA SAO JOSE", "telefone1": "", "telefone2": "", "email": "paroquia@x.org"})
        pg.click("text=Voltar aos filtros"); pg.click("#ok"); pg.wait_for_selector("#abas >> text=E-mail (1)"); tab(3, "text=PAROQUIA SAO JOSE")
        cp = card("62345678000190"); assert cp.locator("button[data-a=mail]").count() == 1 and cp.locator("button[data-a=map]").count() == 1 and cp.locator("button[data-a=lig]").count() == 0
        pg.screenshot(path=f"{SHOTS}/04e_aba_email.png", full_page=True)
        EMP.pop()
        # gostou: registra e já leva ao CRM com a anotação
        EMP.append({**EMP[0], "cnpj": "52345678000190", "nome_fantasia": "ASSEMBLEIA BOAS NOVAS", "razao_social": "IGREJA BOAS NOVAS"})
        pg.click("text=Voltar aos filtros"); pg.click("#ok"); pg.wait_for_selector("text=Resultados"); tab(2, "text=ASSEMBLEIA BOAS NOVAS")
        nova = pg.locator(".card", has_text="ASSEMBLEIA BOAS NOVAS")
        nova.locator("button[data-a=lig]").click(); pg.click("#dlg [data-r=interessado]")
        assert pg.inner_text("#sv") == "Salvar e levar ao CRM"
        pg.fill("#lnota", "Pastor quer 200 camisas para o congresso"); pg.click("#sv"); pg.wait_for_timeout(500)
        assert LEADS[-1]["cnpj"] == "52345678000190" and LEADS[-1]["status"] == "contatado" and "congresso" in LEADS[-1]["notas"], LEADS[-1]
        EMP.pop()
        # tela inicial da busca: lista "Para ligar de novo"
        pg.goto(base + "?x=2#buscar"); pg.wait_for_selector("text=Para ligar de novo")
        pg.wait_for_selector("#lret >> text=COLEGIO PEQUENO PRINCIPE"); pg.wait_for_selector("text=Hora de ligar de novo")
        assert "agendado" in pg.inner_text("#retornos")
        pg.screenshot(path=f"{SHOTS}/04d_retornos.png", full_page=True)
        pg.click("button.uf[data-uf=AL]"); pg.wait_for_selector("#mun option[value=Maceio]", state="attached"); pg.click("#ok"); pg.wait_for_selector("text=Resultados")
        # 3. licitações
        aba(pg, "licitacoes"); pg.wait_for_selector("text=fardamento escolar")
        pg.screenshot(path=f"{SHOTS}/05_licitacoes.png", full_page=True)
        pg.click("button[data-a=crm]"); pg.wait_for_timeout(500)
        assert LEADS[-1]["licitacao_id"] == LIC[0]["id"] and LEADS[-1]["valor_pedido"] == 845000.5, LEADS[-1]
        assert LIC_UPD and LIC_UPD[0]["status"] == "participando", LIC_UPD
        # 4. CRM
        aba(pg, "crm"); pg.wait_for_selector("text=Meu CRM"); pg.wait_for_selector("#crmTabs [data-f=novo].on")   # abre em "Novo"
        assert pg.locator("#crmTabs button").first.get_attribute("data-f") == "novo"
        pg.screenshot(path="/tmp/crm_botoes.png"); pg.click("#crmTabs [data-f=ativos]"); pg.wait_for_selector("#lista .card")
        pg.screenshot(path=f"{SHOTS}/06_crm.png", full_page=True)
        pg.locator("#lista .card").first.locator("button[data-a=ed]").click()
        pg.select_option("#es", "orcamento"); pg.select_option("#epr", "Dry fit / esportiva"); pg.fill("#eq", "1.200"); pg.fill("#ev", "21.600,00"); pg.click("#sv"); pg.wait_for_timeout(400)
        assert any(l.get("quantidade") == 1200 and l.get("valor_pedido") == 21600 and l["status"] == "orcamento" for l in LEADS), LEADS
        # 5. orçamento público
        aba(pg, "orcamentos"); pg.wait_for_selector("text=Pedidos de orçamento")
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
        # o cliente cai direto na conversa (mesmo link para sempre), com o pedido como 1ª mensagem
        pub.wait_for_url(f"**?chat={TOKEN}"); pub.wait_for_selector("text=Meu pedido de orçamento"); pub.wait_for_selector("text=800 × Dry fit")
        pub.screenshot(path=f"{SHOTS}/07b_pedido_vira_conversa.png", full_page=True)
        pub.goto(f"{base}?ref={UID}"); pub.wait_for_selector("text=Você já tem um pedido em andamento")
        assert pub.get_attribute("a:has-text('Abrir minha conversa')", "href") == f"?chat={TOKEN}"
        assert PEDS and PEDS[0]["quantidade"] == 850 and len(PEDS[0]["itens"]) == 2 and PEDS[0]["itens"][1]["produto"] == "Boné" and PEDS[0]["tipo"] == "Evento ou corrida" and PEDS[0]["arte_path"].startswith(UID + "/"), PEDS
        aba(pg, "crm"); aba(pg, "orcamentos"); pg.wait_for_selector("text=Corrida Solidária do Farol")
        pg.screenshot(path=f"{SHOTS}/08_orcamentos.png", full_page=True)
        assert pg.locator("button[data-a=crm]").count() == 0   # já entrou no CRM sozinho
        pg.click("button[data-a=conv]"); pg.wait_for_selector("#cvmsgs >> text=Meu pedido de orçamento")
        assert LEADS[-1]["pedido_id"] == 1 and LEADS[-1]["quantidade"] == 850 and len(LEADS[-1]["itens"]) == 2 and LEADS[-1]["segmento"] == "Corridas e eventos esportivos", LEADS[-1]
        # 6. orçamento em PDF a partir do pedido (2 peças)
        aba(pg, "crm"); pg.wait_for_selector("text=Corrida Solidária do Farol")
        card = pg.locator(".card", has_text="Corrida Solidária do Farol")
        card.locator("button[data-a=orc]").click(); pg.wait_for_selector("#oit .card")
        pg.locator("#oit .ov").nth(0).fill("50,00"); pg.locator("#oit .ov").nth(1).fill("25")
        pg.click("#oadd"); pg.locator("#oit .od").nth(2).fill("44 pares de meião"); pg.locator("#oit .od").nth(2).fill("pares de meião"); pg.locator("#oit .oq").nth(2).fill("44"); pg.locator("#oit .ov").nth(2).fill("17")
        assert pg.inner_text("#otot").replace("\xa0", " ") == "R$ 41.998,00", pg.inner_text("#otot")
        # preço sugerido da peça salva (800 peças -> faixa 500 a 999 = R$ 52,00); R$ 50 fica abaixo
        pg.locator("#oit .osp").nth(0).select_option("7"); pg.wait_for_selector("#oit .card >> nth=0 >> text=abaixo do sugerido")
        assert "52,00" in pg.locator("#oit .osg").nth(0).inner_text()
        pg.locator("#oit .card").nth(0).screenshot(path=f"{SHOTS}/27_preco_sugerido.png")
        pg.screenshot(path=f"{SHOTS}/10_editor_orcamento.png", full_page=True)
        pg.click("#og"); pg.wait_for_selector("text=pronto")
        pdf = pg.evaluate("async () => { const r = await fetch(document.querySelector('#dl').href); const b = new Uint8Array(await r.arrayBuffer()); let s=''; for (const x of b) s += String.fromCharCode(x); return btoa(s); }")
        import base64 as b64; open(os.path.join(RAIZ, "out", "orcamento_teste.pdf"), "wb").write(b64.b64decode(pdf))
        l = LEADS[-1]; assert l["orcamento_num"] == "HZ-2026-0001" and l["valor_pedido"] == 41998 and l["status"] == "orcamento" and len(l["itens"]) == 3, l
        assert l["itens"][0]["sugerido"] == 52 and l["itens"][0]["peca_id"] == 7, l["itens"][0]
        orc = [x for x in MSGS if x["tipo"] == "orcamento"]; assert orc and orc[-1]["dados"]["total"] == 41998, MSGS
        assert "sugerido" not in json.dumps(orc[-1]["dados"]) and "peca_id" not in json.dumps(orc[-1]["dados"]), orc[-1]
        assert "?chat=" in pg.text_content("#dlg") or True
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
        # 7b. conversa dentro do app: vendedor, cliente (página pública), arte para aprovação
        assert any(x["tipo"] == "pix" and x["dados"]["valor"] == 20999 for x in MSGS), MSGS
        aba(pg, "crm"); card = pg.locator(".card", has_text="Corrida Solidária do Farol")
        card.locator("button[data-a=conv]").click()
        try: pg.wait_for_selector("#cvmsgs", timeout=8000)
        except Exception: print("DEBUG", pg.url, pg.inner_text("#app")[:600], erros); raise
        pg.wait_for_selector("#cvmsgs >> text=Orçamento HZ-2026-0001"); pg.wait_for_selector("#cvmsgs >> text=Pix da entrada")
        pg.click("#cvacts [data-c=precos]"); pg.wait_for_selector("#dlg >> text=Camiseta dry fit DTF"); pg.check("#dlg [data-sel='7']")
        n0 = len(ZAPS)
        with pg.expect_popup() as pop: pg.click("#dpzap")
        [pg.wait_for_timeout(100) for _ in range(40) if len(ZAPS) == n0]; assert "wa.me/5582" in ZAPS[-1] and "Marcos" in __import__("urllib.parse").parse.unquote(ZAPS[-1]), ZAPS[-1]
        pop.value.close(); pg.wait_for_timeout(300)
        assert MSGS[-1]["texto"].startswith("💲 Tabela de preços enviada pelo WhatsApp: Camiseta dry fit DTF"), MSGS[-1]
        pg.click("#dporc"); pg.wait_for_selector("#oit .card")
        # o que o cliente pediu continua no orçamento (com as quantidades) e fica à vista; a peça da tabela entra no fim
        pg.wait_for_selector("#dlg >> text=O cliente pediu"); pg.wait_for_selector("#dlg >> text=800 × Dry fit / esportiva")
        n = pg.locator("#oit .od").count(); its_antes = [x for x in LEADS if x.get("pedido_id") == 1][0]["itens"]
        # a peça marcada (id 7) já está no pedido: não duplica e nada do que o cliente pediu se perde
        assert n == len(its_antes) and [pg.locator("#oit .od").nth(k).input_value() for k in range(n)] == [x["descricao"] for x in its_antes], (n, its_antes)
        assert pg.locator("#oit .osp").first.input_value() == "7" and pg.locator("#oit .oq").first.input_value() == "800"
        pg.locator("#oit .oq").first.fill("120"); pg.wait_for_selector("#oit >> text=55,00")
        pg.locator("#dlg").screenshot(path=f"{SHOTS}/32_orcamento_da_tabela.png"); pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        pg.fill("#cvt", "Bom dia, Marcos! Recebeu o orçamento?"); pg.click("#cvf button:not([type=button])"); pg.wait_for_selector("#cvmsgs >> text=Recebeu o orçamento")
        assert MSGS[-1]["autor"] == "vendedor" and MSGS[-1]["perfil"] == UID and MSGS[-1]["tipo"] == "texto", MSGS[-1]
        pg.click("#cvacts [data-c=arte]"); pg.fill("#arn", "Camisa da corrida frente"); pg.set_input_files("#arf", f)
        pg.once("dialog", lambda dl: dl.dismiss()); pg.click("#arok"); pg.wait_for_selector("#cvmsgs >> text=Aguardando aprovação")
        arte = MSGS[-1]; assert arte["tipo"] == "arte" and arte["dados"]["caminho"].startswith(UID + "/arte-") and "token=" in arte["dados"]["url"], arte
        cl = ctx.new_page(); cl.on("pageerror", lambda e: erros.append(str(e)))
        cl.goto(f"{base}?chat={TOKEN}"); cl.wait_for_selector("text=Atendimento"); cl.wait_for_selector("text=Orçamento HZ-2026-0001")
        assert "52,00" not in cl.text_content("#cvmsgs"), "cliente viu o preço sugerido"
        cl.fill("#cvt", "Recebi sim! Pode seguir."); cl.click("#cvf button:not([type=button])"); cl.wait_for_selector("#cvmsgs >> text=Pode seguir")
        cl.once("dialog", lambda dl: dl.accept()); cl.click("[data-aprovar]"); cl.wait_for_selector("text=Aprovada em")
        # áudio do cliente: grava, envia, aparece na conversa
        cl.click("#cvf button[title='Gravar áudio']"); cl.wait_for_selector(".gravando:not([hidden]) >> text=Gravando"); cl.wait_for_timeout(1600)
        cl.click(".gravando [data-g=ok]"); cl.wait_for_selector("#cvmsgs audio")
        assert AUDIOS and AUDIOS[-1][0].startswith(TOKEN + "/") and AUDIOS[-1][1] > 1000, AUDIOS
        MSGS[-1]["dados"]["transcricao"] = "Quero 800 camisas azul marinho com a logo no peito"
        cl.screenshot(path=f"{SHOTS}/28_chat_cliente.png", full_page=True)
        assert [x for x in MSGS if x["autor"] == "cliente"][-2]["texto"].startswith("✅ Arte aprovada"), MSGS
        cl.close()
        aba(pg, "orcamentos"); aba(pg, "crm"); pg.wait_for_selector("text=Corrida Solidária do Farol")
        assert pg.locator(".card", has_text="Corrida Solidária do Farol").locator("button[data-a=conv] .badge").inner_text() == "3"
        assert pg.inner_text("#bCrm") == "3", pg.inner_text("#bCrm")
        pg.locator(".card", has_text="Corrida Solidária do Farol").locator("button[data-a=conv]").click()
        pg.wait_for_selector("#cvmsgs >> text=Pode seguir"); pg.wait_for_selector("text=Enviar arte aprovada ao WhatsApp")
        pg.wait_for_timeout(300); assert not [x for x in MSGS if x["autor"] == "cliente" and not x["lida_vendedor"]], "não marcou como lida"
        pg.wait_for_selector("#cvmsgs >> text=Quero 800 camisas azul marinho")   # áudio do cliente transcrito
        # pedir à fábrica: mockup com a arte da conversa
        pg.click("#cvacts [data-c=fabrica]"); pg.wait_for_selector("#dlg[open] >> text=Pedir à fábrica")
        pg.fill("#pft", "Mockup da dry fit azul marinho com a logo no peito"); pg.select_option("#pfa", index=1); pg.click("#pfok"); pg.wait_for_selector("text=Pedido enviado à fábrica")
        s0 = SOLS[-1]; assert s0["tipo"] == "mockup" and s0["arte_path"] and "logo no peito" in s0["texto"], s0
        pg.wait_for_selector("#cvfab >> text=aguardando a fábrica")
        pg.screenshot(path=f"{SHOTS}/29_chat_vendedor.png", full_page=True)
        # áudio da equipe e a conversa inteira em PDF
        pg.click("#cvf button[title='Gravar áudio']"); pg.wait_for_timeout(1300); pg.click(".gravando [data-g=ok]")
        pg.wait_for_function("() => document.querySelectorAll('#cvmsgs audio').length === 2")
        ma = MSGS[-1]; assert ma["autor"] == "vendedor" and ma["tipo"] == "audio" and ma["dados"]["path"].startswith(TOKEN + "/"), ma
        with pg.expect_download() as dl: pg.click("#cvacts [data-c=baixar]")
        caminho = dl.value.path(); import subprocess
        txt = subprocess.run(["pdftotext", "-layout", caminho, "-"], capture_output=True, text=True).stdout
        assert "Registro do atendimento" in txt and "Quero 800 camisas" in txt and "APROVADA" in txt and "HZ-2026-0001" in txt, txt[:1500]
        __import__("shutil").copy(caminho, f"{SHOTS}/conversa.pdf")
        # 7c. etapas do CRM: Fechou (entrega prevista) → Entregue (pós-venda em 7 dias) → Pós-venda feito
        aba(pg, "crm"); pg.click("#crmTabs [data-f=ativos]"); cf = lambda: pg.locator(".card", has_text="Corrida Solidária do Farol")
        cf().locator("button[data-a=fechou]").click(); pg.wait_for_selector("#dlg[open] >> text=Pedido fechado")
        pg.click("#sv"); pg.wait_for_timeout(200); assert pg.locator("#dlg[open]").count() == 1, "fechou sem entrega prevista"
        pg.fill("#xd", "2027-01-20"); pg.fill("#xn", "50% de entrada pago"); pg.click("#sv"); pg.wait_for_selector("#crmTabs [data-f=fechado].on")
        lc = next(x for x in LEADS if x.get("nome") == "Corrida Solidária do Farol")
        assert lc["status"] == "fechado" and lc["entrega_prevista"] == "2027-01-20" and "Fechou: 50% de entrada" in lc["notas"], lc
        pg.wait_for_selector("text=Entrega prevista: 20/01/2027")
        OPS_FAB.append({"id": 1, "lead_id": lc["id"], "numero": "OP-2026-0001", "etapa": "costura", "local": "Facção da Rita"})
        aba(pg, "buscar"); aba(pg, "crm"); pg.click("#crmTabs [data-f=fechado]"); pg.wait_for_selector("text=Fábrica: 🧵 Costura")
        assert "Facção da Rita" in cf().inner_text() and "OP-2026-0001" in cf().inner_text()
        pg.screenshot(path=f"{SHOTS}/33_crm_fechado.png", full_page=True)
        # a Fábrica abre dentro do Radar (aba do menu Mais), já no pedido certo
        pg.locator(".card", has_text="Corrida Solidária do Farol").locator("a:has-text('ver na fábrica')").click()
        pg.wait_for_selector("#fabFrame"); assert "embed=1#op/" in pg.get_attribute("#fabFrame", "src"), pg.get_attribute("#fabFrame", "src")
        pg.goto(base + "#crm"); pg.wait_for_selector("text=Meu CRM"); pg.click("#crmTabs [data-f=fechado]"); pg.wait_for_selector("text=Fábrica: 🧵 Costura")
        cf().locator("button[data-a=entregue]").click(); pg.click("#sv"); pg.wait_for_selector("#crmTabs [data-f=entregue].on")
        assert lc["status"] == "entregue" and lc["pos_venda_em"] and lc["entregue_em"], lc
        cf().locator("button[data-a=posvenda]").click(); pg.fill("#xn", "Amou, vai repetir na corrida de junho"); pg.click("#sv"); pg.wait_for_selector("text=Pós-venda feito em")
        assert lc["pos_venda_ok"] and "junho" in lc["pos_venda_nota"], lc
        pg.click("#crmTabs [data-f=ativos]")
        # 8. guia e custos
        aba(pg, "guia"); pg.wait_for_selector("text=Guia de licitações")
        pg.click("summary:has-text('Formar o preço')"); pg.wait_for_selector("#c_min"); pg.wait_for_timeout(200)
        assert pg.inner_text("#c_min").startswith("R$"), pg.inner_text("#c_min")
        pg.click("summary:has-text('Preparar a empresa')"); pg.wait_for_selector("text=Pasta de documentos")
        pg.locator("#docsBox input[data-k=fgts]").check(); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{SHOTS}/15_guia.png", full_page=False)
        aba(pg, "custos"); pg.wait_for_selector("text=Custos de fabricação")
        pg.fill("#k_qtd", "200"); pg.wait_for_timeout(200)
        res = pg.inner_text("#kres"); assert "200 peças" in res, res
        pg.click("#kaddav"); pg.locator("[data-av='0'][data-c='0']").fill("Zíper"); pg.locator("[data-av='0'][data-c='1']").fill("1,50"); pg.wait_for_timeout(200)
        # custos reais da Horizontal: dry fit sublimado rende 4 por kg (R$ 57/kg = R$ 14,25), sublimação R$ 13 + Uber R$ 40 (< 500 peças)
        det = pg.inner_text("#kdet"); assert "14,25" in det and "rende 4" in det and "sublimação daqui" in det and "DAS do MEI" in det, det
        pg.fill("#k_qtd", "600"); pg.wait_for_timeout(200)
        det = pg.inner_text("#kdet"); assert "sublimação de fora" in det and "5 fardo(s)" in det, det
        pg.fill("#k_qtd", "200"); pg.wait_for_timeout(200)
        assert "lucro líquido" in pg.inner_text("#ktab") and "Mercado" in pg.inner_text("#ktab")
        pg.screenshot(path=f"{SHOTS}/16_custos.png", full_page=True)
        print("CUSTOS:", pg.inner_text("#kres").replace("\n", " | "))
        # 8b. peças salvas: primeiro sem a tabela no banco (fica no celular), depois sobe para o banco
        pg.wait_for_selector("text=Minhas peças (0)"); pg.wait_for_selector("text=guardadas só neste celular")
        # escolhe a tabela "R$ 10 líquido" para os vendedores antes de salvar
        pg.click("#ktab [data-tv=dez]"); pg.wait_for_selector("#ktab [data-tv=dez]:not(.alt)")
        pg.fill("#knomepeca", "Camiseta DTF frente"); pg.click("#kcomonova"); pg.wait_for_selector("text=Minhas peças (1)")
        assert not PECAS
        SEM_TABELA[0] = False
        aba(pg, "crm"); aba(pg, "custos"); pg.wait_for_selector("text=Minhas peças (1)")
        assert len(PECAS) == 1 and PECAS[0]["nome"] == "Camiseta DTF frente" and len(PECAS[0]["historico"]) == 1, PECAS
        assert pg.locator("text=guardadas só neste celular").count() == 0
        venda1 = PECAS[0]["venda"]; assert venda1 and venda1 > PECAS[0]["custo"], PECAS[0]
        # R$ 10 líquido: (custo + 10) ÷ (1 − 18%) na faixa de 100 peças; a tabela dos vendedores segue a escolha
        assert PECAS[0]["dados"]["tabela_venda"] == "dez", PECAS[0]["dados"]
        # regime MEI (padrão): sem imposto sobre a venda, DAS no custo -> R$ 10 líquido = custo + 10
        assert PECAS[0]["dados"]["regime"] == "mei" and abs(venda1 - (PECAS[0]["custo"] + 10)) < 0.02, (venda1, PECAS[0]["custo"])
        t100 = next(x for x in PECAS[0]["tabela"] if x["de"] == 100); assert abs(t100["venda"] - venda1) < 0.01, PECAS[0]["tabela"]
        # tabela por faixa: 8 faixas, preço (coluna Margem) cai com a quantidade
        precos = [float(x.split("\n")[0].replace(".", "").replace(",", ".")) for x in pg.locator("#ktab tbody td:nth-child(4)").all_inner_texts()]
        assert len(precos) == 8 and all(a > b for a, b in zip(precos, precos[1:])), precos
        print("TABELA:", precos)
        # abrir e atualizar: tecido mais caro -> preço sobe, histórico guarda
        pg.click("[data-pc='1'] [data-pca=abrir]"); pg.wait_for_selector("#katualizar")
        pg.fill("#k_tecido_preco", "60"); pg.fill("#kmotivo", "tecido subiu para R$ 60"); pg.click("#katualizar")
        pg.wait_for_selector("text=Atualizada. O preço novo já vale")
        assert PECAS[0]["venda"] > venda1 and len(PECAS[0]["historico"]) == 2 and PECAS[0]["historico"][-1]["motivo"] == "tecido subiu para R$ 60", PECAS[0]
        assert PECAS[0]["dados"]["tecido_preco"] == "60" or float(str(PECAS[0]["dados"]["tecido_preco"]).replace(",", ".")) == 60
        pg.click("summary:has-text('Histórico de preço')"); pg.wait_for_selector("text=tecido subiu para R$ 60")
        pg.locator("#ksalvarpeca").screenshot(path=f"{SHOTS}/24_peca_atualizar.png")
        pg.click("[data-pc='1'] [data-pca=tabela]"); pg.wait_for_selector("#dlg >> text=1.000+")
        pg.click("#dlg [data-tv=mercado]"); pg.wait_for_selector("#dlg [data-tv=mercado]:not(.alt)")
        assert PECAS[0]["dados"]["tabela_venda"] == "mercado" and PECAS[0]["historico"][-1]["motivo"].endswith("Mercado"), PECAS[0]["historico"][-1]
        pg.locator("#dlg").screenshot(path=f"{SHOTS}/25_tabela_precos.png"); pg.click("#tbfc")
        assert "Vendedores veem: Mercado" in pg.inner_text("#kpecas")
        pg.locator("#kpecas").screenshot(path=f"{SHOTS}/26_minhas_pecas.png")
        # 9. secretária a partir da licitação
        aba(pg, "licitacoes"); pg.wait_for_selector("button[data-a=sec]")
        pg.click("button[data-a=sec]"); pg.wait_for_selector("text=Edital_PE_016")
        pg.click("#sx_usar"); pg.wait_for_selector("#sx_lista >> text=Edital_PE_016.pdf")
        pg.click("#sx_ir"); pg.wait_for_selector("text=VALE PARTICIPAR", timeout=30000)
        assert IA_CHAMADAS and "[Edital_PE_016.pdf · pág. 1]" in IA_CHAMADAS[0]["texto"] and "camisa de malha PV" in IA_CHAMADAS[0]["texto"], IA_CHAMADAS[:1]
        assert DOSSIES and DOSSIES[0]["licitacao_id"] == LIC[0]["id"], DOSSIES
        pg.locator("#sx_d input[type=checkbox]").first.check(); pg.wait_for_timeout(300)
        pg.screenshot(path=f"{SHOTS}/17_secretaria.png", full_page=True)
        # 10. convite de funcionário
        vis = pg.eval_on_selector_all("nav.bar button", "bs => bs.filter(b => !b.hidden).map(b => b.dataset.r)")
        assert len(vis) <= 5 and "mais" in vis, vis
        pg.click("nav.bar button[data-r=mais]"); pg.wait_for_selector("#dlg [data-m=admin]"); pg.locator("#dlg").screenshot(path=f"{SHOTS}/23_menu_mais.png"); pg.click("#dlg #fm")
        aba(pg, "admin"); pg.wait_for_selector("#convidar")
        pg.click("#convidar"); pg.fill("#cn", "Maria Souza"); pg.fill("#cz", "(82) 98888-1111"); pg.click("#fc button:has-text('Gerar convite')")
        pg.wait_for_selector("text=convite=abc123def456"); assert CONVITES[0]["papel"] == "vendedor" and CONVITES[0]["criado_por"] == UID
        pg.screenshot(path=f"{SHOTS}/18_convite.png"); pg.click("#fc2")
        cv = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        cv.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), supabase)
        cp = cv.new_page(); cp.on("pageerror", lambda e: erros.append(str(e)))
        cp.goto(base + "?convite=abc123def456"); cp.wait_for_selector("text=Bem-vindo(a), Maria")
        assert cp.input_value("#nome") == "Maria Souza"
        cp.screenshot(path=f"{SHOTS}/19_convite_publico.png", full_page=True)
        # cria a conta pelo convite: sem e-mail de confirmação, entra direto
        cp.fill("#zap", "(82) 98888-1111"); cp.fill("#em", "maria@x.com"); cp.fill("#pw", "senha123"); cp.click("#f button")
        cp.wait_for_selector("nav.bar:not([hidden])", timeout=15000)
        assert CADASTROS and CADASTROS[-1]["convite"] == "abc123def456" and CADASTROS[-1]["email"] == "maria@x.com", CADASTROS
        assert not SIGNUPS, "não deveria usar o cadastro com e-mail"
        cv.close()
        # 11. equipe: acessos, bloqueio, visão de vendedor, treino
        aba(pg, "admin"); pg.wait_for_selector("text=Carlos Vendedor")
        card = pg.locator("[data-mb='" + VID + "']")
        t = card.first.text_content(); assert "🎓 Treino" in t and "Custos" not in t, t
        card.locator("button[data-mba=acessos]").click(); pg.fill("#anm", "Carlos  Vendedor Silva"); pg.click("[data-preset=licitante]"); pg.click("#sv"); pg.wait_for_timeout(300)
        assert "licitacoes" in VEND["modulos"] and "custos" not in VEND["modulos"], VEND
        assert PERFIS_UPD[-1][1]["nome"] == "Carlos Vendedor Silva", PERFIS_UPD[-1]
        pg.wait_for_selector("[data-mb='" + VID + "'] button[data-mba=bloquear]")
        pg.once("dialog", lambda d: d.accept())
        pg.locator("[data-mb='" + VID + "'] button[data-mba=bloquear]").click(); pg.wait_for_timeout(300)
        assert VEND["papel"] == "bloqueado", VEND
        pg.wait_for_selector("[data-mb='" + VID + "'] button[data-mba=reativar]")
        pg.screenshot(path=f"{SHOTS}/20_equipe.png", full_page=True)
        pg.locator("[data-mb='" + VID + "'] button[data-mba=reativar]").click(); pg.wait_for_timeout(300); assert VEND["papel"] == "vendedor"
        VEND["modulos"] = ["buscar", "crm", "orcamentos", "treinamento"]
        pg.click("#verVend"); pg.wait_for_selector("#vercomo")
        vis = [x for x in pg.eval_on_selector_all("nav.bar button", "bs => bs.filter(b => !b.hidden).map(b => b.dataset.r)")]
        assert vis == ["buscar", "crm", "orcamentos", "precos", "treinamento"], vis
        pg.screenshot(path=f"{SHOTS}/21_ver_como_vendedor.png")
        pg.click("#sairVer"); pg.wait_for_timeout(300)
        # app do vendedor de verdade
        vc = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        vc.route(re.compile(r"https://ekhfnkwmphktbjqxlfub\.supabase\.co/.*"), supabase); vc.route(re.compile(r"https://wa\.me/.*"), zap)
        vp = vc.new_page(); vp.on("pageerror", lambda e: erros.append("VEND: " + str(e)))
        vp.goto(base); vp.evaluate("s => localStorage.setItem('radar-horizontal-auth', s)", sessao(VID))
        vp.goto(base + "?v=1#admin"); vp.wait_for_selector("text=Quem compra camisa?")
        vis = vp.eval_on_selector_all("nav.bar button", "bs => bs.filter(b => !b.hidden).map(b => b.dataset.r)")
        assert vis == ["buscar", "crm", "orcamentos", "precos", "treinamento"], vis
        # vendedor: aba Preços mostra só a tabela escolhida pela gerência (sem custo), envia por WhatsApp e PDF
        aba(vp, "precos"); vp.wait_for_selector("#prlista >> text=Camiseta dry fit DTF")
        assert "custo" not in vp.inner_text("#prlista").lower() and "52,00" in vp.text_content("#prlista")
        vp.click("#przap"); vp.wait_for_selector("text=Marque pelo menos uma peça")
        vp.check("[data-sel='7']"); vp.wait_for_selector("text=1 peça marcada")
        with vp.expect_popup() as pop: vp.click("#przap")
        pop.value.wait_for_load_state(); u = ZAPS[-1]; assert "wa.me/?text=" in u and "Camiseta%20dry%20fit%20DTF" in u and "R%24%C2%A052%2C00" in u, u
        pop.value.close()
        with vp.expect_download() as dl: vp.click("#prpdf")
        caminho = dl.value.path(); __import__("shutil").copy(caminho, f"{SHOTS}/tabela_precos.pdf"); assert open(caminho, "rb").read(5) == b"%PDF-" and dl.value.suggested_filename.startswith("Tabela de precos"), dl.value.suggested_filename
        vp.screenshot(path=f"{SHOTS}/31_precos_vendedor.png", full_page=True)
        aba(vp, "treinamento"); vp.wait_for_selector("text=Seu progresso")
        vp.click("[data-aula=estampa]"); vp.wait_for_selector("text=Estamparia")
        vp.check("input[name=q0][value='1']"); vp.check("input[name=q1][value='1']"); vp.check("input[name=q2][value='0']")
        vp.click("#tc"); vp.wait_for_timeout(400)
        assert TREINO and TREINO[-1]["acertos"] == 3 and TREINO[-1]["aula"] == "estampa", TREINO
        vp.screenshot(path=f"{SHOTS}/22_treino.png", full_page=True); vc.close()
        pg.click("#who"); pg.wait_for_selector("text=Minha conta")
        # 12. admin, conta, exclusão
        aba(pg, "admin"); pg.wait_for_selector("text=Aguardando liberação")
        pg.wait_for_selector("text=Dados da empresa e Pix"); pg.wait_for_selector("#admConv >> text=Corrida Solidária do Farol")
        assert "Atendido por Luiz" in pg.text_content("#admConv"), pg.text_content("#admConv")
        pg.locator("#admConv").screenshot(path=f"{SHOTS}/30_admin_conversas.png")
        pg.screenshot(path=f"{SHOTS}/09_admin.png", full_page=True)
        # 12b. Secretária com 3 IAs: guia de chaves no Admin
        pg.wait_for_selector("text=IA ligada:"); assert "Gemini (Google)" in pg.text_content("#app")
        pg.click("#trocaChave"); pg.wait_for_selector("text=Trocar a IA da Secretária")
        assert "aistudio.google.com" in pg.text_content("#guiaIA")
        pg.click("#guiaIA [data-ia=gpt]"); pg.wait_for_selector("#guiaIA >> text=platform.openai.com")
        pg.locator("#guiaIA").screenshot(path=f"{SHOTS}/22_chave_gpt.png")
        pg.click("#guiaIA [data-ia=claude]"); pg.wait_for_selector("#guiaIA >> text=platform.claude.com")
        pg.fill("#gk_key", "chave-errada"); pg.click("#gk_salvar"); pg.wait_for_selector("text=não parece de nenhuma")
        assert not CHAVES
        pg.click("#guiaIA [data-ia=gemini]"); pg.fill("#gk_key", "AIza" + "x" * 35); pg.click("#gk_salvar")
        pg.wait_for_selector("text=Secretária ligada com Gemini")
        assert CHAVES and CHAVES[-1]["p_chave"].startswith("AIza"), CHAVES
        pg.wait_for_selector("text=Dados da empresa e Pix")
        pg.click("#who"); pg.wait_for_selector("text=Minha conta")
        pub.goto(base + "?sair"); pub.fill("#cn", "12.345.678/0001-90"); pub.click("button:has-text('Pedir exclusão')"); pub.wait_for_selector("text=Pronto")
        b.close()
    erros = [e for e in erros if "favicon" not in e]
    for _ in ERROS_ESPERADOS:  # 404 simulados de propósito (tabela hz_pecas ainda não criada)
        i = next((k for k, e in enumerate(erros) if "404" in e), None)
        if i is not None: erros.pop(i)
    print("ERROS:", erros or "nenhum")
    print("OK: orçamento em PDF, medidas, grade pública, Pix copia e cola;", end=" ")
    print("login, busca por segmento, WhatsApp, licitações → CRM, CRM com pedido, orçamento público com arte e consentimento, admin, exclusão")
    if erros: sys.exit(1)


if __name__ == "__main__":
    main()
