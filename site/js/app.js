import { reais, curto, mil, certeza, dinheiro, pct, comSinal, variacao, dataLonga, prazo, soma, frase, filtrar, GRUPOS, lerFiltro, escreverFiltro } from './util.js';
import { $, el, barras, linha, linhas, colunas, tabela, baixarCSV, baixarImagem } from './graficos.js';
import { irMensal, lerReais } from './ir.js';
import { GOVERNOS, mediaGoverno, contaPessoal, mudancasDoPerfil, depoisDoPerfil, buscarItens } from './conta.js';

const buscar = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); };
const por = (classe, t) => document.querySelectorAll(`.${classe}`).forEach((n) => { n.textContent = t; });
const opcoes = (s, pares, v) => { s.replaceChildren(...pares.map(([k, t]) => new Option(t, k, k === v, k === v))); };
function botoes(no, pares, ativo, aoEscolher) {
  const bs = pares.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(k === ativo), text: t, onclick: () => {
    bs.forEach((b) => b.setAttribute('aria-pressed', String(b === bs[pares.findIndex((p) => p[0] === k)])));
    aoEscolher(k);
  } }));
  no.append(...bs);
}

const SENTIDO = {
  sobe: ['▲ Sobe', 'sobe'], novo: ['▲ Começa a ser cobrado', 'sobe'],
  desce: ['▼ Desce', 'desce'], acaba: ['▼ Acaba', 'desce'],
  aberto: ['◆ Em aberto', 'aberto'],
};
// Que tipo de fonte é, pelo endereço
const tipoFonte = (u) => (u.includes('agenciabrasil') ? 'notícia pública' : /planalto\.gov|camara\.leg/.test(u) ? 'texto da lei' : 'página oficial');
const CERTEZA = {
  definido: ['Definido', 'a lei ou a decisão já foi publicada'],
  pendente: ['Falta confirmar', 'falta a sanção, ou só a imprensa mostrou parte da informação'],
  aberto: ['Em aberto', 'ainda depende de decisão'],
};
const QUEM = { pessoas: 'Pessoas', consumo: 'Quem compra', empresas: 'Empresas' };

// ---------- impostos ----------
function impostos(m) {
  const filtro = lerFiltro(location.search);
  const VISIVEIS = 9;
  let todas = false;
  const cartao = (x) => {
    const [nome, classe] = SENTIDO[x.sentido];
    return el('li', { class: 'mudanca' },
      el('p', { class: `sentido ${classe}`, text: x.rotulo ?? nome }), el('h3', { text: x.titulo }),
      el('p', { class: 'troca' }, x.antes ? el('span', { class: 'de', text: `${x.antes} →` }) : null, el('span', { class: 'para', text: x.depois })),
      el('p', { class: 'texto', text: x.texto }),
      el('dl', {},
        el('dt', { text: 'Quando' }), el('dd', { text: x.inicio ? `${x.quando} (${prazo(x.inicio)})` : x.quando }),
        el('dt', { text: 'Situação' }), el('dd', {}, el('b', { class: `selo ${certeza(x)}`, text: CERTEZA[certeza(x)][0] }), ` ${x.situacao}`),
        el('dt', { text: 'Fonte' }), el('dd', {}, el('a', { href: x.url, text: x.norma }), ` (${tipoFonte(x.url)}${x.trecho ? '; a página não abriu para nós, lemos o trecho do buscador' : ''})`, ...(x.mais ?? []).flatMap(([texto, url]) => ['; ', el('a', { href: url, text: texto })]))));
  };
  const pintar = () => {
    const l = filtrar(m.mudancas, filtro);
    $('#lista').replaceChildren(...(todas ? l : l.slice(0, VISIVEIS)).map(cartao));
    $('#contagem').textContent = l.length ? `${l.length} ${l.length === 1 ? 'mudança' : 'mudanças'}` : 'Nenhuma mudança com esses filtros. Tente outra palavra ou volte para "Tudo".';
    $('#lista-mais').hidden = l.length <= VISIVEIS;
    $('#lista-mais').textContent = todas ? 'Mostrar menos' : `Mostrar todas (${l.length})`;
    try { history.replaceState(null, '', location.pathname + escreverFiltro(filtro) + location.hash); } catch { /* página incorporada em outra: o endereço não muda */ }
  };
  const mudar = (k) => (v) => { filtro[k] = v; todas = false; pintar(); };
  botoes($('#f-ano'), [[2027, 'Em 2027'], [2026, 'Já mudou em 2026']], filtro.ano, mudar('ano'));
  botoes($('#f-sentido'), [['tudo', 'Tudo'], ['sobe', '▲ Sobe'], ['desce', '▼ Desce'], ['aberto', '◆ Em aberto']], filtro.sentido, mudar('sentido'));
  opcoes($('#f-quem'), [['todos', 'Todos'], ...Object.entries(QUEM)], filtro.quem);
  $('#f-quem').addEventListener('change', (ev) => mudar('quem')(ev.target.value));
  $('#f-busca').value = filtro.busca;
  $('#f-busca').addEventListener('input', (ev) => mudar('busca')(ev.target.value));
  $('#f-certo').checked = filtro.certo;
  $('#f-certo').addEventListener('change', (ev) => mudar('certo')(ev.target.checked));
  $('#lista-mais').addEventListener('click', () => { todas = !todas; pintar(); });
  $('#f-csv').addEventListener('click', () => baixarCSV('mudancas-de-impostos.csv', [['Ano', 'Direção', 'Mudança', 'Antes', 'Depois', 'Explicação', 'Quando', 'Certeza', 'Situação', 'Fonte', 'Tipo de fonte', 'Endereço', 'Outras fontes'],
    ...m.mudancas.map((x) => [x.ano, (x.rotulo ?? SENTIDO[x.sentido][0]).slice(2), x.titulo, x.antes ?? '', x.depois, x.texto, x.quando, CERTEZA[certeza(x)][0], x.situacao, x.norma, tipoFonte(x.url), x.url, (x.mais ?? []).map(([, u]) => u).join(' ')])]));
  pintar();

  const placar = (id, sentidos) => $(id).replaceChildren(...m.mudancas
    .filter((x) => x.ano === 2027 && x.placar && sentidos.includes(x.sentido))
    .map((x) => el('li', {}, el('span', { text: x.placar[0] }), el('b', { text: x.placar[1] }))));
  placar('#placar-sobe', GRUPOS.sobe);
  placar('#placar-desce', GRUPOS.desce);
  const velha = (Date.now() - Date.parse(m.conferido_em)) / 864e5 > 60;
  por('d-normas', dataLonga(m.conferido_em));
  const conta = (k) => m.mudancas.filter((x) => certeza(x) === k).length;
  $('#m-certeza').replaceChildren(...Object.entries(CERTEZA).map(([k, [nome, oque]]) => el('li', {}, el('b', { class: `selo ${k}`, text: nome }), ` ${conta(k)} ${conta(k) === 1 ? 'mudança' : 'mudanças'}: ${oque}.`)));
  $('#conferido').textContent = `Normas conferidas em ${dataLonga(m.conferido_em)}.${velha ? ' Já faz mais de dois meses: confirme na fonte antes de usar.' : ''}`;
  $('#i-aviso').replaceChildren(el('h3', { text: m.aviso.titulo }), el('p', { text: m.aviso.texto }),
    el('p', { class: 'fonte' }, 'Fontes: ', ...m.aviso.fontes.flatMap(([t, u], i) => [i ? ' e ' : '', el('a', { href: u, text: t })]), '.'));

  const fonte = (x) => [`Fonte: `, el('a', { href: x.url, text: x.fonte }), ...(x.mais ?? []).flatMap(([t, u]) => ['; ', el('a', { href: u, text: t })]), '.'];
  tabela($('#i-cbs'), ['O que você compra', 'CBS'], m.cbs_faixas.linhas, 'CBS por tipo de compra em 2027');
  $('#i-cbs-fonte').replaceChildren(...fonte(m.cbs_faixas));
  // Conta de uma compra. O IBS de 0,1% cai na mesma proporção da CBS. Quem tem desconto na base fica fora
  const faixas = m.cbs_faixas.linhas.filter(([n]) => !n.includes('na base'));
  opcoes($('#k-tipo'), faixas.map(([n, a], i) => [String(i), `${n} (${a})`]), String(faixas.length - 1));
  const compra = () => {
    const faixa = faixas[$('#k-tipo').value];
    $('#k-tipo-nome').textContent = faixa ? `${faixa[0]} (${faixa[1]})` : '';
    const v = lerReais($('#k-valor').value), a = parseFloat(faixa[1].replace(',', '.')) || 0;
    const ok = v != null && v > 0 && v < 1e9;
    $('#k-valor').setAttribute('aria-invalid', String(!ok && !!$('#k-valor').value.trim()));
    const cbs = v * a / 100, ibs = cbs / 104;
    $('#k-saida').textContent = !ok ? 'Digite só o valor, como 100 ou 99,90.' : a ? `${dinheiro(cbs)} de CBS e ${dinheiro(ibs)} de IBS. Na nota: ${dinheiro(v + cbs + ibs)}.` : `Nada de CBS nem de IBS. Na nota: ${dinheiro(v)}.`;
  };
  $('#k-valor').addEventListener('input', compra);
  $('#k-tipo').addEventListener('change', compra);
  compra();
  $('#m-correcoes').replaceChildren(...m.correcoes.flatMap(([dia, t, x]) => [el('dt', { text: `${t} (${dia})` }), el('dd', { text: x })]));
  tabela($('#i-seletivo'), ['Produto', 'Imposto Seletivo'], m.seletivo.linhas, 'Imposto Seletivo por produto em 2027');
  $('#i-seletivo-fonte').replaceChildren(...fonte(m.seletivo));
  $('#i-calendario').replaceChildren(...m.calendario.map(([quando, oque]) => el('li', {}, el('b', { text: quando }), el('span', { text: oque }))));
  $('#i-boatos').replaceChildren(...m.boatos.itens.flatMap(([b, r]) => [el('dt', { text: `"${b}"` }), el('dd', { text: r })]));
  $('#i-boatos-fonte').replaceChildren(...fonte(m.boatos));
}

