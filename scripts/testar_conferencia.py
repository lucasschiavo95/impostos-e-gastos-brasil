#!/usr/bin/env python3
"""Testa o próprio teste: estraga uma cópia dos dados, um erro por vez, e exige que a conferência perceba e aponte o motivo certo.

Cada erro roda numa pasta temporária, com o testar_dados.py de verdade. Nada em site/dados/ é tocado.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def cartao(b, com_dia=False):
    """Um cartão qualquer, já em lei. Não cita nenhum pelo nome, porque eles mudam todo ano."""
    return next(x for x in b['mudancas']['mudancas'] if x['sentido'] != 'aberto' and 'revisto' not in x and (not com_dia or x['quando'] != str(x['ano']) and x.get('inicio')))


# Cada função recebe os arquivos abertos {nome: conteúdo} e estraga um. O texto ao lado é o que a conferência precisa reclamar
def saude_a_mais(b): b['contas']['areas']['2025']['Saúde'][2] *= 1.05
def juros_a_menos(b): b['contas']['areas']['2025']['Juros da dívida'][3] *= 0.9
def ano_antigo_trocado(b): b['contas']['areas']['2018'], b['contas']['areas']['2019'] = b['contas']['areas']['2019'], b['contas']['areas']['2018']
def imposto_trocado(b): b['contas']['receitas']['2025'].update(Cofins=b['contas']['receitas']['2025']['CSLL'], CSLL=b['contas']['receitas']['2025']['Cofins'])
def imposto_sumiu(b): b['contas']['receitas']['2025'].pop('Imposto de Renda das empresas')
def inflacao_errada(b): b['contas']['fator']['2020'] = 1.05
def cartao_sem_um_mes(b): b['contas']['cartao']['2023'][2] = 11
def sigilo_maior_que_total(b): b['contas']['cartao']['2024'][1] = 999
def emenda_sem_estado(b): b['contas']['emendas_uf'].pop('SÃO PAULO')
def sinal_do_deficit(b): b['contas']['contas_publicas']['anos']['2024'][3] *= -1
def orgao_sumiu(b): b['contas']['poderes']['anos']['2024'].pop('Senado')
def meio_ano(b):
    for tipos in b['contas']['poderes']['anos']['2025'].values():
        for t in tipos: tipos[t] /= 2
def estado_sumiu(b): b['estados']['ufs'].pop('AC')
def icms_impossivel(b): b['estados']['ufs']['SP']['icms'] = [1.8, 1.8]
def ipva_so_no_numero(b): b['estados']['ufs']['SP']['ipva_menor'] = 2
def icms_muda_sem_cartao(b): b['estados']['ufs']['SP']['icms'] = [18, 19]
def carga_nao_fecha(b): b['contexto']['carga']['esferas']['Estados'] += 1
def renuncia_estoura(b): b['contexto']['renuncias']['itens'][0][1] = 9e9
def cartao_sem_fonte(b): cartao(b)['url'] = ''
def fonte_nao_oficial(b): cartao(b)['url'] = 'https://www.exemplo.com.br/ipi'
def so_noticia(b): cartao(b).update(url='https://agenciabrasil.ebc.com.br/x', mais=[])
def cartao_repetido(b): b['mudancas']['mudancas'].append(cartao(b))
def data_nao_bate(b):
    x = cartao(b, com_dia=True)
    x['inicio'] = f"{x['ano']}-{(int(x['inicio'][5:7]) + 5) % 12 + 1:02d}-01"
def stf_sem_aviso(b):
    b['mudancas']['aviso']['texto'] += ' O plenário ainda vai julgá-lo.'
    x = cartao(b)
    x['inicio'] = '2027-03-01'
    x.pop('data_aberta', None)
def cbs_do_noticiario(b): b['mudancas']['cbs_faixas']['linhas'][0][1] = '10,5%'
def cerveja_errada(b): next(l for l in b['mudancas']['seletivo']['linhas'] if l[0] == 'Cerveja')[1] = '14,2%'
def correcao_no_futuro(b): b['mudancas']['correcoes'][0][0] = '01/01/2999'
def lista_de_revisao_velha(b): cartao(b)['texto'] += ' Frase nova.'
def revisao_incompleta(b): cartao(b)['revisto'] = {'quem': 'Fulano', 'resultado': 'confirmado'}
def cidade_em_dobro(b): b['cidades/SP']['São Paulo']['anos'][0] *= 2
def estado_sem_cidades(b): b['cidades/AC'].clear()
def autor_sumiu(b): b['emendas']['autores'].pop(max(b['emendas']['autores'], key=lambda a: b['emendas']['autores'][a]['anos'][0][0]))
def cpf_exposto(b): b['cidades/SP']['São Paulo']['para'][0][0] = 'Fulano 123.456.789-09'
def arquivo_sem_registro(b): b['bases'].pop('emendas.zip')


ERROS = {
    saude_a_mais: 'Saúde em 2025', juros_a_menos: 'Juros da dívida em 2025', ano_antigo_trocado: 'soma por área', imposto_trocado: 'Cofins 2025', imposto_sumiu: 'Impostos em 2025',
    inflacao_errada: 'Inflação', cartao_sem_um_mes: 'nenhum mês faltando', sigilo_maior_que_total: 'parte sigilosa', emenda_sem_estado: 'emendas_uf', sinal_do_deficit: 'Contas públicas 2024',
    orgao_sumiu: '14 órgãos', meio_ano: 'Outros Poderes 2025', estado_sumiu: '27 com alíquota', icms_impossivel: 'São Paulo: ICMS', ipva_so_no_numero: 'São Paulo: ICMS', icms_muda_sem_cartao: 'ICMS geral que muda',
    carga_nao_fecha: 'soma de esferas', renuncia_estoura: 'cabem no total', cartao_sem_fonte: 'campos completos', fonte_nao_oficial: 'fonte oficial', so_noticia: 'só com notícia',
    cartao_repetido: 'repetida', data_nao_bate: 'data de início', stf_sem_aviso: 'depende do STF', cbs_do_noticiario: 'alíquota-padrão', cerveja_errada: 'Imposto Seletivo', correcao_no_futuro: 'nenhuma no futuro',
    lista_de_revisao_velha: 'REVISAO.md em dia', revisao_incompleta: 'Revisões de fora', cidade_em_dobro: 'soma das cidades', estado_sem_cidades: 'soma das cidades', autor_sumiu: 'autores',
    cpf_exposto: 'nenhum CPF', arquivo_sem_registro: 'Bases:',
}


def conferir_copia(estrago):
    """Copia os dados, aplica o estrago e devolve as linhas de erro que a conferência mostrou."""
    with tempfile.TemporaryDirectory() as pasta:
        copia = Path(pasta)
        shutil.copytree(RAIZ / 'site' / 'dados', copia / 'site' / 'dados')
        shutil.copytree(RAIZ / 'scripts', copia / 'scripts', ignore=shutil.ignore_patterns('__pycache__'))
        shutil.copy(RAIZ / 'REVISAO.md', copia)
        (copia / 'dados').mkdir()
        (copia / 'dados' / 'brutos').symlink_to(RAIZ / 'dados' / 'brutos')
        if estrago:
            arquivos = {str(f.relative_to(copia / 'site/dados'))[:-5]: f for f in (copia / 'site/dados').rglob('*.json')}
            bases = {n: json.loads(f.read_text()) for n, f in arquivos.items()}
            antes = {n: json.dumps(b) for n, b in bases.items()}
            estrago(bases)
            mudou = [n for n in bases if json.dumps(bases[n]) != antes[n]]
            assert len(mudou) == 1, f'{estrago.__name__} deveria estragar um arquivo e mexeu em {mudou}'
            arquivos[mudou[0]].write_text(json.dumps(bases[mudou[0]], ensure_ascii=False))
        r = subprocess.run([sys.executable, 'scripts/testar_dados.py'], cwd=copia, capture_output=True, text=True, env={**os.environ, 'PYTHONDONTWRITEBYTECODE': '1'})
        # Parar no meio não vale: a conferência tem de dizer o que está errado
        return r.returncode, re.findall(r'^ERRO  (.+)$', r.stdout, re.M), r.stderr.strip().splitlines()[-1:]


def main():
    with ThreadPoolExecutor(os.cpu_count()) as varios:
        certos, *resultados = varios.map(conferir_copia, [None, *ERROS])
    if certos[0]:
        sys.exit(f'A cópia sem estrago já falha: {certos[1:]}')
    escaparam = []
    for (estrago, motivo), (codigo, reclamou, queda) in zip(ERROS.items(), resultados):
        percebeu = codigo != 0 and any(motivo in l for l in reclamou)
        print(f'{"ok    " if percebeu else "ERRO  "}{estrago.__name__.replace("_", " ")}' + ('' if percebeu else f': esperava "{motivo}", veio {reclamou[:3] or queda or "nada"}'))
        escaparam += [] if percebeu else [estrago.__name__]
    print(f'\n{len(ERROS) - len(escaparam)} de {len(ERROS)} erros plantados foram percebidos')
    sys.exit(bool(escaparam))


if __name__ == '__main__':
    main()
