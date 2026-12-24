#!/usr/bin/env python3
"""Monta site/dados/contas.json a partir das bases em dados/brutos/ (veja baixar.sh).

Usa só a biblioteca padrão do Python. As mudanças de impostos não saem daqui: ficam em
site/dados/mudancas.json, escritas à mão a partir das leis, com a fonte de cada uma.
"""
import csv
import io
import json
import re
import unicodedata
import zipfile
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS = RAIZ / 'dados' / 'brutos'
SAIDA = RAIZ / 'site' / 'dados' / 'contas.json'

INICIAL, ATUAL = 'ORÇAMENTO INICIAL (R$)', 'ORÇAMENTO ATUALIZADO (R$)'
EMPENHADO, PAGO = 'ORÇAMENTO EMPENHADO (R$)', 'ORÇAMENTO REALIZADO (R$)'


def num(s):
    return float(s.replace('.', '').replace(',', '.') or 0)


def ler(caminho, membro=0):
    with zipfile.ZipFile(caminho) as z:
        nome = z.namelist()[membro]
        with z.open(nome) as f:
            yield from csv.DictReader(io.TextIOWrapper(f, 'latin-1'), delimiter=';')


def data_do_zip(caminho):
    with zipfile.ZipFile(caminho) as z:
        a, m, d = z.infolist()[0].date_time[:3]
    return f'{a}-{m:02d}-{d:02d}'


def sem_acento(s):
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').upper()


def mi(v):
    """Milhões de reais, com uma casa: precisão de sobra para a página e arquivo pequeno."""
    return round(v / 1e6, 1)


# ---------- inflação ----------
def fatores_ipca():
    """Fator que leva a média de cada ano a preços do último mês publicado."""
    linhas = [l for l in json.loads((BRUTOS / 'ipca.json').read_text()) if re.fullmatch(r'\d{6}', l['D3C'])]
    indice = {l['D3C']: float(l['V']) for l in linhas if re.fullmatch(r'[\d.]+', l['V'])}
    ultimo = max(indice)
    por_ano = defaultdict(list)
    for mes, v in indice.items():
        por_ano[mes[:4]].append(v)
    return ultimo, {a: indice[ultimo] / (sum(v) / len(v)) for a, v in por_ano.items()}


# ---------- despesa ----------
NOMES_FUNCAO = {'Ciência e Tecnologia': 'Ciência e tecnologia'}


def area(r):
    """Área em linguagem comum. 'Encargos especiais' junta coisas muito diferentes: aqui ela é aberta."""
    grupo, funcao, sub = r['CÓDIGO GRUPO DE DESPESA'], r['NOME FUNÇÃO'], r['CÓDIGO SUBFUNÇÃO']
    if funcao == 'Encargos especiais':
        if sub in ('841', '842', '843', '844'):
            return 'Juros da dívida' if grupo == '2' else 'Amortização da dívida'
        if sub in ('845', '847'):
            return 'Repasses a estados e municípios'
        return 'Outros encargos'
    return NOMES_FUNCAO.get(funcao, funcao)


def dono_principal(por_orgao):
    """Órgão que responde pela ação, ou 'Vários órgãos' se nenhum tem 80% dela."""
    maior = max(por_orgao, key=por_orgao.get)
    return maior if por_orgao[maior] >= 0.8 * sum(por_orgao.values()) else 'Vários órgãos'


def despesas(anos):
    areas, orgaos, acoes, grupos = {}, {}, {}, {}
    for ano in anos:
        A = defaultdict(lambda: [0.0] * 4)
        O = defaultdict(lambda: [0.0] * 4)
        G = defaultdict(lambda: [0.0] * 4)
        X = defaultdict(lambda: [0.0] * 4)
        nomes, dono = {}, defaultdict(lambda: defaultdict(float))
        for r in ler(BRUTOS / 'orcamento' / f'{ano}.zip'):
            v = [num(r[c]) for c in (INICIAL, ATUAL, EMPENHADO, PAGO)]
            g = r['CÓDIGO GRUPO DE DESPESA']
            for D, k in ((A, area(r)), (G, r['NOME GRUPO DE DESPESA'])):
                for i in range(4):
                    D[k][i] += v[i]
            # Órgãos e ações: sem dívida e sem a reserva de contingência, que não são gasto de ninguém
            if g in ('2', '6', '9') or r['NOME FUNÇÃO'] == 'Reserva de contingência' or ano < anos[-1] - 1:
                continue
            org, cod = r['NOME ÓRGÃO SUPERIOR'], r['CÓDIGO AÇÃO']
            nomes[cod] = r['NOME AÇÃO']
            dono[cod][org] += v[0] + v[1]
            for i in range(4):
                O[org][i] += v[i]
                X[cod][i] += v[i]
        areas[ano], orgaos[ano], grupos[ano] = A, O, G
        acoes[ano] = {k: (nomes[k], dono_principal(dono[k]), v) for k, v in X.items()}
    return areas, orgaos, acoes, grupos


