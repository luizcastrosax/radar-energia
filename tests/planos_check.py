"""Confere os limites do Google Ads nos textos de divulgacao/planos.js (títulos ≤30, descrições ≤90)."""
import json, re, subprocess, sys
js = open('divulgacao/planos.js', encoding='utf-8').read()
dados = json.loads(subprocess.run(['node', '-e', js.replace('window.PLANOS', 'globalThis.P') + ';console.log(JSON.stringify(P))'], capture_output=True, text=True, check=True).stdout)
erros = []
for k, p in dados.items():
    g = p['google']
    for t in g['titulos']:
        if len(t) > 30: erros.append(f'{k} título {len(t)}: {t}')
    for d in g['descricoes']:
        if len(d) > 90: erros.append(f'{k} descrição {len(d)}: {d}')
    if len(g['titulos']) < 3 or len(g['descricoes']) < 2: erros.append(f'{k}: poucos textos')
    print(k, 'títulos', [len(t) for t in g['titulos']], 'descrições', [len(d) for d in g['descricoes']])
print('ERROS:', erros or 'nenhum'); sys.exit(1 if erros else 0)
