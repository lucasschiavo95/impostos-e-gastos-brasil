#!/usr/bin/env python3
"""Segunda contagem: refaz os números a partir dos arquivos brutos, por outro caminho, e compara com site/dados/.

Não importa nada do montar_dados.py. As contas são feitas em SQL, com valores inteiros em centavos, e as planilhas do Tesouro são
lidas por outro leitor. Pega erro de conta, de leitura e de linha perdida. Não pega regra mal escolhida, porque as regras são as mesmas.

Só compara o que saiu do mesmo arquivo: o sha256 de cada um está em site/dados/bases.json. Se a fonte já publicou outro, pula e avisa.
"""
import csv
import hashlib
import io
import json
import re
import sqlite3
import sys
import unicodedata
import zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from xml.etree import ElementTree

RAIZ = Path(__file__).resolve().parent.parent
BRUTOS, DADOS = RAIZ / 'dados' / 'brutos', RAIZ / 'site' / 'dados'
FOLHA = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
MILHAO = 100_000_000  # em centavos
recontados, divergentes, pulados = 0, [], []


def centavos(texto):
    inteiro, _, resto = texto.strip().replace('.', '').partition(',')
    sinal = -1 if inteiro.startswith('-') else 1
    return sinal * (int(inteiro.lstrip('-') or 0) * 100 + int((resto + '00')[:2]))


def simples(texto):
    return ''.join(c for c in unicodedata.normalize('NFD', texto) if not unicodedata.combining(c)).upper().strip()


def igual(rotulo, site, conta, folga):
    global recontados
    recontados += 1
    if site is None or abs(site - conta) > folga:
        divergentes.append(f'{rotulo}: site {site}, recontagem {round(conta, 3)}')


def mesmo_arquivo(nome):
    registro, arq = json.loads((DADOS / 'bases.json').read_text()).get(nome), BRUTOS / nome
    if arq.exists() and registro and hashlib.sha256(arq.read_bytes()).hexdigest() == registro[1]:
        return True
    pulados.append(nome)
    return False


def tabela(db, nome, arquivo, membro, colunas, extra=()):
    """Põe um CSV zipado no SQLite. colunas: {coluna no banco: título no arquivo}; as que começam com v_ viram centavos."""
    db.execute(f'CREATE TABLE IF NOT EXISTS {nome} ({", ".join([*colunas, *(k for k, _ in extra)])})')
    with zipfile.ZipFile(BRUTOS / arquivo) as z:
        alvo = next(n for n in z.namelist() if membro in n)
        leitor = csv.reader(io.TextIOWrapper(z.open(alvo), 'latin-1'), delimiter=';')
        titulos = next(leitor)
        onde = [(titulos.index(t), k.startswith('v_')) for k, t in colunas.items()]
        db.executemany(f'INSERT INTO {nome} VALUES ({", ".join("?" * (len(onde) + len(extra)))})',
                       ([*(centavos(l[i]) if valor else l[i] for i, valor in onde), *(v for _, v in extra)] for l in leitor))


