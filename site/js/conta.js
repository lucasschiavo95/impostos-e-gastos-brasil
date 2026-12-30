/* Conta pessoal, mudanças que cabem num perfil, comparação entre governos e busca. */
import { irMensal } from './ir.js';
import { semAcento, singular } from './util.js';

const centavos = (v) => Math.round((v + 1e-9) * 100) / 100;

// Governos pelos anos inteiros. 2016 fica de fora da média: houve dois presidentes.
export const GOVERNOS = [
  { nome: 'Dilma Rousseff', anos: [2014, 2015] },
  { nome: 'Michel Temer', anos: [2017, 2018] },
  { nome: 'Jair Bolsonaro', anos: [2019, 2020, 2021, 2022] },
  { nome: 'Luiz Inácio Lula da Silva', anos: [2023, 2024, 2025] },
];

export function gastoPago(areas, ano) {
  return Object.entries(areas[ano] ?? {}).reduce((s, [nome, v]) => (
    nome === 'Amortização da dívida' || nome === 'Reserva de contingência' ? s : s + v[3]
  ), 0);
}

export function mediaGoverno(d, governo) {
  const anosGasto = governo.anos.filter((a) => d.areas?.[a] && d.fator?.[a]), gastos = anosGasto.map((a) => gastoPago(d.areas, a) * d.fator[a]);
  // O menor e o maior ano: a média sozinha esconde o quanto os anos variam
  const ordem = anosGasto.map((a, i) => ({ ano: a, v: gastos[i] })).sort((a, b) => a.v - b.v);
  const receitas = governo.anos.filter((a) => d.receitas?.[a] && d.fator?.[a] && !(String(a) === d.ultima_receita?.slice(0, 4) && !d.ultima_receita.endsWith('-12')))
    .map((a) => Object.values(d.receitas[a]).reduce((s, v) => s + v, 0) * d.fator[a]);
  const media = (l) => (l.length ? l.reduce((s, v) => s + v, 0) / l.length : null);
  return { gasto: media(gastos), receita: media(receitas), anosGasto: gastos.length, anosReceita: receitas.length, menor: ordem[0], maior: ordem.at(-1) };
}

// IPVA usa a alíquota de carro comum; quando ela depende da potência, a menor. ICMS usa a alíquota geral de 2026, já com o fundo de pobreza.
// O ICMS não entra na base da CBS e do IBS (LC 214/2025, art. 12, § 2º, V).
// Em alguns estados a alíquota sobe com o valor do carro, que a pessoa informou
export const aliquotaIpva = (estado, carro) => (estado.ipva_acima && carro > estado.ipva_acima[0] ? estado.ipva_acima[1] : estado.ipva_menor);
export function contaPessoal({ salario, dependentes = 0, estado, carro, compras, cbs }) {
  const saida = {};
  if (salario > 0) {
    const r = irMensal(salario, { dependentes });
    saida.ir = r.agora;
    saida.inss = r.inss;
    saida.irAno = centavos(r.agora * 12);
    saida.inssAno = centavos(r.inss * 12);
  }
  if (estado && carro > 0) saida.ipva = centavos(carro * aliquotaIpva(estado, carro) / 100);
  if (estado && compras > 0) {
    const aliquota = estado.icms[0] + (estado.fundo ?? 0);
    saida.icms = centavos(compras * aliquota / 100);
    saida.icmsAliquota = aliquota;
  }
  if (compras > 0 && cbs != null) {
    const base = compras - (saida.icms ?? 0);
    saida.cbs = centavos(base * cbs / 100);
    saida.ibs = centavos(base * cbs / 100 / 104);
  }
  return saida;
}

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// "Pará" não pode casar com "Paraíba", e "Mato Grosso" não pode casar com "Mato Grosso do Sul"
export function estadoNoTitulo(titulo, nomes) {
  return nomes.toSorted((a, b) => b.length - a.length).find((n) => new RegExp(`(^|[^\\p{L}])${escapar(n)}([^\\p{L}]|$)`, 'u').test(titulo)) ?? '';
}

const DO_SALARIO = /imposto de renda|tabela do INSS|tabela mensal do imposto/i;
const DAS_COMPRAS = /^(CBS|PIS e Cofins|IPI|IBS)|ICMS d[oa]|Imposto Seletivo|gasolina|diesel|gás de cozinha|Passagem aérea|produtos continuam com IPI/i;
const NORTE_NORDESTE = new Set(['Acre', 'Alagoas', 'Amapá', 'Amazonas', 'Bahia', 'Ceará', 'Maranhão', 'Pará', 'Paraíba', 'Pernambuco', 'Piauí', 'Rio Grande do Norte', 'Rondônia', 'Roraima', 'Sergipe', 'Tocantins']);

