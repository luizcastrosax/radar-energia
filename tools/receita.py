#!/usr/bin/env python3
"""Robô dos dados abertos do CNPJ (Receita Federal) para o Radar Energia.

Uso (roda no GitHub Actions; cada etapa é um job):
  python tools/receita.py listar                 -> grava out/lista.json (mês mais recente e arquivos)
  python tools/receita.py estab N                -> baixa EstabelecimentosN.zip e filtra AL/PE + segmentos
  python tools/receita.py empresas N             -> baixa EmpresasN.zip e pega razão social/porte dos CNPJs filtrados
  python tools/receita.py montar                 -> junta tudo, estima a conta, comprime e CRIPTOGRAFA

Layout oficial: https://www.gov.br/receitafederal/dados/cnpj-metadados.pdf
CSV em cp1252, separador ';', aspas dobradas.
"""
import base64
import csv
import glob
import gzip
import io
import json
import os
import random
import re
import sys
import threading
import time
import zipfile
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

import requests

UFS = {"AL", "PE"}
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(RAIZ, "out")
SEG = json.load(open(os.path.join(RAIZ, "data", "segmentos.json"), encoding="utf-8"))

# CNAE -> (segmento, [ME, EPP, Demais])
CNAES = {c: (s, v) for s, d in SEG["segmentos"].items() for c, v in d.items()}

WEBDAV = "https://arquivos.receitafederal.gov.br/public.php/webdav/"
WEBDAV_TOKEN = os.environ.get("RECEITA_TOKEN", "YggdBLfdninEJX9")
HTML_BASE = "https://arquivos.receitafederal.gov.br/dados/cnpj/dados_abertos_cnpj/"
AUTH = (WEBDAV_TOKEN, "")
CONEXOES = int(os.environ.get("CONEXOES", "8"))
PEDACO = 2 * 1024 * 1024
csv.field_size_limit(10_000_000)

S = requests.Session()
S.headers["User-Agent"] = "radar-energia/1.0 (+github actions)"


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# ---------------------------------------------------------------- listagem
def propfind(url):
    r = S.request("PROPFIND", url, auth=AUTH, headers={"Depth": "1"}, timeout=120)
    r.raise_for_status()
    ns = {"d": "DAV:"}
    itens = []
    for resp in ET.fromstring(r.content).findall("d:response", ns):
        href = requests.utils.unquote(resp.find("d:href", ns).text)
        nome = href.rstrip("/").split("/")[-1]
        tam = resp.find(".//d:getcontentlength", ns)
        itens.append((nome, int(tam.text) if tam is not None and tam.text else 0, href.endswith("/")))
    return itens


def listar():
    os.makedirs(OUT, exist_ok=True)
    modo, base = "webdav", WEBDAV
    try:
        meses = sorted(n for n, _, d in propfind(WEBDAV) if d and re.fullmatch(r"\d{4}-\d{2}", n))
    except Exception as e:  # cai para a listagem HTML antiga
        log("WebDAV falhou:", e)
        modo, base = "html", HTML_BASE
        html = S.get(HTML_BASE, timeout=120).text
        meses = sorted(set(re.findall(r'href="(\d{4}-\d{2})/"', html)))
    if not meses:
        sys.exit("Nenhuma pasta de mês encontrada na Receita")
    # usa o mês mais recente que já tenha os 10 arquivos de Estabelecimentos
    for mes in reversed(meses):
        if modo == "webdav":
            arqs = {n: t for n, t, d in propfind(WEBDAV + mes + "/") if not d}
        else:
            html = S.get(HTML_BASE + mes + "/", timeout=120).text
            arqs = {n: 0 for n in set(re.findall(r'href="([^"/]+\.zip)"', html))}
        est = sorted(n for n in arqs if re.fullmatch(r"Estabelecimentos\d\.zip", n))
        emp = sorted(n for n in arqs if re.fullmatch(r"Empresas\d\.zip", n))
        if len(est) == 10 and len(emp) == 10 and "Municipios.zip" in arqs:
            info = {"modo": modo, "base": base, "mes": mes, "tamanhos": arqs}
            json.dump(info, open(os.path.join(OUT, "lista.json"), "w"), indent=1)
            log("Base escolhida:", mes, f"({modo})")
            gh = os.environ.get("GITHUB_OUTPUT")
            if gh:
                open(gh, "a").write(f"mes={mes}\n")
            return info
        log("Mês incompleto, tentando o anterior:", mes)
    sys.exit("Nenhum mês completo encontrado")