// ---------- calculadora ----------
function calculadora() {
  const conta = () => {
    const v = lerReais($('#s-valor').value), dependentes = Number($('#s-dep').value);
    const ok = v != null && v > 0 && v < 1e7;
    $('#s-erro').hidden = ok || !$('#s-valor').value.trim();
    $('#s-valor').setAttribute('aria-invalid', String(!$('#s-erro').hidden));
    $('#s-saida').hidden = !ok;
    if (!ok) return;
    const r = irMensal(v, { dependentes }), menos = r.antes - r.agora;
    const cartao = (t, n, x) => el('div', { class: 'cartao' }, el('h3', { text: t }), el('p', { class: 'n', text: n }), el('p', { text: x }));
    $('#s-cartoes').replaceChildren(
      cartao('Imposto de renda por mês', dinheiro(r.agora), r.agora ? `${pct(r.agora / v * 100)} do salário.` : 'Nada é descontado.'),
      cartao('Quanto seria com a regra de 2025', dinheiro(r.antes), menos ? `São ${dinheiro(menos)} a menos por mês.` : 'O valor não mudou.'),
      cartao('Diferença em um ano', dinheiro(menos * 13), menos ? 'Contando 12 salários e o 13º.' : r.antes ? 'O desconto vai só até R$ 7.350 por mês.' : 'Você já não pagava.'),
      cartao('Salário depois dos descontos', dinheiro(v - r.inss - r.agora), `Tirando também ${dinheiro(r.inss)} de INSS.`));
  };
  $('#s-valor').addEventListener('input', conta);
  $('#s-dep').addEventListener('change', conta);
  conta();
}

// Valor em reais do último mês do IPCA
const real = (d, ano, v) => v * d.fator[ano];
const ehParcial = (d, ano) => d.parcial && +ano === d.anos.at(-1);
// A arrecadação sai um mês depois: o ano fica em curso até a Receita publicar dezembro
const receitaParcial = (d, ano) => ano === d.ultima_receita.slice(0, 4) && !d.ultima_receita.endsWith('-12');
const bi = (v) => curto(v).replace('R$ ', '');

// ---------- arrecadação ----------
const FIM = { Cofins: 'acaba em março de 2027', 'PIS/Pasep': 'acaba em março de 2027', IPI: 'zera para quase tudo em março de 2027' };
function arrecadacao(d) {
  const anos = Object.keys(d.receitas);
  let escolhido = 'Cofins';
  const evolucao = () => {
    const pts = anos.map((a) => ({ ano: a, nominal: d.receitas[a][escolhido] ?? 0, v: real(d, a, d.receitas[a][escolhido] ?? 0), parcial: receitaParcial(d, a) }));
    $('#r-titulo').textContent = escolhido;
    $('#r-sub').textContent = `Arrecadação por ano, em reais de ${dataLonga(d.mes_ipca)}. Tracejado: ano ainda em curso.`;
    linha($('#r-grafico'), pts, { formato: bi, rotulo: `Arrecadação de ${escolhido} por ano`, dica: (p) => [{ texto: `${reais(p.v)}, já com a inflação` }, { texto: `${reais(p.nominal)} na época` }] });
    tabela($('#r-tabela'), ['Ano', 'Na época', 'Com inflação'], pts.map((p) => [p.ano, curto(p.nominal), curto(p.v)]), `Arrecadação de ${escolhido}`);
  };
  const pintar = () => {
    const ano = $('#r-ano').value, r = d.receitas[ano], total = soma(Object.values(r));
    const l = Object.entries(r).filter(([, v]) => v > 50).sort((a, b) => (a[0].startsWith('Outros') - b[0].startsWith('Outros')) || b[1] - a[1]);
    const consumo = (r.Cofins ?? 0) + (r['PIS/Pasep'] ?? 0);
    $('#r-leitura').textContent = `O governo federal arrecadou ${reais(total)} em tributos ${receitaParcial(d, ano) ? `de janeiro a ${dataLonga(d.ultima_receita)}` : `em ${ano}`}. PIS e Cofins, que a CBS substitui em 2027, foram ${pct(consumo / total * 100, 0)} disso.`;
    barras($('#r-barras'), l.map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / total * 100)}`, cheia: v, etiqueta: FIM[nome] })), { ativo: escolhido, aoEscolher: (n) => { escolhido = n; pintar(); evolucao(); } });
  };
  opcoes($('#r-ano'), anos.toReversed().map((a) => [a, receitaParcial(d, a) ? `${a} (até agora)` : a]), anos.at(-1));
  $('#r-ano').addEventListener('change', pintar);
  pintar(); evolucao();
}

// ---------- carga tributária e renúncias ----------
function peso(c) {
  const { carga, renuncias } = c, pp = (v, casas = 1) => pct(v, casas);
  const series = [['Brasil', 2], ['OCDE', 1], ['América Latina', 3]].map(([nome, cor]) => ({ nome, cor: `var(--serie-${cor})`, valores: carga[nome] }));
  const anos = carga.Brasil.map((_, i) => String(carga.inicio + i));
  linhas($('#p-carga'), anos, series, { formato: pp, rotulo: 'Impostos em porcentagem do PIB no Brasil, na OCDE e na América Latina' });
  $('#p-legenda').replaceChildren(...series.map((s) => el('li', {}, el('i', { style: `background:${s.cor}` }), s.nome === 'OCDE' ? 'Média da OCDE (38 países, a maioria ricos)' : s.nome === 'Brasil' ? 'Brasil' : 'Média da América Latina')));
  const maior = Math.max(...carga.Brasil), ult = carga.Brasil.at(-1);
  $('#p-leitura').textContent = `Somando União, estados e municípios, os impostos foram ${pp(ult)} do PIB em ${anos.at(-1)}${ult === maior ? `, o maior valor desde ${carga.inicio}` : ''}. De cada R$ 100 de imposto, R$ ${Math.round(carga.esferas['Governo federal'] / ult * 100)} são federais, R$ ${Math.round(carga.esferas.Estados / ult * 100)} estaduais e R$ ${Math.round(carga.esferas['Municípios'] / ult * 100)} municipais.`;
  tabela($('#p-tabela'), ['Ano', ...series.map((s) => s.nome)], anos.map((a, i) => [a, ...series.map((s) => (s.valores[i] == null ? '–' : pp(s.valores[i])))]), 'Carga tributária por ano, em % do PIB');
  barras($('#p-bases'), Object.entries(carga.bases).map(([nome, v]) => ({ nome, valor: `${pp(v)} do PIB`, cheia: v })));
  $('#p-fonte').replaceChildren('Fonte: ', el('a', { href: carga.url, text: carga.fonte }), '. Os dados de 2025 são preliminares.');

  $('#n-leitura').textContent = `O governo deixa de cobrar ${reais(renuncias.total)} em ${renuncias.ano}, ou ${pct(renuncias.pib)} do PIB. Esse dinheiro não aparece na lista de gastos do orçamento.`;
  barras($('#n-barras'), renuncias.itens.map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / renuncias.total * 100)}`, cheia: v })));
  $('#n-fonte').replaceChildren('Fonte: ', el('a', { href: renuncias.url, text: renuncias.fonte }), '.');
}

