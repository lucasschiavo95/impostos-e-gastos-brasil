import test from 'node:test';
import assert from 'node:assert/strict';
import { gastoPago, mediaGoverno, contaPessoal, mudancasDoPerfil, depoisDoPerfil, estadoNoTitulo, buscarItens, noEstado, revisada, textoDaRevisao, GOVERNOS } from '../site/js/conta.js';
import { singular } from '../site/js/util.js';
import { irMensal } from '../site/js/ir.js';

test('revisão de fora diz quem, quando, o quê e o resultado', () => {
  const r = { quem: 'Ana, contadora', data: '2027-01-10', conferiu: ['valor', 'data', 'vigencia'], resultado: 'confirmado' };
  assert.equal(textoDaRevisao(r), 'Confirmada por Ana, contadora (identificação declarada), de fora do projeto, em 10/01/2027. Conferiu o valor, a data e se está em vigor.');
  assert.match(textoDaRevisao({ ...r, quem: null, conferiu: ['valor'] }), /pessoa que preferiu não se identificar.*Conferiu o valor\.$/);
  assert.deepEqual(['confirmado', 'corrigido', 'inconclusivo'].map((resultado) => revisada({ revisto: { ...r, resultado } })), [true, true, false]);
  assert.equal(revisada({}), false);
});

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
  assert.ok(m.menor.v <= m.gasto && m.gasto <= m.maior.v, 'a média fica entre o menor e o maior ano');
  assert.deepEqual([m.menor.ano, m.maior.ano].sort(), [2019, 2020]);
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
  // R$ 2.000 menos R$ 360 de ICMS: a base da CBS é R$ 1.640 (LC 214/2025, art. 12, § 2º, V)
  assert.equal(r.cbs, 170.56);
  assert.equal(r.ibs, 1.64);
  assert.equal(contaPessoal({ compras: 2000, cbs: 10.4 }).cbs, 208); // sem estado, não há ICMS para tirar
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

test('busca acha pela sigla, pela palavra curta e pela parte do site, e perdoa uma letra', () => {
  const itens = [
    { tipo: 'Parte do site', atalho: true, nome: 'Calculadora do imposto no salário', texto: 'salário IR INSS simulador' },
    { tipo: 'Parte do site', atalho: true, nome: 'Dívida e déficit do governo', texto: 'dívida pública' },
    { tipo: 'Estado', sigla: 'RJ', nome: 'Rio de Janeiro', texto: 'Rio de Janeiro RJ ICMS IPVA' },
    { tipo: 'Estado', sigla: 'SP', nome: 'São Paulo', texto: 'São Paulo SP ICMS IPVA' },
    { tipo: 'Estado', sigla: 'ES', nome: 'Espírito Santo', texto: 'Espírito Santo ES ICMS IPVA' },
    { tipo: 'Imposto', nome: 'Limite do MEI', texto: '' }, { tipo: 'Imposto', nome: 'ICMS da gasolina', texto: '' },
    { tipo: 'Parlamentar', nome: 'Meire Serafim', texto: '' },
    ...['Iraí', 'Limeira', 'Gurjão', 'Aspásia', 'Rio Bom', 'Campinas', 'Campinas do Sul'].map((nome) => ({ tipo: 'Cidade', nome, texto: nome })),
  ];
  const primeiro = (q) => buscarItens(itens, q)[0]?.nome;
  for (const [q, nome] of [['rj', 'Rio de Janeiro'], ['SP', 'São Paulo'], ['ipva sp', 'São Paulo'], ['rio', 'Rio de Janeiro'], ['mei', 'Limite do MEI'], ['ir', 'Calculadora do imposto no salário'],
    ['salario', 'Calculadora do imposto no salário'], ['divida', 'Dívida e déficit do governo'], ['campinas', 'Campinas'], ['gasolna', 'ICMS da gasolina'], ['campinnas', 'Campinas'], ['imposto do salario', 'Calculadora do imposto no salário']]) assert.equal(primeiro(q), nome, q);
  assert.equal(buscarItens(itens, 'mei').some((x) => x.nome === 'Limeira'), false);
  assert.equal(buscarItens(itens, '--').length, 0);
  assert.equal(buscarItens([{ nome: 'Energia solar' }], 'dolar').length, 0);
});

