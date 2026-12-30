#!/usr/bin/env python3
"""Confere site/dados/ antes de publicar. Sai com erro se algo não fechar."""
import json
import re
import sys
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from lista_de_revisao import montar as montar_revisao, problemas as problemas_da_revisao

RAIZ = Path(__file__).resolve().parent.parent
d = json.loads((RAIZ / 'site/dados/contas.json').read_text())
m = json.loads((RAIZ / 'site/dados/mudancas.json').read_text())
e = json.loads((RAIZ / 'site/dados/estados.json').read_text())
c = json.loads((RAIZ / 'site/dados/contexto.json').read_text())
OFICIAL = re.compile(r'https://([\w.-]+\.(gov|leg|jus)\.br|agenciabrasil\.ebc\.com\.br)/')
erros, conferencia, aprovados = [], [], 0


def conferir(ok, texto):
    global aprovados
    print(('ok    ' if ok else 'ERRO  ') + texto)
    if ok:
        aprovados += 1
    else:
        erros.append(texto)


def comparar(ok, item, site, oficial, fonte):
    """Compara com outra fonte oficial e guarda o resultado, que a página mostra."""
    conferir(ok, f'{item}: site {site / 1e3:.1f} bi, {fonte} {oficial / 1e3:.1f} bi')
    conferencia.append([item, round(site), round(oficial), fonte])


def rreo(ano, anexo):
    arq = RAIZ / f'dados/brutos/rreo_{ano}_{anexo}.json'
    return json.loads(arq.read_text())['items'] if arq.exists() else []


# 1. Despesa contra o relatório fiscal do Tesouro (RREO, anexo 2) do último ano fechado que já saiu
ano = next((str(a) for a in reversed(d['anos']) if rreo(a, '01') and rreo(a, '02')), str(d['anos'][-2]))
FUNCOES = {'Saúde': 'Saúde', 'Educação': 'Educação', 'Defesa Nacional': 'Defesa nacional', 'Assistência Social': 'Assistência social'}
for oficial, nossa in FUNCOES.items():
    t = sum(i['valor'] for i in rreo(ano, '02') if i['conta'] == oficial and i['coluna'].startswith('DESPESAS EMPENHADAS ATÉ')) / 1e6
    v = d['areas'][ano][nossa][2]
    comparar(t > 0 and abs(v / t - 1) < 0.01, f'{nossa} em {ano}, reservado', v, t, 'Tesouro, relatório fiscal')

for conta, nossa in {('JurosEEncargosDaDivida',): 'Juros da dívida', ('AmortizacaoDaDivida', 'AmortizacaoRefinanciamentoDaDivida'): 'Amortização da dívida'}.items():
    t = sum(i['valor'] for i in rreo(ano, '01') if i['cod_conta'] in conta and i['coluna'].startswith('DESPESAS PAGAS')) / 1e6
    v = d['areas'][ano][nossa][3]
    comparar(t > 0 and abs(v / t - 1) < 0.01, f'{nossa} em {ano}, pago', v, t, 'Tesouro, relatório fiscal')

# 2. Receita contra o RREO, anexo 1. O Tesouro desconta restituições e a Receita Federal não: aceita até 8% de diferença
CONTAS = {'ReceitaTributaria', 'ReceitaDeContribuicoes', 'ReceitaTributariaIntra', 'ReceitaDeContribuicoesIntra'}
t = sum(i['valor'] for i in rreo(ano, '01') if i['cod_conta'] in CONTAS and i['coluna'].startswith('Até o Bimestre')) / 1e6
v = sum(d['receitas'][ano].values())
comparar(t > 0 and abs(v / t - 1) < 0.08, f'Impostos em {ano}', v, t, 'Tesouro, relatório fiscal')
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
fim_cartao = [int(x) for x in d['mes_cartao'].split('-')]
conferir({int(a): c[2] for a, c in d['cartao'].items()} == {a: 12 for a in range(2019, fim_cartao[0])} | {fim_cartao[0]: fim_cartao[1]}, f"Cartão: nenhum mês faltando de 2019 a {d['mes_cartao']}")
atraso = (date.today().year - fim_cartao[0]) * 12 + date.today().month - fim_cartao[1]
conferir(atraso <= 8, f'Cartão: o último mês é de {atraso} meses atrás')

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

