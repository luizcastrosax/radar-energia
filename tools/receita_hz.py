#!/usr/bin/env python3
"""Robô da Receita Federal para o Radar Horizontal (camisaria e fardamento).

Reaproveita o download, a leitura e a criptografia do robô do Radar Energia (tools/receita.py);
muda só o filtro (CNAEs de data/segmentos_hz.json) e o cálculo (potencial de peças por ano).
Aqui a administração pública ENTRA: prefeituras e secretarias compram por licitação.

Uso (GitHub Actions, um job por etapa):
  python tools/receita_hz.py listar
  python tools/receita_hz.py estab N
  python tools/receita_hz.py empresas N
  python tools/receita_hz.py montar
"""
import csv
import glob
import gzip
import json
import os
import re
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import receita as R  # noqa: E402

SEG = json.load(open(os.path.join(R.RAIZ, "data", "segmentos_hz.json"), encoding="utf-8"))
# CNAE -> (segmento, [ME, EPP, Demais])
CNAES = {c: (s, v) for s, d in SEG["segmentos"].items() for c, v in d["cnaes"].items()}
OUT = R.OUT


def filtrar_estab(caminho_zip, saida):
    total = mantidos = 0
    with open(saida, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(R.CAMPOS_EST)
        for c in R.linhas_csv(caminho_zip):
            total += 1
            if len(c) < 28 or c[19] not in R.UFS or c[5] != "02" or c[11] not in CNAES:
                continue
            mantidos += 1
            logradouro = " ".join(x for x in (c[13].strip(), c[14].strip()) if x)
            w.writerow([c[0] + c[1] + c[2], c[0], c[3] == "1", c[4].strip(), c[10], c[11],
                        logradouro, c[15].strip(), c[16].strip(), c[17].strip(), c[18].strip(),
                        c[19], c[20], R.tel(c[21], c[22]), R.tel(c[23], c[24]), c[27].strip().lower()])
    R.log(f"{os.path.basename(caminho_zip)}: {total:,} linhas, {mantidos:,} mantidas (Horizontal)")


def etapa_estab(n):
    z = R.baixar(f"Estabelecimentos{n}.zip")
    filtrar_estab(z, os.path.join(OUT, f"estab_{n}.csv"))
    os.remove(z)


def potencial(cnae, porte, natureza):
    seg, v = CNAES[cnae]
    publico = natureza.startswith("1")
    i = {"ME": 0, "EPP": 1, "Demais": 2}.get(porte, 2 if publico or natureza.startswith("3") else 1)
    return seg, v[i], publico


def faixa(valor):
    for f in SEG["faixas"]:
        if f["max"] is None or valor < f["max"]:
            return f["id"]
    return SEG["faixas"][-1]["id"]


def montar():
    info = json.load(open(os.path.join(OUT, "lista.json")))
    mes = info["mes"]
    muni_zip = R.baixar("Municipios.zip")
    municipios = {c[0]: c[1].strip().title() for c in R.linhas_csv(muni_zip) if len(c) >= 2}
    empresas = {}
    for arq in glob.glob(os.path.join(OUT, "**", "emp_*.csv"), recursive=True):
        with open(arq, encoding="utf-8") as f:
            for l in csv.DictReader(f):
                empresas[l["cnpj_basico"]] = l
    linhas, vistos, fora = [], set(), 0
    for arq in sorted(glob.glob(os.path.join(OUT, "**", "estab_*.csv"), recursive=True)):
        with open(arq, encoding="utf-8") as f:
            for e in csv.DictReader(f):
                if e["cnpj"] in vistos:
                    continue
                vistos.add(e["cnpj"])
                emp = empresas.get(e["cnpj_basico"], {})
                nat = emp.get("natureza", "")
                porte = emp.get("porte", "N/I")
                seg, valor, publico = potencial(e["cnae"], porte, nat)
                if not valor:  # porte pequeno demais para aquele segmento
                    fora += 1
                    continue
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
                    "publico": publico,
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
                    "potencial": valor,
                    "faixa": faixa(valor),
                    "base_ref": mes,
                })
    R.log(f"Total final: {len(linhas):,} estabelecimentos ({fora:,} fora do porte-alvo)")
    pasta = os.path.join(OUT, "pacote")
    partes = [linhas[i:i + R.PARTE] for i in range(0, len(linhas), R.PARTE)]
    R.cifrar([gzip.compress(json.dumps(p, ensure_ascii=False, separators=(",", ":")).encode(), 9) for p in partes], pasta)
    meta = {"base_ref": mes, "total": len(linhas), "partes": len(partes),
            "gerado_em": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "por_uf": {u: sum(1 for l in linhas if l["uf"] == u) for u in sorted(R.UFS)},
            "por_segmento": {s: sum(1 for l in linhas if l["segmento"] == s) for s in SEG["segmentos"]}}
    json.dump(meta, open(os.path.join(pasta, "meta.json"), "w"), indent=1, ensure_ascii=False)
    R.log(meta)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    os.makedirs(OUT, exist_ok=True)
    if cmd == "listar":
        R.listar()
    elif cmd == "estab":
        etapa_estab(int(sys.argv[2]))
    elif cmd == "empresas":
        R.etapa_empresas(int(sys.argv[2]))
    elif cmd == "montar":
        montar()
    else:
        sys.exit(__doc__)
