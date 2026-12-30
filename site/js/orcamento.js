/* Arrecadação, gastos, estados, poderes, dívida, cortes e comparação entre governos. */
import { reais, curto, dinheiro, pct, comSinal, variacao, dataLonga, diaMes, soma, frase, nomeOrgao, lerConsulta, gravarConsulta } from './util.js';
import { $, el, barras, linha, linhas, colunas, tabela, baixarCSV } from './graficos.js';
import { GOVERNOS, mediaGoverno } from './conta.js';
import { por, opcoes, botoes, real, ehParcial, receitaParcial, seloDoAno, bi, abrirLista } from './pagina.js';

// ---------- arrecadação ----------
const FIM = { Cofins: 'acaba em março de 2027', 'PIS/Pasep': 'acaba em março de 2027', IPI: 'zera para quase tudo em março de 2027' };
export function arrecadacao(d) {
  const anos = Object.keys(d.receitas);
  let escolhido = 'Cofins';
  const evolucao = () => {
    const pts = anos.map((a) => ({ ano: a, nominal: d.receitas[a][escolhido] ?? 0, v: real(d, a, d.receitas[a][escolhido] ?? 0), parcial: receitaParcial(d, a) }));
    $('#r-titulo').textContent = escolhido;
    $('#r-sub').textContent = `Arrecadação por ano, em reais de ${dataLonga(d.mes_ipca)}. Tracejado: ano ainda em curso.`;
    seloDoAno($('#r-grafico'), receitaParcial(d, anos.at(-1)) ? `${anos.at(-1)} parcial, até ${diaMes(d.ultima_receita)}` : '');
    linha($('#r-grafico'), pts, { formato: bi, rotulo: `Arrecadação de ${escolhido} por ano`, dica: (p) => [{ texto: `${reais(p.v)}, já com a inflação` }, { texto: `${reais(p.nominal)} na época` }] });
    tabela($('#r-tabela'), ['Ano', 'Na época', 'Com inflação'], pts.map((p) => [p.ano, curto(p.nominal), curto(p.v)]), `Arrecadação de ${escolhido}`);
  };
  const pintar = () => {
    const ano = $('#r-ano').value, r = d.receitas[ano], total = soma(Object.values(r));
    const l = Object.entries(r).filter(([, v]) => v > 50).sort((a, b) => (a[0].startsWith('Outros') - b[0].startsWith('Outros')) || b[1] - a[1]);
    const consumo = (r.Cofins ?? 0) + (r['PIS/Pasep'] ?? 0);
    $('#r-leitura').textContent = `O governo federal arrecadou ${reais(total)} em tributos ${receitaParcial(d, ano) ? `de janeiro a ${dataLonga(d.ultima_receita)}` : `em ${ano}`}. PIS e Cofins, que a CBS substitui em 2027, foram ${pct(consumo / total * 100, 0)} disso.`;
    barras($('#r-barras'), l.map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / total * 100)}`, cheia: v, etiqueta: FIM[nome] })), { detalhe: '#r-titulo', ativo: escolhido, aoEscolher: (n) => { escolhido = n; pintar(); evolucao(); } });
  };
  opcoes($('#r-ano'), anos.toReversed().map((a) => [a, receitaParcial(d, a) ? `${a} (até agora)` : a]), anos.at(-1));
  $('#r-ano').addEventListener('change', pintar);
  pintar(); evolucao();
}

// ---------- carga tributária e renúncias ----------
export function peso(c) {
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
export function contas(d) {
  const { mes, anos } = d.contas_publicas, chaves = Object.keys(anos), ult = anos[chaves.at(-1)];
  const parcial = (a) => a === mes.slice(0, 4) && !mes.endsWith('-12');
  const p1 = (v) => pct(v), p0 = (v) => pct(v, 0);
  const emCurso = parcial(chaves.at(-1)), ate = diaMes(mes);
  seloDoAno($('#v-divida'), emCurso ? `${chaves.at(-1)} parcial, até ${ate}` : '');
  seloDoAno($('#v-deficit'), emCurso ? `${chaves.at(-1)}: 12 meses até ${ate}` : '');
  linha($('#v-divida'), chaves.map((a) => ({ ano: a, v: anos[a][0], parcial: parcial(a) })), { formato: p0, fim: true, rotulo: 'Dívida bruta do governo em porcentagem do PIB, no fim de cada ano', dica: (p) => [{ texto: `${p1(p.v)} do PIB` }] });
  $('#v-divida-leitura').textContent = `Em ${dataLonga(mes)} a dívida era de ${p1(ult[0])} do PIB. No fim de ${chaves.at(-2)} era ${p1(anos[chaves.at(-2)][0])}, e no de ${chaves[0]}, ${p1(anos[chaves[0]][0])}.`;
  const pts = chaves.map((a) => ({ ano: a, v: anos[a], parcial: parcial(a), partes: { t: anos[a][3] } }));
  const primario = (v) => (v > 0 ? `Faltaram ${p1(v)} antes dos juros` : `Sobraram ${p1(-v)} antes dos juros`);
  const maior = pts.reduce((a, p) => (p.v[3] > a.v[3] ? p : a));
  colunas($('#v-deficit'), pts, [{ nome: 't', cor: 'var(--escolha)' }], { formato: p0, rotulo: 'Déficit do setor público, com juros, em porcentagem do PIB por ano', rotulos: (p, i) => i === 0 || p === maior || i === pts.length - 1,
    dica: (p) => [{ texto: `Faltaram ${p1(p.v[3])} do PIB` }, { texto: primario(p.v[1]) }, { texto: `Juros: ${p1(p.v[2])}` }] });
  $('#v-deficit-leitura').textContent = `Nos 12 meses até ${dataLonga(mes)}, governos e estatais gastaram ${p1(ult[3])} do PIB a mais do que receberam. Os juros foram ${p1(ult[2])}. ${ult[1] > 0 ? `Antes deles, já faltavam ${p1(ult[1])}` : `Antes deles, sobravam ${p1(-ult[1])}`}.`;
  tabela($('#v-tabela'), ['Ano', 'Dívida', 'Antes dos juros', 'Juros', 'Resultado'], chaves.map((a) => { const [dv, pr, j, f] = anos[a]; return [parcial(a) ? `${a} (até ${dataLonga(mes).split(' ')[0]})` : a, p1(dv), saldo(pr), p1(j), saldo(f)]; }), 'Dívida e resultado das contas públicas, em % do PIB');
}
const saldo = (deficit) => (Math.abs(deficit) < 0.05 ? '0,0%' : `${deficit > 0 ? '−' : '+'}${pct(Math.abs(deficit))}`);

// ---------- gastos ----------
const DIVIDA = 'Amortização da dívida';
export function gastos(d) {
  let escolhida = 'Juros da dívida', todas = false;
  const evolucao = () => {
    const pts = d.anos.map(String).map((a) => { const v = d.areas[a][escolhida]?.[3] ?? 0; return { ano: a, nominal: v, v: real(d, a, v), parcial: ehParcial(d, a) }; });
    $('#g-titulo').textContent = escolhida;
    $('#g-sub').textContent = `Valor pago por ano, em reais de ${dataLonga(d.mes_ipca)}. Tracejado: ano ainda em curso.`;
    seloDoAno($('#g-grafico'), ehParcial(d, d.anos.at(-1)) ? `${d.anos.at(-1)} parcial, até ${diaMes(d.atualizado)}` : '');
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
    barras($('#g-barras'), vis.map(([nome, v]) => ({ nome, valor: `${curto(v[3])} · ${pct(v[3] / total * 100)}`, cheia: v[3], oca: v[1], dica: `Autorizado: ${reais(v[1])}` })), { detalhe: '#g-titulo', ativo: escolhida, aoEscolher: (n) => { escolhida = n; pintar(); evolucao(); } });
    $('#g-mais').textContent = todas ? 'Mostrar só as maiores' : 'Mostrar todas as áreas';
  };
  opcoes($('#g-ano'), d.anos.toReversed().map((a) => [String(a), ehParcial(d, a) ? `${a} (até agora)` : String(a)]), String(d.anos.at(-1)));
  $('#g-ano').addEventListener('change', pintar);
  $('#g-divida').addEventListener('change', pintar);
  abrirLista($('#g-mais'), () => { todas = !todas; pintar(); return todas; });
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
export function encargos(d, m) {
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
export function estados(d, e) {
  const geral = (u, i) => u.icms[i] + (u.fundo ?? 0);
  const l = Object.entries(e.ufs).map(([sigla, u]) => { const [icms, ipva, , pop] = d.estados.uf[sigla]; return { ...u, sigla, icmsMi: icms, ipvaMi: ipva, hab: (icms + ipva) / pop * 1e6 }; }).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  por('mes-uf', dataLonga(d.estados.mes));
  $('#u-conferido').textContent = dataLonga(e.conferido_em);
  por('d-estados', dataLonga(e.conferido_em));
  const semLer = l.filter((u) => u.trecho);
  $('#m-trecho').textContent = `Em ${semLer.length} estados (${semLer.map((u) => u.nome).join(', ')}), a página do ICMS ou do IPVA não abriu para nós, e usamos o trecho mostrado pelo buscador. O site avisa quando você escolhe um deles.`;
  const troca = (u) => (geral(u, 0) === geral(u, 1) ? aliquota(geral(u, 1)) : `${aliquota(geral(u, 0))} → ${aliquota(geral(u, 1))}`);
  const porPessoa = (v) => dinheiro(v).replace(/,\d+$/, '');
  const ufUrl = lerConsulta('estado');
  opcoes($('#u-uf'), l.map((u) => [u.sigla, u.nome]), e.ufs[ufUrl] ? ufUrl : 'SP');
  const mostrar = () => {
    const u = l.find((x) => x.sigla === $('#u-uf').value), cartao = (t, n, x) => el('div', { class: 'cartao' }, el('h3', { text: t }), el('p', { class: 'n', text: n }), el('p', { text: x }));
    $('#u-cartoes').replaceChildren(
      cartao('ICMS geral', troca(u), `${u.fundo ? `Já com ${aliquota(u.fundo)} do fundo de combate à pobreza. ` : ''}${u.icms[0] === u.icms[1] ? 'Não achamos mudança para 2027.' : 'Sobe em 2027.'}`),
      cartao('IPVA de carro comum', aliquota(u.ipva_menor) === u.ipva ? u.ipva : `a partir de ${aliquota(u.ipva_menor)}`, `${aliquota(u.ipva_menor) === u.ipva ? `Num carro de R$ 50 mil, são ${porPessoa(500 * u.ipva_menor)} por ano.` : `${u.ipva}. Num carro de R$ 50 mil, a partir de ${porPessoa(500 * u.ipva_menor)} por ano.`}${u.ipva_ano < 2027 ? ' A página da alíquota não diz se esse valor vale para 2027.' : ''}`),
      cartao('ICMS e IPVA por habitante', porPessoa(u.hab), `Em 12 meses, o estado arrecadou ${reais(u.icmsMi)} de ICMS e ${reais(u.ipvaMi)} de IPVA.`));
    $('#u-nota').textContent = u.nota ?? '';
    $('#u-nota').hidden = !u.nota;
    $('#u-fonte').replaceChildren('Fontes: ICMS, ', el('a', { href: u.icms_fonte[1], text: u.icms_fonte[0] }), '; IPVA, ', el('a', { href: u.ipva_fonte[1], text: u.ipva_fonte[0] }), '.',
      u.trecho ? ` A página do ${u.trecho.join(' e a do ')} não abriu para nós; usamos o trecho mostrado pelo buscador. Vale conferir no link.` : '');
  };
  const destacarEstado = () => {
    const nome = l.find((x) => x.sigla === $('#u-uf').value)?.nome;
    $('#u-tabela').querySelectorAll('tr.destaque').forEach((tr) => tr.classList.remove('destaque'));
    const linha = [...$('#u-tabela').querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === nome);
    linha?.classList.add('destaque');
  };
  $('#u-uf').addEventListener('change', () => { mostrar(); destacarEstado(); gravarConsulta({ estado: $('#u-uf').value === 'SP' ? null : $('#u-uf').value }); });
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
  $('#u-ordem').addEventListener('change', () => { pintar(); destacarEstado(); });
  $('#u-csv').addEventListener('click', () => baixarCSV('icms-e-ipva-por-estado.csv', [['Estado', 'ICMS geral 2026 (%)', 'ICMS geral 2027 (%)', 'Fundo de pobreza incluído (%)', 'IPVA de carro comum', 'Ano da fonte do IPVA', 'Observação', 'ICMS em 12 meses (R$ mi)', 'IPVA em 12 meses (R$ mi)', 'Por habitante (R$)', 'Fonte do ICMS', 'Fonte do IPVA', 'Página que não conseguimos abrir'],
    ...l.map((u) => [u.nome, ...[geral(u, 0), geral(u, 1), u.fundo ?? 0].map((v) => String(v).replace('.', ',')), u.ipva, u.ipva_ano, u.nota ?? '', ...[u.icmsMi, u.ipvaMi, u.hab].map((v) => v.toFixed(1).replace('.', ',')), u.icms_fonte[1], u.ipva_fonte[1], (u.trecho ?? []).join(' e ')])]));
  pintar();
  destacarEstado();
}

// ---------- Justiça, Congresso e Ministério Público ----------
export function poderes(d) {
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
    seloDoAno($('#o-grafico'), parcial(anos.at(-1)) ? `${anos.at(-1)} parcial, até ${diaMes(P.mes)}` : '');
    $('#o-tipos-titulo').textContent = `Em que foi gasto, em ${ano}${parcial(ano) ? ', até agora' : ''}`;
    barras($('#o-tipos'), Object.entries(t).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / tot * 100, 0)}`, cheia: v })));
    tabela($('#o-tabela'), ['Ano', 'Na época', 'Com inflação'], pts.map((p) => [p.ano, curto(p.nominal), curto(p.v)]), `Gasto por ano: ${escolhido}`);
  };
  const pintar = () => {
    const ano = $('#o-ano').value, tot = de(ano, TODOS), t = tipos(ano, TODOS);
    $('#o-leitura').textContent = `${parcial(ano) ? `De janeiro a ${dataLonga(P.mes)}` : `Em ${ano}`}, custaram ${reais(tot)}, ou ${dinheiro(tot * 1e6 / habitantes).replace(/,\d+$/, '')} por habitante. De cada R$ 100, R$ ${Math.round(t['Salários'] / tot * 100)} foram para salários e R$ ${Math.round(t['Aposentadorias e pensões'] / tot * 100)} para aposentadorias e pensões.`;
    barras($('#o-barras'), Object.keys(P.anos[ano]).map((o) => [o, de(ano, o)]).sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, valor: `${curto(v)} · ${pct(v / tot * 100)}`, cheia: v })), { detalhe: '#o-titulo', ativo: escolhido, aoEscolher: escolher });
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
export function cortes(d, m) {
  const ano = d.anos.at(-1), ant = ano - 1;
  const c = m.contencao;
  $('#c-intro').textContent = c.texto;
  $('#c-cartoes').replaceChildren(...c.cartoes.map((x) => el('div', { class: 'cartao' }, el('h3', { text: x.titulo }), ...(x.estimado ? [el('p', { class: 'selos' }, el('b', { class: 'selo estimado', text: '≈ Estimativa' }))] : []), el('p', { class: 'n', text: x.numero }), el('p', {}, `${x.texto} `, el('a', { href: x.url, text: x.fonte })))));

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
  abrirLista($('#c-mais'), () => { todos = !todos; pintar(); return todos; });
  $('#c-csv').addEventListener('click', () => baixarCSV(`orcamento-ministerios-${ano}.csv`, [['Ministério', 'Aprovado (R$ mi)', 'Atual (R$ mi)', 'Pago (R$ mi)', 'Variação no ano (%)', `Aprovado contra ${ant}, real (%)`],
    ...l.map((o) => [o.nome, ...[o.ini, o.atual, o.pago, o.var, o.real].map((v) => (v == null ? '' : v.toFixed(1).replace('.', ',')))])]));
  document.addEventListener('mostrar-ministerio', (ev) => {
    todos = true; pintar();
    const linha = [...$('#c-orgaos').querySelectorAll('tbody tr')].find((tr) => tr.cells[0].textContent === ev.detail);
    $('#c-orgaos').querySelectorAll('tr.destaque').forEach((tr) => tr.classList.remove('destaque'));
    if (!linha) return;
    linha.classList.add('destaque');
    const cab = $('#c-orgaos thead'), topo = document.querySelector('.topo').offsetHeight + 8;
    linha.scrollIntoView({ block: 'nearest' });
    const subir = topo - cab.getBoundingClientRect().top;
    if (subir > 0 && linha.getBoundingClientRect().bottom + subir <= innerHeight - 8) scrollBy(0, -subir);
    else if (linha.getBoundingClientRect().top < topo || linha.getBoundingClientRect().bottom > innerHeight) linha.scrollIntoView({ block: 'center' });
  });
  pintar();

  // No começo do ano quase nada mudou: só entra diferença de pelo menos R$ 1 milhão
  const mudou = (quais) => d[quais].filter((a) => (quais === 'quedas' ? a.inicial - a.atual : a.atual - a.inicial) >= 1).slice(0, 12);
  const acoes = (quais) => { $('#c-acoes-vazio').textContent = mudou(quais).length ? '' : 'Nenhum programa mudou de verba neste ano até agora.'; $('#c-acoes-vazio').hidden = mudou(quais).length > 0; $('#c-acoes').hidden = !mudou(quais).length; tabela($('#c-acoes'), ['Programa', 'Aprovado', 'Agora', 'Diferença'], mudou(quais).map((a) => {
    const n = m.nomes_acoes[a.cod];
    const nome = el('span', { title: frase(a.nome) }, n?.nome ?? frase(a.nome), n?.obrigatoria ? el('span', { class: 'etiqueta', text: 'obrigatória' }) : null, el('br'), el('span', { class: 'nota', text: nomeOrgao(a.orgao) }));
    return [nome, a.inicial ? curto(a.inicial) : 'não existia', curto(a.atual), seta(a.atual - a.inicial, curto(Math.abs(a.atual - a.inicial)))];
  }), 'Programas com maior mudança de verba'); };
  botoes($('#c-acoes-f'), [['quedas', '▼ Perderam'], ['altas', '▲ Ganharam']], 'quedas', acoes);
  acoes('quedas');

  const o = m.orcamento2027;
  if (o) $('#orcamento-2027').replaceChildren(el('div', { class: 'painel' }, el('h3', { text: o.titulo }), el('p', { text: o.texto }),
    el('div', { class: 'cartoes' }, ...o.numeros.map((x) => el('div', { class: 'cartao' }, el('h3', { text: x.titulo }), ...(x.estimado ? [el('p', { class: 'selos' }, el('b', { class: 'selo estimado', text: '≈ Estimativa' }))] : []), el('p', { class: 'n', text: x.numero }), el('p', {}, x.texto, ...(x.url ? [' ', el('a', { href: x.url, text: x.fonte })] : []))))),
    el('p', { class: 'fonte' }, 'Fonte: ', el('a', { href: o.url, text: o.fonte }), '.')));
}

