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
c = json.loads((RAIZ / 'site/dados/contexto.json').read_text())
OFICIAL = re.compile(r'https://([\w.-]+\.(gov|leg|jus)\.br|agenciabrasil\.ebc\.com\.br)/')
erros = []


def conferir(ok, texto):
    print(('ok    ' if ok else 'ERRO  ') + texto)
    if not ok:
        erros.append(texto)


def rreo(ano, anexo):
    arq = RAIZ / f'dados/brutos/rreo_{ano}_{anexo}.json'
    return json.loads(arq.read_text())['items'] if arq.exists() else []


# 1. Despesa contra o relatório fiscal do Tesouro (RREO, anexo 2) do último ano fechado que já saiu
ano = next((str(a) for a in reversed(d['anos']) if rreo(a, '01') and rreo(a, '02')), str(d['anos'][-2]))
FUNCOES = {'Saúde': 'Saúde', 'Educação': 'Educação', 'Defesa Nacional': 'Defesa nacional', 'Assistência Social': 'Assistência social'}
for oficial, nossa in FUNCOES.items():
    t = sum(i['valor'] for i in rreo(ano, '02') if i['conta'] == oficial and i['coluna'].startswith('DESPESAS EMPENHADAS ATÉ')) / 1e6
    v = d['areas'][ano][nossa][2]
    conferir(t > 0 and abs(v / t - 1) < 0.01, f'{oficial} {ano}: site {v / 1e3:.1f} bi, Tesouro {t / 1e3:.1f} bi')

for conta, nossa in {('JurosEEncargosDaDivida',): 'Juros da dívida', ('AmortizacaoDaDivida', 'AmortizacaoRefinanciamentoDaDivida'): 'Amortização da dívida'}.items():
    t = sum(i['valor'] for i in rreo(ano, '01') if i['cod_conta'] in conta and i['coluna'].startswith('DESPESAS PAGAS')) / 1e6
    v = d['areas'][ano][nossa][3]
    conferir(t > 0 and abs(v / t - 1) < 0.01, f'{nossa} {ano}: site {v / 1e3:.1f} bi pagos, Tesouro {t / 1e3:.1f} bi')

# 2. Receita contra o RREO, anexo 1. O Tesouro desconta restituições e a Receita Federal não: aceita até 8% de diferença
CONTAS = {'ReceitaTributaria', 'ReceitaDeContribuicoes', 'ReceitaTributariaIntra', 'ReceitaDeContribuicoesIntra'}
t = sum(i['valor'] for i in rreo(ano, '01') if i['cod_conta'] in CONTAS and i['coluna'].startswith('Até o Bimestre')) / 1e6
v = sum(d['receitas'][ano].values())
conferir(t > 0 and abs(v / t - 1) < 0.08, f'Tributos {ano}: site {v / 1e3:.0f} bi, Tesouro {t / 1e3:.0f} bi')
# Valores de 2025 lidos à mão no relatório da Receita Federal: pega linha trocada ou mês faltando
for nome, bi in {'Cofins': 451.7, 'PIS/Pasep': 122.2, 'CSLL': 184.7, 'IOF': 85.4, 'Contribuição ao INSS': 727.8}.items():
    v = d['receitas']['2025'][nome] / 1e3
    conferir(abs(v / bi - 1) < 0.01, f'{nome} 2025: site {v:.1f} bi, Receita Federal {bi} bi')

# 3. Coerência interna
for a, r in d['receitas'].items():
    outros = r['Outros tributos e taxas'] / sum(r.values())
    conferir(outros < 0.04, f'Receitas {a}: {outros:.1%} em outros tributos e taxas')
for a in map(str, d['anos']):
    s1, s2 = (sum(x[3] for x in d[k][a].values()) for k in ('areas', 'grupos'))
    conferir(abs(s1 - s2) < 5, f'Despesa paga {a}: soma por área = soma por grupo')
conferir(all(0 < c[1] < c[0] for c in d['cartao'].values()), 'Cartão: parte sigilosa menor que o total')

for nome in ('emendas_area', 'emendas_uf'):
    s1, s2 = sum(v[0] for v in d[nome].values()), sum(v[0] for v in d['emendas'][max(d['emendas'])].values())
    conferir(abs(s1 - s2) < 3, f'Emendas do ano: soma de {nome} = soma por tipo')