test('busca entende singular e plural e põe o imposto antes de quem só o cita', () => {
  const itens = [
    { tipo: 'Parte do site', atalho: true, nome: 'Imposto Seletivo por produto', texto: 'cigarro óleo diesel gasolina carros' },
    { tipo: 'Imposto', nome: 'ICMS dos combustíveis', texto: 'gasolina e diesel posto', ano: 2026 }, { tipo: 'Imposto', nome: 'ICMS do diesel', texto: '', ano: 2027 },
    { tipo: 'Imposto', nome: 'Exportação de petróleo bruto', texto: '' }, { tipo: 'Imposto', nome: 'Encargo na conta de luz', texto: '' }, { tipo: 'Imposto', nome: 'Bets: proibidas', texto: '' }, { tipo: 'Imposto', nome: 'Imposto de renda no salário', texto: '', ano: 2027 },
    ...['Luz', 'Betim', 'Campinas', 'Campina Grande'].map((nome) => ({ tipo: 'Cidade', nome, texto: nome })),
  ];
  for (const [q, nome] of [['combustivel', 'ICMS dos combustíveis'], ['combustíveis', 'ICMS dos combustíveis'], ['exportações', 'Exportação de petróleo bruto'], ['diesel', 'ICMS do diesel'], ['luz', 'Encargo na conta de luz'], ['bet', 'Bets: proibidas'],
    ['posto', 'ICMS dos combustíveis'], ['imposto', 'Imposto Seletivo por produto'], ['carro', 'Imposto Seletivo por produto'], ['betim', 'Betim'], ['campinas', 'Campinas']]) assert.equal(buscarItens(itens, q)[0]?.nome, nome, q);
  assert.equal(buscarItens(itens, 'campinas').length, 1);
  for (const [p, s] of [['combustiveis', 'combustivel'], ['exportacoes', 'exportacao'], ['imoveis', 'imovel'], ['carros', 'carro'], ['pneus', 'pneu'], ['sal', 'sal'], ['bens', 'bem']]) assert.equal(singular(p), s);
});

test('busca aceita pergunta inteira', () => {
  const itens = [
    { tipo: 'Parte do site', atalho: true, nome: 'ICMS e IPVA por estado', texto: '' }, { tipo: 'Parte do site', atalho: true, nome: 'CBS em cada compra', texto: '' },
    { tipo: 'Parte do site', atalho: true, datas: true, nome: 'Calendário da reforma tributária', texto: 'CBS' }, { tipo: 'Imposto', nome: 'Limite do MEI', texto: '' },
    { tipo: 'Imposto', nome: 'INSS da empresa', texto: 'que muda para MEI' }, { tipo: 'Estado', sigla: 'PA', nome: 'Pará', texto: 'IPVA' },
  ];
  for (const [q, nome] of [['Quanto vou pagar de IPVA?', 'ICMS e IPVA por estado'], ['quando começa a CBS', 'Calendário da reforma tributária'], ['o que é CBS', 'CBS em cada compra'], ['o que muda para MEI', 'Limite do MEI'],
    ['para', 'Pará'], ['ipva para', 'Pará']]) assert.equal(buscarItens(itens, q)[0]?.nome, nome, q);
  assert.equal(buscarItens(itens, 'quando').length, 0);
  const popular = [{ tipo: 'Cidade', nome: 'Tigrinhos', texto: 'Tigrinhos' }, { tipo: 'Imposto', nome: 'Bets', texto: 'tigrinho', chave: 'tigrinho' }, { tipo: 'Parte do site', atalho: true, nome: 'CBS', texto: 'celular' }];
  assert.equal(buscarItens(popular, 'tigrinho')[0].nome, 'Bets');
  assert.equal(buscarItens(popular, 'lula').length, 0);
});