# ---------- receita ----------
# A ordem importa: a primeira regra que serve fica com a linha. Vale para os nomes usados desde 2019.
TRIBUTOS = [
    ('Imposto de Renda das empresas', r'^IRPJ'),
    ('Imposto de Renda retido sobre salários', r'^IRRF-TRABALHO'),
    ('Imposto de Renda das pessoas (declaração)', r'^IRPF'),
    ('Imposto de Renda sobre investimentos, remessas e outros', r'^IRRF|^ADICIONAL.*IMPOSTO.*RENDA'),
    ('IPI', r'^IPI|^IMP.*PRODUTOS INDUSTRIALIZADOS'),
    ('IOF', r'^IOF'),
    ('Imposto de Importação', r'^IMPOSTO SOBRE A IMPORT'),
    ('Imposto de Exportação', r'^IMPOSTO SOBRE A EXPORT'),
    ('Cofins', r'COFINS'),
    ('PIS/Pasep', r'PIS/PASEP|PIS-PASEP|PASEP'),
    ('CSLL', r'CSLL|SOCIAL SOBRE (O )?LUCRO'),
    ('Contribuição ao INSS', r'CONT[A-Z]*\.? ?PREV|P/O RGPS|RGPS'),
    ('Salário-educação', r'SALARIO-EDUCACAO'),
    ('CIDE', r'CIDE'),
    ('Contribuição de servidores e militares', r'SERVIDOR|CPSSS|SERV\.|PENS\.MILIT|RPPS|PENSAO MILITAR|PENSOES MILITARES|CIVIL'),
]
REGRAS = [(n, re.compile(p)) for n, p in TRIBUTOS]


def receitas(anos):
    saida, ultima = {}, ''
    for ano in anos:
        T = defaultdict(float)
        for r in ler(BRUTOS / 'receitas' / f'{ano}.zip'):
            v = num(r['VALOR REALIZADO'])
            d = r['DATA LANÇAMENTO']
            if len(d) == 10 and v:
                ultima = max(ultima, f'{d[6:]}-{d[3:5]}-{d[:2]}')
            origem = r['ORIGEM RECEITA']
            if r['CATEGORIA ECONÔMICA'].startswith('Receitas Correntes') and origem.startswith(('Impostos', 'Contribui')):
                nome = sem_acento(r['DETALHAMENTO'])
                T[next((n for n, p in REGRAS if p.search(nome)), 'Outros tributos e taxas')] += v
        saida[ano] = T
    return saida, ultima


# ---------- transparência ----------
TIPO_EMENDA = {
    'Emenda Individual - Transferências com Finalidade Definida': 'Individuais',
    'Emenda Individual - Transferências Especiais': 'Pix (transferências especiais)',
    'Emenda de Bancada': 'De bancada',
    'Emenda de Comissão': 'De comissão',
    'Emenda de Relator': 'De relator',
}


def emendas():
    E = defaultdict(lambda: defaultdict(lambda: [0.0, 0.0]))
    for r in ler(BRUTOS / 'emendas.zip'):
        e = E[r['Ano da Emenda']][TIPO_EMENDA[r['Tipo de Emenda']]]
        e[0] += num(r['Valor Empenhado'])
        e[1] += num(r['Valor Pago']) + num(r['Valor Restos A Pagar Pagos'])
    return {a: {t: [mi(x) for x in v] for t, v in d.items()} for a, d in sorted(E.items())}


def cartao():
    C = defaultdict(lambda: [0.0, 0.0, 0])
    ultimo = ''
    for arq in sorted((BRUTOS / 'cartao').glob('*.zip')):
        ultimo = arq.stem
        c = C[arq.stem[:4]]
        c[2] += 1
        for r in ler(arq):
            v = num(r['VALOR TRANSAÇÃO'])
            c[0] += v
            if 'sigilo' in r['TRANSAÇÃO'].lower() or r['NOME PORTADOR'].strip().lower() == 'sigiloso':
                c[1] += v
    return f'{ultimo[:4]}-{ultimo[4:]}', {a: [mi(t), mi(s), n] for a, (t, s, n) in C.items()}


def main():
    anos = sorted(int(p.stem) for p in (BRUTOS / 'orcamento').glob('*.zip'))
    atual = anos[-1]
    mes_ipca, fator = fatores_ipca()
    areas, orgaos, acoes, grupos = despesas(anos)
    anos_rec = [a for a in anos if a >= 2019]
    rec, ultima_rec = receitas(anos_rec)
    mes_cartao, cart = cartao()

    antes, agora = orgaos[atual - 1], orgaos[atual]
    lista_orgaos = [
        {'nome': o, 'antes': [mi(x) for x in antes.get(o, [0] * 4)], 'agora': [mi(x) for x in v]}
        for o, v in agora.items() if max(v[0], v[1]) > 1e6
    ]
    lista_orgaos.sort(key=lambda o: -o['agora'][1])

    todas = [
        {'cod': k, 'nome': n, 'orgao': o, 'inicial': mi(v[0]), 'atual': mi(v[1]), 'pago': mi(v[3])}
        for k, (n, o, v) in acoes[atual].items()
    ]
    todas.sort(key=lambda a: a['atual'] - a['inicial'])

    dados = {
        'atualizado': data_do_zip(BRUTOS / 'orcamento' / f'{atual}.zip'),
        'ultima_receita': ultima_rec,
        'mes_ipca': f'{mes_ipca[:4]}-{mes_ipca[4:]}',
        'fator': {str(a): round(fator[str(a)], 5) for a in anos},
        'anos': anos,
        # [inicial, atual, empenhado, pago], em milhões de reais da época
        'areas': {a: {k: [mi(x) for x in v] for k, v in areas[a].items()} for a in anos},
        'grupos': {a: {k: [mi(x) for x in v] for k, v in grupos[a].items()} for a in anos},
        'orgaos': lista_orgaos,
        'quedas': todas[:40],
        'altas': todas[-40:][::-1],
        'receitas': {a: {k: mi(v) for k, v in rec[a].items()} for a in anos_rec},
        'emendas': emendas(),
        'mes_cartao': mes_cartao,
        'cartao': cart,
    }
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(dados, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{SAIDA.relative_to(RAIZ)}: {SAIDA.stat().st_size / 1024:.0f} KB, orçamento até {dados["atualizado"]}')


if __name__ == '__main__':
    main()
