# Revisão independente

O site mostra 57 mudanças de impostos. **Conferidas por alguém de fora do projeto: 0.** Até agora a leitura das normas foi do próprio projeto, com ajuda de inteligência artificial, e isso não substitui outra pessoa.

## Como ajudar

1. Escolha uma mudança. As do primeiro grupo são as mais urgentes. Cada uma traz o texto inteiro do cartão, com as ressalvas.
2. Abra a fonte e confira quatro coisas: o valor, a data, para quem vale e se a norma ainda está em vigor.
3. Use o link "mandar o resultado" da mudança, também se estiver tudo certo ou se não deu para concluir. Seu nome só aparece no site se você quiser.

O resultado fica num aviso público do GitHub, e o cartão do site passa a mostrar quem conferiu, quando, o quê e o link desse aviso. Se o número mudar depois, a revisão antiga deixa de valer e os testes pedem outra. O formato do registro está no [CONTRIBUTING.md](CONTRIBUTING.md#conferir-uma-mudança-de-imposto).

Nome e profissão são declarados por quem revisou. O projeto não confere diploma nem registro profissional, e a revisão não é um certificado.

## Auditoria rápida: três números

Se for conferir só três, estes sustentam boa parte do site. Os dois primeiros pedem alguém que entenda de imposto. O terceiro, só uma planilha.

**1. CBS de 10,4% a partir de 1º de março de 2027**

1. Na [Resolução do Senado 61/2026](https://www2.camara.leg.br/legin/fed/ressen/2026/resolucao-61-10-dezembro-2026-800467-publicacaooriginal-182479-pl.html), ache a alíquota de referência da CBS: 10,5%.
2. Na [LC 214/2025, art. 347](https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html), veja o desconto de 0,1 ponto em 2027.
3. No [comunicado da Receita e do Comitê Gestor](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs), veja a data. O plenário do STF ainda vai julgar o acordo.
4. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20CBS%20de%2010%2C4%25&mudanca=CBS%2C%20o%20novo%20imposto%20federal%20sobre%20o%20consumo%20%282027%29)

**2. Imposto de renda de R$ 385,10 num salário de R$ 6.000, sem dependentes**

1. Abra as [tabelas de 2026 da Receita](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026). O INSS desse salário é de R$ 641,51.
2. Faça a conta com a tabela mensal e com o desconto de quem ganha até R$ 7.350, ou compare com um sistema de folha.
3. Se puder, repita com R$ 5.000 (dá zero) e R$ 10.000 com 2 dependentes (dá R$ 1.465,27).
4. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20imposto%20de%20renda%20no%20sal%C3%A1rio&mudanca=Imposto%20de%20renda%20no%20sal%C3%A1rio%20%282026%29)

**3. Gasto do Executivo federal em 2025: R$ 3,10 trilhões na época**

