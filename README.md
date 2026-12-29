# Impostos e gastos do Brasil

Site gratuito e de código aberto que mostra o que muda nos impostos em 2027 e para onde vai o dinheiro do governo federal, com a fonte de cada número.

**[Abrir o site](https://lucasschiavo95.github.io/impostos-e-gastos-brasil/)** · [De onde vêm os dados](#de-onde-vêm-os-dados) · [Decisões de método](DECISOES.md) · [Apontar um erro](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new/choose)

[![O que muda nos impostos em 2027 e para onde vai o dinheiro](site/compartilhar.png)](https://lucasschiavo95.github.io/impostos-e-gastos-brasil/)

## Como ele aparece

No computador: capa clara, capa escura, busca aberta e a parte de gastos.

![Quatro telas do site no computador, com o cabeçalho em uma linha: marca, cinco seções, busca e tema](imagens/computador.jpg)

No celular: capa, menu aberto, busca, lista de mudanças e capa escura.

![Cinco telas do site no celular, com o cabeçalho em uma linha: marca, busca e menu](imagens/celular.jpg)

## O que tem no site

- **Impostos:** o que subiu e desceu em 2026 e o que muda em 2027, com a norma e o link de cada mudança. Inclui a CBS e o Imposto Seletivo por produto, o calendário da reforma e boatos desmentidos pela Receita.
- **Simuladores:** o imposto no seu salário, antes e depois da isenção até R$ 5 mil, e a conta do seu perfil, com estado, carro e compras. O resultado pode ser compartilhado por link.
- **Arrecadação e estados:** quanto cada tributo federal rende desde 2019, e o ICMS, o IPVA e a arrecadação por habitante nos 27.
- **Gastos públicos:** para onde vai o dinheiro desde 2014, a média de cada governo, o custo dos outros poderes e a dívida.
- **Transparência:** o que foi cortado, as emendas por área, cidade e parlamentar, e a parte sigilosa do cartão corporativo.
- **Metodologia:** a situação dos dados, a comparação com outra fonte oficial, o glossário e os erros já corrigidos.

A busca, no alto da página, acha imposto, estado, cidade, ministério e parlamentar. Os gráficos podem ser baixados como imagem, e as tabelas, em CSV.

Os dados do orçamento são atualizados toda segunda-feira e só vão ao ar se passarem nos testes. O site é independente, sem vínculo com o governo, e não é consultoria tributária.

O código fica em `site/`: HTML, CSS e JavaScript puros, sem etapa de build. `js/app.js` carrega os dados, e cada parte da página fica no seu arquivo.

## Como rodar

```bash
scripts/baixar.sh
```

```bash
python3 scripts/montar_dados.py && python3 scripts/testar_dados.py && python3 scripts/escrever_pagina.py
```

```bash
python3 -m http.server -d site 8000
```

Testes: `cd testes && npm install && npm test`.

## De onde vêm os dados

| Dado | Fonte |
|---|---|
| Orçamento, emendas e cartão | Portal da Transparência (CGU) |
| Arrecadação de cada tributo | Receita Federal, anexo do relatório mensal (tabela IV) |
| Justiça, Congresso, Ministério Público e sentenças pagas | Tesouro Nacional, despesas e transferências da União (valor pago) |
| ICMS e IPVA arrecadados | Siconfi, relatório fiscal dos estados (RREO, anexo 3) |
| Alíquotas de ICMS e IPVA | Página de cada estado, conferidas à mão |
| Inflação (IPCA) | IBGE, tabela 1737 do Sidra |
| Dívida, juros e déficit | Banco Central, séries 13762, 5793, 5760 e 5727 |
| Carga tributária e renúncias fiscais | Tesouro Nacional e Receita Federal, relatórios anuais |
| Tabelas do imposto de renda e do INSS | Receita Federal e INSS |
| Conferência dos totais | Tesouro Nacional, relatório fiscal (RREO) no Siconfi |
| Mudanças de impostos | Texto das leis, páginas oficiais e Agência Brasil, conferidos à mão |

## Como atualizar as mudanças de impostos

Elas ficam em `site/dados/mudancas.json`. Ao mudar algo, leia a norma no site oficial, preencha todos os
campos e atualize `conferido_em`. Se houver dia certo para começar, preencha `inicio`: o site conta os dias e troca para "já vale". O `testar_dados.py` recusa mudança sem fonte oficial e avisa quando a
última conferência tem mais de 60 dias. Os números do orçamento são atualizados sozinhos toda semana pelo
GitHub (`.github/workflows/atualizar-dados.yml`). Depois dos testes, o mesmo fluxo publica o site. Todo dia, `vigiar-site.yml` abre a página publicada e avisa por e-mail se algo não carregar.

Alguns campos dizem quanto confiar. Em `mudancas.json`, `pendente` marca o que ainda depende de sanção ou que só a imprensa mostrou; `parcial`, a mudança cuja página oficial não abriu na última releitura; `estimado`, o número que o site calculou por não haver um oficial; e `revisto`, a que alguém de fora conferiu, com o resultado, a fonte e o registro público (o formato está no [CONTRIBUTING.md](CONTRIBUTING.md)). Em `estados.json`, `trecho` marca a página lida só pelo trecho do buscador. Depois de mudar `mudancas.json`, rode `python3 scripts/lista_de_revisao.py`, que refaz a [lista de revisão](REVISAO.md).

`emendas.json` e `cidades/` saem do `montar_dados.py`; `conferencia.json` sai do `testar_dados.py`. Nenhum deles deve ser editado à mão.

As alíquotas dos estados ficam em `site/dados/estados.json`: `icms` traz o ano atual e o seguinte, e `ipva_ano` diz de que ano é a
fonte. Estado que muda o ICMS geral precisa ter também um cartão em `mudancas.json`; o teste confere.

Das planilhas do Tesouro só são baixados o ano corrente e o anterior. Os anos mais antigos são mantidos a partir do próprio
`site/dados/contas.json`: não apague esse arquivo.

## O que revisar todo ano

- **Janeiro:** sanção do orçamento em `mudancas.json` e do ICMS de Sergipe e do IPVA do Acre; IPVA dos estados com fonte anterior a 2027. Nas duas primeiras semanas o site segue em 2026; o ano novo entra sozinho quando houver orçamento e um mês de gastos. Revise as tabelas do imposto de renda e do INSS em `site/js/ir.js`, com os testes em `testes/util.test.mjs`.
- **Março a abril:** carga tributária em `site/dados/contexto.json`, quando o Tesouro publica o boletim.
- **Setembro:** renúncias fiscais em `site/dados/contexto.json`, com o projeto de orçamento.

## Cuidados na leitura

As escolhas de método, com o motivo de cada uma, estão em [DECISOES.md](DECISOES.md).

- Os gastos por área cobrem o Poder Executivo federal. Justiça, Congresso e Ministério Público vêm de outra base, que inclui contas de anos anteriores pagas no ano: não some os dois.
- A amortização da dívida fica separada: quase toda ela é dívida antiga trocada por nova.
- A conta do perfil mostra cada imposto em separado. Não some imposto de renda, INSS, IPVA, ICMS e CBS num único total: cada um tem base e momento diferentes.
- A comparação entre governos usa só anos inteiros. 2016 teve dois presidentes e 2026 ainda não fechou. A arrecadação federal desta base começa em 2019.
- Verba que cai ao longo do ano nem sempre é corte: pode ser previsão refeita ou dinheiro que mudou de programa.
- A arrecadação é a bruta, como a Receita Federal divulga. O Tesouro desconta restituições e por isso mostra cerca de 4% menos em 2025. Os arquivos do Portal da Transparência e os dados abertos por estado da Receita têm meses incompletos: não use para tributo.

## Licença e contribuição

Código sob [licença MIT](LICENSE). Dados montados pelo projeto sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Para avisar um erro ou propor mudança, veja [CONTRIBUTING.md](CONTRIBUTING.md).