def gastos(db, d):
    colunas = {'funcao': 'NOME FUNÇÃO', 'grupo': 'CÓDIGO GRUPO DE DESPESA', 'nome_grupo': 'NOME GRUPO DE DESPESA', 'orgao': 'NOME ÓRGÃO SUPERIOR',
               'v_inicial': 'ORÇAMENTO INICIAL (R$)', 'v_atual': 'ORÇAMENTO ATUALIZADO (R$)', 'v_reservado': 'ORÇAMENTO EMPENHADO (R$)', 'v_pago': 'ORÇAMENTO REALIZADO (R$)'}
    anos = [a for a in map(str, d['anos']) if mesmo_arquivo(f'orcamento/{a}.zip')]
    for a in anos:
        tabela(db, 'gasto', f'orcamento/{a}.zip', '.csv', colunas, [('ano', a)])
    somas = 'SUM(v_inicial), SUM(v_atual), SUM(v_reservado), SUM(v_pago)'
    for a in anos:
        areas, funcoes = d['areas'][a], {}
        for funcao, *v in db.execute(f"SELECT CASE WHEN funcao='Encargos especiais' AND grupo='2' THEN 'Juros da dívida' WHEN funcao='Encargos especiais' AND grupo='6' THEN 'Amortização da dívida' ELSE funcao END f, {somas} FROM gasto WHERE ano=? GROUP BY f", (a,)):
            funcoes[funcao[:1] + funcao[1:].lower() if funcao == 'Ciência e Tecnologia' else funcao] = v
        # O site abre "Encargos especiais" em partes, e as pensões militares vão para a Previdência: o conjunto tem de dar o mesmo
        juntas = ('Encargos especiais', 'Previdência social')
        abertas = [k for k in areas if k not in funcoes or k in juntas]
        for i, coluna in enumerate(('inicial', 'atual', 'reservado', 'pago')):
            for f, v in funcoes.items():
                if f not in juntas:
                    igual(f'{f} {a}, {coluna}', areas.get(f, [None] * 4)[i], v[i] / MILHAO, 0.051)
            igual(f'Encargos e Previdência {a}, {coluna}', sum(areas[k][i] for k in abertas), sum(funcoes[k][i] for k in juntas) / MILHAO, 0.051 * len(abertas))
        for grupo, *v in db.execute(f'SELECT nome_grupo, {somas} FROM gasto WHERE ano=? GROUP BY 1', (a,)):
            for i in range(4):
                igual(f'Grupo {grupo} {a}, coluna {i}', d['grupos'][a].get(grupo, [None] * 4)[i], v[i] / MILHAO, 0.051)
    # Ministérios, sem a dívida e sem a reserva de contingência
    if set(map(str, d['anos'][-2:])) <= set(anos):
        nosso = {o['nome']: o for o in d['orgaos']}
        for a, campo in zip(map(str, d['anos'][-2:]), ('antes', 'agora')):
            for orgao, *v in db.execute(f"SELECT orgao, {somas} FROM gasto WHERE ano=? AND grupo NOT IN ('2','6','9') AND funcao<>'Reserva de contingência' GROUP BY 1", (a,)):
                if orgao in nosso:
                    for i in range(4):
                        igual(f'{orgao} {a}, coluna {i}', nosso[orgao][campo][i], v[i] / MILHAO, 0.051)


def inflacao(d):
    if not mesmo_arquivo('ipca.json'):
        return
    indice = {l['D3C']: float(l['V']) for l in json.loads((BRUTOS / 'ipca.json').read_text()) if l['V'].replace('.', '').isdigit() and l['D3C'].isdigit()}
    fim = max(indice)
    igual('Mês da inflação', int(d['mes_ipca'].replace('-', '')), int(fim), 0)
    for a, f in d['fator'].items():
        do_ano = [v for m, v in indice.items() if m[:4] == a]
        igual(f'Inflação de {a} até hoje', f, indice[fim] * len(do_ano) / sum(do_ano) if do_ano else 1, 0.00001)