1. Baixe o [arquivo de 2025 no Portal da Transparência](https://portaldatransparencia.gov.br/download-de-dados/orcamento-despesa/2025) (menos de 1 MB) e abra a planilha.
2. Some a coluna "ORÇAMENTO REALIZADO (R$)", menos as linhas em que o "CÓDIGO GRUPO DE DESPESA" é 6, que é a amortização da dívida. Em 30/12/2026 dava R$ 3.096.635 milhões.
3. O site mostra esse valor com a inflação, em "Gastos e impostos em cada governo", e por isso ele muda todo mês. Multiplique pelo último número-índice do IPCA e divida pela média de 2025, na [tabela 1737 do IBGE](https://sidra.ibge.gov.br/tabela/1737). Com novembro de 2026, a conta é vezes 1,05938 e dá R$ 3,28 trilhões.
4. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20gasto%20federal%20de%202025&mudanca=Gasto%20do%20Executivo%20federal%20em%202025)

## Só tem meia hora?

Estas alcançam mais gente. Conferir uma já ajuda:

- **CBS, o novo imposto federal sobre o consumo (2027)**
- **Cashback da CBS para famílias de baixa renda (2027)**
- **Imposto Seletivo sobre cigarro, bebida e outros (2027)**
- **LCI, LCA e outros investimentos isentos (2027)**
- **Limite do MEI (2027)**
- **Aluguel de quem tem quatro imóveis ou mais (2027)**
- **Imposto de renda no salário (2026)**
- **Dividendos acima de R$ 50 mil por mês (2026)**

Trabalha com folha de pagamento? Compare os simuladores com o seu sistema. Com as tabelas de 2026, o site dá:

| Caso | Resultado no site |
|---|---|
| Salário de R$ 3.500, sem dependentes | INSS de R$ 308,60 e imposto de renda zero |
| Salário de R$ 6.000, sem dependentes | INSS de R$ 641,51 e imposto de renda de R$ 385,10 |
| Salário de R$ 10.000, com 2 dependentes | INSS de R$ 988,09 e imposto de renda de R$ 1.465,27 |
| Compra de R$ 100, sem imposto, a partir de março de 2027 | CBS de R$ 10,40 e IBS de R$ 0,10 |

<!-- Daqui para baixo, gerado por scripts/lista_de_revisao.py -->

## 1. Fonte que não abriu na última releitura

### IPVA no Amazonas (2027)

- **O site diz:** 1,5% ou 2% → 3% ou 4%
- **Explicação:** Carro de até 1.000 cilindradas paga 3%; acima disso, 4%. Elétricos e híbridos pagam 2%. O imposto tinha caído pela metade em 2026. A lei vale 90 dias depois da publicação. Para carro usado, o imposto nasce em 1º de janeiro, antes desse prazo. A alta é discutida na Justiça; até 29 de dezembro não achamos decisão.
- **Quando:** 11 de março de 2027. O Tribunal de Justiça analisa se a alta vale em 2027 ou só em 2028.
- **Situação:** Em lei desde 11 de dezembro de 2026; discutida na Justiça
- **Grau de certeza:** Regra definida, mas a data pode mudar; conferido em parte: a página oficial não abriu na última releitura
- **Fonte:** [Lei Complementar 294/2026, do Amazonas](<https://sapl.al.am.leg.br/media/sapl/public/normajuridica/2026/15309/294.pdf>); [ficha da lei na Assembleia](<https://sapl.al.am.leg.br/norma/15309>); [nota do governo do Amazonas](<https://www.agenciaamazonas.am.gov.br/notas/nota-reajuste-do-ipva/>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPVA%20no%20Amazonas%20%282027%29&mudanca=IPVA%20no%20Amazonas%20%282027%29)

### IPVA de carro híbrido em São Paulo (2027)

- **O site diz:** isento → 1%
- **Explicação:** Vale para carros só a hidrogênio e para híbridos que rodam com etanol, com motor elétrico de pelo menos 40 kW e bateria de pelo menos 150 volts, até R$ 273.732,36 em 2027. Os outros pagam 4%. A alíquota sobe um ponto por ano: 2% em 2028, 3% em 2029 e 4% a partir de 2030.
- **Quando:** 1º de janeiro de 2027
- **Situação:** Em lei; o limite de 2027 foi publicado pela Fazenda
- **Grau de certeza:** Definido; conferido em parte: a página oficial não abriu na última releitura
- **Fonte:** [Lei 18.065/2024, de São Paulo](<https://legislacao.fazenda.sp.gov.br/Paginas/Lei-18065-de-2024.aspx>); [limite de 2027, na Fazenda de São Paulo](<https://www.sfp.sp.gov.br/sefaz/noticias/veiculos_hibridos_e_a_hidrogenio_terao_aliquota_reduzida_de_ipva_em_2027>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPVA%20de%20carro%20h%C3%ADbrido%20em%20S%C3%A3o%20Paulo%20%282027%29&mudanca=IPVA%20de%20carro%20h%C3%ADbrido%20em%20S%C3%A3o%20Paulo%20%282027%29)

## 2. Reforma: CBS, IBS, Imposto Seletivo e cashback

### CBS, o novo imposto federal sobre o consumo (2027)

- **O site diz:** 10,4%
- **Explicação:** Entra no lugar do PIS e da Cofins, que já estavam embutidos nos preços. Comida da cesta básica paga zero; saúde, educação e a maioria dos remédios pagam 4,16%. O valor passa a aparecer separado na nota. O Senado fixou 10,5%, número que aparece no noticiário; a lei desconta 0,1 ponto em 2027, por causa do IBS de teste. O relator estima que as famílias paguem, em média, 7,1%.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [Resolução do Senado 61/2026 e LC 214/2025, art. 347](<https://www2.camara.leg.br/legin/fed/ressen/2026/resolucao-61-10-dezembro-2026-800467-publicacaooriginal-182479-pl.html>); [média de 7,1%, na Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/reforma-tributaria-senado-aprova-cbs-de-105-para-2027>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20CBS%2C%20o%20novo%20imposto%20federal%20sobre%20o%20consumo%20%282027%29&mudanca=CBS%2C%20o%20novo%20imposto%20federal%20sobre%20o%20consumo%20%282027%29)

### PIS e Cofins (2027)

- **O site diz:** até 9,25% sobre a receita → fim
- **Explicação:** As duas contribuições sobre a receita das empresas deixam de existir, e a CBS assume o lugar delas. Por isso o fim do PIS e da Cofins não quer dizer, sozinho, que os preços vão cair.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [LC 214/2025, art. 542](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20PIS%20e%20Cofins%20%282027%29&mudanca=PIS%20e%20Cofins%20%282027%29)

### IPI (2027)

- **O site diz:** varia por produto → 0% para quase tudo
- **Explicação:** O imposto sobre produtos industrializados zera para quase todos os produtos. Continua para os que têm fabricação incentivada na Zona Franca de Manaus e alíquota de 6,5% ou mais, quando são feitos fora dela, e para itens de informática. Cigarros, bebidas alcoólicas e veículos trocam o IPI pelo Imposto Seletivo.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [Cartilha da CBS, Receita Federal](<https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/dezembro/arquivo/cartilha-cbs-perguntas-e-respostas/>); [LC 214/2025, art. 454](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPI%20%282027%29&mudanca=IPI%20%282027%29)

### IOF dos seguros (2027)

- **O site diz:** cobrado sobre o preço do seguro → fim
- **Explicação:** O IOF deixa de valer para seguros, e a CBS entra no lugar. O resultado no preço depende de cada seguro e da seguradora. O IOF de empréstimos, câmbio e investimentos continua.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já está na Constituição; acordo no STF adiou de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [EC 132/2023, em estudo publicado pela Fazenda](<https://www.gov.br/fazenda/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria/estudos/2024-02_ec-132_quadro_comparativo_nunes.pdf>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IOF%20dos%20seguros%20%282027%29&mudanca=IOF%20dos%20seguros%20%282027%29)

### Cashback da CBS para famílias de baixa renda (2027)

- **O site diz:** 100% da CBS de volta em luz, água e gás
- **Explicação:** Para famílias do Cadastro Único com renda de até meio salário mínimo por pessoa. O responsável precisa morar no Brasil e ter CPF regular. Volta toda a CBS do botijão de até 13 kg e das contas de luz, água, esgoto, gás encanado e telefone ou internet, e 20% da CBS das outras compras. Produtos com Imposto Seletivo, como cigarro e bebida alcoólica, não contam. Nas contas, o desconto vem na fatura, até R$ 37 cada; o resto é depositado. A inclusão é automática para quem cumpre as condições: não há inscrição à parte. Peça a nota com o CPF de alguém da família, para a compra entrar na conta. O CPF na nota, sozinho, não dá direito.
- **Quando:** Compras feitas a partir de 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [Cartilha da CBS, Receita Federal](<https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/dezembro/arquivo/cartilha-cbs-perguntas-e-respostas/>); [LC 214/2025, arts. 112 a 118, na Câmara](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Cashback%20da%20CBS%20para%20fam%C3%ADlias%20de%20baixa%20renda%20%282027%29&mudanca=Cashback%20da%20CBS%20para%20fam%C3%ADlias%20de%20baixa%20renda%20%282027%29)

### Imposto Seletivo sobre cigarro, bebida e outros (2027)

- **O site diz:** varia por produto
- **Explicação:** Incide sobre cigarros, bebidas alcoólicas e açucaradas, veículos, barcos, aviões e loterias, no lugar do IPI que esses produtos pagavam. O governo diz que as alíquotas de 2027 mantêm a carga atual. Minérios e petróleo ficam em zero em 2027. As alíquotas de 2028 ainda serão votadas. Veja as alíquotas na tabela abaixo.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou de 2 de fevereiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [Ministério da Fazenda, sobre a MP 1.399/2026](<https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/novembro/governo-federal-define-aliquotas-do-imposto-seletivo-para-2027-por-meio-de-medida-provisoria>); [Lei 15.588, na Câmara](<https://www2.camara.leg.br/legin/fed/lei/2026/lei-15588-15-dezembro-2026-800522-publicacaooriginal-182546-pl.html>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20Seletivo%20sobre%20cigarro%2C%20bebida%20e%20outros%20%282027%29&mudanca=Imposto%20Seletivo%20sobre%20cigarro%2C%20bebida%20e%20outros%20%282027%29)

### IBS, o novo imposto de estados e municípios (2027)

- **O site diz:** 0,1%
- **Explicação:** Alíquota de teste: 0,05% para o estado e 0,05% para o município. A partir de 2029 o IBS cresce aos poucos, enquanto ICMS e ISS diminuem, até substituí-los em 2033.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [LC 214/2025, art. 344](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IBS%2C%20o%20novo%20imposto%20de%20estados%20e%20munic%C3%ADpios%20%282027%29&mudanca=IBS%2C%20o%20novo%20imposto%20de%20estados%20e%20munic%C3%ADpios%20%282027%29)

### Quais produtos continuam com IPI (2027)

- **O site diz:** lista final não publicada
- **Explicação:** A Receita divulgou listas preliminares dos produtos que manterão IPI para proteger a Zona Franca de Manaus: os que têm fabricação incentivada lá e são feitos fora dela. Até a data desta conferência, a lista definitiva não tinha sido encontrada.
- **Quando:** Deveria valer em 1º de março de 2027
- **Situação:** A Receita recebeu sugestões em dezembro
- **Grau de certeza:** Depende de decisão
- **Fonte:** [Receita Federal, dezembro de 2026](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/receita-federal-abre-consulta-publica-sobre-produtos-da-zona-franca-de-manaus-e-aliquotas-do-ipi-a-partir-de-2027>); [regra, LC 214/2025, art. 454](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Quais%20produtos%20continuam%20com%20IPI%20%282027%29&mudanca=Quais%20produtos%20continuam%20com%20IPI%20%282027%29)

## 3. Investimentos

### LCI, LCA e outros investimentos isentos (2027)

- **O site diz:** isento → 5% do rendimento
- **Explicação:** Passa a haver imposto de renda sobre o rendimento de LCI, LCA, LIG, CRI, CRA e, nos ativos desses setores, de fundos imobiliários e Fiagros. Continuam isentos os títulos emitidos e também integralizados, ou seja, pagos pelo investidor, até 31 de dezembro de 2026. É preciso cumprir as duas condições.
- **Quando:** 1º de janeiro de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.588/2026](<https://www2.camara.leg.br/legin/fed/lei/2026/lei-15588-15-dezembro-2026-800522-publicacaooriginal-182546-pl.html>); [notícia da Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/publicada-lei-que-institui-imposto-para-big-techs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20LCI%2C%20LCA%20e%20outros%20investimentos%20isentos%20%282027%29&mudanca=LCI%2C%20LCA%20e%20outros%20investimentos%20isentos%20%282027%29)

### Dividendos acima de R$ 50 mil por mês (2026)

- **O site diz:** isento → 10% na fonte
- **Explicação:** Vale quando a mesma empresa paga mais de R$ 50 mil em um mês à mesma pessoa. Também há 10% sobre dividendos enviados ao exterior. Lucros de até 2025, com distribuição aprovada até 31 de dezembro de 2025, ficam de fora.
- **Quando:** 1º de janeiro de 2026
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.270/2025](<https://www2.camara.leg.br/legin/fed/lei/2025/lei-15270-26-novembro-2025-798354-publicacaooriginal-177117-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Dividendos%20acima%20de%20R%24%2050%20mil%20por%20m%C3%AAs%20%282026%29&mudanca=Dividendos%20acima%20de%20R%24%2050%20mil%20por%20m%C3%AAs%20%282026%29)

### Juros sobre capital próprio (2026)

- **O site diz:** 15% → 17,5%
- **Explicação:** É uma das formas de a empresa distribuir lucro aos sócios e acionistas. O imposto é retido na fonte.
- **Quando:** 1º de janeiro de 2026
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [LC 224/2025, art. 8º](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-224-26-dezembro-2025-798608-normaatualizada-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Juros%20sobre%20capital%20pr%C3%B3prio%20%282026%29&mudanca=Juros%20sobre%20capital%20pr%C3%B3prio%20%282026%29)

## 4. Imposto de renda e INSS

### Imposto de renda na declaração anual (2027)

- **O site diz:** pagava acima do limite da tabela → zero até R$ 60 mil por ano
- **Explicação:** É a primeira declaração com a nova isenção. Quem ganhou até R$ 60 mil em 2026 não paga; entre R$ 60 mil e R$ 88,2 mil há desconto, que diminui conforme a renda sobe. No desconto em folha, a regra vale desde janeiro de 2026.
- **Quando:** Declaração entregue em 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.270/2025, art. 11-A](<https://www2.camara.leg.br/legin/fed/lei/2025/lei-15270-26-novembro-2025-798354-publicacaooriginal-177117-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20de%20renda%20na%20declara%C3%A7%C3%A3o%20anual%20%282027%29&mudanca=Imposto%20de%20renda%20na%20declara%C3%A7%C3%A3o%20anual%20%282027%29)

### Limite do MEI (2027)

- **O site diz:** R$ 81 mil → R$ 110 mil por ano
- **Explicação:** Mais gente pode pagar o valor fixo do microempreendedor em vez dos impostos de empresa comum. Quem abrir o MEI durante 2027 tem limite proporcional: R$ 9.166,67 por mês de atividade, contando o mês de abertura inteiro. O MEI também passa a poder ter dois empregados, cada um ganhando um salário mínimo ou o piso da categoria. Em 2028 o limite vai a R$ 140 mil. Perdão de dívidas: em 1º de janeiro a União cancela, sem pedido nem taxa, o INSS do MEI vencido até 13 de outubro de 2026, com juros e multa. ICMS e ISS não entram, e quem discute a dívida na Justiça precisa desistir da ação. Quem segue como MEI perde o perdão se atrasar as mensalidades de janeiro a junho de 2027.
- **Quando:** 1º de janeiro de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [LC 238/2026](<https://www2.camara.leg.br/legin/fed/leicom/2026/leicomplementar-238-21-outubro-2026-800071-publicacaooriginal-181678-pl.html>); [perdão das dívidas, na Procuradoria da Fazenda](<https://www.gov.br/pgfn/pt-br/servicos/perguntas-frequentes/perguntas-frequentes-perdao-do-mei>); [meses que não podem atrasar, na Procuradoria da Fazenda](<https://www.gov.br/pgfn/pt-br/assuntos/noticias/2026/perdao-de-dividas-do-mei-pela-pgfn-sera-automatico>); [notícia da Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-10/sancionada-lei-que-perdoa-divida-e-aumenta-limite-de-mei>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Limite%20do%20MEI%20%282027%29&mudanca=Limite%20do%20MEI%20%282027%29)

### Mensalidade do MEI (2027)

- **O site diz:** R$ 81,05 → R$ 87,15 por mês
- **Explicação:** A parte do INSS é 5% do salário mínimo, que passa de R$ 1.621 para R$ 1.743. O valor de 2027 é conta deste site. Comércio, indústria e serviços pagam alguns reais a mais de ICMS ou ISS.
- **Quando:** A partir da competência de janeiro de 2027
- **Situação:** Decorre do novo salário mínimo, já publicado
- **Grau de certeza:** Definido; conta deste site
- **Fonte:** [Decreto 13.219/2026, salário mínimo de 2027](<https://www.in.gov.br/web/dou/-/decreto-n-13.219-de-23-de-dezembro-de-2026-752400372>); [5% e valor de 2026, tabela do INSS](<https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Mensalidade%20do%20MEI%20%282027%29&mudanca=Mensalidade%20do%20MEI%20%282027%29)

### INSS patronal de 17 setores (2027)

- **O site diz:** 10% da folha → 15% da folha
- **Explicação:** Setores como tecnologia, têxtil, construção e transporte voltam aos poucos à contribuição de 20% sobre os salários. A parte cobrada sobre a receita cai: era 60% da alíquota antiga e passa a 40%. Em 2028 a volta fica completa. Para usar essa regra, a empresa precisa manter pelo menos 75% da média de empregados do ano anterior; o 13º fica fora da conta da folha.
- **Quando:** 1º de janeiro de 2027
- **Situação:** Já é lei; mantida pelo STF em abril de 2026
- **Grau de certeza:** Definido
- **Fonte:** [Decisão do STF, na Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-04/stf-mantem-reoneracao-gradual-da-folha-de-pagamento-ate-2027>); [Lei 14.973/2024, na Câmara](<https://www2.camara.leg.br/legin/fed/lei/2024/lei-14973-16-setembro-2024-796242-publicacaooriginal-173011-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20INSS%20patronal%20de%2017%20setores%20%282027%29&mudanca=INSS%20patronal%20de%2017%20setores%20%282027%29)

### CSLL dos bancos (2027)

- **O site diz:** 20% → 25% do lucro
- **Explicação:** É a contribuição sobre o lucro, cobrada além do imposto de renda da empresa.
- **Quando:** 1º de abril de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.588/2026](<https://www2.camara.leg.br/legin/fed/lei/2026/lei-15588-15-dezembro-2026-800522-publicacaooriginal-182546-pl.html>); [notícia da Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/publicada-lei-que-institui-imposto-para-big-techs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20CSLL%20dos%20bancos%20%282027%29&mudanca=CSLL%20dos%20bancos%20%282027%29)

### Tabela do INSS de 2027 (2027)

- **O site diz:** teto de R$ 8.475,55 → não publicada até 30 de dezembro
- **Explicação:** As alíquotas do trabalhador vão de 7,5% a 14%, por faixa de salário. As faixas são corrigidas todo começo de ano pela inflação, e a primeira acompanha o salário mínimo.
- **Quando:** Costuma sair em janeiro
- **Situação:** Alíquotas sem mudança anunciada
- **Grau de certeza:** Depende de decisão
- **Fonte:** [Tabela de 2026, INSS](<https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Tabela%20do%20INSS%20de%202027%20%282027%29&mudanca=Tabela%20do%20INSS%20de%202027%20%282027%29)

### Tabela mensal do imposto de renda de 2027 (2027)

- **O site diz:** não publicada até 30 de dezembro
- **Explicação:** Até 30 de dezembro de 2026, a Receita não tinha página com a tabela de 2027. A isenção até R$ 5 mil por mês está na lei e não depende dessa publicação.
- **Quando:** Sem data
- **Situação:** Sem mudança anunciada
- **Grau de certeza:** Depende de decisão
- **Fonte:** [Receita Federal, tabelas de 2026](<https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Tabela%20mensal%20do%20imposto%20de%20renda%20de%202027%20%282027%29&mudanca=Tabela%20mensal%20do%20imposto%20de%20renda%20de%202027%20%282027%29)

### Imposto de renda no salário (2026)

- **O site diz:** cobrança bem abaixo de R$ 5 mil → zero até R$ 5 mil por mês
- **Explicação:** Quem ganha até R$ 5 mil por mês deixou de pagar. Entre R$ 5 mil e R$ 7.350 há desconto, que diminui conforme o salário sobe.
- **Quando:** 1º de janeiro de 2026
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.270/2025, tabela da Receita](<https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20de%20renda%20no%20sal%C3%A1rio%20%282026%29&mudanca=Imposto%20de%20renda%20no%20sal%C3%A1rio%20%282026%29)

### INSS da empresa no primeiro emprego (2026)

- **O site diz:** 20% do salário → 10% do salário
- **Explicação:** Vale para contratar, por 6 a 24 meses, quem tem de 18 a 29 anos, nunca teve emprego formal e está em uma destas situações: estuda (faculdade, curso técnico ou profissional, ou educação de jovens e adultos); já concluiu a faculdade ou o curso profissional; ou parou de estudar e se matricula em até dois meses depois de contratado. Contrato de experiência, trabalho intermitente e avulso não contam como emprego anterior. A vaga precisa ser nova, e esses contratos têm limite: em geral, 10% dos empregados. MEI e empresa do Simples não têm esse desconto no INSS. O FGTS do trabalhador também fica menor: em vez de 8%, são 2% na microempresa, 4% na empresa de pequeno porte e em entidades sem fins lucrativos e 6% nas demais.
- **Quando:** 29 de dezembro de 2026
- **Situação:** Em vigor; o Congresso derrubou o veto
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.601/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/lei-n-15.601-de-28-de-dezembro-de-2026-753054869>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20INSS%20da%20empresa%20no%20primeiro%20emprego%20%282026%29&mudanca=INSS%20da%20empresa%20no%20primeiro%20emprego%20%282026%29)

### CSLL das fintechs (2026)

- **O site diz:** 9% → 12% do lucro
- **Explicação:** Vale para instituições de pagamento e outras empresas financeiras que pagavam a alíquota comum. Vai a 15% em 2028. As financeiras pagam 17,5% e passam a 20% em 2028.
- **Quando:** 1º de abril de 2026
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [LC 224/2025, art. 7º](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-224-26-dezembro-2025-798608-normaatualizada-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20CSLL%20das%20fintechs%20%282026%29&mudanca=CSLL%20das%20fintechs%20%282026%29)

## 5. ICMS, IPVA e herança

### ICMS da gasolina (2027)

- **O site diz:** R$ 1,57 → R$ 1,64 por litro
- **Explicação:** O valor é fixo por litro e igual em todo o país. São 7 centavos a mais, se o posto repassar tudo.
- **Quando:** 1º de fevereiro de 2027
- **Situação:** Aprovado e ratificado pelos estados
- **Grau de certeza:** Definido
- **Fonte:** [Convênio ICMS 127/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/despacho-n-50-de-27-de-outubro-de-2026-740656710>); [ratificação pelos estados](<https://www.in.gov.br/web/dou/-/ato-declaratorio-n-27-de-28-de-outubro-de-2026-741102579>); [valor de hoje, Convênios ICMS 112 e 113/2025](<https://www.in.gov.br/web/dou/-/despacho-n-27-de-5-de-setembro-de-2025-653617176>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20ICMS%20da%20gasolina%20%282027%29&mudanca=ICMS%20da%20gasolina%20%282027%29)

### ICMS do diesel (2027)

- **O site diz:** R$ 1,17 → R$ 1,30 por litro
- **Explicação:** São 13 centavos a mais por litro. Como o diesel move caminhões e ônibus, pode pesar no frete e na passagem.
- **Quando:** 1º de fevereiro de 2027
- **Situação:** Aprovado e ratificado pelos estados; em outubro eles estudavam reduzir o aumento
- **Grau de certeza:** Definido
- **Fonte:** [Convênio ICMS 128/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/despacho-n-50-de-27-de-outubro-de-2026-740656710>); [ratificação pelos estados](<https://www.in.gov.br/web/dou/-/ato-declaratorio-n-27-de-28-de-outubro-de-2026-741102579>); [valor de hoje, Convênios ICMS 112 e 113/2025](<https://www.in.gov.br/web/dou/-/despacho-n-27-de-5-de-setembro-de-2025-653617176>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20ICMS%20do%20diesel%20%282027%29&mudanca=ICMS%20do%20diesel%20%282027%29)

### ICMS do gás de cozinha (2027)

- **O site diz:** R$ 1,47 → R$ 1,54 por quilo
- **Explicação:** Num botijão de 13 kg, são 91 centavos a mais, se o aumento for todo repassado. Em 1º de março vem outro: a CBS de R$ 0,184 por quilo, ou R$ 2,39 no botijão, que hoje não paga PIS nem Cofins.
- **Quando:** 1º de fevereiro de 2027
- **Situação:** Aprovado e ratificado pelos estados
- **Grau de certeza:** Definido
- **Fonte:** [Convênio ICMS 128/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/despacho-n-50-de-27-de-outubro-de-2026-740656710>); [ratificação pelos estados](<https://www.in.gov.br/web/dou/-/ato-declaratorio-n-27-de-28-de-outubro-de-2026-741102579>); [CBS dos combustíveis, Portaria MF 3.543/2026](<https://www.in.gov.br/web/dou/-/portaria-mf-n-3.543-de-30-de-novembro-de-2026-747561417>); [isenção de hoje, Decreto 5.059/2004](<https://www2.camara.leg.br/legin/fed/decret/2004/decreto-5059-30-abril-2004-531838-normaatualizada-pe.html>); [valor de hoje, Convênios ICMS 112 e 113/2025](<https://www.in.gov.br/web/dou/-/despacho-n-27-de-5-de-setembro-de-2025-653617176>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20ICMS%20do%20g%C3%A1s%20de%20cozinha%20%282027%29&mudanca=ICMS%20do%20g%C3%A1s%20de%20cozinha%20%282027%29)

### ICMS geral em Mato Grosso do Sul (2027)

- **O site diz:** 17% → 19%
- **Explicação:** Vale para produtos sem alíquota própria. A lei foi publicada no Diário Oficial em 11 de dezembro de 2026, e a alíquota muda 90 dias depois.
- **Quando:** 11 de março de 2027
- **Situação:** Sancionada em 10 de dezembro e publicada em 11 de dezembro de 2026
- **Grau de certeza:** Definido
- **Fonte:** [Lei 6.666/2026, no Diário Oficial de Mato Grosso do Sul](<https://assets.imprensaoficial.ms.gov.br/public/prd/Diario%20Oficial/2026/12/11/DO12357_11_12_2026.pdf>); [mesma lei, no portal de legislação](<https://aacpdappls.net.ms.gov.br/appls/legislacao/secoge/govato.nsf/2cab8d75940ca72e04256d1a004acf14/88bf4feee13c0ef504258eca0048491c?OpenDocument=>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20ICMS%20geral%20em%20Mato%20Grosso%20do%20Sul%20%282027%29&mudanca=ICMS%20geral%20em%20Mato%20Grosso%20do%20Sul%20%282027%29)

### ICMS geral em Sergipe (2027)

- **O site diz:** 19% → 20,5%
- **Explicação:** Vale para produtos sem alíquota própria. A Assembleia aprovou o projeto em 22 de dezembro. Ainda não encontramos a sanção nem a publicação no Diário Oficial.
- **Quando:** 1º de abril de 2027
- **Situação:** Aprovado pela Assembleia em 22 de dezembro; falta a sanção
- **Grau de certeza:** Falta confirmar
- **Fonte:** [Assembleia de Sergipe, sobre a alta para 20,5%](<https://al.se.leg.br/aprovado-projeto-que-atualiza-aliquota-geral-do-icms-em-sergipe/>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20ICMS%20geral%20em%20Sergipe%20%282027%29&mudanca=ICMS%20geral%20em%20Sergipe%20%282027%29)

### IPVA de carro elétrico em Pernambuco (2027)

- **O site diz:** isento → 1%
- **Explicação:** Só para os que valem mais de R$ 150 mil. O 1% é para quem compra o carro a partir de 1º de abril de 2027. Quem já tem, ou compra até 31 de março, só começa a pagar em 2028, com alíquota de 2%. Os mais baratos continuam isentos.
- **Quando:** 1º de abril de 2027
- **Situação:** Em lei desde 11 de dezembro de 2026
- **Grau de certeza:** Definido
- **Fonte:** [Lei 19.361/2026, de Pernambuco](<https://www.sefaz.pe.gov.br/Legislacao/Tributaria/Documents/legislacao/Leis_Tributarias/2026/Lei19361_2026.htm>); [lei do IPVA atualizada](<https://legis.alepe.pe.gov.br/texto.aspx?id=6962&tipo=TEXTOATUALIZADO>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPVA%20de%20carro%20el%C3%A9trico%20em%20Pernambuco%20%282027%29&mudanca=IPVA%20de%20carro%20el%C3%A9trico%20em%20Pernambuco%20%282027%29)

### Imposto sobre herança e doação (2027)

- **O site diz:** cada estado escolhia → quanto maior o valor, maior a alíquota
- **Explicação:** A lei nacional obriga os estados a cobrar mais de heranças maiores, até o teto de 8%, e a usar o valor de mercado dos bens. Mas cada estado precisa mudar a própria lei, e um aumento só vale no ano seguinte. Previdência privada fica fora.
- **Quando:** Depende de cada estado
- **Situação:** A lei nacional já vale; faltam leis estaduais
- **Grau de certeza:** Depende de decisão
- **Fonte:** [LC 227/2026, arts. 146 a 159](<https://www2.camara.leg.br/legin/fed/leicom/2026/leicomplementar-227-13-janeiro-2026-798657-normaatualizada-pl.html>); [Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-07/reforma-tributaria-impulsiona-doacoes-de-imoveis-herdeiros>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20sobre%20heran%C3%A7a%20e%20doa%C3%A7%C3%A3o%20%282027%29&mudanca=Imposto%20sobre%20heran%C3%A7a%20e%20doa%C3%A7%C3%A3o%20%282027%29)

### IPVA no Acre em 2028 (2027)

- **O site diz:** 2% → 3% para carro usado
- **Explicação:** Em 2027 nada muda para quem já tem carro. A alíquota de 3% só chega ao usado em janeiro de 2028. O carro novo paga 2% só no primeiro IPVA; no ano seguinte, passa a 3%. Táxis e motoristas de aplicativo continuam em 2%; o motorista de aplicativo precisa comprovar a atividade.
- **Quando:** 1º de janeiro de 2028 para carro usado
- **Situação:** Aprovado pela Assembleia em 22 de dezembro; falta a sanção
- **Grau de certeza:** Depende de decisão
- **Fonte:** [Governo do Acre](<https://agencia.ac.gov.br/aleac-aprova-atualizacao-do-ipva-no-acre-com-foco-no-fortalecimento-das-financas-estaduais-e-municipais/>); [quem fica fora do aumento, governo do Acre](<https://agencia.ac.gov.br/carros-novos-e-veiculos-de-aplicativo-nao-devem-ter-aumento-na-aliquota-do-ipva-no-acre/>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPVA%20no%20Acre%20em%202028%20%282027%29&mudanca=IPVA%20no%20Acre%20em%202028%20%282027%29)

### IPVA de carro com 20 anos ou mais (2026)

- **O site diz:** dependia do estado → fim em todo o país
- **Explicação:** Vale para carros de passeio, caminhonetes e veículos de uso misto. Ônibus, micro-ônibus, reboques e semirreboques ficam de fora. Alguns estados já davam isenção antes disso, e a regra mais favorável continua valendo.
- **Quando:** Desde dezembro de 2025; vale no IPVA de 2026
- **Situação:** Já está na Constituição
- **Grau de certeza:** Definido
- **Fonte:** [Emenda Constitucional 137/2025, na Câmara](<https://www2.camara.leg.br/legin/fed/emecon/2025/emendaconstitucional-137-9-dezembro-2025-798457-publicacaooriginal-177326-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPVA%20de%20carro%20com%2020%20anos%20ou%20mais%20%282026%29&mudanca=IPVA%20de%20carro%20com%2020%20anos%20ou%20mais%20%282026%29)

### IPVA no Paraná (2026)

- **O site diz:** 3,5% → 1,9%
- **Explicação:** Vale para carros, caminhonetes e motos acima de 170 cilindradas. Motos até 170 cilindradas são isentas. Ônibus, caminhões, veículos de aluguel e carros a gás natural (GNV) continuam em 1%. O estado manteve os 1,9% no IPVA de 2027.
- **Quando:** 1º de janeiro de 2026
- **Situação:** Em vigor
- **Grau de certeza:** Definido
- **Fonte:** [Lei 22.645/2025, do Paraná](<https://www.sefanet.pr.gov.br/dados/SEFADOCUMENTOS/112202522645.pdf>); [lei do IPVA atualizada, arts. 4º e 14](<https://www.sefanet.pr.gov.br/dados/SEFADOCUMENTOS/12200314260.pdf>); [alíquota mantida em 2027, governo do Paraná](<https://www.parana.pr.gov.br/aen/Noticia/Estado-divulga-calendario-de-vencimentos-do-IPVA-2027-confira-datas>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPVA%20no%20Paran%C3%A1%20%282026%29&mudanca=IPVA%20no%20Paran%C3%A1%20%282026%29)

### IPVA no Amazonas (2026)

- **O site diz:** 3% ou 4% → 1,5% ou 2%
- **Explicação:** O corte pela metade durou pouco: uma lei de dezembro de 2026 devolve os 3% e 4% aos carros comuns. Elétricos e híbridos, que pagavam 3% antes do corte e 1,5% em 2026, vão a 2%. O cartão de 2027 explica desde quando.
- **Quando:** 1º de janeiro de 2026
- **Situação:** Em vigor até a nova lei valer
- **Grau de certeza:** Definido
- **Fonte:** [LC 280/2025, do Amazonas](<https://sistemas.sefaz.am.gov.br/get/Normas.do?metodo=viewDoc&uuidDoc=55cd9884-c370-4dbb-8721-b50b36865f92>); [governo do Amazonas](<https://www.agenciaamazonas.am.gov.br/noticias/com-reducao-do-ipva-em-2026-o-amazonas-lidera-como-o-estado-com-a-aliquota-mais-baixa-do-brasil/>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20IPVA%20no%20Amazonas%20%282026%29&mudanca=IPVA%20no%20Amazonas%20%282026%29)

### ICMS geral em Alagoas (2026)

- **O site diz:** 19% → 20,5%
- **Explicação:** Vale para produtos sem alíquota própria. O estado cobra ainda 1% para o fundo de combate à pobreza.
- **Quando:** 1º de abril de 2026
- **Situação:** Em vigor
- **Grau de certeza:** Definido
- **Fonte:** [Lei 9.776/2025, de Alagoas](<https://sapl.al.al.leg.br/media/sapl/public/normajuridica/2025/3699/lei_no_9.776_de_22_de_dezembro_de_2025.pdf>); [alíquota anterior, portal nacional do Difal](<https://dfe-portal.svrs.rs.gov.br/Difal/aliquotas>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20ICMS%20geral%20em%20Alagoas%20%282026%29&mudanca=ICMS%20geral%20em%20Alagoas%20%282026%29)

### ICMS dos combustíveis (2026)

- **O site diz:** gasolina R$ 1,47 → R$ 1,57 por litro
- **Explicação:** O diesel subiu de R$ 1,12 para R$ 1,17 por litro, e o gás de cozinha, de R$ 1,39 para R$ 1,47 por quilo. O valor é igual em todo o país.
- **Quando:** 1º de janeiro de 2026
- **Situação:** Em vigor até 31 de janeiro de 2027
- **Grau de certeza:** Definido
- **Fonte:** [Convênios ICMS 112 e 113/2025, no Diário Oficial](<https://www.in.gov.br/web/dou/-/despacho-n-27-de-5-de-setembro-de-2025-653617176>); [valores anteriores, na Agência Brasil](<https://agenciabrasil.ebc.com.br/radioagencia-nacional/economia/audio/2026-01/combustiveis-ficam-mais-caros-em-todo-o-pais>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20ICMS%20dos%20combust%C3%ADveis%20%282026%29&mudanca=ICMS%20dos%20combust%C3%ADveis%20%282026%29)

## 6. Outras

### Passagem aérea em voo nacional (2027)

- **O site diz:** zero de PIS e Cofins → 10,4% de CBS
- **Explicação:** O imposto zero das passagens vale até 31 de dezembro de 2026, e a CBS começa em março. O governo não disse como ficam janeiro e fevereiro. Conta a alíquota do dia em que o bilhete é emitido, mesmo que o voo seja depois. Empresas aéreas regionais pagam 6,24%. O preço pode subir menos que isso, porque a empresa desconta o imposto do que compra.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou a CBS de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar
- **Fonte:** [Lei 14.592/2023, art. 2º](<https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14592.htm>); [regra da emissão, na LC 242/2026](<https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp242.htm>); [LC 242, na Câmara](<https://www2.camara.leg.br/legin/fed/leicom/2026/leicomplementar-242-18-dezembro-2026-800535-publicacaooriginal-182602-pl.html>); [Lei 14.592, na Câmara](<https://www2.camara.leg.br/legin/fed/lei/2023/lei-14592-30-maio-2023-794239-publicacaooriginal-167968-pl.html>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Passagem%20a%C3%A9rea%20em%20voo%20nacional%20%282027%29&mudanca=Passagem%20a%C3%A9rea%20em%20voo%20nacional%20%282027%29)

### Carro elétrico ou híbrido montado aqui com peças importadas (2027)

- **O site diz:** 14% → 35%
- **Explicação:** É o imposto de importação dos carros que chegam desmontados. Os que chegam prontos ou quase prontos já pagam 35% desde julho de 2026. A cota que entrava sem imposto acaba em 31 de dezembro.
- **Quando:** 1º de janeiro de 2027
- **Situação:** Em vigor, com data marcada
- **Grau de certeza:** Definido
- **Fonte:** [Resolução Gecex 774/2025, no Diário Oficial](<https://www.in.gov.br/web/dou/-/resolucao-gecex-n-774-de-30-de-julho-de-2025-645275718>); [cota sem imposto, Resolução Gecex 927/2026](<https://www.in.gov.br/web/dou/-/resolucao-gecex-n-927-de-29-de-junho-de-2026-716756963>); [35% confirmados pelo Ministério do Desenvolvimento](<https://www.gov.br/mdic/pt-br/assuntos/noticias/2026/junho/medidas-do-gecex-reduzem-custos-incentivam-investimentos-e-fortalecem-exportacoes>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Carro%20el%C3%A9trico%20ou%20h%C3%ADbrido%20montado%20aqui%20com%20pe%C3%A7as%20importadas%20%282027%29&mudanca=Carro%20el%C3%A9trico%20ou%20h%C3%ADbrido%20montado%20aqui%20com%20pe%C3%A7as%20importadas%20%282027%29)

### Uso da rede por quem tem energia solar (2027)

- **O site diz:** 60% → 75% do custo de distribuição
- **Explicação:** Quem gera a própria energia paga parte do custo da rede sobre o que devolve e usa depois. Essa parte vai a 90% em 2028. Usinas acima de 500 kW que abastecem outro endereço ou um grupo podem ter regra própria. Fica de fora até 2045 quem já tinha o sistema ou pediu a ligação até o começo de janeiro de 2023. É tarifa da conta de luz, não imposto.
- **Quando:** 1º de janeiro de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 14.300/2022, arts. 26 e 27](<https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14300.htm>); [Lei 14.300, na Câmara](<https://www2.camara.leg.br/legin/fed/lei/2022/lei-14300-6-janeiro-2022-792217-normaatualizada-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Uso%20da%20rede%20por%20quem%20tem%20energia%20solar%20%282027%29&mudanca=Uso%20da%20rede%20por%20quem%20tem%20energia%20solar%20%282027%29)

### Encargo sobre descontos na conta de luz (2027)

- **O site diz:** desconto 52,9% menor na energia solar
- **Explicação:** A lei pôs um teto no que todos pagam para bancar esses descontos. O que passa do teto sai de quem recebe o desconto: 52,9% dele para quem gera a própria energia e 15,7% para quem compra de fontes incentivadas. Nem todo mundo que gera a própria energia paga: depende do tipo de ligação. A Aneel não informou quanto isso muda em cada conta.
- **Quando:** Contas a partir de janeiro de 2027
- **Situação:** Aprovado pela Aneel
- **Grau de certeza:** Definido
- **Fonte:** [Aneel, 16/12/2026](<https://www.gov.br/aneel/pt-br/assuntos/noticias/2026/orcamento-da-cde-2027-de-r-56-4-bilhoes-e-aprovado-pela-aneel>); [regras de cobrança](<https://www.gov.br/aneel/pt-br/assuntos/noticias/2026/regras-operacionais-e-de-faturamento-do-encargo-complementar-de-recursos-ecr-sao-aprovadas-pela-aneel>); [Lei 15.269/2025](<https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15269.htm>); [Lei 15.269, na Câmara](<https://www2.camara.leg.br/legin/fed/lei/2025/lei-15269-24-novembro-2025-798346-publicacaooriginal-177095-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Encargo%20sobre%20descontos%20na%20conta%20de%20luz%20%282027%29&mudanca=Encargo%20sobre%20descontos%20na%20conta%20de%20luz%20%282027%29)

### Encargo que todos pagam na conta de luz (2027)

- **O site diz:** + 0,67% no Norte e Nordeste
- **Explicação:** No Sul, Sudeste e Centro-Oeste, cai 0,71%. É só o efeito da CDE, o fundo que paga descontos e programas do setor elétrico, para casas e pequenos comércios. O reajuste completo de cada distribuidora sai em outra data.
- **Quando:** Nas tarifas de 2027
- **Situação:** Aprovado pela Aneel
- **Grau de certeza:** Definido
- **Fonte:** [Aneel, impacto estimado por região](<https://www.gov.br/aneel/pt-br/assuntos/noticias/2026/orcamento-da-cde-2027-de-r-56-4-bilhoes-e-aprovado-pela-aneel>); [Resolução Homologatória 3.624/2026](<https://www.in.gov.br/web/dou/-/resolucao-homologatoria-n-3.624-de-16-de-dezembro-de-2026-751429644>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Encargo%20que%20todos%20pagam%20na%20conta%20de%20luz%20%282027%29&mudanca=Encargo%20que%20todos%20pagam%20na%20conta%20de%20luz%20%282027%29)

### Papel sulfite e drywall importados (2027)

- **O site diz:** 14,4% e 9% → 25% e 20%
- **Explicação:** Imposto de importação maior por 12 meses, para proteger a produção nacional. Na mesma reunião, o governo manteve por mais um ano o imposto maior de copos, taças e outros itens de vidro.
- **Quando:** Do fim de dezembro de 2026 ao fim de 2027
- **Situação:** Aprovado pela Camex
- **Grau de certeza:** Definido
- **Fonte:** [Decisões da 243ª reunião do Gecex](<https://www.gov.br/mdic/pt-br/assuntos/camex/outros-documentos/deliberacoes/deliberacoes-da-243a-reuniao-ordinaria-do-comite-executivo-de-gestao-gecex>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Papel%20sulfite%20e%20drywall%20importados%20%282027%29&mudanca=Papel%20sulfite%20e%20drywall%20importados%20%282027%29)

### Sistema S: parte que fica com o governo (2027)

- **O site diz:** 3,5% → 7% do arrecadado
- **Explicação:** É o que a Receita retém por cobrar as contribuições de Sesi, Senai, Sesc, Senac, Sest, Senat, Senar e Sescoop. As empresas pagam o mesmo, e as entidades recebem menos.
- **Quando:** A partir de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.588/2026, art. 35](<https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15588.htm>); [Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/mudanca-aprovada-no-congresso-pode-cortar-300-mil-vagas-do-senai>); [Lei 15.588, na Câmara](<https://www2.camara.leg.br/legin/fed/lei/2026/lei-15588-15-dezembro-2026-800522-publicacaooriginal-182546-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Sistema%20S%3A%20parte%20que%20fica%20com%20o%20governo%20%282027%29&mudanca=Sistema%20S%3A%20parte%20que%20fica%20com%20o%20governo%20%282027%29)

### Dinheiro recebido para projetos culturais (2027)

- **O site diz:** podia entrar no imposto de renda → fora do imposto
- **Explicação:** Vale para verbas de fomento, Lei Rouanet e projetos aprovados pela Ancine. O cachê do próprio artista continua pagando.
- **Quando:** 1º de janeiro de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [LC 242/2026, art. 2º](<https://www.planalto.gov.br/ccivil_03/leis/lcp/Lcp242.htm>); [LC 242, na Câmara](<https://www2.camara.leg.br/legin/fed/leicom/2026/leicomplementar-242-18-dezembro-2026-800535-publicacaooriginal-182602-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Dinheiro%20recebido%20para%20projetos%20culturais%20%282027%29&mudanca=Dinheiro%20recebido%20para%20projetos%20culturais%20%282027%29)

### Aluguel de quem tem quatro imóveis ou mais (2027)

- **O site diz:** só imposto de renda → mais até 3,12% de CBS
- **Explicação:** Paga quem aluga quatro imóveis ou mais e recebeu acima de R$ 260,5 mil de aluguel em 2026. Também passa a pagar, no próprio ano de 2027, quem alugar quatro imóveis ou mais e superar esse limite em mais de 20%. Os outros donos seguem só no imposto de renda. O aluguel tem 70% de desconto na CBS, o que dá 3,12%, conta deste site. No residencial paga-se menos, porque R$ 600 por mês de cada imóvel, corrigidos pela inflação, ficam fora da conta. No aluguel por temporada, o desconto é menor.
- **Quando:** 1º de março de 2027. O plenário do STF ainda vai julgar o acordo que fixou essa data.
- **Situação:** Já é lei; acordo no STF adiou de janeiro para março
- **Grau de certeza:** Regra definida, mas a data pode mudar; conta deste site
- **Fonte:** [Receita Federal, guia do CNPJ para pessoas físicas](<https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/cnpj-da-pessoa-fisica/cnpj_para_pessoas_fisicas_guia_perguntas_respostas_1.2.pdf>); [limite, desconto e abatimento: LC 214/2025, arts. 251, 260 e 261](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-214-16-janeiro-2025-796905-normaatualizada-pl.html>); [data de 1º de março, no comunicado da Receita e do Comitê Gestor](<https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Aluguel%20de%20quem%20tem%20quatro%20im%C3%B3veis%20ou%20mais%20%282027%29&mudanca=Aluguel%20de%20quem%20tem%20quatro%20im%C3%B3veis%20ou%20mais%20%282027%29)

### CIDE-Digital, sobre as big techs (2027)

- **O site diz:** 5% da receita de certos serviços digitais
- **Explicação:** Incide sobre três atividades com usuários no Brasil: publicidade digital, intermediação entre usuários (como marketplaces, lojas de aplicativos e redes sociais) e exploração de dados dos usuários (vender, ceder, licenciar, transmitir ou dar acesso a terceiros). Na intermediação, conta só a comissão da plataforma. Paga quem faturou no ano anterior, somando as empresas do grupo, pelo menos 750 milhões de euros no mundo e R$ 100 milhões com esses serviços no Brasil. Ficam de fora, entre outros, serviços de instituições autorizadas pelo Banco Central ou pela CVM, telecomunicações e a venda de produtos próprios e de conteúdo próprio ou licenciado. A publicidade em veículo jornalístico só escapa se o site ou aplicativo existir principalmente para oferecer jornalismo sob responsabilidade editorial da própria empresa ou do grupo dela.
- **Quando:** 1º de abril de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.588/2026](<https://www2.camara.leg.br/legin/fed/lei/2026/lei-15588-15-dezembro-2026-800522-publicacaooriginal-182546-pl.html>); [notícia da Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/publicada-lei-que-institui-imposto-para-big-techs>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20CIDE-Digital%2C%20sobre%20as%20big%20techs%20%282027%29&mudanca=CIDE-Digital%2C%20sobre%20as%20big%20techs%20%282027%29)

### Contribuição dos serviços de streaming (Condecine) (2027)

- **O site diz:** até 3% da receita no Brasil
- **Explicação:** Quem paga é a empresa, não o assinante; a lei não diz se o custo pode ir para a mensalidade. Vale para vídeo sob demanda e TV pela internet, com até 3%, e para plataformas de compartilhamento de vídeo, com até 0,8%. Quem fatura menos de R$ 4,8 milhões por ano não paga. Streaming e TV pela internet podem abater até 60% do valor se contratarem obras brasileiras independentes. O pagamento vence em 31 de março do ano seguinte ao da receita. Como a lei só começa a valer no fim de 2027, nada é cobrado antes de 2028. Ficam de fora, entre outros, jornalismo, jogos eletrônicos e aulas em vídeo.
- **Quando:** Fim de dezembro de 2027; nenhum pagamento antes de 2028
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.616/2026, arts. 12 e 18](<https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15616.htm>); [notícia da Agência Brasil](<https://agenciabrasil.ebc.com.br/cultura/noticia/2026-12/sancionada-lei-que-cria-cota-nacional-nos-streamings>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Contribui%C3%A7%C3%A3o%20dos%20servi%C3%A7os%20de%20streaming%20%28Condecine%29%20%282027%29&mudanca=Contribui%C3%A7%C3%A3o%20dos%20servi%C3%A7os%20de%20streaming%20%28Condecine%29%20%282027%29)

### Corte nos benefícios fiscais (2027)

- **O site diz:** corte de 10% → corte de 20%
- **Explicação:** Empresas com desconto de imposto perdem mais uma parte dele. No lucro presumido, a margem usada no cálculo fica 20% maior, só sobre a receita que passa de R$ 5 milhões por ano. Na prática, pagam mais. A lei prevê exceções.
- **Quando:** 1º de janeiro de 2027 no imposto de renda; 1º de março nas contribuições e no IPI
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [LC 239/2026, arts. 4º e 15](<https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp239.htm>); [resumo do Ministério do Planejamento](<https://www.gov.br/planejamento/pt-br/assuntos/noticias/2026/sancionada-nesta-terca-24-11-a-lei-complementar-no-239-2026-que-promove-ajuste-nas-contas-publicas>); [LC 239, na Câmara](<https://www2.camara.leg.br/legin/fed/leicom/2026/leicomplementar-239-24-novembro-2026-800224-publicacaooriginal-182117-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Corte%20nos%20benef%C3%ADcios%20fiscais%20%282027%29&mudanca=Corte%20nos%20benef%C3%ADcios%20fiscais%20%282027%29)

### Imposto federal da gasolina e do etanol (2027)

- **O site diz:** zerado até 31 de dezembro → pode voltar em janeiro
- **Explicação:** Estão zerados R$ 0,89 por litro de gasolina pura (R$ 0,79 de PIS e Cofins e R$ 0,10 de Cide) e R$ 0,19 de etanol. Sem novo decreto, voltam em janeiro. Em 1º de março, a CBS entra no lugar do PIS e da Cofins: R$ 0,84 por litro de gasolina, R$ 0,38 de diesel e R$ 0,21 de etanol. O diesel já voltou a pagar PIS e Cofins em junho de 2026, R$ 0,35 por litro.
- **Quando:** A isenção vai até 31 de dezembro de 2026
- **Situação:** Sem decreto para janeiro até a data desta conferência
- **Grau de certeza:** Depende de decisão
- **Fonte:** [Decreto 13.200/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/decreto-n-13.200-de-9-de-dezembro-de-2026-749696620>); [CBS dos combustíveis, Portaria MF 3.543/2026](<https://www.in.gov.br/web/dou/-/portaria-mf-n-3.543-de-30-de-novembro-de-2026-747561417>); [PIS e Cofins dos combustíveis, Decreto 5.059/2004](<https://www2.camara.leg.br/legin/fed/decret/2004/decreto-5059-30-abril-2004-531838-normaatualizada-pe.html>); [valores, na Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/desoneracao-de-gasolina-e-etanol-e-prorrogada-ate-fim-do-ano>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20federal%20da%20gasolina%20e%20do%20etanol%20%282027%29&mudanca=Imposto%20federal%20da%20gasolina%20e%20do%20etanol%20%282027%29)

### Bets: proibidas, por enquanto (2027)

- **O site diz:** 13% da receita → proibidas desde setembro
- **Explicação:** Uma medida provisória de 25 de setembro de 2026 proibiu as apostas online, e por isso o imposto delas deixou de ser cobrado na prática. Se o Congresso não aprovar a medida, ela perde a validade no começo de março. Nesse caso, a lei anterior prevê 14% sobre a receita das casas de apostas em 2027.
- **Quando:** O Congresso tem até o começo de março de 2027
- **Situação:** Proibição em vigor, à espera do Congresso e do STF
- **Grau de certeza:** Depende de decisão
- **Fonte:** [MP 1.394/2026, no Planalto](<https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/Mpv/mpv1394.htm>); [alíquota de 2027, LC 224/2025](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-224-26-dezembro-2025-798608-normaatualizada-pl.html>); [prazo no Congresso, na Agência Brasil](<https://agenciabrasil.ebc.com.br/politica/noticia/2026-12/lula-diz-que-brasil-trabalha-para-zerar-apostas-line>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Bets%3A%20proibidas%2C%20por%20enquanto%20%282027%29&mudanca=Bets%3A%20proibidas%2C%20por%20enquanto%20%282027%29)

### Imposto de exportação do petróleo (2027)

- **O site diz:** acabaria em 31 de dezembro → 12% por mais 60 dias
- **Explicação:** Foi criado em março de 2026 para compensar o imposto zerado dos combustíveis. O governo prorroga em prazos curtos, enquanto o petróleo está caro.
- **Quando:** De 1º de janeiro a 1º de março de 2027
- **Situação:** Depende de nova decisão do governo
- **Grau de certeza:** Depende de decisão
- **Fonte:** [Resolução Gecex 1.012/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/resolucao-gecex-n-1.012-de-23-de-dezembro-de-2026-752630450>); [decisão, na Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-12/imposto-de-12-sobre-exportacao-de-petroleo-e-estendido-por-60-dias>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20de%20exporta%C3%A7%C3%A3o%20do%20petr%C3%B3leo%20%282027%29&mudanca=Imposto%20de%20exporta%C3%A7%C3%A3o%20do%20petr%C3%B3leo%20%282027%29)

### Imposto federal dos combustíveis (2026)

- **O site diz:** R$ 0,89 na gasolina → zero, temporariamente
- **Explicação:** O diesel ficou sem PIS e Cofins de 12 de março a 31 de maio, por causa da alta do petróleo. Desde junho voltou a pagar R$ 0,35 por litro, e o alívio passou a ser um subsídio, pago com dinheiro do governo. O etanol zerou em 10 de setembro. A gasolina teve um corte nessa data e zerou em 10 de outubro.
- **Quando:** Gasolina: de 10 de outubro a 31 de dezembro de 2026
- **Situação:** Zero para gasolina e etanol até 31 de dezembro; o diesel já voltou a pagar
- **Grau de certeza:** Definido
- **Fonte:** [Decreto 13.200/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/decreto-n-13.200-de-9-de-dezembro-de-2026-749696620>); [prazo do diesel e valores, Decreto 5.059/2004](<https://www2.camara.leg.br/legin/fed/decret/2004/decreto-5059-30-abril-2004-531838-normaatualizada-pe.html>); [subsídio ao diesel, Portaria MF 3.832/2026](<https://www.in.gov.br/web/dou/-/portaria-mf-n-3.832-de-24-de-dezembro-de-2026-752659022>); [Agência Brasil, março de 2026](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-03/lula-zera-imposto-e-subsidia-diesel-para-conter-alta-do-petroleo>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20federal%20dos%20combust%C3%ADveis%20%282026%29&mudanca=Imposto%20federal%20dos%20combust%C3%ADveis%20%282026%29)

### Imposto mínimo para renda alta (2026)

- **O site diz:** até 10%
- **Explicação:** Quem recebe mais de R$ 600 mil por ano, somando tudo, passa a ter um piso de imposto. Ele começa perto de zero e chega a 10% a partir de R$ 1,2 milhão.
- **Quando:** Renda de 2026, acertada na declaração de 2027
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [Lei 15.270/2025, art. 16-A](<https://www2.camara.leg.br/legin/fed/lei/2025/lei-15270-26-novembro-2025-798354-publicacaooriginal-177117-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Imposto%20m%C3%ADnimo%20para%20renda%20alta%20%282026%29&mudanca=Imposto%20m%C3%ADnimo%20para%20renda%20alta%20%282026%29)

### "Taxa das blusinhas" (2026)

- **O site diz:** 20% → 0% até US$ 50
- **Explicação:** O imposto de importação zerou nas compras de até US$ 50 feitas em sites do programa Remessa Conforme, da Receita. Neles, de US$ 50 a US$ 3 mil, continua em 60%, com desconto de US$ 30. Em sites fora do programa são 60% em qualquer valor. A lei permite ao Ministério da Fazenda baixar para 30% a faixa acima de US$ 50, mas não achamos norma que tenha feito isso. O ICMS do estado continua. A partir de março de 2027, a CBS também incide sobre importados.
- **Quando:** 12 de maio de 2026
- **Situação:** Em vigor por portaria do Ministério da Fazenda, que uma lei de setembro de 2026 autoriza. O ministério pode mudar a alíquota sem nova lei; o governo diz que a taxa não volta em 2027
- **Grau de certeza:** Definido
- **Fonte:** [Alíquotas em vigor, na Receita Federal](<https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/regras-futuras>); [Lei 15.502/2026, na Câmara](<https://www2.camara.leg.br/legin/fed/lei/2026/lei-15502-10-setembro-2026-799916-publicacaooriginal-181312-pl.html>); [aprovação no Senado, na Agência Brasil](<https://agenciabrasil.ebc.com.br/politica/noticia/2026-09/senado-aprova-mp-da-taxa-das-blusinhas-e-isencao-se-torna-definitiva>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20%22Taxa%20das%20blusinhas%22%20%282026%29&mudanca=%22Taxa%20das%20blusinhas%22%20%282026%29)

### Primeiro corte nos benefícios fiscais (2026)

- **O site diz:** benefício inteiro → corte de 10%
- **Explicação:** Reduziu descontos de imposto de vários setores. No lucro presumido, aumentou em 10% a margem usada no cálculo, só sobre a receita que passa de R$ 5 milhões por ano.
- **Quando:** A partir de janeiro de 2026
- **Situação:** Já é lei
- **Grau de certeza:** Definido
- **Fonte:** [LC 224/2025, art. 4º](<https://www2.camara.leg.br/legin/fed/leicom/2025/leicomplementar-224-26-dezembro-2025-798608-normaatualizada-pl.html>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Primeiro%20corte%20nos%20benef%C3%ADcios%20fiscais%20%282026%29&mudanca=Primeiro%20corte%20nos%20benef%C3%ADcios%20fiscais%20%282026%29)

### Exportação de petróleo bruto (2026)

- **O site diz:** sem imposto → 12%
- **Explicação:** Criado por medida provisória, junto com o corte dos tributos do diesel, para compensar a perda de receita. Desde 10 de julho vale por resolução do Gecex, renovada em prazos curtos.
- **Quando:** Março de 2026
- **Situação:** Em vigor; prorrogado por mais 60 dias em dezembro
- **Grau de certeza:** Definido
- **Fonte:** [Resolução Gecex 938/2026, no Diário Oficial](<https://www.in.gov.br/web/dou/-/resolucao-gecex-n-938-de-9-de-julho-de-2026-718114520>); [prorrogação, Resolução Gecex 1.012/2026](<https://www.in.gov.br/web/dou/-/resolucao-gecex-n-1.012-de-23-de-dezembro-de-2026-752630450>); [criação, na Agência Brasil](<https://agenciabrasil.ebc.com.br/economia/noticia/2026-03/lula-zera-imposto-e-subsidia-diesel-para-conter-alta-do-petroleo>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Exporta%C3%A7%C3%A3o%20de%20petr%C3%B3leo%20bruto%20%282026%29&mudanca=Exporta%C3%A7%C3%A3o%20de%20petr%C3%B3leo%20bruto%20%282026%29)

### Pneus de carro e panelas de alumínio importados (2026)

- **O site diz:** 25% e 14,4% → 30% e 25%
- **Explicação:** É o imposto de importação. O aumento dura um ano: até 9 de novembro de 2027 nos pneus e 28 de outubro de 2027 nas panelas.
- **Quando:** Outubro e novembro de 2026
- **Situação:** Em vigor
- **Grau de certeza:** Definido
- **Fonte:** [Resolução Gecex 978/2026, pneus](<https://www.gov.br/mdic/pt-br/assuntos/camex/resolucoes/gecex/resolucoes/resolucao-gecex-no-978-de-6-de-novembro-de-2026>); [Resolução Gecex 976/2026, panelas](<https://www.gov.br/mdic/pt-br/assuntos/camex/resolucoes/gecex/resolucoes/resolucao-gecex-no-976-de-26-de-outubro-de-2026-1>); [alíquotas anteriores](<https://www.gov.br/mdic/pt-br/assuntos/camex/outros-documentos/deliberacoes/deliberacoes-da-241a-reuniao-ordinaria-do-comite-executivo-de-gestao-gecex>)
- **Revisão:** falta. [Mandar o resultado](https://github.com/lucasschiavo95/impostos-e-gastos-brasil/issues/new?template=revisao-tributaria.yml&title=Revis%C3%A3o%3A%20Pneus%20de%20carro%20e%20panelas%20de%20alum%C3%ADnio%20importados%20%282026%29&mudanca=Pneus%20de%20carro%20e%20panelas%20de%20alum%C3%ADnio%20importados%20%282026%29)