# "Encargos especiais" aberto: o que sobra sem explicação precisa ser pouco, e as partes não passam da área
for a in map(str, d['anos']):
    resto = d['areas'][a].get('Outros encargos', [0] * 4)[3]
    total = sum(v[3] for k, v in d['areas'][a].items() if k != 'Amortização da dívida')
    conferir(resto / total < 0.005, f'Outros encargos {a}: {resto / 1e3:.1f} bi, {resto / total:.2%} do gasto')
for parte, itens in d['encargos'].items():
    area = d['areas'][str(d['anos'][-1])][parte]
    conferir(sum(i[2] for i in itens) <= area[1] + 1 and sum(i[3] for i in itens) <= area[3] + 1, f'{parte}: itens cabem no total')

# 4. Contas públicas: resultado sem juros + juros = resultado final
for a, (divida, sem_juros, juros, final) in d['contas_publicas']['anos'].items():
    conferir(abs(sem_juros + juros - final) < 0.05 and 30 < divida < 150, f'Contas públicas {a}: {sem_juros} + {juros} = {final}% do PIB; dívida {divida}%')

# 5. Carga tributária e renúncias (digitadas à mão)
carga, ren = c['carga'], c['renuncias']
ultima = carga['Brasil'][-1]
for parte in ('esferas', 'bases'):
    conferir(abs(sum(carga[parte].values()) - ultima) < 0.05, f'Carga tributária: soma de {parte} = {ultima}% do PIB')
conferir(sum(v for _, v in ren['itens']) < ren['total'], 'Renúncias: os maiores itens cabem no total')
conferir([v for _, v in ren['itens']] == sorted((v for _, v in ren['itens']), reverse=True), 'Renúncias em ordem')
conferir(OFICIAL.match(carga['url']) and OFICIAL.match(ren['url']), 'Carga e renúncias: fonte oficial')

# 6. Mudanças de impostos: campos, fontes e validade da conferência
CAMPOS = ('ano', 'sentido', 'quem', 'titulo', 'depois', 'texto', 'quando', 'situacao', 'norma', 'url')
for x in m['mudancas']:
    faltam = [c for c in CAMPOS if not x.get(c)]
    conferir(not faltam, f'{x.get("titulo")}: campos completos {faltam or ""}')
    conferir(x['sentido'] in ('sobe', 'novo', 'desce', 'acaba', 'aberto') and set(x['quem']) <= {'pessoas', 'consumo', 'empresas'}, f'{x["titulo"]}: categorias válidas')
    conferir(all(OFICIAL.match(u) for u in [x['url'], *(u for _, u in x.get('mais', []))]), f'{x["titulo"]}: fonte oficial')
for x in m['mudancas']:
    if x.get('inicio'):
        i = date.fromisoformat(x['inicio'])
        mes = ('janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro')[i.month - 1]
        conferir(x['quando'] == '2027' or mes in x['quando'], f'{x["titulo"]}: data de início bate com o texto')
conferir(all(OFICIAL.match(u) for _, u in m['aviso']['fontes']), 'Aviso do topo: fontes oficiais')
titulos = [(x['ano'], x['titulo']) for x in m['mudancas']]
conferir(len(titulos) == len(set(titulos)), 'Nenhuma mudança repetida')
for nome in ('cbs_faixas', 'seletivo', 'boatos'):
    linhas = m[nome].get('linhas') or m[nome]['itens']
    conferir(OFICIAL.match(m[nome]['url']) and all(len(l) == 2 and all(l) for l in linhas), f'{nome}: {len(linhas)} linhas completas, com fonte oficial')
for nome, a in m['cbs_faixas']['linhas']:
    conferir(a in ('zero', '4,16%', '5,2%', '6,24%', '7,28%', '10,4%'), f'CBS de {nome}: {a} é a alíquota-padrão com um desconto da lei')
conferir(all(len(x) == 3 and all(x) for x in m['correcoes']), 'Correções completas')
dias = (date.today() - date.fromisoformat(m['conferido_em'])).days
if dias > 60:
    print(f'AVISO  mudancas.json foi conferido há {dias} dias: revise as normas')

print(f'\n{len(erros)} erro(s)')
sys.exit(bool(erros))