// ---------- governos ----------
export function governos(d) {
  const linhasG = GOVERNOS.map((g) => ({ ...g, ...mediaGoverno(d, g) }));
  const teto = Math.max(...linhasG.flatMap((g) => [g.gasto ?? 0, g.receita ?? 0]));
  barras($('#v-governos-gasto'), linhasG.filter((g) => g.gasto != null).map((g) => ({ nome: g.nome, valor: reais(g.gasto), cheia: g.gasto })), { maximo: teto });
  barras($('#v-governos-receita'), linhasG.filter((g) => g.receita != null).map((g) => ({ nome: g.nome, valor: reais(g.receita), cheia: g.receita })), { maximo: teto });
  const comReceita = linhasG.filter((g) => g.receita != null);
  const variacao = (g) => `de ${reais(g.menor.v)}, em ${g.menor.ano}, a ${reais(g.maior.v)}, em ${g.maior.ano}`;
  const [jair, lula] = ['Jair', 'Luiz'].map((n) => linhasG.find((g) => g.nome.startsWith(n)));
  $('#v-governos-leitura').textContent = comReceita.length
    ? `Com a inflação descontada, a média anual de gasto foi de ${reais(jair.gasto)} no governo Bolsonaro e de ${reais(lula.gasto)} nos anos inteiros do governo Lula. A média esconde a diferença entre os anos: no primeiro, o gasto foi ${variacao(jair)}; no segundo, ${variacao(lula)}.`
    : 'Ainda não há anos suficientes para comparar.';
  tabela($('#v-governos-tabela'), ['Governo', 'Anos inteiros', 'Gasto médio por ano', 'Ano de menor gasto', 'Ano de maior gasto', 'Arrecadação média por ano'],
    linhasG.map((g) => [g.nome, g.anos.join(', '), g.gasto != null ? reais(g.gasto) : '–', ...[g.menor, g.maior].map((x) => (x ? `${reais(x.v)} (${x.ano})` : '–')), g.receita != null ? reais(g.receita) : 'sem dados nesta base']),
    'Média anual de gasto e arrecadação em cada governo, com inflação');
}
