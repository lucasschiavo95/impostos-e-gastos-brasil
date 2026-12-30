#!/usr/bin/env bash
# Roda na Vercel antes de publicar. A cópia no GitHub Pages só muda quando todos os testes passam, e traz em versao.txt a
# impressão digital do que foi testado. Aqui a Vercel espera a dela aparecer lá. Se não aparecer, o site anterior continua no ar.
set -euo pipefail
[ "${VERCEL_ENV:-production}" = production ] || { echo "Prévia: publica sem esperar."; exit 0; }
cd "$(dirname "$0")/.."
copia=https://lucasschiavo95.github.io/impostos-e-gastos-brasil/versao.txt
minha=$(scripts/versao.sh site)
for _ in $(seq "${TENTATIVAS:-120}"); do
  testada=$(curl -fsS -m 10 "$copia?x=$RANDOM$RANDOM" || true)
  [ "$testada" = "$minha" ] && { echo "Testada e aprovada: $minha"; exit 0; }
  sleep "${PAUSA:-10}"
done
echo "A versão $minha não passou nos testes do GitHub em 20 minutos (a aprovada é ${testada:-desconhecida}). Nada foi publicado."
exit 1
