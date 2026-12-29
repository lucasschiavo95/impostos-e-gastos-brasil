#!/usr/bin/env python3
"""Escreve REVISAO.md, a lista de mudanças de impostos para alguém de fora conferir, a partir de mudancas.json.

Rodar depois de mudar os dados. O testar_dados.py recusa a lista desatualizada.
"""
import json
import re
from pathlib import Path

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


def montar(m):
    mudancas = m['mudancas']
    grupos = {nome: [] for nome, _ in GRUPOS}
    for x in mudancas:
        grupos[next(nome for nome, vale in GRUPOS if vale(x, x['titulo']))].append(x)
    feitas = sum('revisto' in x for x in mudancas)
    celula = lambda s: s.replace('|', '\\|').replace('\n', ' ')
    linhas = [
        '# Revisão independente', '',
        f'O site mostra {len(mudancas)} mudanças de impostos. **Conferidas por alguém de fora do projeto: {feitas}.** '
        'Até agora a leitura das normas foi do próprio projeto, com ajuda de inteligência artificial, e isso não substitui outra pessoa.', '',
        '## Como ajudar', '',
        '1. Escolha uma linha. As do primeiro grupo são as mais urgentes.',
        '2. Abra a fonte e confira quatro coisas: o valor, a data, para quem vale e se a norma ainda está em vigor.',
        f'3. [Mande o resultado]({FICHA}), também se estiver tudo certo. Seu nome só aparece no site se você quiser.', '',
        'Quem cuida do projeto registra a revisão no campo `revisto` de `site/dados/mudancas.json`, como `["Nome ou profissão", "2027-01-10"]`. O cartão passa a mostrar.', '',
        '<!-- Daqui para baixo, gerado por scripts/lista_de_revisao.py -->', '',
    ]
    for nome, itens in grupos.items():
        if not itens:
            continue
        linhas += [f'## {nome}', '', '| Mudança | O que o site diz | Quando | Fonte | Revisão |', '|---|---|---|---|---|']
        for x in itens:
            valor = f'{x["antes"]} → {x["depois"]}' if x.get('antes') else x['depois']
            revisao = f'{x["revisto"][0]}, {x["revisto"][1]}' if 'revisto' in x else 'falta'
            linhas.append(f'| {celula(x["titulo"])} | {celula(valor)} | {celula(x["quando"])} | [{celula(x["norma"])}](<{x["url"]}>) | {celula(revisao)} |')
        linhas.append('')
    return '\n'.join(linhas)


if __name__ == '__main__':
    texto = montar(json.loads((RAIZ / 'site/dados/mudancas.json').read_text(encoding='utf-8')))
    (RAIZ / 'REVISAO.md').write_text(texto, encoding='utf-8')
    print('REVISAO.md escrito')
