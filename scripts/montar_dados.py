#!/usr/bin/env python3
"""Monta contas.json, emendas.json e cidades/ em site/dados/ a partir das bases em dados/brutos/ (veja baixar.sh).

Usa só a biblioteca padrão do Python. As mudanças de impostos não saem daqui: ficam em
site/dados/mudancas.json, escritas à mão a partir das leis, com a fonte de cada uma. A carga
tributária e as renúncias, que saem uma vez por ano em PDF e planilha, ficam em contexto.json.
"""
import csv
import hashlib
import io
import json
import re
import unicodedata
import zipfile
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from html import unescape
from pathlib import Path
from xml.etree import ElementTree

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS = RAIZ / 'dados' / 'brutos'
BASES = RAIZ / 'site' / 'dados' / 'bases.json'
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


# ---------- quem mandou e quem recebeu cada emenda ----------
COMISSOES = {
    'COM. AGRICULTURA E REFORMA AGRARIA': 'Agricultura',
    'COM. AGRICULTURA PEC ABAST D. RURAL': 'Agricultura',
    'COM. DA SAUDE': 'Saúde',
    'COM. DE INTEGRACAO NACIONAL E DES. REGIONAL': 'Integração Nacional',
    'COM. DE PREVI., ASSIS. SOCI, INFAN., ADOL. E FAMIL': 'Previdência e Família',
    'COM. DESENV REGIONAL E TURISMO': 'Desenvolvimento Regional',
    'COM. DESENV. URBANO': 'Desenvolvimento Urbano',
}
MINUSCULAS = {'da', 'das', 'de', 'do', 'dos', 'e', 'em', 'para', 'a', 'o'}


def titulo(s):
    palavras = re.sub(r'\s+', ' ', s.strip()).lower().split(' ')
    return ' '.join(p if i and p in MINUSCULAS else re.sub(r"(^|[-('])(\w)", lambda m: m[1] + m[2].upper(), p) for i, p in enumerate(palavras))


def nome_do_autor(cod, nomes, ufs):
    """Nome legível. Quando a vaga trocou de dono, a base traz os dois nomes: mostra ambos."""
    n = max(nomes, key=lambda x: ('(' in x, len(x), x))
    if n.startswith('BANCADA '):
        return next(f'Bancada: {u}' for u in ufs if re.fullmatch(r'BANCADA D[AEO] ' + sem_acento(u), n))
    if n.startswith('COM. '):
        casa = {'5': ' (Câmara)', '6': ' (Senado)'}.get(cod[0], '')
        return f'Comissão de {COMISSOES.get(n, titulo(n[5:]))}{casa}'
    if m := re.match(r'(.+?) \(EX-PARLAMENTAR (.+?),', n):
        return f'{titulo(m[1])} (antes, {titulo(m[2])})'
    return titulo(n)


def quem_recebeu(r):
    """Tipo de recebedor em palavras simples. Nome de pessoa física não vai para o site."""
    nat, nome = r['Natureza Jurídica'], sem_acento(r['Favorecido'])
    if r['Tipo Favorecido'].startswith('Pessoa F'):
        return 'Pessoas físicas'
    if nat.startswith('Empresário (Individual)'):
        return 'Empresários individuais'
    if nat.startswith('Fundo Público'):
        return 'Fundo de saúde' if 'SAUDE' in nome else 'Fundo de assistência social' if 'ASSIS' in nome or 'SOCIAL' in nome else titulo(r['Favorecido'])
    if nat == 'Município':
        return 'Prefeitura'
    if nat == 'Estado ou Distrito Federal':
        return 'Governo, caixa geral'
    return titulo(r['Favorecido'])


