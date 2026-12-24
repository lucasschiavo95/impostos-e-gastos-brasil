import { reais, curto, pct, comSinal, variacao, dataLonga, soma, frase, filtrar } from './util.js';
import { $, el, barras, linha, colunas, tabela, baixarCSV } from './graficos.js';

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
const QUEM = { pessoas: 'Pessoas', consumo: 'Quem compra', empresas: 'Empresas' };

// ---------- impostos ----------
function impostos(m) {
  const filtro = { ano: 2027, sentido: 'tudo', quem: 'todos' };
  const cartao = (x) => {
    const [nome, classe] = SENTIDO[x.sentido];
    return el('li', { class: 'mudanca' },
      el('p', { class: `sentido ${classe}`, text: nome }), el('h3', { text: x.titulo }),
      el('p', { class: 'troca' }, x.antes ? el('span', { class: 'de', text: `${x.antes} →` }) : null, el('span', { class: 'para', text: x.depois })),
      el('p', { class: 'texto', text: x.texto }),
      el('dl', {},
        el('dt', { text: 'Quando' }), el('dd', { text: x.quando }),
        el('dt', { text: 'Situação' }), el('dd', { text: x.situacao }),
        el('dt', { text: 'Fonte' }), el('dd', {}, el('a', { href: x.url, text: x.norma }))));
  };
  const grupo = { sobe: ['sobe', 'novo'], desce: ['desce', 'acaba'], aberto: ['aberto'] };
  const pintar = () => {
    const base = filtrar(m.mudancas, { ...filtro, sentido: 'tudo' });
    const l = filtro.sentido === 'tudo' ? base : base.filter((x) => grupo[filtro.sentido].includes(x.sentido));
    $('#lista').replaceChildren(...l.map(cartao));
    $('#contagem').textContent = l.length ? `${l.length} ${l.length === 1 ? 'mudança' : 'mudanças'}` : 'Nenhuma mudança com esses filtros.';
  };
  const mudar = (k) => (v) => { filtro[k] = v; pintar(); };
  botoes($('#f-ano'), [[2027, 'Em 2027'], [2026, 'Já mudou em 2026']], 2027, mudar('ano'));
  botoes($('#f-sentido'), [['tudo', 'Tudo'], ['sobe', '▲ Sobe'], ['desce', '▼ Desce'], ['aberto', '◆ Em aberto']], 'tudo', mudar('sentido'));
  opcoes($('#f-quem'), [['todos', 'Todos'], ...Object.entries(QUEM)], 'todos');
  $('#f-quem').addEventListener('change', (ev) => mudar('quem')(ev.target.value));
  pintar();

  const placar = (id, sentidos) => $(id).replaceChildren(...m.mudancas
    .filter((x) => x.ano === 2027 && x.placar && sentidos.includes(x.sentido))
    .map((x) => el('li', {}, el('span', { text: x.placar[0] }), el('b', { text: x.placar[1] }))));
  placar('#placar-sobe', grupo.sobe);
  placar('#placar-desce', grupo.desce);
  $('#conferido').textContent = `Normas conferidas em ${dataLonga(m.conferido_em)}.`;
}

// Valor em reais do último mês do IPCA
const real = (d, ano, v) => v * d.fator[ano];
const ehParcial = (d, ano) => +ano === d.anos.at(-1);
const bi = (v) => curto(v).replace('R$ ', '');