# Inflação média de cada ano, refeita com a série 433 do Banco Central. Nos outros anos, só um intervalo possível
IPCA_MEDIO = {'2020': 3.2, '2021': 8.3, '2022': 9.3, '2023': 4.6, '2024': 4.4}
for a, b in zip(list(d['fator']), list(d['fator'])[1:]):
    alta = (d['fator'][a] / d['fator'][b] - 1) * 100
    certo = abs(alta - IPCA_MEDIO[b]) < 0.1 if b in IPCA_MEDIO else 1 < alta < 12
    conferir(certo and d['fator'][b] >= 1, f'Inflação média de {b}: {alta:.1f}%')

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
# Notícia envelhece: a do diesel zerado dizia "até dezembro", e o decreto parou em maio. Todo cartão aponta também para a norma ou o órgão
# (qualquer agência ou página de notícia, com maiúscula ou não). Só escapa o que ainda não virou lei, porque não há norma para apontar
NOTICIA = re.compile(r'agencia|not[ií]cia|/aen/|/notas?/|/imprensa/', re.I)
for u in ('https://www.parana.pr.gov.br/aen/Noticia/x', 'https://agenciabrasil.ebc.com.br/x', 'https://agencia.ac.gov.br/x', 'https://www.gov.br/fazenda/pt-br/assuntos/noticias/x'):
    conferir(bool(NOTICIA.search(u)), f'Reconhece notícia: {u}')
conferir(not NOTICIA.search('https://www.in.gov.br/web/dou/-/decreto-n-1'), 'Diário Oficial não é notícia')
so_noticia = [x['titulo'] for x in m['mudancas'] if not (x['sentido'] == 'aberto' and x.get('pendente')) and all(NOTICIA.search(u) for u in [x['url'], *(u for _, u in x.get('mais', []))])]
conferir(not so_noticia, f'Nenhum cartão só com notícia {so_noticia or ""}'.strip())
# Portaria MF 3.543/2026: CBS do GLP a R$ 0,1840 por quilo; o botijão tem 13 kg
gas = next(x['texto'] for x in m['mudancas'] if x['titulo'] == 'ICMS do gás de cozinha')
conferir(f'{13 * 0.1840:.2f}'.replace('.', ',') in gas, 'CBS do botijão: conta de 13 kg')
for x in m['mudancas']:
    if x.get('inicio'):
        i = date.fromisoformat(x['inicio'])
        mes = ('janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro')[i.month - 1]
        conferir(x['quando'] == '2027' or mes in x['quando'], f'{x["titulo"]}: data de início bate com o texto')
conferir(all(OFICIAL.match(u) for _, u in m['aviso']['fontes']), 'Aviso do topo: fontes oficiais')
# O cartão fala do ano em que aparece. Os "em aberto" ficam fora: ainda não têm data
fora = [x['titulo'] for x in m['mudancas'] if x['sentido'] != 'aberto' and (str(x['ano']) not in x['quando'] or x['quando'] == str(x['ano']) or x.get('inicio', str(x['ano']))[:4] != str(x['ano']))]
conferir(not fora, f'Data de cada mudança bate com o ano do cartão {fora or ""}'.strip())
# Enquanto o plenário do STF não julga o acordo, tudo que começa em 1º de março avisa que a data pode mudar
if 'ainda vai julgá-lo' in m['aviso']['texto']:
    sem = [x['titulo'] for x in m['mudancas'] if x.get('inicio') == '2027-03-01' and 'STF' not in x.get('data_aberta', '')]
    conferir(not sem, f'Data que depende do STF vem avisada {sem or ""}'.strip())
