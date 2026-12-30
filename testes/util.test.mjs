import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { reais, curto, mil, certeza, comSinal, variacao, dataLonga, diaMes, prazo, frase, marcas, filtrar, lerFiltro, escreverFiltro, atraso } from '../site/js/util.js';
import { irMensal, inss, lerReais } from '../site/js/ir.js';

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
  assert.equal(frase('SUBVENCAO AO PRONAF (LEI N. 8.427, DE 1992)'), 'Subvenção ao Pronaf');
  assert.equal(frase('ESTRUTURACAO DE UNIDADES DE ATENCAO ESPECIALIZADA EM SAUDE'), 'Estruturação de unidades de atenção especializada em saúde');
  assert.equal(frase('PRECATORIOS E ACOES EM QUE O INSS FIGURE (MP N. 1.391, DE 2026)'), 'Precatórios e ações em que o INSS figure');
  assert.equal(frase('PAGAMENTO PARA A UNIAO'), 'Pagamento para a União');
  assert.equal(frase('PISO DE ATENCAO PRIMARIA A SAUDE DO DISTRITO FEDERAL'), 'Piso de atenção primária à saúde do Distrito Federal');
  assert.equal(frase('RECURSOS PARA GESTAO DO SUS E PARA A GESTAO DA REDE'), 'Recursos para gestão do SUS e para a gestão da rede');
});
test('eixo cobre o máximo', () => {
  for (const v of [3, 97, 1056, 24.4]) assert.ok(marcas(v).at(-1) >= v && marcas(v).length <= 7, String(v));
});
test('filtro das mudanças', () => {
  const l = [{ ano: 2027, sentido: 'sobe', quem: ['pessoas'], titulo: '', texto: '', depois: '' }, { ano: 2026, sentido: 'sobe', quem: ['empresas'], titulo: '', texto: '', depois: '' }];
  assert.equal(filtrar(l, { ano: 2027, sentido: 'tudo', quem: 'todos' }).length, 1);
  assert.equal(filtrar(l, { ano: 2026, sentido: 'sobe', quem: 'pessoas' }).length, 0);
});
test('busca ignora acento e exige todas as palavras', () => {
  const l = [{ ano: 2027, sentido: 'novo', quem: ['consumo'], titulo: 'Gás de cozinha', texto: 'botijão', depois: 'x' }];
  const f = { ano: 2027, sentido: 'sobe', quem: 'todos' };
  assert.equal(filtrar(l, { ...f, busca: 'GAS botijao' }).length, 1);
  assert.equal(filtrar(l, { ...f, busca: 'gas diesel' }).length, 0);
  const um = (texto, busca) => filtrar([{ ...l[0], titulo: texto, texto: '' }], { ...f, busca }).length;
  for (const [t, b, n] of [['ICMS dos combustíveis', 'combustivel', 1], ['Carro elétrico', 'carros', 1], ['O Congresso decide o imposto', 'cide', 0], ['O Congresso decide o imposto', 'posto', 0], ['IPVA de 1,9%', '1,9%', 1], ['IPVA', 'ipv', 1]]) assert.equal(um(t, b), n, `${b} em ${t}`);
});
test('filtros vão e voltam pelo endereço', () => {
  const f = { ano: 2026, sentido: 'desce', quem: 'pessoas', busca: 'imposto de renda', certo: true };
  assert.deepEqual(lerFiltro(escreverFiltro(f)), f);
  assert.equal(escreverFiltro(lerFiltro('')), '');
  assert.deepEqual(lerFiltro('?ano=1999&direcao=__proto__&quem=<b>'), { ano: 2027, sentido: 'tudo', quem: 'todos', busca: '', certo: false });
});
// Os casos que REVISAO.md pede para comparar com uma folha de pagamento, vindos de uma conta feita à parte
test('salários de exemplo da lista de revisão', () => {
  for (const [salario, dependentes, desconto, imposto] of [[3500, 0, 308.60, 0], [6000, 0, 641.51, 385.10], [10000, 2, 988.09, 1465.27]]) {
    const r = irMensal(salario, { dependentes });
    assert.deepEqual([r.inss, r.agora], [desconto, imposto], `salário de ${salario}`);
  }
});

// Exemplos publicados pela Receita em "Exemplos de Aplicação da Lei 15.270/2025"
test('imposto de renda igual ao dos exemplos da Receita', () => {
  for (const [salario, previdencia, antes, agora] of [[3036, 257.73, 0, 0], [4000, 373.41, 114.76, 0], [5000, 509.60, 312.89, 0], [6000, 649.60, 562.63, 382.88], [7607.20, 0, 1016.27, 1016.27]]) {
    const r = irMensal(salario, { previdencia });
    assert.deepEqual([r.antes, r.agora], [antes, agora], String(salario));
  }
});
test('imposto não dá salto nas bordas e para de cair em R$ 7.350', () => {
  assert.equal(irMensal(5000).agora, 0);
  assert.ok(irMensal(5001).agora < 1);
  assert.ok(Math.abs(irMensal(7350).agora - irMensal(7351).agora) < 1);
  assert.equal(irMensal(9000).antes, irMensal(9000).agora);
  assert.ok(irMensal(9000, { dependentes: 2 }).agora < irMensal(9000).agora);
});
test('INSS por faixas, com teto', () => {
  assert.equal(inss(1621), 121.58);
  assert.equal(inss(8475.55), inss(50000));
  assert.ok(inss(4000) > inss(3999));
});
test('leitura do salário digitado', () => {
  for (const [t, v] of [['5000', 5000], ['5.000', 5000], ['R$ 5.000,50', 5000.5], ['5000.50', 5000.5], ['5,000.00', 5000], ['1,250,000', 1250000], ['5000,00', 5000], ['12.345.678', 12345678], ['6.0003500', null], ['5000.5', 5000.5], ['3 mil', 3000], ['R$ 3,5 mil', 3500], ['45mil', 45000], ['3500 reais', 3500], ['mil', null], ['3 milhões', null], ['abc', null], ['', null], ['-10', null]]) assert.equal(lerReais(t), v, t);
});

