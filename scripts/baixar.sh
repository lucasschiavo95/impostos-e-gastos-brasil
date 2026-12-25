#!/usr/bin/env bash
# Baixa as bases públicas para dados/brutos/. Anos fechados já baixados não são baixados de novo.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dados/brutos/{orcamento,cartao,pago,estados}
PORTAL=https://portaldatransparencia.gov.br/download-de-dados
SICONFI=https://apidatalake.tesouro.gov.br/ords/siconfi/tt
ANO=${ANO:-$(date +%Y)}
MES=$(date +%Y%m)

baixar() { # url destino
  curl -fsSL --connect-timeout 10 --retry 4 --retry-delay 5 --retry-all-errors -m 180 -o "$2.parte" "$1" && mv "$2.parte" "$2"
}
export -f baixar

# O nome do arquivo da Receita Federal muda todo mês: procura o mais recente no índice de cada ano
relatorio_receita() {
  local base=https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/relatorios/arrecadacao-federal ano mes achado links
  for ano in "$ANO" $((ANO - 1)); do
    links=$(for inicio in 0 20; do curl -sSL --connect-timeout 10 --retry 4 --retry-all-errors -m 60 "$base/$ano?b_start:int=$inicio"; done | grep -oE "$base/$ano/[^\"/]*anexo[^\"/]*\.xlsx" || true)
    for mes in dez nov out set ago jul jun mai abr mar fev jan; do
      achado=$(grep -m1 -E -- "-$mes-?$ano" <<< "$links" || true)
      if [ -n "$achado" ]; then echo "$achado"; return; fi
    done
  done
  echo "falhou: relatório da Receita Federal não encontrado" >&2
}

# Planilha do Tesouro com o valor pago por todos os Poderes. O endereço muda todo mês: sai do catálogo.
# Só o ano corrente e o anterior; os mais antigos já estão em site/dados/contas.json e são mantidos
CATALOGO=dados/brutos/pago/catalogo.json
baixar "https://www.tesourotransparente.gov.br/ckan/api/3/action/package_show?id=despesas-e-transferencias-totais" "$CATALOGO" || echo "falhou: catálogo do Tesouro" >&2
pago() {
  python3 -c '
import json, re, sys
for r in json.load(open(sys.argv[1]))["result"]["resources"]:
    m = re.fullmatch(r"Despesas e Transferências da União - (\d{4})", r["name"].strip())
    if m and int(m[1]) >= int(sys.argv[2]) - 1:
        print(r["url"], f"dados/brutos/pago/{m[1]}.xlsx")' "$CATALOGO" "$ANO" || echo "falhou: planilhas do Tesouro" >&2
}

# Arrecadação de cada estado nos 12 meses até o bimestre: os dois mais recentes que já podem ter saído
estados() {
  local fim=$(( (10#$(date -d '-35 days' +%Y) * 12 + 10#$(date -d '-35 days' +%m) - 1) / 2 )) b uf
  for b in $((fim - 1)) $((fim - 2)); do
    for uf in 11 12 13 14 15 16 17 21 22 23 24 25 26 27 28 29 31 32 33 35 41 42 43 50 51 52 53; do
      echo "$SICONFI/rreo?an_exercicio=$((b / 6))&nr_periodo=$((b % 6 + 1))&co_tipo_demonstrativo=RREO&no_anexo=RREO-Anexo%2003&id_ente=$uf dados/brutos/estados/$((b / 6))_$((b % 6 + 1))_$uf.json"
    done
  done
}

{
  pago
  estados
  for ano in $(seq 2014 "$ANO"); do
    arq=dados/brutos/orcamento/$ano.zip
    # O ano corrente e o anterior ainda mudam
    if [ ! -s "$arq" ] || [ "$ano" -ge $((ANO - 1)) ]; then echo "$PORTAL/orcamento-despesa/$ano $arq"; fi
  done
  receita=$(relatorio_receita)
  if [ -n "$receita" ]; then echo "$receita/@@download/file dados/brutos/arrecadacao.xlsx"; fi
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