// ---------- dívida e resultado ----------
function contas(d) {
  const { mes, anos } = d.contas_publicas, chaves = Object.keys(anos), ult = anos[chaves.at(-1)];
  const parcial = (a) => a === mes.slice(0, 4) && !mes.endsWith('-12');
  const p1 = (v) => pct(v), p0 = (v) => pct(v, 0);
  linha($('#v-divida'), chaves.map((a) => ({ ano: a, v: anos[a][0], parcial: parcial(a) })), { formato: p0, fim: true, rotulo: 'Dívida bruta do governo em porcentagem do PIB, no fim de cada ano', dica: (p) => [{ texto: `${p1(p.v)} do PIB` }] });
  $('#v-divida-leitura').textContent = `Em ${dataLonga(mes)} a dívida era de ${p1(ult[0])} do PIB. No fim de ${chaves.at(-2)} era ${p1(anos[chaves.at(-2)][0])}, e no de ${chaves[0]}, ${p1(anos[chaves[0]][0])}.`;
  const pts = chaves.map((a) => ({ ano: a, v: anos[a], parcial: parcial(a), partes: { t: anos[a][3] } }));
  const primario = (v) => (v > 0 ? `Faltaram ${p1(v)} antes dos juros` : `Sobraram ${p1(-v)} antes dos juros`);
  const maior = pts.reduce((a, p) => (p.v[3] > a.v[3] ? p : a));
  colunas($('#v-deficit'), pts, [{ nome: 't', cor: 'var(--serie-1)' }], { formato: p0, rotulo: 'Déficit do setor público, com juros, em porcentagem do PIB por ano', rotulos: (p, i) => i === 0 || p === maior || i === pts.length - 1,
    dica: (p) => [{ texto: `Faltaram ${p1(p.v[3])} do PIB` }, { texto: primario(p.v[1]) }, { texto: `Juros: ${p1(p.v[2])}` }] });
  $('#v-deficit-leitura').textContent = `Nos 12 meses até ${dataLonga(mes)}, governos e estatais gastaram ${p1(ult[3])} do PIB a mais do que receberam. Os juros foram ${p1(ult[2])}. ${ult[1] > 0 ? `Antes deles, já faltavam ${p1(ult[1])}` : `Antes deles, sobravam ${p1(-ult[1])}`}.`;
  tabela($('#v-tabela'), ['Ano', 'Dívida', 'Antes dos juros', 'Juros', 'Resultado'], chaves.map((a) => { const [dv, pr, j, f] = anos[a]; return [parcial(a) ? `${a} (até ${dataLonga(mes).split(' ')[0]})` : a, p1(dv), saldo(pr), p1(j), saldo(f)]; }), 'Dívida e resultado das contas públicas, em % do PIB');
}
const saldo = (deficit) => (Math.abs(deficit) < 0.05 ? '0,0%' : `${deficit > 0 ? '−' : '+'}${pct(Math.abs(deficit))}`);

// ---------- gastos ----------
const DIVIDA = 'Amortização da dívida';
function gastos(d) {
  let escolhida = 'Juros da dívida', todas = false;
  const evolucao = () => {
    const pts = d.anos.map(String).map((a) => { const v = d.areas[a][escolhida]?.[3] ?? 0; return { ano: a, nominal: v, v: real(d, a, v), parcial: ehParcial(d, a) }; });
    $('#g-titulo').textContent = escolhida;
    $('#g-sub').textContent = `Valor pago por ano, em reais de ${dataLonga(d.mes_ipca)}. Tracejado: ano ainda em curso.`;
    linha($('#g-grafico'), pts, { formato: bi, rotulo: `Gasto com ${escolhida} por ano`, dica: (p) => [{ texto: `${reais(p.v)}, já com a inflação` }, { texto: `${reais(p.nominal)} na época` }] });
    tabela($('#g-tabela'), ['Ano', 'Na época', 'Com inflação'], pts.map((p) => [p.ano, curto(p.nominal), curto(p.v)]), `Gasto com ${escolhida}`);
  };
  const pintar = () => {
    const ano = $('#g-ano').value, comDivida = $('#g-divida').checked;
    const l = Object.entries(d.areas[ano]).filter(([k]) => k !== 'Reserva de contingência' && (comDivida || k !== DIVIDA)).sort((a, b) => b[1][3] - a[1][3]);
    const total = soma(l.map(([, v]) => v[3]));
    const p = (k) => Math.round((d.areas[ano][k]?.[3] ?? 0) / total * 100);
    $('#g-leitura').textContent = `De cada R$ 100 pagos em ${ano}${ehParcial(d, ano) ? ' até agora' : ''}, R$ ${p('Previdência social')} foram para a Previdência, R$ ${p('Juros da dívida')} para juros da dívida, R$ ${p('Saúde')} para saúde e R$ ${p('Educação')} para educação.${d.estados ? ` Tudo somado, são ${dinheiro(total * 1e6 / soma(Object.values(d.estados.uf).map((v) => v[3]))).replace(/,\d+$/, '')} por habitante.` : ''}`;
    const vis = todas ? l.filter(([, v]) => v[3] > 0.5) : l.slice(0, 12);
    barras($('#g-barras'), vis.map(([nome, v]) => ({ nome, valor: `${curto(v[3])} · ${pct(v[3] / total * 100)}`, cheia: v[3], oca: v[1], dica: `Autorizado: ${reais(v[1])}` })), { ativo: escolhida, aoEscolher: (n) => { escolhida = n; pintar(); evolucao(); } });
    $('#g-mais').textContent = todas ? 'Mostrar só as maiores' : 'Mostrar todas as áreas';
  };
  opcoes($('#g-ano'), d.anos.toReversed().map((a) => [String(a), ehParcial(d, a) ? `${a} (até agora)` : String(a)]), String(d.anos.at(-1)));
  $('#g-ano').addEventListener('change', pintar);
  $('#g-divida').addEventListener('change', pintar);
  $('#g-mais').addEventListener('click', () => { todas = !todas; pintar(); });
  pintar(); evolucao();
}

// ---------- encargos especiais, abertos ----------
const PARTES = {
  'Empréstimos do governo': 'Dinheiro emprestado, que deve voltar com o tempo. Sai do caixa agora, mas não é gasto como um salário ou uma obra.',
  'Subsídio aos combustíveis': 'Pago a produtores e importadores para segurar o preço na bomba depois da alta do petróleo.',
  'Crédito para Norte, Nordeste e Centro-Oeste': 'Parte do imposto de renda e do IPI vai por lei para fundos que emprestam a empresas e produtores dessas regiões.',
  'Compensações e indenizações': 'Inclui o fundo que vai compensar empresas quando acabarem os descontos de ICMS, na reforma tributária.',
  'Fundos garantidores e capital de empresas': 'Dinheiro que cobre calotes, para o banco aceitar emprestar a quem tem pouca garantia, e a parte da União em bancos e empresas.',
  'Outros subsídios e seguros': 'Seguro da agricultura familiar, casas na área rural e garantias de contratos.',
  'Sentenças judiciais': 'Causas que o governo perdeu na Justiça, como revisões de aposentadoria. O pago parece quase zero porque o dinheiro vai aos tribunais, que pagam as pessoas; o total que saiu está no texto acima.',
  'Outros encargos': 'O que sobra. O fundo das campanhas eleitorais é pago pela Justiça Eleitoral e também não aparece como pago.',
};
// Todas as causas perdidas pela União e pelo INSS, pagas pelos tribunais. Vem da planilha do Tesouro
const sentencas = ({ poderes: { sentencas: s, mes } }) => { const [ano, v] = Object.entries(s).at(-1); return `Em sentenças judiciais, contando as do INSS, saíram ${reais(v)} ${mes.endsWith('-12') ? `em ${ano}` : `de janeiro a ${dataLonga(mes)}`}.`; };
function encargos(d, m) {
  const ano = String(d.anos.at(-1)), A = d.areas[ano], v = (k) => A[k] ?? [0, 0, 0, 0];
  document.querySelectorAll('.ano-atual').forEach((n) => { n.textContent = ano; });
  $('#x-leitura').textContent = `${ehParcial(d, ano) ? `Até ${dataLonga(d.atualizado)}` : `Em ${ano}`}, o governo emprestou ${reais(v('Empréstimos do governo')[3])} e pagou ${reais(v('Subsídio aos combustíveis')[3])} para segurar o preço dos combustíveis. ${sentencas(d)}`;
  const partes = Object.keys(PARTES).filter((k) => d.encargos[k]);
  $('#x-partes').replaceChildren(...partes.map((k) => {
    const lista = el('ul', { class: 'barras' });
    barras(lista, d.encargos[k].map(([cod, nome, autorizado, pago]) => ({ nome: m.nomes_acoes[cod]?.nome ?? frase(nome), valor: `${pago < 0.5 ? 'zero' : curto(pago)} de ${curto(autorizado)}`, cheia: pago, oca: autorizado, dica: frase(nome) })));
    return el('details', {}, el('summary', {}, el('span', { text: k }), el('span', { class: 'valor', text: `${curto(v(k)[3])} de ${curto(v(k)[1])}` })), el('p', { class: 'nota', text: PARTES[k] }), lista);
  }));
}

