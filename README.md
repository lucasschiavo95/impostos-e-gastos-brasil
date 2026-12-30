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

Os dados do orçamento são atualizados toda segunda-feira e só vão ao ar se passarem nos testes. O tamanho e o sha256 de cada arquivo baixado ficam em [`bases.json`](site/dados/bases.json); o histórico dele mostra qual arquivo da fonte mudou quando um número muda. É um projeto pessoal, sem financiamento, sem anúncios e sem ligação com governo, partido ou empresa. Não é consultoria tributária.

O código fica em `site/`: HTML, CSS e JavaScript puros, sem etapa de build. `js/app.js` carrega os dados, e cada parte da página fica no seu arquivo.

## Em que pé está

Esta é a primeira versão pública, aberta a revisão. O conteúdo previsto está pronto. A fase agora é de validação, não de função nova.

- **Feito:** cada mudança tem a norma ou a página oficial, relida pelo projeto; as que não abriram na última releitura estão marcadas no site. Os simuladores batem com os exemplos publicados pela Receita Federal e com uma segunda conta, escrita à parte. O site é testado em computador e celular, no Chromium, no Firefox e no motor do Safari.
- **Testado a cada envio:** `testar_dados.py` confere somas, datas e fontes. `recontar.py` refaz mais de 10 mil números a partir dos arquivos baixados, por outro caminho. `testar_conferencia.py` estraga uma cópia dos dados de 34 maneiras e exige que cada erro seja percebido. No navegador, o site passa por dez larguras, nos dois temas e com letra ampliada, com a checagem de acessibilidade do axe em cada uma. Três delas repetem com uma fonte mais larga, como a de alguns aparelhos.
- **Falta:** a conferência por alguém de fora, que é a ajuda mais importante. A [lista de revisão](REVISAO.md) mostra por onde começar em meia hora. Falta também ver [pessoas usando o site](testes/COM-PESSOAS.md) sem ajuda.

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

Com `make`, os mesmos passos são `make dados`, `make testar` (que também refaz a contagem e testa a própria conferência) e `make ver`. Só os testes do site: `cd testes && npm install && npm test`. Como atualizar os dados e o que revisar todo ano: [MANUTENCAO.md](MANUTENCAO.md).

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