# ---------------------------------------------------------------- download
def baixar(nome):
    info = json.load(open(os.path.join(OUT, "lista.json")))
    url = info["base"] + info["mes"] + "/" + nome
    auth = AUTH if info["modo"] == "webdav" else None
    destino = os.path.join(OUT, nome)
    tam = info["tamanhos"].get(nome) or 0
    if not tam:
        h = S.head(url, auth=auth, timeout=120, allow_redirects=True)
        tam = int(h.headers.get("Content-Length", 0))
    if not tam:  # sem tamanho: download simples
        with S.get(url, auth=auth, stream=True, timeout=600) as r, open(destino, "wb") as f:
            r.raise_for_status()
            for b in r.iter_content(1 << 20):
                f.write(b)
        return destino

    with open(destino, "wb") as f:
        f.truncate(tam)
    trava = threading.Lock()
    feito = [0]
    inicio = time.time()

    def pedaco(i):
        a = i * PEDACO
        b = min(tam, a + PEDACO) - 1
        ultimo = None
        for tentativa in range(60):  # a Receita às vezes freia: insiste por até ~1h30 no mesmo pedaço
            try:
                r = S.get(url, auth=auth, headers={"Range": f"bytes={a}-{b}"}, timeout=180)
                if r.status_code not in (200, 206):
                    raise IOError(f"HTTP {r.status_code}")
                dados = r.content
                if r.status_code == 200:  # servidor ignorou Range
                    dados = dados[a:b + 1]
                if len(dados) != b - a + 1:
                    raise IOError(f"pedaço curto {len(dados)}")
                with trava:
                    with open(destino, "r+b") as f:
                        f.seek(a)
                        f.write(dados)
                    feito[0] += len(dados)
                return
            except Exception as e:
                time.sleep(min(120, 5 * (tentativa + 1)) + random.uniform(0, 5))
                ultimo = e
        raise RuntimeError(f"Falhou o pedaço {i} de {nome}: {ultimo}")

    n = (tam + PEDACO - 1) // PEDACO
    log(f"Baixando {nome}: {tam/1e6:.0f} MB em {n} pedaços, {CONEXOES} conexões")

    def progresso():
        while feito[0] < tam:
            time.sleep(60)
            v = feito[0] / max(1, time.time() - inicio)
            log(f"  {nome}: {feito[0]/tam:5.1%}  {v/1e3:.0f} KB/s")

    threading.Thread(target=progresso, daemon=True).start()
    with ThreadPoolExecutor(CONEXOES) as ex:
        list(ex.map(pedaco, range(n)))
    log(f"{nome} completo em {(time.time()-inicio)/60:.1f} min")
    return destino


def linhas_csv(caminho_zip):
    with zipfile.ZipFile(caminho_zip) as z:
        for membro in z.namelist():
            with z.open(membro) as bruto:
                texto = io.TextIOWrapper(bruto, encoding="cp1252", errors="replace", newline="")
                yield from csv.reader(texto, delimiter=";", quotechar='"')


# ---------------------------------------------------------------- etapas
CAMPOS_EST = ["cnpj", "cnpj_basico", "matriz", "nome_fantasia", "data_inicio", "cnae",
              "logradouro", "numero", "complemento", "bairro", "cep", "uf", "cod_municipio",
              "telefone1", "telefone2", "email"]


def tel(ddd, num):
    d = re.sub(r"\D", "", ddd or "")
    n = re.sub(r"\D", "", num or "")
    if not n:
        return ""
    return ("55" + d + n) if d else n