// ---------- ICMS e IPVA por estado ----------
const aliquota = (v) => `${String(v).replace('.', ',')}%`;
function estados(d, e) {
  const geral = (u, i) => u.icms[i] + (u.fundo ?? 0);
  const l = Object.entries(e.ufs).map(([sigla, u]) => { const [icms, ipva, , pop] = d.estados.uf[sigla]; return { ...u, sigla, icmsMi: icms, ipvaMi: ipva, hab: (icms + ipva) / pop * 1e6 }; }).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  por('mes-uf', dataLonga(d.estados.mes));
  $('#u-conferido').textContent = dataLonga(e.conferido_em);
  por('d-estados', dataLonga(e.conferido_em));
  const semLer = l.filter((u) => u.trecho);
  $('#m-trecho').textContent = `Em ${semLer.length} estados (${semLer.map((u) => u.nome).join(', ')}), a página do ICMS ou do IPVA não abriu para nós, e usamos o trecho mostrado pelo buscador. O site avisa quando você escolhe um deles.`;
  const troca = (u) => (geral(u, 0) === geral(u, 1) ? aliquota(geral(u, 1)) : `${aliquota(geral(u, 0))} → ${aliquota(geral(u, 1))}`);
  const porPessoa = (v) => dinheiro(v).replace(/,\d+$/, '');
  opcoes($('#u-uf'), l.map((u) => [u.sigla, u.nome]), 'SP');
  const mostrar = () => {
    const u = l.find((x) => x.sigla === $('#u-uf').value), cartao = (t, n, x) => el('div', { class: 'cartao' }, el('h3', { text: t }), el('p', { class: 'n', text: n }), el('p', { text: x }));
    $('#u-cartoes').replaceChildren(
      cartao('ICMS geral', troca(u), `${u.fundo ? `Já com ${aliquota(u.fundo)} do fundo de combate à pobreza. ` : ''}${u.icms[0] === u.icms[1] ? 'Não achamos mudança para 2027.' : 'Sobe em 2027.'}`),
      cartao('IPVA de carro comum', aliquota(u.ipva_menor) === u.ipva ? u.ipva : `a partir de ${aliquota(u.ipva_menor)}`, `${aliquota(u.ipva_menor) === u.ipva ? `Num carro de R$ 50 mil, são ${porPessoa(500 * u.ipva_menor)} por ano.` : `${u.ipva}.`}${u.ipva_ano < 2027 ? ' Não achamos página que confirme 2027.' : ''}`),
      cartao('ICMS e IPVA por habitante', porPessoa(u.hab), `Em 12 meses, o estado arrecadou ${reais(u.icmsMi)} de ICMS e ${reais(u.ipvaMi)} de IPVA.`));
    $('#u-nota').textContent = u.nota ?? '';
    $('#u-nota').hidden = !u.nota;
    $('#u-fonte').replaceChildren('Fontes: ICMS, ', el('a', { href: u.icms_fonte[1], text: u.icms_fonte[0] }), '; IPVA, ', el('a', { href: u.ipva_fonte[1], text: u.ipva_fonte[0] }), '.',
      u.trecho ? ` A página do ${u.trecho.join(' e a do ')} não abriu para nós; usamos o trecho mostrado pelo buscador. Vale conferir no link.` : '');
  };
  $('#u-uf').addEventListener('change', mostrar);
  mostrar();

  const icms = l.map((u) => geral(u, 1)), sobe = l.filter((u) => u.icms[1] > u.icms[0]);
  const quem = (v) => { const n = l.filter((u) => geral(u, 1) === v); return n.length > 1 ? `${n.length} estados` : n[0].nome; };
  const max = Math.max(...icms), min = Math.min(...icms);
  $('#u-leitura').textContent = `Em 2027 o ICMS geral vai de ${aliquota(min)} (${quem(min)}) a ${aliquota(max)} (${quem(max)}). ${sobe.length ? `Achamos aumento em ${sobe.map((u) => u.nome).join(' e ')}.` : ''}`;
  const pintar = () => {
    const f = { nome: () => 0, icms: (a, b) => geral(b, 1) - geral(a, 1), ipva: (a, b) => b.ipva_menor - a.ipva_menor, hab: (a, b) => b.hab - a.hab }[$('#u-ordem').value];
    // No quadro cabe só a faixa; o detalhe está no cartão do estado
    const faixa = (t) => { const n = t.match(/[\d,]+%/g); return n.length > 1 ? `${n[0].slice(0, -1)} a ${n.at(-1)}` : n[0]; };
    const marca = (sobe, t, antes) => (sobe ? el('span', { class: 'sobe' }, '▲ ', antes ? el('span', { class: 'antes', text: `${antes} → ` }) : null, t) : t);
    tabela($('#u-tabela'), ['Estado', 'ICMS geral', 'IPVA', 'R$ por pessoa'],
      l.toSorted(f).map((u) => [u.nome, marca(u.icms[1] > u.icms[0], aliquota(geral(u, 1)), aliquota(geral(u, 0))), marca(u.muda === 'ipva-geral', faixa(u.ipva)), porPessoa(u.hab).slice(3)]), 'ICMS e IPVA em cada estado em 2027');
  };
  $('#u-ordem').addEventListener('change', pintar);
  $('#u-csv').addEventListener('click', () => baixarCSV('icms-e-ipva-por-estado.csv', [['Estado', 'ICMS geral 2026 (%)', 'ICMS geral 2027 (%)', 'Fundo de pobreza incluído (%)', 'IPVA de carro comum', 'Ano da fonte do IPVA', 'Observação', 'ICMS em 12 meses (R$ mi)', 'IPVA em 12 meses (R$ mi)', 'Por habitante (R$)', 'Fonte do ICMS', 'Fonte do IPVA', 'Página que não conseguimos abrir'],
    ...l.map((u) => [u.nome, ...[geral(u, 0), geral(u, 1), u.fundo ?? 0].map((v) => String(v).replace('.', ',')), u.ipva, u.ipva_ano, u.nota ?? '', ...[u.icmsMi, u.ipvaMi, u.hab].map((v) => v.toFixed(1).replace('.', ',')), u.icms_fonte[1], u.ipva_fonte[1], (u.trecho ?? []).join(' e ')])]));
  pintar();
}

