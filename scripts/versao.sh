#!/usr/bin/env bash
# Impressão digital de uma pasta: o sha256 da lista de arquivos com o sha256 de cada um. Uso: scripts/versao.sh site
set -euo pipefail
cd "$1"
find . -type f ! -name versao.txt -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum | cut -c1-64