def emendas_detalhe(atual):
    """emendas.json: cada autor, quanto reservou e onde. cidades/UF.json: cada cidade, quanto recebeu e de quem.

    Valores em milhares de reais da época, por ano da emenda: o último e o anterior."""
    anos = [str(atual - 1), str(atual)]
    ufs = [u['nome'] for u in json.loads((SAIDA.parent / 'estados.json').read_text())['ufs'].values()]
    mil = lambda v: round(v / 1e3)
    maiores = lambda d, n: [[k, mil(v)] for k, v in sorted(d.items(), key=lambda i: (-i[1], str(i[0])))[:n] if v >= 500]
    nomes, valores = defaultdict(set), defaultdict(lambda: {a: [0.0] * 3 for a in anos})
    areas = defaultdict(lambda: defaultdict(float))
    for r in ler(BRUTOS / 'emendas.zip'):
        a, cod = r['Ano da Emenda'], r['Código do Autor da Emenda']
        if a not in anos:
            continue
        nomes[cod].add(r['Nome do Autor da Emenda'])
        empenhado = num(r['Valor Empenhado'])
        v = valores[cod][a]
        v[0] += empenhado
        v[1] += num(r['Valor Pago']) + num(r['Valor Restos A Pagar Pagos'])
        v[2] += empenhado if 'Especiais' in r['Tipo de Emenda'] else 0
        areas[cod][r['Nome Função']] += empenhado
    destinos = defaultdict(lambda: defaultdict(float))
    total, de, para = defaultdict(lambda: [0.0, 0.0]), defaultdict(lambda: defaultdict(float)), defaultdict(lambda: defaultdict(float))
    membro = next(i for i, n in enumerate(zipfile.ZipFile(BRUTOS / 'emendas.zip').namelist()) if 'PorFavorecido' in n)
    for r in ler(BRUTOS / 'emendas.zip', membro):
        a = r['Código da Emenda'][:4]
        if a not in anos:
            continue
        v, uf, cod = num(r['Valor Recebido']), r['UF Favorecido'].strip(), r['Código do Autor da Emenda']
        cidade = titulo(r['Município Favorecido'])
        if len(uf) != 2 or uf == '-1' or not cidade:
            uf, cidade = '', 'Sem informação'
        elif re.search(r'Estad(o ou|ual)', r['Natureza Jurídica']):
            cidade = 'Governo do estado' if uf != 'DF' else 'Governo do Distrito Federal'
        lugar = (uf, cidade)
        total[lugar][anos.index(a)] += v
        de[lugar][cod] += v
        para[lugar][quem_recebeu(r)] += v
        destinos[cod][lugar] += v
    rotulo = {cod: nome_do_autor(cod, n, ufs) for cod, n in nomes.items()}
    if len(set(rotulo.values())) != len(rotulo):
        raise SystemExit('emendas: dois autores com o mesmo nome')
    tipo = lambda n: 'bancada' if n.startswith('Bancada: ') else 'comissao' if n.startswith('Comissão') else 'parlamentar'
    autores = {
        rotulo[c]: {'tipo': tipo(rotulo[c]), 'anos': [[mil(x) for x in valores[c][a]] for a in anos], 'areas': maiores(areas[c], 4),
                    'destinos': [[*k, v] for k, v in maiores(destinos[c], 6)]}
        for c in sorted(nomes, key=lambda c: sem_acento(rotulo[c]))
    }
    escrever(SAIDA.parent / 'emendas.json', {
        'anos': [int(a) for a in anos], 'autores': autores,
        'recebido': [mil(sum(v[i] for v in total.values())) for i in (0, 1)],
        'sem_lugar': [mil(x) for x in total[('', 'Sem informação')]],
    })
    for uf in sorted({k[0] for k in total if k[0]}):
        lugares = sorted((k for k in total if k[0] == uf), key=lambda k: (not k[1].startswith('Governo'), sem_acento(k[1])))
        escrever(SAIDA.parent / 'cidades' / f'{uf}.json', {
            k[1]: {'anos': [mil(x) for x in total[k]], 'autores': len(de[k]), 'de': [[rotulo[c], v] for c, v in maiores(de[k], 6)], 'para': maiores(para[k], 4)}
            for k in lugares if sum(total[k]) >= 500
        })


def emendas_completo(atual):
    resumo = emendas(atual)
    emendas_detalhe(int(max(resumo[0])))
    return resumo