def filtrar_estab(caminho_zip, saida):
    total = mantidos = 0
    with open(saida, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(CAMPOS_EST)
        for c in linhas_csv(caminho_zip):
            total += 1
            if len(c) < 28 or c[19] not in UFS or c[5] != "02" or c[11] not in CNAES:
                continue
            mantidos += 1
            logradouro = " ".join(x for x in (c[13].strip(), c[14].strip()) if x)
            w.writerow([c[0] + c[1] + c[2], c[0], c[3] == "1", c[4].strip(), c[10], c[11],
                        logradouro, c[15].strip(), c[16].strip(), c[17].strip(), c[18].strip(),
                        c[19], c[20], tel(c[21], c[22]), tel(c[23], c[24]), c[27].strip().lower()])
    log(f"{os.path.basename(caminho_zip)}: {total:,} linhas, {mantidos:,} mantidas")


def etapa_estab(n):
    z = baixar(f"Estabelecimentos{n}.zip")
    filtrar_estab(z, os.path.join(OUT, f"estab_{n}.csv"))
    os.remove(z)


def basicos():
    s = set()
    for arq in glob.glob(os.path.join(OUT, "**", "estab_*.csv"), recursive=True):
        with open(arq, encoding="utf-8") as f:
            r = csv.reader(f)
            next(r)
            s.update(l[1] for l in r)
    return s


PORTES = {"01": "ME", "03": "EPP", "05": "Demais"}


def filtrar_empresas(caminho_zip, saida, alvo):
    mantidos = 0
    with open(saida, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["cnpj_basico", "razao_social", "natureza", "porte"])
        for c in linhas_csv(caminho_zip):
            if len(c) >= 6 and c[0] in alvo:
                mantidos += 1
                w.writerow([c[0], c[1].strip(), c[2], PORTES.get(c[5], "N/I")])
    log(f"{os.path.basename(caminho_zip)}: {mantidos:,} empresas casadas")


def etapa_empresas(n):
    alvo = basicos()
    log(f"{len(alvo):,} CNPJs básicos para procurar")
    z = baixar(f"Empresas{n}.zip")
    filtrar_empresas(z, os.path.join(OUT, f"emp_{n}.csv"), alvo)
    os.remove(z)


def estimar(cnae, porte):
    seg, v = CNAES[cnae]
    i = {"ME": 0, "EPP": 1, "Demais": 2}.get(porte, 1)
    return seg, v[i]


def faixa(valor):
    for f in SEG["faixas"]:
        if f["max"] is None or valor < f["max"]:
            return f["id"]
    return 6


def montar(mes=None):
    info = json.load(open(os.path.join(OUT, "lista.json")))
    mes = mes or info["mes"]
    muni_zip = baixar("Municipios.zip")
    municipios = {c[0]: c[1].strip().title() for c in linhas_csv(muni_zip) if len(c) >= 2}
    empresas = {}
    for arq in glob.glob(os.path.join(OUT, "**", "emp_*.csv"), recursive=True):
        with open(arq, encoding="utf-8") as f:
            for l in csv.DictReader(f):
                empresas[l["cnpj_basico"]] = l
    linhas = []
    vistos = set()
    for arq in sorted(glob.glob(os.path.join(OUT, "**", "estab_*.csv"), recursive=True)):
        with open(arq, encoding="utf-8") as f:
            for e in csv.DictReader(f):
                if e["cnpj"] in vistos:
                    continue
                emp = empresas.get(e["cnpj_basico"], {})
                nat = emp.get("natureza", "")
                if nat.startswith("1"):  # administração pública: fora do público-alvo
                    continue
                vistos.add(e["cnpj"])
                porte = emp.get("porte", "N/I")
                seg, valor = estimar(e["cnae"], porte)
                d = e["data_inicio"]
                linhas.append({
                    "cnpj": e["cnpj"],
                    "razao_social": emp.get("razao_social", ""),
                    "nome_fantasia": e["nome_fantasia"],
                    "matriz": e["matriz"] == "True",
                    "cnae": e["cnae"],
                    "segmento": seg,
                    "porte": porte,
                    "natureza": nat,
                    "uf": e["uf"],
                    "municipio": municipios.get(e["cod_municipio"], e["cod_municipio"]),
                    "bairro": e["bairro"].title(),
                    "logradouro": e["logradouro"].title(),
                    "numero": e["numero"],
                    "complemento": e["complemento"],
                    "cep": e["cep"],
                    "telefone1": e["telefone1"],
                    "telefone2": e["telefone2"],
                    "email": e["email"],
                    "data_inicio": f"{d[:4]}-{d[4:6]}-{d[6:8]}" if re.fullmatch(r"\d{8}", d or "") and d > "18000000" else None,
                    "consumo_estimado": valor,
                    "faixa": faixa(valor),
                    "base_ref": mes,
                })
    log(f"Total final: {len(linhas):,} estabelecimentos")
    pasta = os.path.join(OUT, "pacote")
    partes = [linhas[i:i + PARTE] for i in range(0, len(linhas), PARTE)]
    cifrar([gzip.compress(json.dumps(p, ensure_ascii=False, separators=(",", ":")).encode(), 9) for p in partes], pasta)
    meta = {"base_ref": mes, "total": len(linhas), "partes": len(partes),
            "gerado_em": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "por_uf": {u: sum(1 for l in linhas if l["uf"] == u) for u in sorted(UFS)}}
    json.dump(meta, open(os.path.join(pasta, "meta.json"), "w"), indent=1)
    log(meta)


PARTE = 15000


def cifrar(blocos, pasta):
    """AES-256-GCM com chave aleatória, embrulhada com a chave pública RSA do repositório.
    Só a Edge Function do Supabase (que guarda a chave privada) consegue abrir."""
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    os.makedirs(pasta, exist_ok=True)
    pub = serialization.load_pem_public_key(open(os.path.join(RAIZ, "tools", "chave_publica.pem"), "rb").read())
    chave = AESGCM.generate_key(bit_length=256)
    for i, dados in enumerate(blocos):
        iv = os.urandom(12)
        open(os.path.join(pasta, f"parte_{i:03d}.bin"), "wb").write(iv + AESGCM(chave).encrypt(iv, dados, None))
    embrulho = pub.encrypt(chave, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
    open(os.path.join(pasta, "empresas.key"), "w").write(base64.b64encode(embrulho).decode())


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    os.makedirs(OUT, exist_ok=True)
    if cmd == "listar":
        listar()
    elif cmd == "estab":
        etapa_estab(int(sys.argv[2]))
    elif cmd == "empresas":
        etapa_empresas(int(sys.argv[2]))
    elif cmd == "montar":
        montar()
    else:
        sys.exit(__doc__)