export function mudancasDoPerfil(mudancas, { salario, estado, carro, compras }, nomes = []) {
  const nome = estado?.nome ?? '';
  return mudancas.filter((x) => {
    if (x.ano !== 2027) return false;
    const citado = estadoNoTitulo(x.titulo, nomes);
    if (citado) {
      if (citado !== nome) return false;
      if (/IPVA/.test(x.titulo)) return carro > 0;
      if (/ICMS/.test(x.titulo)) return compras > 0 || carro > 0;
      return true;
    }
    if (salario > 0 && DO_SALARIO.test(x.titulo)) return true;
    if (salario > 0 && salario <= 5000 && /Cashback/.test(x.titulo)) return true;
    if (compras > 0 && DAS_COMPRAS.test(x.titulo)) return true;
    if (compras > 0 && x.titulo === 'Encargo que todos pagam na conta de luz') return true;
    if (carro > 0 && /^IPVA/.test(x.titulo)) return true;
    return false;
  });
}

const COM_NO = new Set(['Acre', 'Amapá', 'Amazonas', 'Ceará', 'Espírito Santo', 'Maranhão', 'Pará', 'Paraná', 'Piauí', 'Rio de Janeiro', 'Rio Grande do Norte', 'Rio Grande do Sul', 'Tocantins', 'Distrito Federal']);
const COM_NA = new Set(['Bahia', 'Paraíba']);
export function noEstado(nome) {
  if (!nome) return '';
  if (COM_NA.has(nome)) return `na ${nome}`;
  if (COM_NO.has(nome)) return `no ${nome}`;
  return `em ${nome}`;
}

// O cartão fala do Norte e do Nordeste. No resto do país, o mesmo encargo cai.
export function depoisDoPerfil(x, estado) {
  if (/Cashback/.test(x.titulo)) return `${x.depois}. Só para família no Cadastro Único com renda de até meio salário mínimo por pessoa e CPF regular`;
  if (x.titulo !== 'Encargo que todos pagam na conta de luz' || !estado?.nome) return x.depois;
  return NORTE_NORDESTE.has(estado.nome) ? `sobe 0,67% (${estado.nome})` : `cai 0,71% (${estado.nome})`;
}

// Uma letra trocada, a mais, a menos ou fora de ordem conta 1
export function distancia(a, b) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) m[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
    }
  }
  return m[a.length][b.length];
}

