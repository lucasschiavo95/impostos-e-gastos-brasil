# Como contribuir

Este projeto mostra impostos e gastos públicos com a fonte de cada número. Correção de dado vale mais do que mudança de visual.

## Avisar um erro

Abra um [aviso no GitHub](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new) com:

- o número ou a frase que parece errada
- o link da fonte oficial
- a data em que você conferiu

## Conferir uma mudança de imposto

É a ajuda que mais falta. A [lista de revisão](REVISAO.md) mostra o que conferir, por ordem de urgência. Dá para conferir uma só.

O resultado chega por um aviso público no GitHub, que serve de registro. Quem cuida do projeto passa o aviso para o campo `revisto` da mudança, em `site/dados/mudancas.json`:

```json
"revisto": {
  "quem": "Nome, contador",
  "data": "2027-01-10",
  "conferiu": ["valor", "data", "publico", "vigencia"],
  "fonte": "https://endereço-da-norma-que-a-pessoa-abriu",
  "resultado": "confirmado",
  "registro": "https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/1",
  "depois": "o valor que o cartão mostrava quando foi conferido"
}
```

- `resultado` é `confirmado`, `corrigido` (o site mudou por causa da revisão) ou `inconclusivo`. O inconclusivo aparece no cartão, mas não conta como conferido.
- `quem` só leva nome com autorização da pessoa, dada no próprio aviso. Sem ela, use `null`. Nome e profissão são declarados: o projeto não confere diploma nem registro profissional.
- Se `depois` não bate mais com o cartão, os testes param: o número mudou e precisa de outra revisão.

## Mudar o código ou os dados

1. Rode o site como está no [README](README.md).
2. Se mudar uma alíquota ou uma norma, atualize `site/dados/mudancas.json` ou `site/dados/estados.json` e a data de conferência.
3. Rode `python3 scripts/testar_dados.py` e, em `testes/`, `npm test`.
4. Não edite à mão `emendas.json`, `cidades/` nem `conferencia.json`: eles saem dos scripts.

## Licença

O código está sob a licença MIT. Os dados montados pelo projeto estão sob CC BY 4.0. Ao reutilizar, cite o projeto e a fonte original de cada número.
