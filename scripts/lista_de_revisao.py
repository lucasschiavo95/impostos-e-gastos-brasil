#!/usr/bin/env python3
"""Escreve REVISAO.md, a lista de mudanças de impostos para alguém de fora conferir, a partir de mudancas.json.

Rodar depois de mudar os dados. O testar_dados.py recusa a lista desatualizada.
"""
import json
import re
from pathlib import Path
from urllib.parse import quote

RAIZ = Path(__file__).resolve().parent.parent
FICHA = 'https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml'
# A primeira regra que servir decide o grupo, na ordem do que mais pesa em decisões de quem lê
GRUPOS = [
    ('1. Fonte que não abriu na última releitura', lambda x, _: x.get('parcial')),
    ('2. Reforma: CBS, IBS, Imposto Seletivo e cashback', lambda _, t: re.search(r'CBS|IBS|PIS|IPI|IOF dos seguros|Seletivo|[Cc]ashback', t)),
    ('3. Investimentos', lambda _, t: re.search(r'LCI|[Ii]nvestiment|[Dd]ividendo|[Jj]uros sobre|[Cc]ripto|[Ff]undos', t)),
    ('4. Imposto de renda e INSS', lambda _, t: re.search(r'[Ii]mposto de renda|IRPF|INSS|MEI|CSLL', t)),
    ('5. ICMS, IPVA e herança', lambda _, t: re.search(r'ICMS|IPVA|herança', t)),
    ('6. Outras', lambda *_: True),
]


CERTEZA = {'aberto': 'Depende de decisão', 'pendente': 'Falta confirmar', 'definido': 'Definido'}
ESCOPO = {'valor': 'o valor', 'data': 'a data', 'publico': 'para quem vale', 'vigencia': 'se está em vigor'}
RESULTADO = {'confirmado': 'Confirmado', 'corrigido': 'Corrigido', 'inconclusivo': 'Inconclusivo'}


def problemas(x):
    """O que falta no registro de revisão de uma mudança. Lista vazia: está completo e ainda vale."""
    r = x['revisto']
    falta = [k for k in ('data', 'conferiu', 'fonte', 'resultado', 'registro', 'depois') if not r.get(k)]
    if falta:
        return ['falta ' + ', '.join(falta)]
    return [aviso for ruim, aviso in [
        ('quem' not in r, 'falta quem (use null se a pessoa não quer aparecer)'),
        (not re.fullmatch(r'20\d\d-\d\d-\d\d', r['data']), 'data fora do formato 2027-01-10'),
        (not set(r['conferiu']) <= set(ESCOPO), 'conferiu só aceita ' + ', '.join(ESCOPO)),
        (r['resultado'] not in RESULTADO, 'resultado só aceita ' + ', '.join(RESULTADO)),
        (not all(r[k].startswith('https://') for k in ('fonte', 'registro')), 'fonte e registro são links https'),
        (r['depois'] != x['depois'], f'a revisão era de "{r["depois"]}" e o site agora diz "{x["depois"]}": peça outra'),
    ] if ruim]


def revisada(x):
    return x.get('revisto', {}).get('resultado') in ('confirmado', 'corrigido')


