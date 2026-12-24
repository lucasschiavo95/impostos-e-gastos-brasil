#!/usr/bin/env python3
"""Confere site/dados/ antes de publicar. Sai com erro se algo não fechar."""
import json
import re
import sys
from datetime import date
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
d = json.loads((RAIZ / 'site/dados/contas.json').read_text())
m = json.loads((RAIZ / 'site/dados/mudancas.json').read_text())
erros = []


def conferir(ok, texto):
    print(('ok    ' if ok else 'ERRO  ') + texto)
    if not ok:
        erros.append(texto)


def rreo(anexo):
    return json.loads((RAIZ / f'dados/brutos/rreo_{anexo}.json').read_text())['items']


# 1. Despesa contra o relatório fiscal do Tesouro (RREO, anexo 2) do último ano fechado
ano = str(d['anos'][-2])
FUNCOES = {'Saúde': 'Saúde', 'Educação': 'Educação', 'Defesa Nacional': 'Defesa nacional', 'Assistência Social': 'Assistência social'}
for oficial, nossa in FUNCOES.items():
    t = sum(i['valor'] for i in rreo('02') if i['conta'] == oficial and i['coluna'].startswith('DESPESAS EMPENHADAS ATÉ')) / 1e6
    v = d['areas'][ano][nossa][2]
    conferir(t > 0 and abs(v / t - 1) < 0.01, f'{oficial} {ano}: site {v / 1e3:.1f} bi, Tesouro {t / 1e3:.1f} bi')

# 2. Receita contra o RREO, anexo 1. O Portal não traz tudo: aceita até 5% de diferença
CONTAS = {'ReceitaTributaria', 'ReceitaDeContribuicoes', 'ReceitaTributariaIntra', 'ReceitaDeContribuicoesIntra'}
t = sum(i['valor'] for i in rreo('01') if i['cod_conta'] in CONTAS and i['coluna'].startswith('Até o Bimestre')) / 1e6
v = sum(d['receitas'][ano].values())
conferir(t > 0 and abs(v / t - 1) < 0.05, f'Tributos {ano}: site {v / 1e3:.0f} bi, Tesouro {t / 1e3:.0f} bi')

# 3. Coerência interna
for a, r in d['receitas'].items():
    outros = r['Outros tributos e taxas'] / sum(r.values())
    conferir(outros < 0.03, f'Receitas {a}: {outros:.1%} sem imposto identificado')
for a in map(str, d['anos']):
    s1, s2 = (sum(x[3] for x in d[k][a].values()) for k in ('areas', 'grupos'))
    conferir(abs(s1 - s2) < 5, f'Despesa paga {a}: soma por área = soma por grupo')
conferir(all(0 < c[1] < c[0] for c in d['cartao'].values()), 'Cartão: parte sigilosa menor que o total')

# 4. Mudanças de impostos: campos, fontes e validade da conferência
CAMPOS = ('ano', 'sentido', 'quem', 'titulo', 'depois', 'texto', 'quando', 'situacao', 'norma', 'url')
for x in m['mudancas']:
    faltam = [c for c in CAMPOS if not x.get(c)]
    conferir(not faltam, f'{x.get("titulo")}: campos completos {faltam or ""}')
    conferir(x['sentido'] in ('sobe', 'novo', 'desce', 'acaba', 'aberto') and set(x['quem']) <= {'pessoas', 'consumo', 'empresas'}, f'{x["titulo"]}: categorias válidas')
    conferir(re.match(r'https://([\w.-]+\.(gov|leg|jus)\.br|agenciabrasil\.ebc\.com\.br)/', x['url']) is not None, f'{x["titulo"]}: fonte oficial')
dias = (date.today() - date.fromisoformat(m['conferido_em'])).days
if dias > 60:
    print(f'AVISO  mudancas.json foi conferido há {dias} dias: revise as normas')

print(f'\n{len(erros)} erro(s)')
sys.exit(bool(erros))