// ---------- Justiça, Congresso e Ministério Público ----------
function poderes(d) {
  const P = d.poderes, anos = Object.keys(P.anos).filter((a) => d.fator[a]);
  const parcial = (a) => a === P.mes.slice(0, 4) && !P.mes.endsWith('-12'), total = (o) => soma(Object.values(o ?? {}));
  const TODOS = 'Todos juntos', de = (a, o) => (o === TODOS ? soma(Object.values(P.anos[a]).map(total)) : total(P.anos[a][o]));
  const tipos = (a, o) => { const r = {}; for (const [k, v] of Object.entries(P.anos[a])) if (o === TODOS || o === k) for (const [t, x] of Object.entries(v)) r[t] = (r[t] ?? 0) + x; return r; };
  const habitantes = soma(Object.values(d.estados.uf).map((v) => v[3]));
  por('mes-poderes', dataLonga(P.mes));
  let escolhido = TODOS;
  const evolucao = () => {
    const ano = $('#o-ano').value, t = tipos(ano, escolhido), tot = de(ano, escolhido);
    const pts = anos.map((a) => ({ ano: a, nominal: de(a, escolhido), v: real(d, a, de(a, escolhido)), parcial: parcial(a) }));
    $('#o-titulo').textContent = escolhido;
    $('#o-sub').textContent = `Valor pago por ano, em reais de ${dataLonga(d.mes_ipca)}.${parcial(anos.at(-1)) ? ' Tracejado: ano ainda em curso.' : ''}`;
    linha($('#o-grafico'), pts, { formato: bi, rotulo: `Gasto por ano: ${escolhido}`, dica: (p) => [{ texto: `${reais(p.v)}, já com a inflação` }, { texto: `${reais(p.nominal)} na época` }] });
    $('#o-tipos-titulo').textContent = `Em que foi gasto, em ${ano}${parcial(ano) ? ', até agora' : ''}`;
    barras($('#o-tipos'), Object.entries(t).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / tot * 100, 0)}`, cheia: v })));
    tabela($('#o-tabela'), ['Ano', 'Na época', 'Com inflação'], pts.map((p) => [p.ano, curto(p.nominal), curto(p.v)]), `Gasto por ano: ${escolhido}`);
  };
  const pintar = () => {
    const ano = $('#o-ano').value, tot = de(ano, TODOS), t = tipos(ano, TODOS);
    $('#o-leitura').textContent = `${parcial(ano) ? `De janeiro a ${dataLonga(P.mes)}` : `Em ${ano}`}, custaram ${reais(tot)}, ou ${dinheiro(tot * 1e6 / habitantes).replace(/,\d+$/, '')} por habitante. De cada R$ 100, R$ ${Math.round(t['Salários'] / tot * 100)} foram para salários e R$ ${Math.round(t['Aposentadorias e pensões'] / tot * 100)} para aposentadorias e pensões.`;
    barras($('#o-barras'), Object.keys(P.anos[ano]).map((o) => [o, de(ano, o)]).sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / tot * 100)}`, cheia: v })), { ativo: escolhido, aoEscolher: escolher });
    $('#o-todos').hidden = escolhido === TODOS;
  };
  const escolher = (n) => { escolhido = n; pintar(); evolucao(); };
  $('#o-todos').addEventListener('click', () => escolher(TODOS));
  opcoes($('#o-ano'), anos.toReversed().map((a) => [a, parcial(a) ? `${a} (até ${dataLonga(P.mes).split(' ')[0]})` : a]), anos.at(-1));
  $('#o-ano').addEventListener('change', () => { pintar(); evolucao(); });
  pintar(); evolucao();
}

// ---------- cortes ----------
const seta = (v, t = comSinal(v)) => (v == null ? '–' : el('span', { class: `cresce ${Math.abs(v) < 0.05 ? '' : v > 0 ? 'sobe' : 'desce'}`, text: `${Math.abs(v) < 0.05 ? '' : v > 0 ? '▲ ' : '▼ '}${t}` }));
const nomeOrgao = (n) => n.replace(/^Ministério d[aeo]s? /, '').replace(/ - Orçamento Fiscal.*/, '').replace(', Família e Combate à Fome', '').replace(/^Empreendedorismo.*/, 'Empreendedorismo');
function cortes(d, m) {
  const ano = d.anos.at(-1), ant = ano - 1;
  const c = m.contencao;
  $('#c-intro').textContent = c.texto;
  $('#c-cartoes').replaceChildren(...c.cartoes.map((x) => el('div', { class: 'cartao' }, el('h3', { text: x.titulo }), el('p', { class: 'n', text: x.numero }), el('p', {}, `${x.texto} `, el('a', { href: x.url, text: x.fonte })))));

  const infl = d.fator[ant] / d.fator[ano];
  const l = d.orgaos.filter((o) => o.agora[0] >= 100).map((o) => ({
    nome: nomeOrgao(o.nome), ini: o.agora[0], atual: o.agora[1], pago: o.agora[3], dif: o.agora[1] - o.agora[0],
    var: variacao(o.agora[0], o.agora[1]), real: variacao(o.antes[0] * infl, o.agora[0]) }));
  let todos = false;
  const pintar = () => {
    const f = { queda: (a, b) => a.var - b.var, alta: (a, b) => b.var - a.var, tamanho: (a, b) => b.atual - a.atual }[$('#c-ordem').value];
    const s = l.toSorted(f);
    tabela($('#c-orgaos'), ['Ministério', 'Aprovado', 'Agora', 'Mudou', `Aprovado: ${ano} contra ${ant}`],
      (todos ? s : s.slice(0, 10)).map((o) => [o.nome, curto(o.ini), curto(o.atual), seta(o.var), seta(o.real)]), `Orçamento dos ministérios em ${ano}`);
    $('#c-mais').textContent = todos ? 'Mostrar menos' : `Mostrar todos (${l.length})`;
  };
  $('#c-ordem').addEventListener('change', pintar);
  $('#c-mais').addEventListener('click', () => { todos = !todos; pintar(); });
  $('#c-csv').addEventListener('click', () => baixarCSV(`orcamento-ministerios-${ano}.csv`, [['Ministério', 'Aprovado (R$ mi)', 'Atual (R$ mi)', 'Pago (R$ mi)', 'Variação no ano (%)', `Aprovado contra ${ant}, real (%)`],
    ...l.map((o) => [o.nome, ...[o.ini, o.atual, o.pago, o.var, o.real].map((v) => (v == null ? '' : v.toFixed(1).replace('.', ',')))])]));
  document.addEventListener('mostrar-ministerio', (ev) => {
    todos = true; pintar();
    const linha = [...$('#c-orgaos').querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === ev.detail);
    $('#c-orgaos').querySelectorAll('tr.destaque').forEach((tr) => tr.classList.remove('destaque'));
    if (!linha) return;
    linha.classList.add('destaque');
    linha.scrollIntoView({ block: 'center' });
  });
  pintar();

  // No começo do ano quase nada mudou: só entra diferença de pelo menos R$ 1 milhão
  const mudou = (quais) => d[quais].filter((a) => (quais === 'quedas' ? a.inicial - a.atual : a.atual - a.inicial) >= 1).slice(0, 12);
  const acoes = (quais) => { $('#c-acoes-vazio').hidden = mudou(quais).length > 0; $('#c-acoes').hidden = !mudou(quais).length; tabela($('#c-acoes'), ['Programa', 'Aprovado', 'Agora', 'Diferença'], mudou(quais).map((a) => {
    const n = m.nomes_acoes[a.cod];
    const nome = el('span', { title: frase(a.nome) }, n?.nome ?? frase(a.nome), n?.obrigatoria ? el('span', { class: 'etiqueta', text: 'obrigatória' }) : null, el('br'), el('span', { class: 'nota', text: nomeOrgao(a.orgao) }));
    return [nome, a.inicial ? curto(a.inicial) : 'não existia', curto(a.atual), seta(a.atual - a.inicial, curto(Math.abs(a.atual - a.inicial)))];
  }), 'Programas com maior mudança de verba'); };
  botoes($('#c-acoes-f'), [['quedas', '▼ Perderam'], ['altas', '▲ Ganharam']], 'quedas', acoes);
  acoes('quedas');

  const o = m.orcamento2027;
  if (o) $('#orcamento-2027').replaceChildren(el('div', { class: 'painel' }, el('h3', { text: o.titulo }), el('p', { text: o.texto }),
    el('div', { class: 'cartoes' }, ...o.numeros.map((x) => el('div', { class: 'cartao' }, el('h3', { text: x.titulo }), el('p', { class: 'n', text: x.numero }), el('p', {}, x.texto, ...(x.url ? [' ', el('a', { href: x.url, text: x.fonte })] : []))))),
    el('p', { class: 'fonte' }, 'Fonte: ', el('a', { href: o.url, text: o.fonte }), '.')));
}