def emendas(db, d, em):
    if not mesmo_arquivo('emendas.zip'):
        return
    tabela(db, 'emenda', 'emendas.zip', 'EmendasParlamentares.csv', {'ano': 'Ano da Emenda', 'tipo': 'Tipo de Emenda', 'autor': 'Código do Autor da Emenda', 'area': 'Nome Função', 'uf': 'UF',
           'v_reservado': 'Valor Empenhado', 'v_pago': 'Valor Pago', 'v_resto': 'Valor Restos A Pagar Pagos'})
    nomes = {'Individual - Transferências com': 'Individuais', 'Especiais': 'Pix (transferências especiais)', 'Bancada': 'De bancada', 'Comissão': 'De comissão', 'Relator': 'De relator'}
    ultimo = max(d['emendas'])
    for a, tipo, *v in db.execute('SELECT ano, tipo, SUM(v_reservado), SUM(v_pago + v_resto) FROM emenda WHERE ano <= ? GROUP BY 1, 2', (ultimo,)):
        nosso = d['emendas'][a].get(next(n for parte, n in nomes.items() if parte in tipo), [None] * 2)
        for i in (0, 1):
            igual(f'Emendas {a}, {tipo}, coluna {i}', nosso[i], v[i] / MILHAO, 0.051)
    for campo, chave in (('area', 'emendas_area'), ('UPPER(TRIM(uf))', 'emendas_uf')):
        nosso = {simples(k): v for k, v in d[chave].items()}
        for k, *v in db.execute('SELECT ' + campo + ', SUM(v_reservado), SUM(v_pago + v_resto) FROM emenda WHERE ano=? GROUP BY 1', (ultimo,)):
            for i in (0, 1):
                igual(f'{chave} {k}, coluna {i}', nosso.get(simples(k), [None] * 2)[i], v[i] / MILHAO, 0.051)
    # Autores: os nomes são reescritos no site, então compara as listas de valores, do maior para o menor
    for i, a in enumerate(map(str, em['anos'])):
        conta = [v / 100_000 for v, in db.execute('SELECT SUM(CASE WHEN ano=? THEN v_reservado ELSE 0 END) s FROM emenda WHERE ano IN (?, ?) GROUP BY autor ORDER BY s DESC', (a, *map(str, em['anos'])))]
        nossos = sorted((x['anos'][i][0] for x in em['autores'].values()), reverse=True)
        igual(f'Quantos autores de emenda em {a}', len(nossos), len(conta), 0)
        for n, (x, y) in enumerate(zip(nossos, conta), 1):
            igual(f'{n}º maior autor de emendas de {a}', x, y, 0.51)
    # Cidades: cada uma, cada ano
    tabela(db, 'recebido', 'emendas.zip', 'PorFavorecido', {'emenda': 'Código da Emenda', 'uf': 'UF Favorecido', 'cidade': 'Município Favorecido', 'natureza': 'Natureza Jurídica', 'v_recebido': 'Valor Recebido'})
    contas = {}
    for a, uf, cidade, natureza, v in db.execute('SELECT SUBSTR(emenda, 1, 4) a, TRIM(uf), cidade, natureza, SUM(v_recebido) FROM recebido WHERE a IN (?, ?) GROUP BY 1, 2, 3, 4', tuple(map(str, em['anos']))):
        if len(uf) != 2 or uf == '-1' or not cidade.strip():
            lugar = ('', '')
        else:
            lugar = (uf, 'GOVERNO') if 'Estado ou' in natureza or 'Estadual' in natureza else (uf, re.sub(r'\s+', ' ', simples(cidade)))
        contas.setdefault(lugar, [0, 0])[em['anos'].index(int(a))] += v
    nossas = {(f.stem, 'GOVERNO' if n.startswith('Governo d') else simples(n)): x['anos'] for f in (DADOS / 'cidades').glob('*.json') for n, x in json.loads(f.read_text()).items()}
    for lugar, v in contas.items():
        if lugar[0] and sum(v) >= 500 * 100_000 / 1000:  # o site guarda quem recebeu R$ 500 ou mais
            for i in (0, 1):
                igual(f'Emendas em {lugar[1]}, {lugar[0]}, {em["anos"][i]}', nossas.get(lugar, [None] * 2)[i], v[i] / 100_000, 0.51)
    igual('Quantas cidades e governos receberam', len(nossas), sum(bool(k[0]) and sum(v) >= 50_000 for k, v in contas.items()), 0)


def cartao(db, d):
    limite = d['mes_cartao'].replace('-', '')
    meses = [f'{a}{m:02d}' for a in map(int, d['cartao']) for m in range(1, 13) if f'{a}{m:02d}' <= limite]
    for a in d['cartao']:
        if not all([mesmo_arquivo(f'cartao/{m}.zip') for m in meses if m[:4] == a]):
            continue
        for m in (m for m in meses if m[:4] == a):
            tabela(db, 'cartao', f'cartao/{m}.zip', '.csv', {'portador': 'NOME PORTADOR', 'operacao': 'TRANSAÇÃO', 'v': 'VALOR TRANSAÇÃO'}, [('ano', a)])
        total = sigilo = 0
        for portador, operacao, v in db.execute('SELECT portador, operacao, v FROM cartao WHERE ano=?', (a,)):
            total += centavos(v)
            sigilo += centavos(v) if portador.strip().upper() == 'SIGILOSO' or 'SIGILO' in operacao.upper() else 0
        igual(f'Cartão corporativo {a}', d['cartao'][a][0], total / MILHAO, 0.051)
        igual(f'Cartão corporativo {a}, sigiloso', d['cartao'][a][1], sigilo / MILHAO, 0.051)


