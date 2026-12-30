# Manutenção

Para quem cuida do projeto.

## Como atualizar as mudanças de impostos

Elas ficam em `site/dados/mudancas.json`. Ao mudar algo, leia a norma no site oficial, preencha todos os
campos e atualize `conferido_em`. Se houver dia certo para começar, preencha `inicio`: o site conta os dias e troca para "já vale". O `testar_dados.py` recusa mudança sem fonte oficial e avisa quando a
última conferência tem mais de 60 dias. Os números do orçamento são atualizados sozinhos toda semana pelo
GitHub (`.github/workflows/atualizar-dados.yml`). Depois dos testes, o mesmo fluxo publica uma cópia no GitHub Pages. O endereço principal é o da Vercel, que espera essa cópia aparecer antes de publicar a mesma versão (`scripts/esperar_testes.sh`). Se um teste falha, a Vercel mostra o envio como erro depois de 20 minutos e o site anterior continua no ar. Todo dia, `vigiar-site.yml` abre os dois endereços e avisa por e-mail se algo não carregar.

Alguns campos dizem quanto confiar. Em `mudancas.json`, `pendente` marca o que ainda depende de sanção ou que só a imprensa mostrou; `parcial`, a mudança cuja página oficial não abriu na última releitura; `estimado`, o número que o site calculou por não haver um oficial; e `revisto`, a que alguém de fora conferiu, com o resultado, a fonte e o registro público (o formato está no [CONTRIBUTING.md](CONTRIBUTING.md)). Em `estados.json`, `trecho` marca a página lida só pelo trecho do buscador. Depois de mudar `mudancas.json`, rode `python3 scripts/lista_de_revisao.py`, que refaz a [lista de revisão](REVISAO.md).

`emendas.json` e `cidades/` saem do `montar_dados.py`; `conferencia.json` sai do `testar_dados.py`. Nenhum deles deve ser editado à mão.

Ao criar um teste novo em `testar_dados.py`, plante o erro que ele deve pegar em `scripts/testar_conferencia.py`. Se `montar_dados.py` mudar uma regra, mude também `scripts/recontar.py`, escrito à parte.

As alíquotas dos estados ficam em `site/dados/estados.json`: `icms` traz o ano atual e o seguinte, e `ipva_ano` diz de que ano é a
fonte. Estado que muda o ICMS geral precisa ter também um cartão em `mudancas.json`; o teste confere.

Das planilhas do Tesouro só são baixados o ano corrente e o anterior. Os anos mais antigos são mantidos a partir do próprio
`site/dados/contas.json`: não apague esse arquivo.

## O que revisar todo ano

- **Janeiro:** sanção do orçamento em `mudancas.json` e do ICMS de Sergipe e do IPVA do Acre; IPVA dos estados com fonte anterior a 2027. Nas duas primeiras semanas o site segue em 2026; o ano novo entra sozinho quando houver orçamento e um mês de gastos. Revise as tabelas do imposto de renda e do INSS em `site/js/ir.js`, com os testes em `testes/util.test.mjs`.
- **Março a abril:** carga tributária em `site/dados/contexto.json`, quando o Tesouro publica o boletim.
- **Setembro:** renúncias fiscais em `site/dados/contexto.json`, com o projeto de orçamento.