def escrever(caminho, dados):
    caminho.parent.mkdir(parents=True, exist_ok=True)
    caminho.write_text(json.dumps(dados, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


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


def meses_seguidos(meses):
    """Só até o primeiro buraco: em dezembro de 2026 a CGU publicou o cartão de dezembro sem o de novembro."""
    seguidos = []
    for m in sorted(meses):
        if seguidos and int(m[:4]) * 12 + int(m[4:]) != int(seguidos[-1][:4]) * 12 + int(seguidos[-1][4:]) + 1:
            print(f'AVISO  cartão: falta um mês entre {seguidos[-1]} e {m}; os dados param em {seguidos[-1]}')
            break
        seguidos.append(m)
    return seguidos


def cartao():
    C = defaultdict(lambda: [0.0, 0.0, 0])
    ultimo = ''
    for mes in meses_seguidos(p.stem for p in (BRUTOS / 'cartao').glob('*.zip')):
        arq = BRUTOS / 'cartao' / f'{mes}.zip'
        ultimo = mes
        c = C[arq.stem[:4]]
        c[2] += 1
        for r in ler(arq):
            v = num(r['VALOR TRANSAÇÃO'])
            c[0] += v
            if 'sigilo' in r['TRANSAÇÃO'].lower() or r['NOME PORTADOR'].strip().lower() == 'sigiloso':
                c[1] += v
    return f'{ultimo[:4]}-{ultimo[4:]}', {a: [mi(t), mi(s), n] for a, (t, s, n) in C.items()}


# ---------- outros Poderes (Tesouro, valor pago) ----------
PODERES = {
    'CD': 'Câmara dos Deputados', 'SF': 'Senado', 'TCU': 'Tribunal de Contas (TCU)',
    'STF': 'Supremo (STF)', 'STJ': 'Superior Tribunal de Justiça (STJ)', 'CNJ': 'Conselho Nacional de Justiça (CNJ)',
    'JF': 'Justiça Federal', 'JT': 'Justiça do Trabalho', 'JE': 'Justiça Eleitoral', 'JM': 'Justiça Militar',
    'JDFT': 'Justiça do Distrito Federal', 'MPU': 'Ministério Público da União', 'CNMP': 'Conselho do Ministério Público (CNMP)',
    'DPU': 'Defensoria Pública da União',
}
CONTRIBUICAO_PATRONAL = '09HB'


def tipo_de_gasto(grupo, acao):
    if acao == '0181':
        return 'Aposentadorias e pensões'
    if grupo.startswith('PESSOAL'):
        return 'Salários'
    if acao in ('2004', '212B'):
        return 'Plano de saúde e auxílios'
    if acao in ('0413', '4269'):
        return 'Partidos e eleições'
    return 'Obras e equipamentos' if grupo.startswith('INVEST') else 'Funcionamento'


def linhas_grandes(caminho):
    """Linhas da maior aba, como {título: valor}. A aba tem quase 200 MB: é lida aos pedaços."""
    with zipfile.ZipFile(caminho) as z:
        texto = z.read('xl/sharedStrings.xml').decode()
        textos = [unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>', s, re.S))) for s in re.findall(r'<si>(.*?)</si>', texto, re.S)]
        aba = max((i for i in z.infolist() if i.filename.startswith('xl/worksheets/sheet')), key=lambda i: i.file_size)
        celula = re.compile(r'<c r="([A-Z]+)\d+"([^>]*)>(?:<f[^>]*>.*?</f>|<f[^>]*/>)?<v>(.*?)</v>')
        titulos, resto = None, b''
        with z.open(aba) as f:
            while pedaco := f.read(1 << 22):
                *prontas, resto = (resto + pedaco).split(b'</row>')
                for linha in prontas:
                    c = {col: textos[int(v)] if 't="s"' in a else v for col, a, v in celula.findall(linha.decode())}
                    if titulos:
                        yield {titulos[k]: v for k, v in c.items() if k in titulos}
                    elif 'NO_ACAO' in c.values():
                        titulos = {k: v.strip() for k, v in c.items()}


def pago_no_ano(arq, ate):
    """{órgão: {tipo: reais}}, sentenças pagas e meses com pagamento, só até o mês pedido."""
    gasto, sentencas, meses = {}, 0.0, set()
    for r in linhas_grandes(arq):
        pago, mes = float(r.get('PAGAMENTOS_TOTAIS') or 0), int(r.get('ID_MES') or 0)
        if not pago or not 1 <= mes <= ate:
            continue
        orgao, acao = PODERES.get(r.get('PODER') or r.get('Poder_Orgao')), r.get('ACAO', '')
        if re.search('SENTENCA|PRECATORIO', r.get('NO_ACAO', '')):
            sentencas += pago
        elif orgao and acao != CONTRIBUICAO_PATRONAL:
            tipo = tipo_de_gasto(r['NO_GRUPO_DESPESA_NADE'], acao)
            gasto.setdefault(orgao, defaultdict(float))[tipo] += pago
            meses.add(mes)
    return gasto, sentencas, meses


def outros_poderes(anteriores):
    """Pago por ano, órgão e tipo de gasto, e o que saiu em sentenças contra a União.

    Ano sem planilha baixada continua como estava no contas.json. Mês ainda incompleto não entra.
    """
    P = anteriores or {'mes': '', 'anos': {}, 'sentencas': {}}
    catalogo, titulo = BRUTOS / 'pago' / 'catalogo.json', 'Despesas e Transferências da União - '
    if not catalogo.exists():
        return P
    publicado = {r['name'].strip()[-4:]: r['last_modified'][:7] for r in json.loads(catalogo.read_text())['result']['resources'] if r['name'].startswith(titulo)}
    arqs = sorted((BRUTOS / 'pago').glob('*.xlsx'))
    ate = [12 if publicado[a.stem][:4] > a.stem else int(publicado[a.stem][5:]) - 1 for a in arqs]
    with ProcessPoolExecutor() as varios:
        lidos = list(varios.map(pago_no_ano, arqs, ate))
    for arq, (gasto, sentencas, meses) in zip(arqs, lidos):
        if not meses:  # ano novo sem nenhum mês fechado
            continue
        if len(gasto) != len(PODERES) or meses != set(range(1, max(meses) + 1)):
            raise SystemExit(f'{arq.name}: faltam órgãos ou meses')
        P['anos'][arq.stem] = {o: {t: mi(v) for t, v in sorted(d.items(), key=lambda i: -i[1])} for o, d in gasto.items()}
        P['sentencas'][arq.stem] = mi(sentencas)
        P['mes'] = max(P['mes'], f'{arq.stem}-{max(meses):02d}')
    return P | {k: dict(sorted(P[k].items())) for k in ('anos', 'sentencas')}


# ---------- arrecadação dos estados (Siconfi, RREO anexo 3) ----------
def estados(anteriores):
    """ICMS, IPVA e imposto sobre herança em 12 meses, e a população. Só troca quando os 27 já publicaram."""
    periodos = defaultdict(dict)
    for arq in (BRUTOS / 'estados').glob('*.json'):
        ano, bim, _ = arq.stem.split('_')
        itens = [i for i in json.loads(arq.read_text())['items'] if i['coluna'] == 'TOTAL (ÚLTIMOS 12 MESES)']
        valor = {c: next((i['valor'] for i in itens if i['conta'] == c), 0) or 0 for c in ('ICMS', 'IPVA', 'ITCD')}
        if valor['ICMS'] > 0 and valor['IPVA'] > 0:
            periodos[f'{ano}-{int(bim) * 2:02d}'][itens[0]['uf']] = [*(mi(v) for v in valor.values()), itens[0]['populacao']]
    prontos = [p for p, d in periodos.items() if len(d) == 27]
    if not prontos or (anteriores and max(prontos) < anteriores['mes']):
        return anteriores
    return {'mes': max(prontos), 'uf': dict(sorted(periodos[max(prontos)].items()))}


def registrar_bases():
    """Tamanho e sha256 de cada arquivo baixado. Se um número mudar, o histórico do Git mostra qual arquivo da fonte mudou junto."""
    arqs = sorted(p for p in BRUTOS.rglob('*') if p.is_file() and p.suffix in ('.zip', '.xlsx', '.json'))
    linhas = [f' "{p.relative_to(BRUTOS)}": [{p.stat().st_size}, "{hashlib.sha256(p.read_bytes()).hexdigest()}"]' for p in arqs]
    BASES.write_text('{\n' + ',\n'.join(linhas) + '\n}\n')


def main():
    publicado = json.loads(SAIDA.read_text()) if SAIDA.exists() else {}
    anos = anos_prontos(sorted(int(p.stem) for p in (BRUTOS / 'orcamento').glob('*.zip')))
    atual = anos[-1]
    executor = ProcessPoolExecutor(1)
    futuro = executor.submit(emendas_completo, atual)  # a parte mais lenta corre ao lado das outras
    mes_ipca, fator = fatores_ipca()
    areas, orgaos, acoes, grupos = despesas(anos)
    rec, ultima_rec = receitas([a for a in anos if a >= 2019])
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

    emendas_ano, emendas_area, emendas_uf = futuro.result()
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
        'poderes': outros_poderes(publicado.get('poderes')),
        'estados': estados(publicado.get('estados')),
    }
    escrever(SAIDA, dados)
    registrar_bases()
    print(f'{SAIDA.relative_to(RAIZ)}: {SAIDA.stat().st_size / 1024:.0f} KB, orçamento até {dados["atualizado"]}')


if __name__ == '__main__':
    main()