def celulas(caminho):
    """Linhas da maior aba de uma planilha, lidas pelo leitor de XML do Python."""
    with zipfile.ZipFile(caminho) as z:
        textos = [''.join(t.text or '' for t in s.iter(FOLHA + 't')) for _, s in ElementTree.iterparse(z.open('xl/sharedStrings.xml')) if s.tag == FOLHA + 'si']
        aba = max((i for i in z.infolist() if 'worksheets/sheet' in i.filename), key=lambda i: i.file_size)
        for _, linha in ElementTree.iterparse(z.open(aba)):
            if linha.tag == FOLHA + 'row':
                saida = {}
                for c in linha:
                    v = c.find(FOLHA + 'v')
                    if v is not None:
                        saida[c.get('r').rstrip('0123456789')] = textos[int(v.text)] if c.get('t') == 's' else v.text
                yield saida
                linha.clear()


def poderes_do_ano(tarefa):
    """Pago por órgão no ano e o total de sentenças, sem a contribuição patronal (ação 09HB)."""
    arquivo, ate = tarefa
    colunas, orgaos, sentencas = None, {}, 0.0
    for linha in celulas(arquivo):
        if colunas is None:
            nomes = {v.strip(): k for k, v in linha.items()}
            if 'PAGAMENTOS_TOTAIS' in nomes:
                colunas = nomes
                poder = nomes.get('PODER') or nomes['Poder_Orgao']
            continue
        pago = float(linha.get(colunas['PAGAMENTOS_TOTAIS']) or 0)
        if pago and 1 <= int(linha.get(colunas['ID_MES']) or 0) <= ate:
            acao = linha.get(colunas['NO_ACAO'], '')
            if 'SENTENCA' in acao or 'PRECATORIO' in acao:
                sentencas += pago
            elif linha.get(colunas['ACAO']) != '09HB':
                orgaos[linha.get(poder)] = orgaos.get(linha.get(poder), 0) + pago
    return orgaos, sentencas


def outros_poderes(d, executor):
    """Começa a ler as planilhas grandes e devolve a comparação, para rodar no fim."""
    P = d['poderes']
    tarefas = {a.stem: (a, int(P['mes'][5:]) if P['mes'].startswith(a.stem) else 12) for a in sorted((BRUTOS / 'pago').glob('*.xlsx')) if a.stem in P['anos'] and mesmo_arquivo(f'pago/{a.name}')}
    futuros = {a: executor.submit(poderes_do_ano, t) for a, t in tarefas.items()}
    siglas = {'CD': 'Câmara', 'SF': 'Senado', 'TCU': 'Tribunal de Contas', 'STF': 'Supremo', 'STJ': 'Superior Tribunal', 'CNJ': 'Conselho Nacional', 'JF': 'Justiça Federal', 'JT': 'Justiça do Trabalho',
              'JE': 'Justiça Eleitoral', 'JM': 'Justiça Militar', 'JDFT': 'Justiça do Distrito', 'MPU': 'Ministério Público', 'CNMP': 'Conselho do Ministério', 'DPU': 'Defensoria'}

    def comparar():
        for a, f in futuros.items():
            orgaos, sentencas = f.result()
            for sigla, inicio in siglas.items():
                tipos = next((t for o, t in P['anos'][a].items() if o.startswith(inicio)), {})
                igual(f'{inicio} {a}, pago', sum(tipos.values()), orgaos.get(sigla, 0) / 1e6, 0.051 * max(1, len(tipos)))
            igual(f'Sentenças {a}', P['sentencas'].get(a), sentencas / 1e6, 0.051)
    return comparar


