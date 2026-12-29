#!/usr/bin/env python3
"""Escreve em site/index.html a abertura, as datas e o que sobe e desce, a partir de site/dados/.

A página refaz tudo isso no navegador. O texto pronto serve a quem lê sem JavaScript: buscadores, leitores
automáticos e a prévia de quem abre com a conexão lenta. Rodar depois de mudar os dados.
"""
import json
import re
from html import escape
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split()
SOBE, DESCE = ('sobe', 'novo'), ('desce', 'acaba')


def data_longa(iso):  # 2026-12-17 ou 2026-11
    a, m, *d = map(int, iso.split('-'))
    mes = f'{MESES[m - 1]} de {a}'
    return f'{"1º" if d[0] == 1 else d[0]} de {mes}' if d else mes


def juntar(texto):
    """Não deixa o R$ se separar do número no fim da linha, como faz site/js/graficos.js."""
    return re.sub(r'R\$ (?=\d)', 'R$\u00a0', escape(texto, quote=False))


def trocar(pagina, marca, conteudo):
    """Troca o conteúdo do único elemento achado por `marca` (a etiqueta de abertura), até ele fechar."""
    nome = re.match(r'<(\w+)', marca)[1]
    nova, n = re.subn(f'({marca})(.*?)(</{nome}>)', lambda r: r[1] + conteudo + r[3], pagina, flags=re.S)
    if n != 1:
        raise SystemExit(f'{marca}: achei {n} no index.html, esperava 1')
    return nova


def main():
    contas = json.loads((SITE / 'dados/contas.json').read_text())
    m = json.loads((SITE / 'dados/mudancas.json').read_text())
    estados = json.loads((SITE / 'dados/estados.json').read_text())
    conf = json.loads((SITE / 'dados/conferencia.json').read_text())
    arquivo = SITE / 'index.html'
    pagina = arquivo.read_text()
    gastos, receita = data_longa(contas['atualizado']), data_longa(contas['ultima_receita'])

    def placar(sentidos):
        itens = [x['placar'] for x in m['mudancas'] if x['ano'] == 2027 and x.get('placar') and x['sentido'] in sentidos]
        return ''.join(f'<li><span>{juntar(a)}</span><b>{juntar(b)}</b></li>' for a, b in itens)

    pagina = trocar(pagina, '<p class="lede" id="lede">', escape(m['abertura'], quote=False))
    pagina = trocar(pagina, '<p class="nota" id="datas-capa">',
                    f'<span>Gastos até {gastos}. Arrecadação até {receita}.</span><a href="#situacao">Situação dos dados</a>')
    pagina = trocar(pagina, '<ul id="placar-sobe">', placar(SOBE))
    pagina = trocar(pagina, '<ul id="placar-desce">', placar(DESCE))
    quantas = [sum(x['ano'] == 2027 and x['sentido'] in g for x in m['mudancas']) for g in (SOBE, DESCE, ('aberto',))]
    pagina = trocar(pagina, '<span id="placar-resto">',
                    'Em 2027, {} mudanças sobem ou começam, {} descem ou acabam e {} estão em aberto.'.format(*quantas))
    pagina = trocar(pagina, '<span id="conferido">', f'Normas conferidas em {data_longa(m["conferido_em"])}.')
    dia, hora = conf['em'].split('T')
    cartoes = [
        ('Última conferência', '/'.join(reversed(dia.split('-'))), f'Às {hora.replace(":", "h")}, no horário de Brasília. É refeita toda segunda-feira.'),
        ('Testes dos dados', f'{conf["testes"]} aprovados', 'Somas, datas e valores possíveis. Se um só falhar, o site fica com os dados anteriores.'),
        ('Comparação com outra fonte', f'{len(conf["itens"])} de {len(conf["itens"])}', 'Totais dentro do limite de diferença aceito, na <a href="#m-conferencia">tabela mais abaixo</a>.'),
    ]
    pagina = trocar(pagina, '<div class="cartoes" id="m-situacao">',
                    ''.join(f'<article class="cartao"><h4>{t}</h4><p class="n">{n}</p><p>{x}</p></article>' for t, n, x in cartoes))
    datas = {'d-orcamento': contas['atualizado'], 'd-receita': contas['ultima_receita'], 'd-cartao': contas['mes_cartao'],
             'd-normas': m['conferido_em'], 'mes-bcb': contas['contas_publicas']['mes'], 'mes-ipca': contas['mes_ipca'],
             'mes-poderes': contas['poderes']['mes'], 'mes-uf': contas['estados']['mes'], 'd-estados': estados['conferido_em']}
    textos = {c: data_longa(v) for c, v in datas.items()} | {'ano-atual': str(contas['anos'][-1])}
    for classe, texto in textos.items():
        pagina, n = re.subn(rf'(<(\w+) class="{classe}">)[^<]*(</\2>)', lambda r: r[1] + texto + r[3], pagina)
        if not n:
            raise SystemExit(f'{classe}: não achei no index.html')
    arquivo.write_text(pagina)
    print(f'site/index.html: gastos até {gastos}, normas de {data_longa(m["conferido_em"])}')


if __name__ == '__main__':
    main()