aberto_am = any(x['titulo'] == 'IPVA no Amazonas' and x.get('data_aberta') for x in m['mudancas'])
conferir(bool(json.loads((RAIZ / 'site/dados/estados.json').read_text(encoding='utf-8'))['ufs']['AM'].get('ipva_aviso')) == aberto_am, 'Simulador avisa do IPVA do Amazonas enquanto a Justiça não decide')
titulos = [(x['ano'], x['titulo']) for x in m['mudancas']]
conferir(len(titulos) == len(set(titulos)), 'Nenhuma mudança repetida')
for nome in ('cbs_faixas', 'seletivo', 'boatos'):
    linhas = m[nome].get('linhas') or m[nome]['itens']
    conferir(OFICIAL.match(m[nome]['url']) and all(len(l) == 2 and all(l) for l in linhas), f'{nome}: {len(linhas)} linhas completas, com fonte oficial')
for nome, a in m['cbs_faixas']['linhas']:
    conferir(a in ('zero', '4,16%', '5,2%', '6,24%', '7,28%', '10,4%'), f'CBS de {nome}: {a} é a alíquota-padrão com um desconto da lei')
# Lei 15.588/2026, anexos I a V: (alíquota-base + ajuste do motor) x fator de conversão. Nos carros e picapes é só o
# ponto de partida: a lei ainda ajusta por eficiência, potência, segurança e reciclagem, que esta conta não verifica
LEI_15588 = {'Refrigerantes e outras bebidas açucaradas': (2.6, 1), 'Cerveja': (3.9, 1.07), 'Vinho': (6.5, 1.23), 'Vermute': (9.75, 1.23), 'Cachaça e outras aguardentes de cana, exceto de melaço': (16.25, 1.23),
             'Uísque, gin, vodca, rum de melaço e outras bebidas destiladas': (19.5, 1.23), 'Carros flex': (6.3, 1.21), 'Carros elétricos': (6.3 - 2, 1.21), 'Carros só a gasolina': (6.3 + 6.5, 1.21),
             'Carros a diesel': (6.3 + 12, 1.21), 'Picapes e utilitários leves flex': (3.9, 1.21), 'Picapes e utilitários leves a diesel': (3.9 + 2.5, 1.21),
             'Barcos a motor': (10, 1.2), 'Outros barcos de lazer a motor': (6.5, 1.2), 'Aviões e helicópteros': (6.5, 1.04)}
no_site = {n: float(a.split('%')[0].replace(',', '.')) for n, a in m['seletivo']['linhas'] if n in LEI_15588}
conferir(len(no_site) == len(LEI_15588) and all(abs(no_site[n] - b * f) <= 0.051 for n, (b, f) in LEI_15588.items()), 'Imposto Seletivo: base x fator de conversão da lei; nos carros, só com o ajuste do motor')
conferir(all(len(x) == 3 and all(x) for x in m['correcoes']), 'Correções completas')
# O relógio do servidor é UTC: à noite ele já está no dia seguinte
hoje = datetime.now(ZoneInfo('America/Sao_Paulo')).date()
conferir(all(datetime.strptime(x[0], '%d/%m/%Y').date() <= hoje for x in m['correcoes']) and date.fromisoformat(m['conferido_em']) <= hoje, 'Datas pelo horário de Brasília, nenhuma no futuro')
ruins = [f'{x["titulo"]}: {p}' for x in m['mudancas'] if 'revisto' in x for p in problemas_da_revisao(x)]
conferir(not ruins, f'Revisões de fora completas e ainda válidas {ruins or ""}'.strip())
conferir((RAIZ / 'REVISAO.md').read_text(encoding='utf-8') == montar_revisao(m), 'REVISAO.md em dia (rode scripts/lista_de_revisao.py)')
rapidas = re.findall(r'^- \*\*(.+) \((\d{4})\)\*\*$', (RAIZ / 'REVISAO.md').read_text(encoding='utf-8'), re.M)
conferir(len(rapidas) == 8 and all(any(x['titulo'] == t and x['ano'] == int(a) for x in m['mudancas']) for t, a in rapidas), 'Revisão rápida: as mudanças citadas existem')
dias = (date.today() - date.fromisoformat(m['conferido_em'])).days
if dias > 60:
    print(f'AVISO  mudancas.json foi conferido há {dias} dias: revise as normas')

