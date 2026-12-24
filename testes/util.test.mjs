import test from 'node:test';
import assert from 'node:assert/strict';
import { reais, curto, comSinal, variacao, dataLonga, frase, marcas, filtrar } from '../site/js/util.js';

test('valores em milhões viram texto', () => {
  assert.equal(reais(12600), 'R$ 12,6 bilhões');
  assert.equal(reais(1000), 'R$ 1,0 bilhão');
  assert.equal(reais(1260000), 'R$ 1,26 trilhão');
  assert.equal(reais(2566000), 'R$ 2,57 trilhões');
  assert.equal(reais(104.3), 'R$ 104 milhões');
  assert.equal(reais(-500), '−R$ 500 milhões');
  assert.equal(curto(216000), 'R$ 216 bi');
});
test('variações', () => {
  assert.equal(variacao(100, 88), -12);
  assert.equal(variacao(0, 5), null);
  assert.equal(comSinal(-12.34), '−12,3%');
  assert.equal(comSinal(0.01), '0,0%');
});
test('datas e nomes', () => {
  assert.equal(dataLonga('2026-12-01'), '1º de dezembro de 2026');
  assert.equal(dataLonga('2026-11'), 'novembro de 2026');
  assert.equal(frase('SUBVENCAO AO PRONAF (LEI N. 8.427, DE 1992)'), 'Subvencao ao pronaf');
});
test('eixo cobre o máximo', () => {
  for (const v of [3, 97, 1056, 24.4]) assert.ok(marcas(v).at(-1) >= v && marcas(v).length <= 7, String(v));
});
test('filtro das mudanças', () => {
  const l = [{ ano: 2027, sentido: 'sobe', quem: ['pessoas'] }, { ano: 2026, sentido: 'sobe', quem: ['empresas'] }];
  assert.equal(filtrar(l, { ano: 2027, sentido: 'tudo', quem: 'todos' }).length, 1);
  assert.equal(filtrar(l, { ano: 2026, sentido: 'sobe', quem: 'pessoas' }).length, 0);
});
