#!/usr/bin/env python3
"""Monta site/dados/contas.json a partir das bases em dados/brutos/ (veja baixar.sh).

Usa só a biblioteca padrão do Python. As mudanças de impostos não saem daqui: ficam em
site/dados/mudancas.json, escritas à mão a partir das leis, com a fonte de cada uma. A carga
tributária e as renúncias, que saem uma vez por ano em PDF e planilha, ficam em contexto.json.
"""
import csv
import io
import json
import re
import unicodedata
import zipfile
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree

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
def anos_prontos(anos):
    """Tira o ano novo enquanto ele está quase vazio: em janeiro ainda não há orçamento aprovado nem gasto."""
    def totais(ano):
        t = [0.0, 0.0]
        for r in ler(BRUTOS / 'orcamento' / f'{ano}.zip'):
            t[0] += num(r[INICIAL])
            t[1] += num(r[PAGO])
        return t
    novo, anterior = totais(anos[-1]), totais(anos[-2])
    pronto = novo[0] > 0.5 * anterior[0] and novo[1] > 0.03 * anterior[1]
    return anos if pronto else anos[:-1]


# "Encargos especiais" aberto pelo nome da ação. A ordem importa: a primeira regra que serve fica com a linha.
ENCARGOS = [(n, re.compile(p)) for n, p in [
    ('Sentenças judiciais', r'SENTENCA|PRECATORIO|ART\. 100 DA CONSTITUICAO'),
    ('Repasses a estados e municípios', r'^TRANSFERENCIA A ESTADOS'),
    # Mudaram de função em 2025. Aqui ficam sempre na Previdência, para a série não quebrar
    ('Previdência social', r'^PENSOES MILITARES'),
    ('Subsídio aos combustíveis', r'SUBVENCAO.*(DIESEL|COMBUSTIVEIS|GAS LIQUEFEITO)'),
    ('Crédito para Norte, Nordeste e Centro-Oeste', r'SETORES PRODUTIVOS D|FUNDO DE DESENVOLVIMENTO D[AO] (NORDESTE|AMAZONIA|CENTRO)'),
    ('Outros subsídios e seguros', r'SUBVENCAO|PROAGRO|GARANTIA DA ATIVIDADE AGROPECUARIA|^AUXILIO A CONTA|SEGURO DE CREDITO|FINANCIAMENTO HABITACIONAL|SISTEMA FINANCEIRO DA HAB|VARIACOES SALARIAIS'),
    ('Fundos garantidores e capital de empresas', r'INTEGRALIZACAO|PARTICIPACAO DA UNIAO|FUNDO SOCIAL - FS'),
    ('Compensações e indenizações', r'COMPENSACAO|INDENIZAC|RESSARCIMENTO|PETROLEO BRASILEIRO|ATUALIZACAO MONETARIA DOS RECURSOS DO FUNDO DE GARANTIA|BENEFICIOS DE LEGISLACAO ESPECIAL'),
    ('Outros encargos', r'CAMPANHA ELEITORAL'),
    ('Empréstimos do governo', r'^FINANCIAMENTO|EMPRESTIMO|CONCESSAO DE FINANCIAMENTOS'),
]]
NOMES_FUNCAO = {'Ciência e Tecnologia': 'Ciência e tecnologia'}


def area(r):
    """Área em linguagem comum. 'Encargos especiais' junta coisas muito diferentes: aqui ela é aberta."""
    grupo, funcao, sub = r['CÓDIGO GRUPO DE DESPESA'], r['NOME FUNÇÃO'], r['CÓDIGO SUBFUNÇÃO']
    if funcao == 'Encargos especiais':
        # Pelo grupo, e não pela subfunção: a cobertura do prejuízo do Banco Central também é dívida
        if grupo in ('2', '6'):
            return 'Juros da dívida' if grupo == '2' else 'Amortização da dívida'
        if sub in ('845', '847'):
            return 'Repasses a estados e municípios'
        nome = sem_acento(r['NOME AÇÃO'])
        return next((n for n, p in ENCARGOS if p.search(nome)), 'Outros encargos')
    return NOMES_FUNCAO.get(funcao, funcao)


def dono_principal(por_orgao):
    """Órgão que responde pela ação, ou 'Vários órgãos' se nenhum tem 80% dela."""
    maior = max(por_orgao, key=por_orgao.get)
    return maior if por_orgao[maior] >= 0.8 * sum(por_orgao.values()) else 'Vários órgãos'