test('prazo até a mudança valer', () => {
  assert.equal(prazo('2027-03-01', new Date(2026, 11, 24, 23, 50)), 'faltam 67 dias');
  assert.equal(prazo('2027-03-01', new Date(2027, 1, 28, 0, 5)), 'é amanhã');
  assert.equal(prazo('2027-03-01', new Date(2027, 2, 1)), 'já vale');
  assert.equal(prazo('2027-03-01', new Date(2027, 2, 1), false), 'a data chegou; confirme na fonte se valeu');
  assert.equal(prazo('2027-03-01', new Date(2027, 1, 28), false), 'é amanhã');
});

test('valores em milhares e grau de certeza', () => {
  assert.deepEqual([0, 0.4, 350, 999.4, 1500, 3751436].map((v) => mil(v).replace(/\s/g, ' ')), ['R$ 0', 'R$ 0', 'R$ 350 mil', 'R$ 999 mil', 'R$ 2 mi', 'R$ 3,8 bi']);
  assert.equal(certeza({ sentido: 'aberto', pendente: true }), 'aberto');
  assert.equal(certeza({ sentido: 'sobe', pendente: true }), 'pendente');
  const l = [{ ano: 2027, sentido: 'sobe', quem: [], titulo: 'a', texto: '', depois: '' }, { ano: 2027, sentido: 'sobe', quem: [], titulo: 'b', texto: '', depois: '', pendente: true }];
  assert.deepEqual(filtrar(l, { ano: 2027, sentido: 'tudo', quem: 'todos', certo: true }).map((x) => x.titulo), ['a']);
});

test('o link compartilhado mostra uma imagem que existe, no tamanho anunciado', () => {
  const site = new URL('../site/', import.meta.url), pagina = readFileSync(new URL('index.html', site), 'utf8');
  const meta = (nome) => pagina.match(new RegExp(`(?:property|name)="${nome}" content="([^"]+)"`))?.[1];
  const tamanho = (arq) => { const png = readFileSync(new URL(arq, site)); return [png.readUInt32BE(16), png.readUInt32BE(20)]; };
  assert.equal(meta('og:image'), `${meta('og:url')}compartilhar.png`);
  assert.deepEqual(tamanho('compartilhar.png'), [Number(meta('og:image:width')), Number(meta('og:image:height'))]);
  assert.equal(meta('twitter:card'), 'summary_large_image');
  assert.ok(pagina.includes('<link rel="apple-touch-icon" href="icone-180.png">'));
  assert.deepEqual(tamanho('icone-180.png'), [180, 180]);
});

test('aviso de atualização parada', () => {
  assert.equal(atraso('2026-12-25', new Date(2026, 11, 29)), 0);
  assert.equal(atraso('2026-12-25', new Date(2027, 0, 8, 12)), 0);
  assert.equal(atraso('2026-12-25', new Date(2027, 0, 20)), 26);
});

test('cores: contraste mínimo nos dois temas (4,5 para texto; 3 para gráfico e borda de campo)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../site/estilo.css', import.meta.url), 'utf8');
  const cor = Object.fromEntries([...css.matchAll(/--([\w-]+): light-dark\((#\w{6}), (#\w{6})\)/g)].map(([, n, a, b]) => [n, [a, b]]));
  const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const pares = [
    ...['texto', 'texto-2', 'destaque', 'sobe', 'desce', 'neutra'].flatMap((c) => [[c, 'fundo', 4.5], [c, 'painel', 4.5]]),
    ['capa-texto', 'capa', 4.5], ['capa-texto-2', 'capa', 4.5], ['sobre-marca', 'marca', 4.5],
    // Botões: normal, com o mouse em cima e apertado
    ['sobre-marca', 'marca-2', 4.5], ['sobre-marca', 'marca-3', 4.5], ['destaque', 'suave', 4.5], ['destaque', 'suave-2', 4.5], ['destaque', 'suave-3', 4.5], ['texto', 'suave', 4.5], ['texto', 'suave-2', 4.5],
    ['campo', 'painel', 3], ['campo', 'fundo', 3], ['escolhivel', 'painel', 3], ['escolhivel', 'trilho', 3], ['escolha', 'trilho', 3], ['escolha', 'painel', 3], ['texto-2', 'trilho', 4.5], ['campo', 'trilho', 3],
    ...[1, 2, 3, 4, 5].map((n) => [`serie-${n}`, 'painel', 3]),
  ];
  for (const [a, b, minimo] of pares) for (const t of [0, 1]) {
    assert.ok(cor[a] && cor[b], `cor ${a} ou ${b} não achada`);
    assert.ok(contraste(cor[a][t], cor[b][t]) >= minimo, `${a} sobre ${b}, tema ${t ? 'escuro' : 'claro'}: ${contraste(cor[a][t], cor[b][t]).toFixed(2)}`);
  }
});

test('dia e mês sem o ano, para os selos', () => {
  assert.equal(diaMes('2026-12-25'), '25 de dezembro');
  assert.equal(diaMes('2026-10'), 'outubro');
});
