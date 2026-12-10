#!/usr/bin/env python3
"""Gera as tabelas de medidas padronizadas da T-Shirt Horizontal (mesmo visual do orçamento em PDF).

Fonte: data/medidas_hz.json  ->  saída: horizontal/medidas/<pdf>
Uso: python tools/medidas_hz.py
"""
import json
import os

from PIL import Image
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HZ = os.path.join(RAIZ, "horizontal")
DADOS = json.load(open(os.path.join(RAIZ, "data", "medidas_hz.json"), encoding="utf-8"))
AZUL, OURO, LINHA, FUNDO = HexColor("#102a5e"), HexColor("#c49228"), HexColor("#7c5cc4"), HexColor("#f6f3ea")
CONTATO = ["(82) 99625-4745", "lojashorizontal@outlook.com", "@horizontalmodapraia"]
W, H = A4


def fmt(v):
    return "" if v is None else (f"{v:.1f}".replace(".", ",") if v % 1 else str(int(v)))


def y(mm_topo):  # coordenada a partir do topo, como no jsPDF do app
    return H - mm_topo * mm


def moldura(c, nome):
    esc = os.path.join(HZ, "escudo-dourado.png")
    iw, ih = Image.open(esc).size
    w = 92 * mm
    c.drawImage(esc, 148 * mm, y(6) - w * ih / iw, w, w * ih / iw, mask="auto")
    c.setFillColor(AZUL); c.setFont("Helvetica", 9.5)
    for k, t in enumerate(CONTATO):
        c.drawString(20 * mm, y(20 + k * 4.6), t)
    c.setFont("Helvetica-Bold", 30); c.drawString(19 * mm, y(52), "Tabela de medidas")
    c.setFillColor(OURO); c.setFont("Helvetica", 15); c.drawString(20 * mm, y(61), nome)
    # rodapé
    sm = os.path.join(HZ, "escudo-dourado-sm.png")
    sw, sh = Image.open(sm).size
    c.drawImage(sm, 20 * mm, y(268) - 17 * mm * sh / sw, 17 * mm, 17 * mm * sh / sw, mask="auto")
    c.setFillColor(AZUL); c.setFont("Helvetica-Bold", 21); c.drawString(40 * mm, y(280), "Horizontal")
    c.setFillColor(OURO); c.setFont("Helvetica", 11); c.drawString(42 * mm, y(285.5), "Brazilian concept")
    c.setFillColor(AZUL); c.setFont("Helvetica", 9)
    c.drawRightString(190 * mm, y(281), "Maceió/AL"); c.drawRightString(190 * mm, y(285.5), "Brasil")


def tabela(c, t, topo):
    tam = t["tamanhos"]
    col0 = 62 if any(l["nome"] for l in t["linhas"]) else 20
    larg = (170 - col0) / len(tam)
    lh = 7.2
    c.setFillColor(AZUL); c.setFont("Helvetica-Bold", 12); c.drawString(20 * mm, y(topo), t["titulo"].upper())
    topo += 3
    c.setFillColor(AZUL); c.rect(20 * mm, y(topo + lh), 170 * mm, lh * mm, stroke=0, fill=1)
    c.setFillColor(white); c.setFont("Helvetica-Bold", 10)
    c.drawString(22 * mm, y(topo + 4.9), "Medida (cm)")
    for k, s in enumerate(tam):
        c.drawCentredString((20 + col0 + larg * k + larg / 2) * mm, y(topo + 4.9), s)
    topo += lh
    for n, l in enumerate(t["linhas"]):
        if n % 2:
            c.setFillColor(FUNDO); c.rect(20 * mm, y(topo + lh), 170 * mm, lh * mm, stroke=0, fill=1)
        c.setFillColor(OURO); c.setFont("Helvetica-Bold", 10)
        rot = (l["cod"] + "  " if l["cod"] else "")
        c.drawString(22 * mm, y(topo + 4.9), rot)
        c.setFillColor(AZUL); c.setFont("Helvetica", 9.5)
        c.drawString((22 + (5 if l["cod"] else 0)) * mm, y(topo + 4.9), l["nome"])
        c.setFont("Helvetica", 10)
        for k, v in enumerate(l["v"]):
            c.drawCentredString((20 + col0 + larg * k + larg / 2) * mm, y(topo + 4.9), fmt(v))
        topo += lh
        c.setStrokeColor(LINHA); c.setLineWidth(0.35); c.line(20 * mm, y(topo), 190 * mm, y(topo))
    return topo


def gerar(m):
    saida = os.path.join(HZ, "medidas", m["pdf"])
    c = canvas.Canvas(saida, pagesize=A4)
    c.setTitle(f"Tabela de medidas · {m['nome']} · T-Shirt Horizontal"); c.setAuthor("T-Shirt Horizontal")
    moldura(c, m["nome"])
    fig = os.path.join(HZ, "medidas", m["figura"])
    fw, fh = Image.open(fig).size
    ocupado = sum((len(t["linhas"]) + 1) * 7.2 + 12 for t in m["tabelas"])
    alt_max = 258 - 80 - ocupado - 8                 # espaço que sobra para a figura até o rodapé
    alt = min(105, alt_max); larg = alt * fw / fh
    if larg > 150:
        larg = 150; alt = larg * fh / fw
    c.drawImage(fig, (105 - larg / 2) * mm, y(70) - alt * mm, larg * mm, alt * mm)
    topo = 70 + alt + 10
    for t in m["tabelas"]:
        topo = tabela(c, t, topo) + 9
    c.setFillColor(AZUL); c.setFont("Helvetica", 9)
    c.drawString(20 * mm, y(topo), "Medidas em centímetros. Dica: compare com uma peça que você já usa, esticada sobre uma superfície plana.")
    c.showPage(); c.save()
    print("ok", saida, f"figura {alt:.0f} mm")


if __name__ == "__main__":
    for m in DADOS["modelos"]:
        gerar(m)
