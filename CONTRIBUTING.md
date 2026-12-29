# Como contribuir

Este projeto mostra impostos e gastos públicos com a fonte de cada número. Correção de dado vale mais do que mudança de visual.

## Avisar um erro

Abra um [aviso no GitHub](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new) com:

- o número ou a frase que parece errada
- o link da fonte oficial
- a data em que você conferiu

## Conferir uma mudança de imposto

É a ajuda que mais falta. A [lista de revisão](REVISAO.md) mostra o que conferir, por ordem de urgência. Dá para conferir uma só.

## Mudar o código ou os dados

1. Rode o site como está no [README](README.md).
2. Se mudar uma alíquota ou uma norma, atualize `site/dados/mudancas.json` ou `site/dados/estados.json` e a data de conferência.
3. Rode `python3 scripts/testar_dados.py` e, em `testes/`, `npm test`.
4. Não edite à mão `emendas.json`, `cidades/` nem `conferencia.json`: eles saem dos scripts.

## Licença

O código está sob a licença MIT. Os dados montados pelo projeto estão sob CC BY 4.0. Ao reutilizar, cite o projeto e a fonte original de cada número.