def itens_dos_encargos(ano):
    """As maiores ações de cada parte de 'Encargos especiais' no ano: código, nome, autorizado e pago."""
    partes = {n for n, _ in ENCARGOS} - {'Repasses a estados e municípios', 'Previdência social'}
    P = defaultdict(lambda: defaultdict(lambda: [0.0, 0.0]))
    nomes = {}
    for r in ler(BRUTOS / 'orcamento' / f'{ano}.zip'):
        if r['NOME FUNÇÃO'] == 'Encargos especiais' and (parte := area(r)) in partes:
            v = P[parte][r['CÓDIGO AÇÃO']]
            nomes[r['CÓDIGO AÇÃO']] = r['NOME AÇÃO']
            v[0] += num(r[ATUAL])
            v[1] += num(r[PAGO])
    return {p: [[c, nomes[c], mi(v[0]), mi(v[1])] for c, v in sorted(X.items(), key=lambda i: -max(i[1]))[:6]] for p, X in P.items()}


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
# Tabela IV do relatório mensal da Receita Federal: arrecadação por tributo em cada ano, em milhões.
# Cada linha da tabela que entra na página, na grafia do relatório (basta o começo).
TRIBUTOS = {
    'IMPOSTO SOBRE IMPORTACAO': 'Imposto de Importação',
    'I.P.I-TOTAL': 'IPI',
    'I.RENDA-PESSOA FISICA': 'Imposto de Renda das pessoas (declaração)',
    'I.RENDA-PESSOA JURIDICA': 'Imposto de Renda das empresas',
    'I.R.R.F-RENDIMENTOS DO TRABALHO': 'Imposto de Renda retido sobre salários',
    'I.R.R.F-RENDIMENTOS DE CAPITAL': 'Imposto de Renda sobre investimentos, remessas e outros',
    'I.R.R.F-RENDIMENTOS DE RESIDENTES': 'Imposto de Renda sobre investimentos, remessas e outros',
    'I.R.R.F-OUTROS': 'Imposto de Renda sobre investimentos, remessas e outros',
    'IOF': 'IOF',
    'ITR': 'Outros tributos e taxas',
    'COFINS': 'Cofins',
    'CONTRIBUICAO PARA O PIS': 'PIS/Pasep',
    'CSLL': 'CSLL',
    'CIDE': 'CIDE dos combustíveis',
    'CONTRIBUICAO PARA O FUNDAF': 'Outros tributos e taxas',
    'PSS': 'Contribuição de servidores',
    'OUTRAS RECEITAS ADMINISTRADAS': 'Outros tributos e taxas',
    'RECEITA PREVIDENCIARIA': 'Contribuição ao INSS',
}
TOTAL_RECEITA = 'ADMINISTRADAS PELA RFB'
MESES = ('JANEIRO', 'FEVEREIRO', 'MARCO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO')
X = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'


def planilha(caminho, titulo):
    """Linhas da aba que tem o título pedido, cada uma como {coluna: valor em texto}."""
    with zipfile.ZipFile(caminho) as z:
        textos = [''.join(t.text or '' for t in s.iter(X + 't')) for s in ElementTree.fromstring(z.read('xl/sharedStrings.xml'))]
        for aba in (n for n in z.namelist() if n.startswith('xl/worksheets/sheet')):
            linhas = []
            for r in ElementTree.fromstring(z.read(aba)).iter(X + 'row'):
                celulas = {}
                for c in r.iter(X + 'c'):
                    v = c.find(X + 'v')
                    if v is not None:
                        celulas[re.sub(r'\d', '', c.get('r'))] = (textos[int(v.text)] if c.get('t') == 's' else v.text).strip()
                linhas.append(celulas)
            if any(titulo in l.values() for l in linhas[:6]):
                return linhas
    raise SystemExit(f'{caminho.name}: não achei a {titulo}')


def receitas(anos):
    """Por ano e tributo, em reais, e o último mês publicado. Para se a soma não der o total da Receita."""
    linhas = planilha(BRUTOS / 'arrecadacao.xlsx', 'TABELA IV')
    titulos = next(l for l in linhas if '2019' in l.values())
    coluna = {int(v[:4]): c for c, v in titulos.items() if v[:4].isdigit() and int(v[:4]) in anos}
    saida, total = {a: defaultdict(float) for a in coluna}, {}
    for l in linhas:
        nome = sem_acento(l.get('A', ''))
        tributo = next((t for inicio, t in TRIBUTOS.items() if nome.startswith(inicio)), None)
        for a, c in coluna.items():
            if tributo:
                saida[a][tributo] += float(l.get(c) or 0) * 1e6
            elif nome.startswith(TOTAL_RECEITA):
                total[a] = float(l[c]) * 1e6
    for a in coluna:
        if abs(sum(saida[a].values()) / total[a] - 1) > 0.001:
            raise SystemExit(f'Receitas de {a}: a soma dos tributos não bate com o total da Receita Federal')
    nota = next((m[1] for l in linhas for v in l.values() if (m := re.match(r'\(\*\) ATE (\w+)', sem_acento(v)))), 'DEZEMBRO')
    return saida, f'{max(coluna)}-{MESES.index(nota) + 1:02d}'


