# Impostos e gastos do Brasil

Site gratuito e de código aberto que mostra, em linguagem comum:

- **O que muda nos impostos:** as alíquotas que subiram e desceram em 2026 e as que sobem e descem em 2027, com a norma e o link de cada uma.
  Traz também a CBS e o Imposto Seletivo por produto, uma conta da CBS por compra, o calendário da reforma e os boatos desmentidos pela Receita.
- **Seu salário:** calculadora do imposto de renda, antes e depois da isenção até R$ 5 mil. O botão copia um link com o salário e os dependentes.
- **Sua conta:** salário, estado, carro e compras na mesma conta, com as mudanças de 2027 que cabem nesse perfil. No celular, o botão leva ao resultado. O link da conta também pode ser copiado.
- **Governos:** média anual de gastos e de impostos federais, já com a inflação, nos anos inteiros de cada presidente.
- **Busca:** imposto, estado, ministério, parlamentar ou cidade, no alto da página. No computador e no tablet o campo fica à vista; no celular, abre pelo botão Buscar. O menu tem cinco partes: Impostos, Simuladores, Gastos públicos, Transparência e Metodologia. Cada uma leva direto à seção. Dentro da parte, a própria página mostra as seções vizinhas. Na primeira tela, os dois simuladores ficam em destaque. Os gráficos podem ser baixados como imagem.
- **Arrecadação:** quanto cada tributo federal rende, desde 2019, o peso dos impostos no PIB e o que o governo deixa de cobrar.
- **Estados:** ICMS geral e IPVA de carro comum nos 27, o que muda em 2027 e quanto cada estado arrecada por habitante.
- **Gastos:** para onde vai o dinheiro do governo federal, desde 2014.
- **Poderes públicos:** quanto custam os tribunais federais, a Câmara, o Senado, o TCU, o Ministério Público e a Defensoria, desde 2019.
- **Dívida:** dívida bruta e déficit, em % do PIB, desde 2010.
- **Cortes:** o que cada ministério e programa perdeu ou ganhou no ano.
- **Transparência:** emendas parlamentares, por tipo, área, estado, cidade e parlamentar, e a parte sigilosa do cartão corporativo.
- **Metodologia:** de onde vem cada número e até que data, quanto confiar em cada mudança, a comparação com outra fonte oficial, glossário e erros já corrigidos. A capa mostra até quando vão os gastos e a arrecadação.

O site fica em `site/`: HTML, CSS e JavaScript puros, sem etapa de build. `js/app.js` carrega os dados e cada parte da página fica no seu arquivo.

Site publicado: https://lucasschiavo95.github.io/impostos-e-gastos-brasil/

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

Em `mudancas.json` e `estados.json`, dois campos dizem quanto confiar: `pendente` marca o que ainda depende de sanção ou que só a imprensa mostrou, e `trecho` marca a página que não abriu e foi lida só pelo trecho do buscador.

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
