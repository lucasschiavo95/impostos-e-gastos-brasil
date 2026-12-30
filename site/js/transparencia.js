/* Emendas, cartão corporativo e busca por cidade ou autor. */
import { reais, curto, mil, pct, dataLonga, diaMes, soma, lerConsulta, gravarConsulta } from './util.js';
import { escrever, $, el, barras, colunas, tabela } from './graficos.js';
import { trazer } from './navegacao.js';
import { real, ehParcial, seloDoAno, bi } from './pagina.js';

// ---------- transparência ----------
const nomeUF = (s) => ({ 'MÚLTIPLO': 'Vários estados', 'SEM INFORMAÇÃO': 'Sem informação' })[s] ?? s.toLowerCase().replace(/(^|\s)(?!d[eo]s?\s)\S/g, (c) => c.toUpperCase());
const TIPOS = [['Individuais', 1], ['Pix (transferências especiais)', 2], ['De bancada', 3], ['De comissão', 4], ['De relator', 5]].map(([nome, i]) => ({ nome, cor: `var(--serie-${i})` }));
const NOME_AREA = { 'Encargos especiais': 'Dinheiro direto para prefeituras e estados' };
export function transparencia(d) {
  const pts = Object.entries(d.emendas).map(([ano, t]) => ({ ano, parcial: ehParcial(d, ano), partes: Object.fromEntries(Object.entries(t).map(([k, v]) => [k, real(d, ano, v[0])])) }));
  const tot = (p) => soma(Object.values(p.partes));
  const maior = pts.reduce((a, p) => (tot(p) > tot(a) ? p : a));
  seloDoAno($('#t-emendas'), pts.at(-1).parcial ? `${pts.at(-1).ano} parcial, até ${diaMes(d.atualizado)}` : '');
  colunas($('#t-emendas'), pts, TIPOS, { formato: (v) => bi(v).replace(' bi', '').replace(',0', ''), rotulo: 'Emendas parlamentares empenhadas por ano e tipo, em bilhões de reais',
    rotulos: (p, i) => i === 0 || p === maior || i === pts.length - 1,
    dica: (p) => [{ texto: `Total: ${reais(tot(p))}` }, ...TIPOS.filter((t) => p.partes[t.nome]).map((t) => ({ cor: t.cor, texto: `${t.nome}: ${curto(p.partes[t.nome])}` }))] });
  $('#t-legenda').replaceChildren(...TIPOS.map((t) => el('li', {}, el('i', { style: `background:${t.cor}` }), t.nome)));
  const ult = pts.at(-1), pix = 'Pix (transferências especiais)';
  escrever('#t-emendas-leitura', `Em ${ult.ano}${ult.parcial ? ', até agora,' : ''} foram ${reais(tot(ult))}, dos quais ${reais(ult.partes[pix] ?? 0)} em "emendas Pix", que caem direto na conta da prefeitura ou do estado. As emendas de relator, que não mostravam o parlamentar por trás de cada verba, foram derrubadas pelo STF em 2022.`);
  tabela($('#t-tabela'), ['Ano', ...TIPOS.map((t) => t.nome.replace(/ \(.*/, '')), 'Total'], pts.map((p) => [p.ano, ...TIPOS.map((t) => (p.partes[t.nome] ? curto(p.partes[t.nome]).slice(3) : '–')), curto(tot(p)).slice(3)]), 'Emendas por ano e tipo, em reais');

  const naUF = d.emendas_uf, semEstado = ['MÚLTIPLO', 'SEM INFORMAÇÃO'], somaUF = soma(Object.values(naUF).map((v) => v[0]));
  const vago = soma(semEstado.map((k) => naUF[k]?.[0] ?? 0));
  $('#e-ano').textContent = ult.ano;
  $('#e-leitura').textContent = `Em ${pct(vago / somaUF * 100, 0)} do valor de ${ult.ano}, a base não aponta um estado só: a verba aparece como "múltiplo" ou "sem informação".`;
  const area = Object.entries(d.emendas_area), totArea = soma(area.map(([, v]) => v[0]));
  barras($('#e-areas'), area.slice(0, 8).map(([nome, v]) => ({ nome: NOME_AREA[nome] ?? nome, valor: `${curto(v[0])} · ${pct(v[0] / totArea * 100, 0)}`, cheia: v[1], oca: v[0], dica: `Pago: ${reais(v[1])}` })));
  tabela($('#e-tabela'), ['Estado', 'Reservado', 'Pago'], Object.entries(naUF).map(([k, v]) => [nomeUF(k), curto(v[0]), curto(v[1])]), `Emendas por estado em ${ult.ano}`);

  const car = Object.entries(d.cartao).map(([ano, [total, sig, meses]]) => ({ ano, total, sig, meses, parcial: meses < 12, partes: { s: sig / total * 100 } }));
  colunas($('#t-cartao'), car, [{ nome: 's', cor: 'var(--escolha)' }], { maximo: 100, formato: (v) => pct(v, 0), rotulo: 'Parte sigilosa do gasto no cartão corporativo por ano', rotulos: () => true,
    dica: (p) => [{ texto: `Sigiloso: ${reais(p.sig)}` }, { texto: `Total: ${reais(p.total)}` }] });
  const u = car.at(-1);
  seloDoAno($('#t-cartao'), u.parcial ? `${u.ano} parcial, até ${diaMes(d.mes_cartao)}` : '');
  escrever('#t-cartao-leitura', `${u.meses > 1 ? 'De janeiro a' : 'Em'} ${dataLonga(d.mes_cartao)}, o cartão pagou ${reais(u.total)}, e ${reais(u.sig)} estão sob sigilo. A lei permite sigilo em casos como segurança do presidente e investigações.`);
  tabela($('#t-cartao-tabela'), ['Ano', 'Total', 'Sigiloso', 'Parte'], car.map((p) => [p.ano, curto(p.total), curto(p.sig), pct(p.partes.s)]), 'Cartão corporativo por ano');
}

// Tabela mais larga que a tela: dá para rolar também pelo teclado
// Emendas por cidade e por autor. Os arquivos só são baixados quando alguém procura
export function procurarEmendas(e) {
  // Sem o botão não havia como tentar: escolher a mesma opção outra vez não avisa a página
  const falhou = (no, campo, refazer) => (erro) => {
    console.error(erro);
    const tentar = async () => { no.replaceChildren(); await refazer(); (no.querySelector('.erro + button') ?? $(campo)).focus(); };
    no.replaceChildren(el('p', { class: 'erro', text: 'Não foi possível carregar. Confira a internet.' }), el('button', { type: 'button', text: 'Tentar de novo', onclick: tentar }));
  };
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
  const carregarCidades = async () => {
    const uf = $('#q-uf').value, s = $('#q-cidade');
    saidaC.replaceChildren(); s.disabled = true;
    if (!uf) { s.replaceChildren(vazio('Escolha o estado antes')); return; }
    s.replaceChildren(vazio('Carregando…'));
    try {
      const cidades = await trazer(`dados/cidades/${uf}.json`);
      if ($('#q-uf').value !== uf) return;
      s.replaceChildren(vazio('Escolha a cidade'), ...Object.keys(cidades).map((n) => new Option(n, n)));
      s.disabled = false;
    } catch (erro) { s.replaceChildren(vazio('Não carregou')); falhou(saidaC, '#q-cidade', carregarCidades)(erro); }
  };
  const escolherCidade = () => {
    const uf = $('#q-uf').value, nome = $('#q-cidade').value;
    gravarConsulta({ cidade: nome ? `${uf}:${nome}` : null });
    return nome ? mostrarCidade(uf, nome).catch(falhou(saidaC, '#q-cidade', escolherCidade)) : saidaC.replaceChildren();
  };
  $('#q-uf').addEventListener('change', () => { gravarConsulta({ cidade: null }); carregarCidades(); });
  $('#q-cidade').addEventListener('change', escolherCidade);
  // A cidade fica no endereço: recarregar ou mandar o link abre a mesma
  const [, ufUrl, cidadeUrl] = (lerConsulta('cidade') ?? '').match(/^([A-Z]{2}):(.+)$/) ?? [];
  if (e.ufs?.[ufUrl]) {
    $('#q-uf').value = ufUrl;
    carregarCidades().then(() => { if ($('#q-uf').value === ufUrl) { $('#q-cidade').value = cidadeUrl; if ($('#q-cidade').value) escolherCidade(); else $('#q-cidade').value = ''; } });
  }

  // A lista de autores é grande: chega quando o quadro se aproxima da tela
  const autor = $('#q-autor'), GRUPO = { parlamentar: 'Deputados e senadores', bancada: 'Bancadas dos estados', comissao: 'Comissões' };
  autor.replaceChildren(vazio('Carregando…'));
  const encher = async () => {
    const em = await trazer('dados/emendas.json');
    autor.replaceChildren(vazio('Escolha um nome'), ...Object.entries(GRUPO).map(([k, t]) => el('optgroup', { label: t }, ...Object.entries(em.autores).filter(([, x]) => x.tipo === k).map(([n]) => new Option(n, n)))));
  };
  const pedirAutores = () => encher().catch((erro) => { autor.replaceChildren(vazio('Não carregou')); falhou(saidaA, '#q-autor', pedirAutores)(erro); });
  const chegou = () => { olho.disconnect(); autor.removeEventListener('focus', chegou); pedirAutores(); };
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
