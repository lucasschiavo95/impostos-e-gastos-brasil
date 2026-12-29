import test from 'node:test';
import assert from 'node:assert/strict';
import { gastoPago, mediaGoverno, contaPessoal, mudancasDoPerfil, depoisDoPerfil, estadoNoTitulo, buscarItens, noEstado, GOVERNOS } from '../site/js/conta.js';
import { irMensal } from '../site/js/ir.js';

test('gasto do governo deixa de fora dívida amortizada e reserva', () => {
  const areas = { 2025: { Saúde: [0, 0, 0, 10], 'Amortização da dívida': [0, 0, 0, 90], 'Reserva de contingência': [0, 0, 0, 5], Educação: [0, 0, 0, 7] } };
  assert.equal(gastoPago(areas, 2025), 17);
});

test('média do governo usa só os anos pedidos e corrige a inflação', () => {
  const d = {
    fator: { 2019: 2, 2020: 1 },
    areas: { 2019: { Saúde: [0, 0, 0, 10] }, 2020: { Saúde: [0, 0, 0, 20] } },
    receitas: { 2019: { IR: 5 }, 2020: { IR: 8 } },
    ultima_receita: '2020-12',
  };
  const m = mediaGoverno(d, { anos: [2019, 2020] });
  assert.equal(m.gasto, 20);
  assert.equal(m.receita, 9);
  assert.equal(m.anosGasto, 2);
});

test('conta pessoal não mistura os impostos e usa as tabelas de 2026', () => {
  const estado = { nome: 'São Paulo', ipva_menor: 4, icms: [18, 18] };
  const r = contaPessoal({ salario: 6000, dependentes: 0, estado, carro: 50000, compras: 2000, cbs: 10.4 });
  const ir = irMensal(6000);
  assert.equal(r.ir, ir.agora);
  assert.equal(r.inss, ir.inss);
  assert.equal(r.ipva, 2000);
  assert.equal(r.icms, 360);
  assert.equal(r.cbs, 208);
  assert.equal(r.ibs, 2);
  assert.equal(r.total, undefined);
});

test('resumo de 2027 respeita o estado e o que foi preenchido', () => {
  const nomes = ['Pará', 'Paraíba', 'Mato Grosso', 'Mato Grosso do Sul', 'São Paulo', 'Amazonas'];
  assert.equal(estadoNoTitulo('IPVA em Mato Grosso do Sul', nomes), 'Mato Grosso do Sul');
  assert.equal(estadoNoTitulo('ICMS na Paraíba', nomes), 'Paraíba');
  const mudancas = [
    { ano: 2027, quem: ['pessoas'], titulo: 'Tabela mensal do imposto de renda de 2027' },
    { ano: 2027, quem: ['pessoas', 'empresas'], titulo: 'Limite do MEI' },
    { ano: 2027, quem: ['consumo'], titulo: 'CBS, o novo imposto federal sobre o consumo' },
    { ano: 2027, quem: ['pessoas'], titulo: 'Cashback da CBS para famílias de baixa renda' },
    { ano: 2027, quem: ['consumo'], titulo: 'Carro elétrico ou híbrido montado aqui com peças importadas' },
    { ano: 2027, quem: ['pessoas'], titulo: 'IPVA no Amazonas' },
    { ano: 2027, quem: ['consumo'], titulo: 'ICMS geral em Mato Grosso do Sul' },
    { ano: 2027, quem: ['pessoas'], titulo: 'Encargo que todos pagam na conta de luz', depois: '+ 0,67% no Norte e Nordeste' },
    { ano: 2026, quem: ['pessoas'], titulo: 'Já mudou' },
  ];
  const sp = mudancasDoPerfil(mudancas, { salario: 6000, estado: { nome: 'São Paulo' }, carro: 0, compras: 0 }, nomes).map((x) => x.titulo);
  assert.deepEqual(sp, ['Tabela mensal do imposto de renda de 2027']);
  const am = mudancasDoPerfil(mudancas, { salario: 0, estado: { nome: 'Amazonas' }, carro: 40000, compras: 0 }, nomes).map((x) => x.titulo);
  assert.ok(am.includes('IPVA no Amazonas'));
  assert.ok(!am.includes('ICMS geral em Mato Grosso do Sul'));
  assert.ok(!am.includes('Limite do MEI'));
  const compras = mudancasDoPerfil(mudancas, { salario: 5500, estado: { nome: 'São Paulo' }, carro: 70000, compras: 2500 }, nomes).map((x) => x.titulo);
  assert.ok(compras.includes('CBS, o novo imposto federal sobre o consumo'));
  assert.ok(!compras.includes('Cashback da CBS para famílias de baixa renda'));
  assert.ok(!compras.includes('Carro elétrico ou híbrido montado aqui com peças importadas'));
  assert.equal(depoisDoPerfil({ titulo: 'Encargo que todos pagam na conta de luz', depois: '+ 0,67% no Norte e Nordeste' }, { nome: 'Minas Gerais' }), 'cai 0,71% (Minas Gerais)');
  assert.equal(depoisDoPerfil({ titulo: 'Encargo que todos pagam na conta de luz', depois: '+ 0,67% no Norte e Nordeste' }, { nome: 'Bahia' }), 'sobe 0,67% (Bahia)');
  assert.match(depoisDoPerfil({ titulo: 'Cashback da CBS para famílias de baixa renda', depois: '100% da CBS de volta em luz, água e gás' }, { nome: 'Bahia' }), /Cadastro Único/);
  assert.equal(noEstado('Bahia'), 'na Bahia');
  assert.equal(noEstado('Acre'), 'no Acre');
  assert.equal(noEstado('Minas Gerais'), 'em Minas Gerais');
});

test('busca ignora acento e prefere o nome', () => {
  const itens = [{ nome: 'Campinas', texto: 'Campinas São Paulo' }, { nome: 'Saúde', texto: 'Ministério da Saúde' }, { nome: 'IPVA', texto: 'IPVA no Amazonas' }];
  assert.equal(buscarItens(itens, 'campinas')[0].nome, 'Campinas');
  assert.equal(buscarItens(itens, 'saude')[0].nome, 'Saúde');
  assert.equal(buscarItens([{ nome: 'IPVA de carro elétrico em Pernambuco' }, { nome: 'IPVA no Acre' }], 'ipva')[0].nome, 'IPVA no Acre');
  assert.equal(buscarItens(itens, 'xyz').length, 0);
  assert.equal(GOVERNOS.length, 4);
});