# 7. Outros Poderes: 14 órgãos por ano, sem salto que indique linha perdida, e valores de 2025 lidos à mão
anteriores = None
for a, orgaos in d['poderes']['anos'].items():
    total = sum(sum(t.values()) for t in orgaos.values())
    parcial = d['poderes']['mes'].startswith(a) and not d['poderes']['mes'].endswith('-12')
    conferir(len(orgaos) == 14 and all(sum(t.values()) > 50 for t in orgaos.values() if not parcial), f'Outros Poderes {a}: 14 órgãos, {total / 1e3:.1f} bi')
    if anteriores and not parcial:
        conferir(0.9 < total / anteriores < 1.25, f'Outros Poderes {a}: {total / anteriores - 1:+.1%} sobre o ano anterior')
    anteriores = total
# O Tesouro publica a despesa por função, sem aposentadorias, liquidada: a soma sem elas tem de ficar perto
if (t := {n: sum(i['valor'] for i in rreo('2025', '02') if i['conta'] == n and i['coluna'].startswith('DESPESAS LIQUIDADAS ATÉ')) / 1e6 for n in ('Legislativa', 'Judiciária')})['Judiciária']:
    for funcao, nomes in {'Legislativa': ('Câmara', 'Senado', 'Tribunal de Contas'), 'Judiciária': ('Supremo', 'Superior', 'Conselho Nacional', 'Justiça')}.items():
        v = sum(x for o, tipos in d['poderes']['anos']['2025'].items() if o.startswith(nomes) for k, x in tipos.items() if k not in ('Aposentadorias e pensões', 'Partidos e eleições'))
        comparar(abs(v / t[funcao] - 1) < 0.12, {'Legislativa': 'Congresso e TCU', 'Judiciária': 'Justiça'}[funcao] + ' em 2025, sem aposentadorias', v, t[funcao], 'Tesouro, relatório fiscal')
conferir(all(20e3 < v < 200e3 for v in d['poderes']['sentencas'].values()), 'Sentenças pagas: valores plausíveis')

# 8. Estados: os 27, com fonte pública, alíquota possível e arrecadação do Siconfi
CAMPOS_UF = ('nome', 'icms', 'icms_fonte', 'ipva', 'ipva_menor', 'ipva_ano', 'ipva_fonte')
conferir(len(e['ufs']) == 27 and set(e['ufs']) == set(d['estados']['uf']), 'Estados: 27 com alíquota e arrecadação')
for uf, u in e['ufs'].items():
    ok = all(u.get(k) for k in CAMPOS_UF) and all(17 <= a <= 23 for a in u['icms']) and 1.5 <= u['ipva_menor'] <= 4
    ok = ok and all(re.match(r'https?://[\w.-]+\.(gov|leg)\.br/', x[1]) for x in (u['icms_fonte'], u['ipva_fonte']))
    conferir(ok and f"{u['ipva_menor']}%".replace('.', ',') in u['ipva'], f"{u['nome']}: ICMS {u['icms']}, IPVA {u['ipva']}, fontes públicas")
    icms, ipva, _, pop = d['estados']['uf'][uf]
    conferir(1000 < icms * 1e6 / pop < 12000 and 100 < ipva * 1e6 / pop < 1500, f"{u['nome']}: R$ {icms * 1e6 / pop:.0f} de ICMS e R$ {ipva * 1e6 / pop:.0f} de IPVA por habitante")