const ESCOPO = { valor: 'o valor', data: 'a data', publico: 'para quem vale', vigencia: 'se está em vigor' };
const RESULTADO = { confirmado: 'Confirmada', corrigido: 'Corrigida', inconclusivo: 'Sem conclusão' };
// Quem não quis aparecer entra sem nome. Revisão sem conclusão aparece no cartão, mas não conta como conferida
export const revisada = (x) => ['confirmado', 'corrigido'].includes(x.revisto?.resultado);
export function textoDaRevisao(r) {
  const itens = r.conferiu.map((k) => ESCOPO[k]);
  const lista = itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}` : itens[0];
  return `${RESULTADO[r.resultado]} por ${r.quem ? `${r.quem} (identificação declarada)` : 'pessoa que preferiu não se identificar'}, de fora do projeto, em ${r.data.split('-').reverse().join('/')}. Conferiu ${lista}.`;
}

const palavrasDe = (s) => semAcento(s).split(/[^a-z0-9]+/).filter(Boolean);
// Palavra curta ("ir", "mei", "lula") só vale no começo de outra: senão "ir" acha "Limeira" e "lula" acha "celular"
const contem = (alvo, p) => (p.length <= 4 ? alvo.some((x) => x.startsWith(p)) : alvo.some((x) => x.includes(p)));
const parecida = (alvo, p) => contem(alvo, p) || (p.length >= 6 && alvo.some((x) => x[0] === p[0] && Math.abs(x.length - p.length) <= 1 && distancia(x, p) <= 1));

// Singular e plural só se igualam nos impostos e nas partes do site: "Campinas" não é o plural de "Campina Grande"
const flexiona = (item) => item.atalho || item.tipo === 'Imposto';
const comSingular = (ps) => [...new Set([...ps, ...ps.map(singular)])];

function peso(item, b, palavras) {
  const nome = palavrasDe(item.nome), inteiro = nome.join(' ');
  if (item.sigla && semAcento(item.sigla) === b) return 7;
  if (flexiona(item)) {
    const formas = comSingular(nome), tem = (serve) => palavras.every((p) => serve(p) || serve(singular(p)));
    const noTitulo = tem((p) => formas.includes(p));
    // "chave": o apelido popular do item, como "tigrinho" para as bets
    const naChave = item.chave && tem((p) => (item.chaves ??= comSingular(palavrasDe(item.chave))).includes(p));
    if (naChave && !noTitulo) return item.atalho ? 6.4 : 5.4;
    // "posto" está dentro de "imposto", mas não é disso que a pessoa fala
    if (item.atalho) return palavras.every((p) => nome.includes(p)) ? 6.6 : noTitulo ? 6.5 : !tem((p) => item.alvo.some((x) => x.startsWith(p))) ? 0.5 : item.simulador ? 5.6 : 5;
    // O imposto com a palavra no título vem antes da parte do site que só a cita e da cidade de mesmo nome
    return noTitulo ? 5.5 : tem((p) => nome.some((x) => x.startsWith(p))) ? 5.3 : tem((p) => item.alvo.includes(p)) ? 2.5 : tem((p) => contem(nome, p)) ? 2 : 1;
  }
  if (inteiro === b) return item.tipo === 'Cidade' || item.tipo === 'Parlamentar' ? 5.2 : 6;
  if (item.tipo === 'Estado' && inteiro.startsWith(b)) return 5.4;
  if (palavras.every((p) => nome.includes(p))) return 3.5;
  if (inteiro.startsWith(b)) return 3;
  return palavras.every((p) => contem(nome, p)) ? 2 : 1;
}

// "Quanto vou pagar de IPVA?" é uma busca por "IPVA". O "para" só sai de uma pergunta: sozinho pode ser o estado
const PERGUNTA = new Set('quando quanto quantos quanta qual quais como onde quem que porque vou vai eu meu minha meus minhas pago paga pagar muda mudar mudou mudam comeca custa ter tem ser sera'.split(' '));
const LIGACAO = new Set('o a os as um uma em no na nos nas ao pra e'.split(' '));
function semPergunta(palavras) {
  const pergunta = palavras.some((p) => PERGUNTA.has(p));
  const resto = palavras.filter((p) => !PERGUNTA.has(p) && !LIGACAO.has(p) && !(pergunta && p === 'para'));
  return resto.length ? resto : palavras;
}

// Ninguém tem tudo o que foi digitado: vale quem tem mais palavras que dizem algo. "A gasolina vai subir" fica com "gasolina"
const VAGAS = new Set('para sou estou esta estao vao ha isso esse essa este mais menos muito ficar fica sobe subir sobem subiu aumenta aumentar desce descer baixa baixar cair caro cara barato novo nova criou fez faz preciso posso quero saber sobre com sem por ate acaba acabar imposto impostos valor preco dinheiro'.split(' '));
function maisProximos(itens, palavras) {
  const daCidade = palavras.some((p) => /^(emendas?|cidade|municipio|prefeitura|recebeu|verba)$/.test(p));
  const fortes = palavras.filter((p) => p.length >= 3 && !VAGAS.has(p));
  const usar = fortes.length ? fortes : palavras.filter((p) => /^(impostos?|precos?|dinheiro)$/.test(p));
  return itens.map((item) => {
    const flex = flexiona(item);
    // Palavra inteira, e no imposto só no título ou no apelido: citar de passagem no texto não é estar perto
    const onde = item.perto ??= (flex ? comSingular : (x) => x)(palavrasDe(`${item.nome} ${(item.atalho ? item.texto : item.chave) ?? ''}`));
    // "Emendas para Contagem": o nome inteiro da cidade vem antes da parte geral
    const nomeInteiro = daCidade && item.tipo === 'Cidade' && palavrasDe(item.nome).every((p) => palavras.includes(p) || /^(d[aeo]s?|e)$/.test(p));
    const achadas = usar.filter((p) => onde.includes(p) || (flex && onde.includes(singular(p))));
    return achadas.length ? { item, peso: achadas.length * 10 + Math.max(...achadas.map((p) => peso(item, p, [p]))) + (nomeInteiro ? 20 : 0) } : null;
  }).filter(Boolean);
}

// As partes do site e o nome mais próximo vêm primeiro; no empate, o ano mais novo. Sem nenhum resultado, aceita uma letra errada
export function buscarItens(itens, busca, limite = 10) {
  const todas = palavrasDe(busca).filter((p, _, l) => l.length === 1 || !/^(d[aeo]s?|e)$/.test(p)), palavras = semPergunta(todas), b = palavrasDe(busca).join(' ');
  const quando = todas.includes('quando') || todas.includes('comeca');
  if (!palavras.length) return [];
  const achar = (serve) => itens.map((item) => {
    const flex = flexiona(item);
    const alvo = item.alvo ??= (flex ? comSingular : (x) => x)(palavrasDe(`${item.nome} ${item.texto ?? ''}`));
    return palavras.every((p) => serve(alvo, p) || (flex && serve(alvo, singular(p)))) ? { item, peso: peso(item, b, palavras) + (quando && item.datas ? 2 : 0) } : null;
  }).filter(Boolean);
  const exatos = achar(contem);
  let achados = exatos.length ? exatos : achar(parecida);
  const aproximado = !achados.length && todas.length > 1;
  if (aproximado) achados = maisProximos(itens, palavras);
  const lista = achados.sort((a, c) => c.peso - a.peso || a.item.nome.length - c.item.nome.length || (c.item.ano ?? 0) - (a.item.ano ?? 0) || a.item.nome.localeCompare(c.item.nome, 'pt-BR')).slice(0, aproximado ? 5 : limite).map((x) => x.item);
  return Object.assign(lista, { aproximado: aproximado && lista.length > 0 });
}