test('busca sem todas as palavras mostra o mais próximo e avisa', () => {
  const itens = [{ tipo: 'Imposto', nome: 'ICMS da gasolina', texto: 'vai valer em janeiro' }, { tipo: 'Imposto', nome: 'Limite do MEI', texto: '' }, { tipo: 'Cidade', nome: 'Contagem', texto: '' }, { tipo: 'Cidade', nome: 'Subirá', texto: '' }];
  for (const [q, nome] of [['a gasolina vai subir', 'ICMS da gasolina'], ['sou mei quanto vou pagar', 'Limite do MEI'], ['quanto a prefeitura de contagem recebeu', 'Contagem']]) {
    const r = buscarItens(itens, q); assert.deepEqual([r.length, r[0]?.nome, r.aproximado], [1, nome, true], q);
  }
  const emendas = [{ tipo: 'Parte do site', atalho: true, nome: 'Emendas parlamentares', texto: '' }, { tipo: 'Estado', sigla: 'PA', nome: 'Pará', texto: 'ICMS' }, { tipo: 'Cidade', nome: 'Contagem', texto: '' }];
  assert.deepEqual(buscarItens(emendas, 'emendas para contagem').map((x) => x.nome), ['Contagem', 'Emendas parlamentares']);
  assert.equal(buscarItens(itens, 'gasolina').aproximado, false);
  assert.equal(buscarItens(itens, 'conta bitcoin').length, 0);
});

test('busca continua rápida com dez vezes mais itens', () => {
  const muitos = Array.from({ length: 56000 }, (_, i) => ({ nome: `Cidade ${i} São João` }));
  muitos.push({ nome: 'Campinas' });
  const antes = performance.now();
  assert.equal(buscarItens(muitos, 'campinas')[0].nome, 'Campinas');
  assert.equal(buscarItens(muitos, 'campnas')[0].nome, 'Campinas');
  assert.ok(performance.now() - antes < 2000);
});

test('nenhum título fica vazio enquanto os dados não chegam', async () => {
  const { readFile } = await import('node:fs/promises');
  const pagina = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
  assert.deepEqual(pagina.match(/<h([1-6])[^>]*>\s*<\/h\1>/g), null);
});

test('todo arquivo de código é pedido logo no começo da página', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const pagina = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
  const arquivos = (await readdir(new URL('../site/js/', import.meta.url))).filter((f) => f.endsWith('.js') && f !== 'app.js').sort();
  assert.deepEqual([...pagina.matchAll(/rel="modulepreload" href="js\/([^"]+)"/g)].map((x) => x[1]).sort(), arquivos);
});

test('IPVA segue a faixa de valor do carro nos estados em que ela existe', async () => {
  const { readFile } = await import('node:fs/promises');
  const { ufs } = JSON.parse(await readFile(new URL('../site/dados/estados.json', import.meta.url), 'utf8'));
  assert.equal(contaPessoal({ estado: ufs.PI, carro: 150000 }).ipva, 3750);
  assert.equal(contaPessoal({ estado: ufs.PI, carro: 200000 }).ipva, 6000);
  assert.equal(contaPessoal({ estado: ufs.SE, carro: 130000 }).ipva, 3900);
  // Todo estado cujo texto cita faixa em reais tem a faixa na conta, com os mesmos números
  for (const u of Object.values(ufs)) {
    const faixa = u.ipva.match(/até R\$ (\d+) mil; ([\d,]+)% acima/);
    assert.deepEqual(u.ipva_acima ?? null, faixa ? [Number(faixa[1]) * 1000, Number(faixa[2].replace(',', '.'))] : null, u.nome);
  }
});

test('imposto de renda bate com uma conta feita de outro jeito, faixa por faixa', () => {
  // Sem a "parcela a deduzir" que o site usa: se uma das duas estiver errada, os resultados se separam
  const faixas = [[2428.80, 0], [2826.65, 0.075], [3751.05, 0.15], [4664.68, 0.225], [Infinity, 0.275]];
  const porFaixa = (base) => faixas.reduce(([t, antes], [ate, taxa]) => [t + Math.max(0, Math.min(base, ate) - antes) * taxa, ate], [0, 0])[0];
  for (let v = 1500; v <= 20000; v += 123.45) for (const dependentes of [0, 1, 3]) {
    const r = irMensal(v, { dependentes });
    const cheio = porFaixa(Math.max(0, v - Math.max(607.20, r.inss + dependentes * 189.59)));
    const desconto = v <= 5000 ? 312.89 : v <= 7350 ? Math.max(0, 978.62 - 0.133145 * v) : 0;
    assert.ok(Math.abs(r.antes - cheio) < 0.03 && Math.abs(r.agora - Math.max(0, cheio - desconto)) < 0.03, `${v.toFixed(2)}, ${dependentes} dependentes`);
  }
});