// ---------- transparência ----------
const nomeUF = (s) => ({ 'MÚLTIPLO': 'Vários estados', 'SEM INFORMAÇÃO': 'Sem informação' })[s] ?? s.toLowerCase().replace(/(^|\s)(?!d[eo]s?\s)\S/g, (c) => c.toUpperCase());
const TIPOS = [['Individuais', 1], ['Pix (transferências especiais)', 2], ['De bancada', 3], ['De comissão', 4], ['De relator', 5]].map(([nome, i]) => ({ nome, cor: `var(--serie-${i})` }));
const NOME_AREA = { 'Encargos especiais': 'Dinheiro direto para prefeituras e estados' };
function transparencia(d) {
  const pts = Object.entries(d.emendas).map(([ano, t]) => ({ ano, parcial: ehParcial(d, ano), partes: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, real(d, ano, v[0])])) }));
  const tot = (p) => soma(Object.values(p.partes));
  const maior = pts.reduce((a, p) => (tot(p) > tot(a) ? p : a));
  colunas($('#t-emendas'), pts, TIPOS, { formato: (v) => bi(v).replace(' bi', '').replace(',0', ''), rotulo: 'Emendas parlamentares empenhadas por ano e tipo, em bilhões de reais',
    rotulos: (p, i) => i === 0 || p === maior || i === pts.length - 1,
    dica: (p) => [{ texto: `Total: ${reais(tot(p))}` }, ...TIPOS.filter((t) => p.partes[t.nome]).map((t) => ({ cor: t.cor, texto: `${t.nome}: ${curto(p.partes[t.nome])}` }))] });
  $('#t-legenda').replaceChildren(...TIPOS.map((t) => el('li', {}, el('i', { style: `background:${t.cor}` }), t.nome)));
  const ult = pts.at(-1), pix = 'Pix (transferências especiais)';
  $('#t-emendas-leitura').textContent = `Em ${ult.ano}${ult.parcial ? ', até agora,' : ''} foram ${reais(tot(ult))}, dos quais ${reais(ult.partes[pix] ?? 0)} em "emendas Pix", que caem direto na conta da prefeitura ou do estado. As emendas de relator, que não mostravam o parlamentar por trás de cada verba, foram derrubadas pelo STF em 2022.`;
  tabela($('#t-tabela'), ['Ano', ...TIPOS.map((t) => t.nome.replace(/ \(.*/, '')), 'Total'], pts.map((p) => [p.ano, ...TIPOS.map((t) => (p.partes[t.nome] ? curto(p.partes[t.nome]).slice(3) : '–')), curto(tot(p)).slice(3)]), 'Emendas por ano e tipo, em reais');

  const naUF = d.emendas_uf, semEstado = ['MÚLTIPLO', 'SEM INFORMAÇÃO'], somaUF = soma(Object.values(naUF).map((v) => v[0]));
  const vago = soma(semEstado.map((k) => naUF[k]?.[0] ?? 0));
  $('#e-ano').textContent = ult.ano;
  $('#e-leitura').textContent = `Em ${pct(vago / somaUF * 100, 0)} do valor de ${ult.ano}, a base não aponta um estado só: a verba aparece como "múltiplo" ou "sem informação".`;
  const area = Object.entries(d.emendas_area), totArea = soma(area.map(([, v]) => v[0]));
  barras($('#e-areas'), area.slice(0, 8).map(([nome, v]) => ({ nome: NOME_AREA[nome] ?? nome, valor: `${curto(v[0])} · ${pct(v[0] / totArea * 100, 0)}`, cheia: v[1], oca: v[0], dica: `Pago: ${reais(v[1])}` })));
  tabela($('#e-tabela'), ['Estado', 'Reservado', 'Pago'], Object.entries(naUF).map(([k, v]) => [nomeUF(k), curto(v[0]), curto(v[1])]), `Emendas por estado em ${ult.ano}`);

  const car = Object.entries(d.cartao).map(([ano, [total, sig, meses]]) => ({ ano, total, sig, meses, parcial: meses < 12, partes: { s: sig / total * 100 } }));
  colunas($('#t-cartao'), car, [{ nome: 's', cor: 'var(--serie-1)' }], { maximo: 100, formato: (v) => pct(v, 0), rotulo: 'Parte sigilosa do gasto no cartão corporativo por ano', rotulos: () => true,
    dica: (p) => [{ texto: `Sigiloso: ${reais(p.sig)}` }, { texto: `Total: ${reais(p.total)}` }] });
  const u = car.at(-1);
  $('#t-cartao-leitura').textContent = `${u.meses > 1 ? 'De janeiro a' : 'Em'} ${dataLonga(d.mes_cartao)}, o cartão pagou ${reais(u.total)}, e ${reais(u.sig)} estão sob sigilo. A lei permite sigilo em casos como segurança do presidente e investigações.`;
  tabela($('#t-cartao-tabela'), ['Ano', 'Total', 'Sigiloso', 'Parte'], car.map((p) => [p.ano, curto(p.total), curto(p.sig), pct(p.partes.s)]), 'Cartão corporativo por ano');
}

// Tabela mais larga que a tela: dá para rolar também pelo teclado
// Emendas por cidade e por autor. Os arquivos só são baixados quando alguém procura
const guardado = {};
const trazer = (u) => (guardado[u] ??= buscar(u).catch((erro) => { delete guardado[u]; throw erro; }));
function procurarEmendas(e) {
  const falhou = (no) => (erro) => { console.error(erro); no.replaceChildren(el('p', { class: 'erro', text: 'Não foi possível carregar. Tente de novo em alguns instantes.' })); };
  const vazio = (texto) => new Option(texto, '');
  const lista = (no, titulo, itens) => { const ul = el('ul', { class: 'barras' }); no.append(el('h4', { text: titulo }), ul); barras(ul, itens.map(([nome, v]) => ({ nome, valor: mil(v), cheia: v }))); };
  const saidaC = $('#q-cidade-saida'), saidaA = $('#q-autor-saida');
  const ufs = Object.entries(e.ufs ?? {}).sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'pt-BR'));
  $('#q-uf').replaceChildren(vazio('Escolha o estado'), ...ufs.map(([k, u]) => new Option(u.nome, k)));

  const mostrarCidade = async (uf, nome) => {
    const [cidades, em] = await Promise.all([trazer(`dados/cidades/${uf}.json`), trazer('dados/emendas.json')]);
    if ($('#q-uf').value !== uf || $('#q-cidade').value !== nome) return;
    const c = cidades[nome], [a0, a1] = em.anos;
    saidaC.replaceChildren(el('p', { class: 'leitura', text: `${nome} recebeu ${mil(c.anos[1])} de emendas de ${a1} até agora e ${mil(c.anos[0])} de ${a0}. ${c.autores === 1 ? 'Veio de um autor só.' : `Veio de ${c.autores} autores.`}` }));
    lista(saidaC, 'Quem mais mandou, nos dois anos', c.de);
    lista(saidaC, 'Quem recebeu', c.para);
  };
  $('#q-uf').addEventListener('change', async () => {
    const uf = $('#q-uf').value, s = $('#q-cidade');
    saidaC.replaceChildren(); s.disabled = true;
    if (!uf) { s.replaceChildren(vazio('Escolha o estado antes')); return; }
    s.replaceChildren(vazio('Carregando…'));
    try {
      const cidades = await trazer(`dados/cidades/${uf}.json`);
      if ($('#q-uf').value !== uf) return;
      s.replaceChildren(vazio('Escolha a cidade'), ...Object.keys(cidades).map((n) => new Option(n, n)));
      s.disabled = false;
    } catch (erro) { s.replaceChildren(vazio('Não carregou')); falhou(saidaC)(erro); }
  });
  $('#q-cidade').addEventListener('change', (ev) => (ev.target.value ? mostrarCidade($('#q-uf').value, ev.target.value).catch(falhou(saidaC)) : saidaC.replaceChildren()));

  // A lista de autores é grande: chega quando o quadro se aproxima da tela
  const autor = $('#q-autor'), GRUPO = { parlamentar: 'Deputados e senadores', bancada: 'Bancadas dos estados', comissao: 'Comissões' };
  autor.replaceChildren(vazio('Carregando…'));
  const encher = async () => {
    const em = await trazer('dados/emendas.json');
    autor.replaceChildren(vazio('Escolha um nome'), ...Object.entries(GRUPO).map(([k, t]) => el('optgroup', { label: t }, ...Object.entries(em.autores).filter(([, x]) => x.tipo === k).map(([n]) => new Option(n, n)))));
  };
  const chegou = () => { olho.disconnect(); autor.removeEventListener('focus', chegou); encher().catch((erro) => { autor.replaceChildren(vazio('Não carregou')); falhou(saidaA)(erro); }); };
  const olho = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) chegou(); }, { rootMargin: '1200px' });
  olho.observe(autor);
  autor.addEventListener('focus', chegou);
  autor.addEventListener('change', async () => {
    const n = autor.value;
    if (!n) { saidaA.replaceChildren(); return; }
    const em = await trazer('dados/emendas.json'), x = em.autores[n], [antes, agora] = x.anos;
    const pix = agora[2] + antes[2];
    saidaA.replaceChildren(el('p', { class: 'leitura', text: `${n}: ${mil(agora[0])} reservados em ${em.anos[1]} até agora, ${mil(agora[1])} já pagos. Em ${em.anos[0]}, foram ${mil(antes[0])} reservados e ${mil(antes[1])} pagos.${pix ? ` Nos dois anos, ${mil(pix)} foram em emendas Pix, que caem direto no caixa de quem recebe.` : ''}` }));
    lista(saidaA, 'Lugares que mais receberam, nos dois anos', x.destinos.map(([uf, lugar, v]) => [uf ? `${lugar} (${uf})` : lugar, v]));
    lista(saidaA, 'Em quê', x.areas.map(([k, v]) => [NOME_AREA[k] ?? k, v]));
  });
}

