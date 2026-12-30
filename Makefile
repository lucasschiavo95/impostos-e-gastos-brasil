# make dados: refaz os números a partir das fontes. make testar: confere os dados e o site. make ver: abre em http://localhost:8000
.PHONY: tudo dados testar ver
tudo: dados testar

dados:
	scripts/baixar.sh
	python3 scripts/montar_dados.py

testar:
	python3 scripts/testar_dados.py
	python3 scripts/recontar.py
	python3 scripts/testar_conferencia.py
	python3 scripts/escrever_pagina.py
	cd testes && npm install --no-fund --no-audit && npm test

ver:
	python3 -m http.server -d site 8000