// ---------- arrecadação ----------
const FIM = { Cofins: 'acaba em 2027', 'PIS/Pasep': 'acaba em 2027', IPI: 'zera para quase tudo em 2027' };
function arrecadacao(d) {
  const anos = Object.keys(d.receitas);
  let escolhido = 'Cofins';
  const evolucao = () => {
    const pts = anos.map((a) => ({ ano: a, nominal: d.receitas[a][escolhido] ?? 0, v: real(d, a, d.receitas[a][escolhido] ?? 0), parcial: ehParcial(d, a) }));
    $('#r-titulo').textContent = escolhido;
    $('#r-sub').textContent = `Arrecadação por ano, em reais de ${dataLonga(d.mes_ipca)}. Tracejado: ano ainda em curso.`;
    linha($('#r-grafico'), pts, { formato: bi, rotulo: `Arrecadação de ${escolhido} por ano`, dica: (p) => [{ texto: `${reais(p.v)}, já com a inflação` }, { texto: `${reais(p.nominal)} na época` }] });
    tabela($('#r-tabela'), ['Ano', 'Na época', 'Com inflação'], pts.map((p) => [p.ano, curto(p.nominal), curto(p.v)]), `Arrecadação de ${escolhido}`);
  };
  const pintar = () => {
    const ano = $('#r-ano').value, r = d.receitas[ano], total = soma(Object.values(r));
    const l = Object.entries(r).filter(([, v]) => v > 50).sort((a, b) => (a[0].startsWith('Outros') - b[0].startsWith('Outros')) || b[1] - a[1]);
    const consumo = (r.Cofins ?? 0) + (r['PIS/Pasep'] ?? 0);
    $('#r-leitura').textContent = `O governo federal arrecadou ${reais(total)} em tributos ${ehParcial(d, ano) ? `em ${ano}, até ${dataLonga(d.ultima_receita)}` : `em ${ano}`}. PIS e Cofins, que a CBS substitui em 2027, foram ${pct(consumo / total * 100, 0)} disso.`;
    barras($('#r-barras'), l.map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / total * 100)}`, cheia: v, etiqueta: FIM[nome] })), { ativo: escolhido, aoEscolher: (n) => { escolhido = n; pintar(); evolucao(); } });
  };
  opcoes($('#r-ano'), anos.toReversed().map((a) => [a, ehParcial(d, a) ? `${a} (até agora)` : a]), anos.at(-1));
  $('#r-ano').addEventListener('change', pintar);
  pintar(); evolucao();
}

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
    $('#g-leitura').textContent = `De cada R$ 100 pagos em ${ano}${ehParcial(d, ano) ? ' até agora' : ''}, R$ ${p('Previdência social')} foram para a Previdência, R$ ${p('Juros da dívida')} para juros da dívida, R$ ${p('Saúde')} para saúde e R$ ${p('Educação')} para educação.`;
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
  pintar();

  const acoes = (quais) => tabela($('#c-acoes'), ['Programa', 'Aprovado', 'Agora', 'Diferença'], d[quais].slice(0, 12).map((a) => {
    const n = m.nomes_acoes[a.cod];
    const nome = el('span', { title: frase(a.nome) }, n?.nome ?? frase(a.nome), n?.obrigatoria ? el('span', { class: 'etiqueta', text: 'obrigatória' }) : null, el('br'), el('span', { class: 'nota', text: nomeOrgao(a.orgao) }));
    return [nome, a.inicial ? curto(a.inicial) : 'não existia', curto(a.atual), seta(a.atual - a.inicial, curto(Math.abs(a.atual - a.inicial)))];
  }), 'Programas com maior mudança de verba');
  botoes($('#c-acoes-f'), [['quedas', '▼ Perderam'], ['altas', '▲ Ganharam']], 'quedas', acoes);
  acoes('quedas');

  const o = m.orcamento2027;
  if (o) $('#orcamento-2027').replaceChildren(el('div', { class: 'painel' }, el('h3', { text: o.titulo }), el('p', { text: o.texto }),
    el('div', { class: 'cartoes' }, ...o.numeros.map((x) => el('div', { class: 'cartao' }, el('h3', { text: x.titulo }), el('p', { class: 'n', text: x.numero }), el('p', { text: x.texto })))),
    el('p', { class: 'fonte' }, 'Fonte: ', el('a', { href: o.url, text: o.fonte }), '.')));
}

// ---------- transparência ----------
const TIPOS = [['Individuais', 1], ['Pix (transferências especiais)', 2], ['De bancada', 3], ['De comissão', 4], ['De relator', 5]].map(([nome, i]) => ({ nome, cor: `var(--serie-${i})` }));
function transparencia(d) {
  const pts = Object.entries(d.emendas).map(([ano, t]) => ({ ano, parcial: ehParcial(d, ano), partes: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, real(d, ano, v[0])])) }));
  const tot = (p) => soma(Object.values(p.partes));
  const maior = pts.reduce((a, p) => (tot(p) > tot(a) ? p : a));
  colunas($('#t-emendas'), pts, TIPOS, { formato: (v) => bi(v).replace(' bi', '').replace(',0', ''), rotulo: 'Emendas parlamentares empenhadas por ano e tipo, em bilhões de reais',
    rotulos: (p, i) => i === 0 || p === maior || i === pts.length - 1,
    dica: (p) => [{ texto: `Total: ${reais(tot(p))}` }, ...TIPOS.filter((t) => p.partes[t.nome]).map((t) => ({ cor: t.cor, texto: `${t.nome}: ${curto(p.partes[t.nome])}` }))] });
  $('#t-legenda').replaceChildren(...TIPOS.map((t) => el('li', {}, el('i', { style: `background:${t.cor}` }), t.nome)));
  const ult = pts.at(-1), pix = 'Pix (transferências especiais)';
  $('#t-emendas-leitura').textContent = `Em ${ult.ano}, até agora, foram ${reais(tot(ult))}, dos quais ${reais(ult.partes[pix] ?? 0)} em "emendas Pix", que caem direto na conta da prefeitura ou do estado. As emendas de relator, que não mostravam o parlamentar por trás de cada verba, foram derrubadas pelo STF em 2022.`;
  tabela($('#t-tabela'), ['Ano', ...TIPOS.map((t) => t.nome), 'Total'], pts.map((p) => [p.ano, ...TIPOS.map((t) => (p.partes[t.nome] ? curto(p.partes[t.nome]) : '–')), curto(tot(p))]), 'Emendas por ano e tipo');

  const car = Object.entries(d.cartao).map(([ano, [total, sig, meses]]) => ({ ano, total, sig, meses, parcial: meses < 12, partes: { s: sig / total * 100 } }));
  colunas($('#t-cartao'), car, [{ nome: 's', cor: 'var(--serie-1)' }], { maximo: 100, formato: (v) => pct(v, 0), rotulo: 'Parte sigilosa do gasto no cartão corporativo por ano', rotulos: () => true,
    dica: (p) => [{ texto: `Sigiloso: ${reais(p.sig)}` }, { texto: `Total: ${reais(p.total)}` }] });
  const u = car.at(-1);
  $('#t-cartao-leitura').textContent = `De janeiro a ${dataLonga(d.mes_cartao)}, o cartão pagou ${reais(u.total)}, e ${reais(u.sig)} estão sob sigilo. A lei permite sigilo em casos como segurança do presidente e investigações.`;
  tabela($('#t-cartao-tabela'), ['Ano', 'Total', 'Sigiloso', 'Parte'], car.map((p) => [p.ano, curto(p.total), curto(p.sig), pct(p.partes.s)]), 'Cartão corporativo por ano');
}

try {
  const [d, m] = await Promise.all([buscar('dados/contas.json'), buscar('dados/mudancas.json')]);
  $('#lede').textContent = m.abertura;
  por('d-orcamento', dataLonga(d.atualizado)); por('d-receita', dataLonga(d.ultima_receita)); por('d-cartao', dataLonga(d.mes_cartao));
  por('mes-ipca', dataLonga(d.mes_ipca)); por('ano-atual', d.anos.at(-1));
  impostos(m); arrecadacao(d); gastos(d); cortes(d, m); transparencia(d);
} catch (e) {
  console.error(e);
  $('#lede').textContent = 'Não foi possível carregar os dados. Recarregue a página em alguns instantes.';
}