def montar(m):
    mudancas = m['mudancas']
    grupos = {nome: [] for nome, _ in GRUPOS}
    for x in mudancas:
        grupos[next(nome for nome, vale in GRUPOS if vale(x, x['titulo']))].append(x)
    linhas = [
        '# Revisão independente', '',
        f'O site mostra {len(mudancas)} mudanças de impostos. **Conferidas por alguém de fora do projeto: {sum(map(revisada, mudancas))}.** '
        'Até agora a leitura das normas foi do próprio projeto, com ajuda de inteligência artificial, e isso não substitui outra pessoa.', '',
        '## Como ajudar', '',
        '1. Escolha uma mudança. As do primeiro grupo são as mais urgentes. Cada uma traz o texto inteiro do cartão, com as ressalvas.',
        '2. Abra a fonte e confira quatro coisas: o valor, a data, para quem vale e se a norma ainda está em vigor.',
        '3. Use o link "mandar o resultado" da mudança, também se estiver tudo certo ou se não deu para concluir. Seu nome só aparece no site se você quiser.', '',
        'O resultado fica num aviso público do GitHub, e o cartão do site passa a mostrar quem conferiu, quando, o quê e o link desse aviso. '
        'Se o número mudar depois, a revisão antiga deixa de valer e os testes pedem outra. O formato do registro está no [CONTRIBUTING.md](CONTRIBUTING.md#conferir-uma-mudança-de-imposto).', '',
        'Nome e profissão são declarados por quem revisou. O projeto não confere diploma nem registro profissional, e a revisão não é um certificado.', '',
        '## Auditoria rápida: três números', '',
        'Se for conferir só três, estes sustentam boa parte do site. Os dois primeiros pedem alguém que entenda de imposto. O terceiro, só uma planilha.', '',
        '**1. CBS de 10,4% a partir de 1º de março de 2027**', '',
        '1. Na [Resolução do Senado 61/2026](https://www2.camara.leg.br/legin/fed/ressen/2026/resolucao-61-10-dezembro-2026-800467-publicacaooriginal-182479-pl.html), ache a alíquota de referência da CBS: 10,5%.',
        '2. Na [LC 214/2025, art. 347](https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html), veja o desconto de 0,1 ponto em 2027.',
        '3. No [comunicado da Receita e do Comitê Gestor](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs), veja a data. O plenário do STF ainda vai julgar o acordo.',
        f'4. [Mandar o resultado]({FICHA}&title={quote("Revisão: CBS de 10,4%")}&mudanca={quote("CBS, o novo imposto federal sobre o consumo (2027)")})', '',
        '**2. Imposto de renda de R$ 385,10 num salário de R$ 6.000, sem dependentes**', '',
        '1. Abra as [tabelas de 2026 da Receita](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026). O INSS desse salário é de R$ 641,51.',
        '2. Faça a conta com a tabela mensal e com o desconto de quem ganha até R$ 7.350, ou compare com um sistema de folha.',
        '3. Se puder, repita com R$ 5.000 (dá zero) e R$ 10.000 com 2 dependentes (dá R$ 1.465,27).',
        f'4. [Mandar o resultado]({FICHA}&title={quote("Revisão: imposto de renda no salário")}&mudanca={quote("Imposto de renda no salário (2026)")})', '',
        '**3. Gasto do Executivo federal em 2025: R$ 3,10 trilhões na época**', '',
        '1. Baixe o [arquivo de 2025 no Portal da Transparência](https://portaldatransparencia.gov.br/download-de-dados/orcamento-despesa/2025) (menos de 1 MB) e abra a planilha.',
        '2. Some a coluna "ORÇAMENTO REALIZADO (R$)", menos as linhas em que o "CÓDIGO GRUPO DE DESPESA" é 6, que é a amortização da dívida. Em 30/12/2026 dava R$ 3.096.635 milhões.',
        '3. O site mostra esse valor com a inflação, em "Gastos e impostos em cada governo", e por isso ele muda todo mês. Multiplique pelo último número-índice do IPCA e divida pela média de 2025, na [tabela 1737 do IBGE](https://sidra.ibge.gov.br/tabela/1737). Com novembro de 2026, a conta é vezes 1,05938 e dá R$ 3,28 trilhões.',
        f'4. [Mandar o resultado]({FICHA}&title={quote("Revisão: gasto federal de 2025")}&mudanca={quote("Gasto do Executivo federal em 2025")})', '',
        '## Só tem meia hora?',
        '',
        'Estas alcançam mais gente. Conferir uma já ajuda:',
        '',
        '- **CBS, o novo imposto federal sobre o consumo (2027)**',
        '- **Cashback da CBS para famílias de baixa renda (2027)**',
        '- **Imposto Seletivo sobre cigarro, bebida e outros (2027)**',
        '- **LCI, LCA e outros investimentos isentos (2027)**',
        '- **Limite do MEI (2027)**',
        '- **Aluguel de quem tem quatro imóveis ou mais (2027)**',
        '- **Imposto de renda no salário (2026)**',
        '- **Dividendos acima de R$ 50 mil por mês (2026)**',
        '',
        'Trabalha com folha de pagamento? Compare os simuladores com o seu sistema. Com as tabelas de 2026, o site dá:',
        '',
        '| Caso | Resultado no site |',
        '|---|---|',
        '| Salário de R$ 3.500, sem dependentes | INSS de R$ 308,60 e imposto de renda zero |',
        '| Salário de R$ 6.000, sem dependentes | INSS de R$ 641,51 e imposto de renda de R$ 385,10 |',
        '| Salário de R$ 10.000, com 2 dependentes | INSS de R$ 988,09 e imposto de renda de R$ 1.465,27 |',
        '| Compra de R$ 100, sem imposto, a partir de março de 2027 | CBS de R$ 10,40 e IBS de R$ 0,10 |',
        '',
        '<!-- Daqui para baixo, gerado por scripts/lista_de_revisao.py -->', '',
    ]
    for nome, itens in grupos.items():
        if not itens:
            continue
        linhas += [f'## {nome}', '']
        for x in itens:
            titulo = f'{x["titulo"]} ({x["ano"]})'
            certeza = 'aberto' if x['sentido'] == 'aberto' else 'pendente' if x.get('pendente') else 'definido'
            selos = ['Regra definida, mas a data pode mudar' if x.get('data_aberta') and certeza == 'definido' else CERTEZA[certeza]] + ['conferido em parte: a página oficial não abriu na última releitura'] * bool(x.get('parcial')) + ['conta deste site'] * bool(x.get('estimado'))
            fontes = [(x['norma'], x['url'])] + x.get('mais', [])
            r = x.get('revisto')
            revisao = 'falta' if not r else (f'{RESULTADO[r["resultado"]]} por {r["quem"] + " (identificação declarada)" if r["quem"] else "pessoa que preferiu não se identificar"} em {r["data"]}. '
                                             f'Conferiu {", ".join(ESCOPO[k] for k in r["conferiu"])} [nesta fonte](<{r["fonte"]}>). [Registro](<{r["registro"]}>)')
            linhas += [
                f'### {titulo}', '',
                f'- **O site diz:** {x["antes"] + " → " if x.get("antes") else ""}{x["depois"]}',
                f'- **Explicação:** {x["texto"].replace(chr(10), " ")}',
                f'- **Quando:** {x["quando"]}{". " + x["data_aberta"] if x.get("data_aberta") else ""}',
                f'- **Situação:** {x["situacao"]}',
                f'- **Grau de certeza:** {"; ".join(selos)}',
                f'- **Fonte:** {"; ".join(f"[{n}](<{u}>)" for n, u in fontes)}',
                f'- **Revisão:** {revisao}. [Mandar o resultado]({FICHA}&title={quote("Revisão: " + titulo)}&mudanca={quote(titulo)})', '',
            ]
    return '\n'.join(linhas)


if __name__ == '__main__':
    texto = montar(json.loads((RAIZ / 'site/dados/mudancas.json').read_text(encoding='utf-8')))
    (RAIZ / 'REVISAO.md').write_text(texto, encoding='utf-8')
    print('REVISAO.md escrito')