# ---------- transparência ----------
TIPO_EMENDA = {
    'Emenda Individual - Transferências com Finalidade Definida': 'Individuais',
    'Emenda Individual - Transferências Especiais': 'Pix (transferências especiais)',
    'Emenda de Bancada': 'De bancada',
    'Emenda de Comissão': 'De comissão',
    'Emenda de Relator': 'De relator',
}


def emendas(atual):
    """Por ano e tipo; no último ano com verba reservada, também por área e por estado: [reservado, pago]."""
    E = defaultdict(lambda: defaultdict(lambda: [0.0, 0.0]))
    areas, estados = defaultdict(lambda: [0.0, 0.0]), defaultdict(lambda: [0.0, 0.0])
    linhas = [r for r in ler(BRUTOS / 'emendas.zip') if r['Ano da Emenda'] <= str(atual)]
    def reservado(ano):
        return sum(num(r['Valor Empenhado']) for r in linhas if r['Ano da Emenda'] == str(ano))
    if reservado(atual) < 0.02 * reservado(atual - 1):
        atual -= 1
    linhas = [r for r in linhas if r['Ano da Emenda'] <= str(atual)]
    for r in linhas:
        destinos = [E[r['Ano da Emenda']][TIPO_EMENDA[r['Tipo de Emenda']]]]
        if r['Ano da Emenda'] == str(atual):
            destinos += [areas[r['Nome Função']], estados[r['UF'].strip().upper()]]
        empenhado, pago = num(r['Valor Empenhado']), num(r['Valor Pago']) + num(r['Valor Restos A Pagar Pagos'])
        for e in destinos:
            e[0] += empenhado
            e[1] += pago
    def em_milhoes(d):
        return {k: [mi(x) for x in v] for k, v in sorted(d.items(), key=lambda i: -i[1][0])}
    return {a: {t: [mi(x) for x in v] for t, v in d.items()} for a, d in sorted(E.items())}, em_milhoes(areas), em_milhoes(estados)


# ---------- contas públicas (Banco Central, % do PIB) ----------
def contas_publicas():
    """Valor de dezembro de cada ano e o último mês publicado: [dívida, resultado sem juros, juros, resultado final].

    No Banco Central, resultado positivo é déficit. O sinal original é mantido.
    """
    series = []
    for cod in (13762, 5793, 5760, 5727):
        linhas = json.loads((BRUTOS / f'bcb_{cod}.json').read_text())
        series.append({f"{l['data'][6:]}-{l['data'][3:5]}": float(l['valor']) for l in linhas})
    meses = sorted(set.intersection(*(set(s) for s in series)))
    escolhidos = [m for m in meses if m.endswith('-12')]
    if meses[-1] not in escolhidos:
        escolhidos.append(meses[-1])
    return {'mes': meses[-1], 'anos': {m[:4]: [s[m] for s in series] for m in escolhidos}}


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
    anos = anos_prontos(sorted(int(p.stem) for p in (BRUTOS / 'orcamento').glob('*.zip')))
    atual = anos[-1]
    mes_ipca, fator = fatores_ipca()
    areas, orgaos, acoes, grupos = despesas(anos)
    rec, ultima_rec = receitas([a for a in anos if a >= 2019])
    mes_cartao, cart = cartao()
    emendas_ano, emendas_area, emendas_uf = emendas(atual)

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

    data = data_do_zip(BRUTOS / 'orcamento' / f'{atual}.zip')
    dados = {
        'atualizado': data,
        'parcial': data[:4] == str(atual),
        'ultima_receita': ultima_rec,
        'mes_ipca': f'{mes_ipca[:4]}-{mes_ipca[4:]}',
        'fator': {str(a): round(fator.get(str(a), 1), 5) for a in anos},
        'anos': anos,
        # [inicial, atual, empenhado, pago], em milhões de reais da época
        'areas': {a: {k: [mi(x) for x in v] for k, v in areas[a].items()} for a in anos},
        'grupos': {a: {k: [mi(x) for x in v] for k, v in grupos[a].items()} for a in anos},
        'encargos': itens_dos_encargos(atual),
        'orgaos': lista_orgaos,
        'quedas': todas[:40],
        'altas': todas[-40:][::-1],
        'receitas': {a: {k: mi(v) for k, v in rec[a].items()} for a in sorted(rec)},
        'emendas': emendas_ano,
        'emendas_area': emendas_area,
        'emendas_uf': emendas_uf,
        'contas_publicas': contas_publicas(),
        'mes_cartao': mes_cartao,
        'cartao': cart,
    }
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(dados, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{SAIDA.relative_to(RAIZ)}: {SAIDA.stat().st_size / 1024:.0f} KB, orçamento até {dados["atualizado"]}')


if __name__ == '__main__':
    main()