conferir(195e6 < sum(v[3] for v in d['estados']['uf'].values()) < 235e6, 'Estados: população somada')
# Quem muda o ICMS geral em 2027 precisa ter cartão, e o contrário também
muda = {u['nome'] for u in e['ufs'].values() if u['icms'][0] != u['icms'][1]}
cartoes = {x['titulo'].split(' em ')[1] for x in m['mudancas'] if x['ano'] == 2027 and x['titulo'].startswith('ICMS geral em ')}
conferir(muda == cartoes, f'ICMS geral que muda em 2027: {sorted(muda)} na tabela e nos cartões')
if (date.today() - date.fromisoformat(e['conferido_em'])).days > 90:
    print('AVISO  estados.json foi conferido há mais de 90 dias: revise as alíquotas')

# 9. Emendas por autor e por cidade: tudo precisa somar o mesmo que o total por tipo
em = json.loads((RAIZ / 'site/dados/emendas.json').read_text())
cidades = {f.stem: json.loads(f.read_text()) for f in (RAIZ / 'site/dados/cidades').glob('*.json')}
conferir(set(cidades) == set(e['ufs']) and sum(map(len, cidades.values())) > 5400, f'Emendas: {sum(map(len, cidades.values()))} cidades e governos, nos 27 estados')
for i, a in enumerate(em['anos']):
    reservado, pago = (sum(v[k] for v in d['emendas'][str(a)].values()) for k in (0, 1))
    por_autor = sum(x['anos'][i][0] for x in em['autores'].values()) / 1e3
    conferir(abs(por_autor / reservado - 1) < 0.001, f'Emendas {a}: soma dos {len(em["autores"])} autores = {reservado / 1e3:.1f} bi reservados')
    por_cidade = (sum(x['anos'][i] for c in cidades.values() for x in c.values()) + em['sem_lugar'][i]) / 1e3
    conferir(abs(por_cidade * 1e3 / em['recebido'][i] - 1) < 0.001, f'Emendas {a}: soma das cidades = total recebido')
    comparar(abs(por_cidade / pago - 1) < 0.02, f'Emendas de {a}, soma das cidades', por_cidade, pago, 'CGU, total pago')
nomes = {n for c in cidades.values() for x in c.values() for n, _ in x['de']}
conferir(nomes <= set(em['autores']), 'Emendas: todo autor citado numa cidade está na lista')
conferir(not any(re.search(r'\d{3}\.?\d{3}\.?\d{3}-?\d{2}', n) for c in cidades.values() for x in c.values() for n, _ in x['para']), 'Emendas: nenhum CPF nos nomes')

# 10. Registro dos arquivos baixados: sem ele, não dá para saber qual arquivo da fonte mudou um número
bases = json.loads((RAIZ / 'site/dados/bases.json').read_text())
esperadas = {'arrecadacao.xlsx', 'emendas.zip', 'ipca.json', *(f'orcamento/{a}.zip' for a in d['anos']), *(f'bcb_{s}.json' for s in (13762, 5793, 5760, 5727))}
conferir(esperadas <= set(bases) and all(t > 0 and re.fullmatch('[0-9a-f]{64}', h) for t, h in bases.values()), f'Bases: {len(bases)} arquivos da fonte com tamanho e sha256')

# A página mostra quando foi a conferência, quantos testes passaram e as comparações com outras fontes oficiais.
# Com qualquer erro nada é escrito e a publicação para
if not erros:
    quando = datetime.now(ZoneInfo('America/Sao_Paulo')).strftime('%Y-%m-%dT%H:%M')
    (RAIZ / 'site/dados/conferencia.json').write_text(json.dumps({'em': quando, 'testes': aprovados, 'itens': conferencia}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f'\n{len(erros)} erro(s)')
sys.exit(bool(erros))