def arrecadacao(d):
    if not mesmo_arquivo('arrecadacao.xlsx'):
        return
    with zipfile.ZipFile(BRUTOS / 'arrecadacao.xlsx') as z:
        textos = [''.join(t.text or '' for t in s.iter(FOLHA + 't')) for s in ElementTree.fromstring(z.read('xl/sharedStrings.xml'))]
        for aba in (n for n in z.namelist() if 'worksheets/sheet' in n):
            linhas = [[(c.get('r').rstrip('0123456789'), textos[int(v.text)] if c.get('t') == 's' else v.text) for c in l if (v := c.find(FOLHA + 'v')) is not None] for l in ElementTree.fromstring(z.read(aba)).iter(FOLHA + 'row')]
            if any(t.strip() == 'TABELA IV' for l in linhas[:6] for _, t in l):
                break
    anos = {t.strip()[:4]: col for l in linhas for col, t in l if re.fullmatch(r'20\d\d( \(\*\))?', t.strip()) and t.strip()[:4] in d['receitas']}
    # Só as linhas que o site mostra sozinhas, com o nome inteiro, e o total geral da Receita Federal
    for inicio, nosso in {'COFINS': 'Cofins', 'CSLL': 'CSLL', 'IOF': 'IOF', 'I.P.I-TOTAL': 'IPI', 'IMPOSTO SOBRE IMPORT': 'Imposto de Importação', 'RECEITA PREVIDENCI': 'Contribuição ao INSS',
                          'CONTRIBUICAO PARA O PIS': 'PIS/Pasep', 'I.RENDA-PESSOA JUR': 'Imposto de Renda das empresas', 'ADMINISTRADAS PELA RFB': None}.items():
        linha = next(dict(l) for l in linhas if l and simples(l[0][1]).startswith(inicio))
        for a, col in anos.items():
            site = d['receitas'][a][nosso] if nosso else sum(d['receitas'][a].values())
            igual(f'{nosso or "Total da Receita Federal"} {a}', site, float(linha[col]), 0.051 if nosso else 1 + 0.001 * float(linha[col]))


def banco_central(d):
    nossas = d['contas_publicas']
    for i, serie in enumerate((13762, 5793, 5760, 5727)):
        if mesmo_arquivo(f'bcb_{serie}.json'):
            valores = {l['data'][3:]: float(l['valor']) for l in json.loads((BRUTOS / f'bcb_{serie}.json').read_text())}
            for a, v in nossas['anos'].items():
                igual(f'Banco Central, série {serie}, {a}', v[i], valores[f'{nossas["mes"][5:]}/{a}' if nossas['mes'].startswith(a) else f'12/{a}'], 0)


def estados(d):
    ano, mes = d['estados']['mes'].split('-')
    for arq in (BRUTOS / 'estados').glob(f'{ano}_{int(mes) // 2}_*.json'):
        if mesmo_arquivo(f'estados/{arq.name}'):
            itens = [i for i in json.loads(arq.read_text())['items'] if '12 MESES' in i['coluna'] and 'TOTAL' in i['coluna']]
            nosso = d['estados']['uf'][itens[0]['uf']]
            for i, conta in enumerate(('ICMS', 'IPVA', 'ITCD')):
                igual(f'{conta} arrecadado em {itens[0]["uf"]}', nosso[i], next((x['valor'] for x in itens if x['conta'] == conta), 0) / 1e6, 0.051)


def main():
    d, em = (json.loads((DADOS / f).read_text()) for f in ('contas.json', 'emendas.json'))
    db = sqlite3.connect(':memory:')
    with ProcessPoolExecutor(2) as executor:
        fechar_poderes = outros_poderes(d, executor)
        gastos(db, d)
        inflacao(d)
        emendas(db, d, em)
        cartao(db, d)
        arrecadacao(d)
        banco_central(d)
        estados(d)
        fechar_poderes()
    if pulados:
        print(f'{len(pulados)} arquivo(s) de fora, porque a fonte já publicou outro ou ele não foi baixado: {", ".join(pulados[:8])}{" e outros" if len(pulados) > 8 else ""}')
    print('\n'.join(divergentes[:30]))
    print(f'Segunda contagem: {recontados} números refeitos, {len(divergentes)} divergente(s)')
    # Só os anos fechados do orçamento, que não mudam mais, já passam de mil. Menos que isso não é conferir
    sys.exit(bool(divergentes) or recontados < 1000)


if __name__ == '__main__':
    main()