// ---------- conta do perfil ----------
const aliquotaCbs = (t) => (t === 'zero' ? 0 : parseFloat(String(t).replace(',', '.')) || 0);
function contaPerfil(m, e) {
  const ufs = Object.entries(e.ufs ?? {}).map(([sigla, u]) => ({ ...u, sigla })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const nomes = ufs.map((u) => u.nome);
  opcoes($('#p-uf'), [['', 'Escolha o estado'], ...ufs.map((u) => [u.sigla, u.nome])], '');
  const faixas = (m.cbs_faixas?.linhas ?? []).filter(([n]) => !n.includes('na base'));
  if (faixas.length) opcoes($('#p-cbs'), faixas.map(([n, a], i) => [String(i), `${n} (${a})`]), String(faixas.length - 1));
  const lerCampo = (id) => { const t = $(id).value.trim(); return t ? lerReais(t) : 0; };
  const valido = (v) => v != null && v >= 0 && v < 1e8;
  const pintar = () => {
    const bruto = { salario: lerCampo('#p-salario'), carro: lerCampo('#p-carro'), compras: lerCampo('#p-compras') };
    const ruim = ['#p-salario', '#p-carro', '#p-compras'].find((id) => $(id).value.trim() && lerReais($(id).value) == null);
    const erro = $('#p-erro');
    erro.hidden = !ruim;
    if (ruim) $(ruim).closest('label').after(erro);
    else $('#conta .controles').after(erro);
    ['#p-salario', '#p-carro', '#p-compras'].forEach((id) => $(id).setAttribute('aria-invalid', String(id === ruim)));
    const salario = valido(bruto.salario) ? bruto.salario : 0;
    const carro = valido(bruto.carro) ? bruto.carro : 0;
    const compras = valido(bruto.compras) ? bruto.compras : 0;
    const estado = ufs.find((u) => u.sigla === $('#p-uf').value);
    const faixaCbs = faixas[$('#p-cbs').value];
    $('#p-cbs-nome').textContent = faixaCbs ? `${faixaCbs[0]} (${faixaCbs[1]})` : '';
    const cbs = faixas.length ? aliquotaCbs(faixaCbs?.[1]) : null;
    const r = contaPessoal({ salario, dependentes: Number($('#p-dep').value), estado, carro, compras, cbs });
    const cartao = (t, n, x) => el('div', { class: 'cartao' }, el('h3', { text: t }), el('p', { class: 'n', text: n }), el('p', { text: x }));
    const cartoes = [];
    if (r.ir != null) {
      cartoes.push(cartao('Imposto de renda por mês', dinheiro(r.ir), r.ir ? `${dinheiro(r.irAno)} em 12 meses, sem o 13º.` : 'Nada é descontado.'));
      cartoes.push(cartao('INSS por mês', dinheiro(r.inss), `${dinheiro(r.inssAno)} em 12 meses.`));
    }
    if (r.ipva != null) cartoes.push(cartao('IPVA do carro', dinheiro(r.ipva), `${estado.nome}: ${String(estado.ipva_menor).replace('.', ',')}% sobre o valor informado.`));
    if (r.icms != null) cartoes.push(cartao('ICMS nas compras do mês', dinheiro(r.icms), `${String(r.icmsAliquota).replace('.', ',')}% já dentro do preço, em ${estado.nome}.`));
    if (r.cbs != null) cartoes.push(cartao('CBS e IBS a partir de março de 2027', dinheiro(r.cbs + r.ibs), `${dinheiro(r.cbs)} de CBS e ${dinheiro(r.ibs)} de IBS. Na maior parte, entram no lugar de impostos que já existem.`));
    $('#p-saida').replaceChildren(cartoes.length ? el('div', { class: 'cartoes' }, ...cartoes) : el('p', { class: 'nota', text: 'Preencha o salário, o carro ou as compras para ver cada imposto em separado.' }));
    const perfil = { salario, estado, carro, compras };
    const lista = mudancasDoPerfil(m.mudancas ?? [], perfil, nomes);
    $('#p-perfil-vazio').hidden = lista.length > 0 || !(salario || estado || carro || compras);
    $('#p-perfil-vazio').textContent = lista.length ? '' : (salario || estado || carro || compras) ? 'Nenhuma mudança de 2027 desta lista cabe nesse perfil.' : 'Preencha o salário, o estado, o carro ou as compras para ver as mudanças.';
    $('#p-perfil').replaceChildren(...lista.map((x) => el('li', {}, el('a', { href: '#impostos', text: x.titulo }), ` — ${depoisDoPerfil(x, estado)}. ${x.quando}.`)));
    $('#p-perfil').querySelectorAll('a').forEach((a, i) => a.addEventListener('click', () => {
      const busca = $('#f-busca');
      if (!busca) return;
      $('#f-ano button:nth-of-type(1)')?.click();
      $('#f-sentido button:nth-of-type(1)')?.click();
      busca.value = lista[i].titulo;
      busca.dispatchEvent(new Event('input'));
    }));
  };
  ['#p-salario', '#p-carro', '#p-compras'].forEach((id) => $(id).addEventListener('input', pintar));
  ['#p-dep', '#p-uf', '#p-cbs'].forEach((id) => $(id).addEventListener('change', pintar));
  pintar();
}

// ---------- governos ----------
function governos(d) {
  const linhasG = GOVERNOS.map((g) => ({ ...g, ...mediaGoverno(d, g) }));
  const teto = Math.max(...linhasG.flatMap((g) => [g.gasto ?? 0, g.receita ?? 0]));
  barras($('#v-governos-gasto'), linhasG.filter((g) => g.gasto != null).map((g) => ({ nome: g.nome, valor: reais(g.gasto), cheia: g.gasto })), { maximo: teto });
  barras($('#v-governos-receita'), linhasG.filter((g) => g.receita != null).map((g) => ({ nome: g.nome, valor: reais(g.receita), cheia: g.receita })), { maximo: teto });
  const comReceita = linhasG.filter((g) => g.receita != null);
  $('#v-governos-leitura').textContent = comReceita.length
    ? `Com a inflação descontada, a média anual de gasto foi de ${reais(linhasG.find((g) => g.nome.startsWith('Jair')).gasto)} no governo Bolsonaro e de ${reais(linhasG.find((g) => g.nome.startsWith('Luiz')).gasto)} nos anos inteiros do governo Lula. A arrecadação federal só entra a partir de 2019.`
    : 'Ainda não há anos suficientes para comparar.';
  tabela($('#v-governos-tabela'), ['Governo', 'Anos inteiros', 'Gasto médio por ano', 'Arrecadação média por ano'],
    linhasG.map((g) => [g.nome, g.anos.join(', '), g.gasto != null ? reais(g.gasto) : '–', g.receita != null ? reais(g.receita) : 'sem dados nesta base']),
    'Média anual de gasto e arrecadação em cada governo, com inflação');
}

// ---------- busca global ----------
function buscaGlobal(d, m, e) {
  const campo = $('#g-busca'), lista = $('#g-resultados');
  const itens = [];
  for (const x of m.mudancas ?? []) itens.push({ tipo: 'Imposto', nome: x.titulo, texto: `${x.titulo} ${x.texto} ${x.depois} ${x.ano}`, ir: () => irImposto(x) });
  for (const [sigla, u] of Object.entries(e.ufs ?? {})) itens.push({ tipo: 'Estado', nome: u.nome, texto: `${u.nome} ${sigla} ICMS IPVA`, ir: () => irEstado(sigla) });
  for (const o of d.orgaos ?? []) itens.push({ tipo: 'Ministério', nome: nomeOrgao(o.nome), texto: o.nome, ir: () => irMinisterio(nomeOrgao(o.nome)) });
  let extra = null;
  const carregarExtra = async () => {
    if (extra) return extra;
    const [em, ...cidades] = await Promise.all([trazer('dados/emendas.json'), ...Object.keys(e.ufs ?? {}).map((uf) => trazer(`dados/cidades/${uf}.json`).then((c) => [uf, c]))]);
    extra = [];
    for (const [n, x] of Object.entries(em.autores ?? {})) extra.push({ tipo: x.tipo === 'parlamentar' ? 'Parlamentar' : x.tipo === 'bancada' ? 'Bancada' : 'Comissão', nome: n, texto: n, ir: () => irAutor(n) });
    for (const [uf, mapa] of cidades) for (const nome of Object.keys(mapa)) if (nome !== 'Governo do estado') extra.push({ tipo: 'Cidade', nome, detalhe: e.ufs[uf].nome, texto: `${nome} ${e.ufs[uf].nome} ${uf}`, ir: () => irCidade(uf, nome) });
    return extra;
  };
  const fechar = () => { lista.hidden = true; lista.replaceChildren(); };
  const irImposto = (x) => {
    $('#f-ano button:nth-of-type(1)')?.click();
    if (x.ano === 2026) $('#f-ano button:nth-of-type(2)')?.click();
    $('#f-sentido button:nth-of-type(1)')?.click();
    const busca = $('#f-busca');
    busca.value = x.titulo; busca.dispatchEvent(new Event('input'));
    location.hash = '#impostos';
  };
  const irEstado = (sigla) => { $('#u-uf').value = sigla; $('#u-uf').dispatchEvent(new Event('change')); location.hash = '#estados'; };
  const irMinisterio = (nome) => { location.hash = '#cortes'; document.dispatchEvent(new CustomEvent('mostrar-ministerio', { detail: nome })); };
  const irAutor = async (n) => {
    const autor = $('#q-autor');
    autor.dispatchEvent(new Event('focus'));
    await new Promise((ok) => { const t = setInterval(() => { if ([...autor.options].some((o) => o.value === n)) { clearInterval(t); ok(); } }, 50); setTimeout(() => { clearInterval(t); ok(); }, 8000); });
    autor.value = n; autor.dispatchEvent(new Event('change'));
    location.hash = '#transparencia';
  };
  const irCidade = async (uf, nome) => {
    $('#q-uf').value = uf; $('#q-uf').dispatchEvent(new Event('change'));
    await new Promise((ok) => { const t = setInterval(() => { if (!$('#q-cidade').disabled && [...$('#q-cidade').options].some((o) => o.value === nome)) { clearInterval(t); ok(); } }, 50); setTimeout(() => { clearInterval(t); ok(); }, 8000); });
    $('#q-cidade').value = nome; $('#q-cidade').dispatchEvent(new Event('change'));
    location.hash = '#transparencia';
  };
  let espera = 0;
  const pintar = async () => {
    const q = campo.value.trim();
    if (q.length < 2) { fechar(); return; }
    let todos = itens;
    try { todos = itens.concat(await carregarExtra()); } catch (erro) { console.error(erro); }
    if (campo.value.trim() !== q) return;
    const achados = buscarItens(todos, q);
    lista.replaceChildren(...(achados.length ? achados.map((item) => el('li', {}, el('button', { type: 'button', onclick: () => { fechar(); campo.value = item.nome; item.ir(); } }, item.nome, el('small', { text: item.detalhe ? `${item.tipo} · ${item.detalhe}` : item.tipo })))) : [el('li', {}, el('p', { class: 'nota', text: 'Nada encontrado com essa palavra.' }))]));
    lista.hidden = false;
  };
  campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(pintar, 160); });
  campo.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fechar(); if (ev.key === 'Enter') lista.querySelector('button')?.click(); });
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.busca-global')) fechar(); });
}

