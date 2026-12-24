#!/usr/bin/env bash
# Baixa as bases públicas para dados/brutos/. Anos fechados já baixados não são baixados de novo.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dados/brutos/{orcamento,receitas,cartao}
PORTAL=https://portaldatransparencia.gov.br/download-de-dados
SICONFI=https://apidatalake.tesouro.gov.br/ords/siconfi/tt
ANO=${ANO:-$(date +%Y)}
MES=$(date +%Y%m)

baixar() { # url destino
  curl -fsSL --retry 4 --retry-delay 5 --retry-all-errors -m 180 -o "$2.parte" "$1" && mv "$2.parte" "$2"
}
export -f baixar

{
  for ano in $(seq 2014 "$ANO"); do
    for par in orcamento:orcamento-despesa receitas:receitas; do
      arq=dados/brutos/${par%%:*}/$ano.zip
      # O ano corrente e o anterior ainda mudam
      if [ ! -s "$arq" ] || [ "$ano" -ge $((ANO - 1)) ]; then echo "$PORTAL/${par##*:}/$ano $arq"; fi
    done
  done
  echo "$PORTAL/emendas-parlamentares/UNICO dados/brutos/emendas.zip"
  echo "https://apisidra.ibge.gov.br/values/t/1737/n1/all/v/2266/p/all dados/brutos/ipca.json"
  # Contas públicas em % do PIB, no Banco Central: dívida bruta, resultado sem juros, juros e resultado final
  for serie in 13762 5793 5760 5727; do
    echo "https://api.bcb.gov.br/dados/serie/bcdata.sgs.$serie/dados?formato=json&dataInicial=01/01/2010 dados/brutos/bcb_$serie.json"
  done
  # Conferência: o mesmo gasto e a mesma receita no relatório fiscal do Tesouro (último ano publicado:
  # o de dezembro só sai no fim de janeiro)
  for ano in $((ANO - 2)) $((ANO - 1)); do for anexo in 01 02; do
    echo "$SICONFI/rreo?an_exercicio=$ano&nr_periodo=6&co_tipo_demonstrativo=RREO&no_anexo=RREO-Anexo%20$anexo&id_ente=1 dados/brutos/rreo_${ano}_$anexo.json"
  done; done
} | xargs -P 6 -L 1 bash -c 'baixar "$0" "$1" || echo "falhou: $0" >&2'

# Cartão corporativo: um arquivo por mês; os meses mais recentes podem ainda não existir
for ano in $(seq 2019 "$ANO"); do
  for m in $(seq -w 1 12); do
    [ "$ano$m" -lt "$MES" ] || continue
    [ -s "dados/brutos/cartao/$ano$m.zip" ] || echo "$PORTAL/cpgf/$ano$m dados/brutos/cartao/$ano$m.zip"
  done
done | xargs -r -P 6 -L 1 bash -c 'baixar "$0" "$1" 2>/dev/null || echo "ainda não publicado: $1" >&2'
echo "Bases baixadas."