function menuCelular() {
  const botao = $('#menu-btn'), nav = $('#menu-secoes');
  if (!botao || !nav) return;
  const fechar = () => { nav.classList.remove('aberto'); botao.setAttribute('aria-expanded', 'false'); };
  botao.addEventListener('click', () => {
    const aberto = nav.classList.toggle('aberto');
    botao.setAttribute('aria-expanded', String(aberto));
  });
  nav.addEventListener('click', (ev) => { if (ev.target.closest('a')) fechar(); });
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') fechar(); });
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.topo')) fechar(); });
}

function botoesImagem() {
  document.querySelectorAll('.grafico').forEach((n) => {
    if (n.nextElementSibling?.dataset?.imagem) return;
    const b = el('button', { type: 'button', text: 'Baixar imagem', 'data-imagem': '1' });
    b.addEventListener('click', () => baixarImagem(n, `${n.id || 'grafico'}.png`).catch((erro) => console.error(erro)));
    n.after(b);
  });
}

function conferencia(l) {
  tabela($('#m-comparacao'), ['Em reais', 'Este site', 'Outra fonte', 'Diferença'], l.map(([item, nosso, oficial, fonte]) => [el('span', {}, item, el('small', { text: fonte })), curto(nosso).slice(3), curto(oficial).slice(3), comSinal((nosso / oficial - 1) * 100)]), 'Comparação dos totais do site com outra fonte oficial');
}

// Toda tabela fechada em "Ver em tabela" ganha um botão para baixar
function botoesCSV() {
  document.querySelectorAll('details > .rolar').forEach((n) => {
    const b = el('button', { type: 'button', text: 'Baixar CSV' });
    b.addEventListener('click', () => baixarCSV(`${n.querySelector('caption').textContent.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-')}.csv`, [...n.querySelectorAll('tr')].map((tr) => [...tr.cells].map((c) => c.textContent))));
    n.after(b);
  });
}

function rolaveis() {
  const ver = (n) => {
    const passa = n.scrollWidth > n.clientWidth + 1;
    for (const [k, v] of Object.entries({ tabindex: '0', role: 'region', 'aria-label': n.querySelector('caption')?.textContent ?? 'Tabela' })) passa ? n.setAttribute(k, v) : n.removeAttribute(k);
  };
  const obs = new ResizeObserver((l) => l.forEach((e) => ver(e.target)));
  document.querySelectorAll('.rolar').forEach((n) => obs.observe(n));
}

try {
  const [d, m, c, e] = await Promise.all(['contas', 'mudancas', 'contexto', 'estados'].map((n) => buscar(`dados/${n}.json`).catch((erro) => { if (n === 'contas' || n === 'mudancas') throw erro; console.error(erro); return {}; })));
  $('#lede').textContent = m.abertura;
  por('d-orcamento', dataLonga(d.atualizado)); por('d-receita', dataLonga(d.ultima_receita)); por('d-cartao', dataLonga(d.mes_cartao));
  por('mes-bcb', dataLonga(d.contas_publicas.mes)); por('mes-ipca', dataLonga(d.mes_ipca)); por('ano-atual', d.anos.at(-1));
  $('#m-parcial').hidden = !d.parcial;
  // Se uma parte falhar, as outras continuam de pé
  const partes = { impostos: () => impostos(m), salario: calculadora, conta: () => contaPerfil(m, e), arrecadacao: () => { arrecadacao(d); peso(c); }, governos: () => governos(d), estados: () => estados(d, e), gastos: () => { gastos(d); encargos(d, m); }, poderes: () => poderes(d), divida: () => contas(d), cortes: () => cortes(d, m), transparencia: () => { transparencia(d); procurarEmendas(e); } };
  for (const [id, fn] of Object.entries(partes)) {
    try { fn(); } catch (erro) { console.error(id, erro); $(`#${id} .sub`).textContent = 'Esta parte não carregou. Recarregue a página em alguns instantes.'; }
  }
  try { buscaGlobal(d, m, e); } catch (erro) { console.error('busca', erro); }
  menuCelular();
  buscar('dados/conferencia.json').then(conferencia).catch((erro) => { console.error(erro); $('#m-conferencia').hidden = true; });
  botoesCSV();
  botoesImagem();
  rolaveis();
} catch (e) {
  console.error(e);
  $('#lede').textContent = 'Não foi possível carregar os dados. Recarregue a página em alguns instantes.';
}
