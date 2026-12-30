/* Lista das mudanças de impostos, CBS, calendário e boatos. */
import { certeza, dinheiro, dataLonga, prazo, filtrar, GRUPOS, lerFiltro, escreverFiltro, gravarFiltro } from './util.js';
import { escrever, $, el, tabela, baixarCSV } from './graficos.js';
import { lerReais } from './ir.js';
import { revisada, textoDaRevisao } from './conta.js';
import { por, botoes, opcoes, rotuloFaixa, SENTIDO, tipoFonte, CERTEZA, DATA_ABERTA, PARCIAL, ESTIMADO, QUEM, abrirLista } from './pagina.js';

export function impostos(m) {
  const filtro = lerFiltro(location.search);
  const VISIVEIS = matchMedia('(max-width: 700px)').matches ? 6 : 9;
  let todas = false;
  const selo = (classe, [nome]) => el('b', { class: `selo ${classe}`, text: nome });
  // A regra e a data são certezas diferentes: a lei pode estar pronta e o começo ainda depender da Justiça
  const nivel = (x) => (x.data_aberta && certeza(x) === 'definido' ? ['✓ Regra definida'] : CERTEZA[certeza(x)]);
  const cartao = (x) => {
    const [nome, classe] = SENTIDO[x.sentido];
    return el('li', { class: `mudanca nivel-${certeza(x)}` },
      el('div', { class: 'selos' }, el('p', { class: `sentido ${classe}`, text: x.rotulo ?? nome }), selo(certeza(x), nivel(x)), x.data_aberta ? selo('data', DATA_ABERTA) : null, x.parcial ? selo('parcial', PARCIAL) : null, x.estimado ? selo('estimado', ESTIMADO) : null), el('h3', { text: x.titulo }),
      el('p', { class: 'troca' }, x.antes ? el('span', { class: 'de', text: `${x.antes} →` }) : null, el('span', { class: 'para', text: x.depois })),
      ...x.texto.split('\n').map((text) => el('p', { class: 'texto', text })),
      el('dl', {},
        el('dt', { text: 'Quando' }), el('dd', {}, x.inicio ? `${x.quando} (${prazo(x.inicio, new Date(), certeza(x) === 'definido' && !x.data_aberta)})` : x.quando, x.data_aberta ? `. ${x.data_aberta}` : ''),
        el('dt', { text: 'Situação' }), el('dd', { text: x.situacao }),
        ...(x.parcial ? [el('dt', { text: 'Conferência' }), el('dd', { text: 'A página oficial não abriu na última releitura. O número bate com outra publicação. Vale abrir a fonte.' })] : []),
        ...(x.revisto ? [el('dt', { text: 'Revisão' }), el('dd', {}, `${textoDaRevisao(x.revisto)} `, el('a', { href: x.revisto.fonte, text: 'fonte consultada' }), '; ', el('a', { href: x.revisto.registro, text: 'registro público' }))] : []),
        el('dt', { text: 'Fonte' }), el('dd', {}, el('a', { href: x.url, text: x.norma }), ` (${tipoFonte(x.url)})`, ...(x.mais ?? []).flatMap(([texto, url]) => ['; ', el('a', { href: url, text: texto })]))));
  };
  const pintar = () => {
    const l = filtrar(m.mudancas, filtro);
    $('#lista').replaceChildren(...(todas ? l : l.slice(0, VISIVEIS)).map(cartao));
    $('#contagem').textContent = l.length ? `${l.length} ${l.length === 1 ? 'mudança' : 'mudanças'}` : 'Nenhuma mudança com esses filtros. Tente outra palavra ou volte para "Tudo".';
    $('#lista-mais').hidden = l.length <= VISIVEIS;
    $('#lista-mais').textContent = todas ? 'Mostrar menos' : `Mostrar todas (${l.length})`;
    const doAno = m.mudancas.filter((x) => x.ano === filtro.ano).length;
    $('#f-limpar').hidden = l.length === doAno;
    $('#f-limpar').textContent = `Ver as ${doAno} de ${filtro.ano}`;
    gravarFiltro(filtro);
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
  // Quem chega pela busca vê um cartão só: precisa de uma saída para a lista inteira
  const limpar = () => {
    $('#f-quem').value = 'todos'; $('#f-busca').value = ''; $('#f-certo').checked = false;
    Object.assign(filtro, { quem: 'todos', busca: '', certo: false });
    $('#f-sentido button').click();
  };
  $('#f-limpar').addEventListener('click', () => {
    limpar();
    $('#contagem').tabIndex = -1; $('#contagem').focus({ preventScroll: true });
  });
  // Voltar e avançar no navegador trazem também os filtros daquele endereço
  addEventListener('popstate', () => {
    const antes = lerFiltro(location.search);
    if (escreverFiltro(antes) === escreverFiltro(filtro)) return;
    document.querySelectorAll('#f-ano button')[antes.ano === 2027 ? 0 : 1].click();
    document.querySelectorAll('#f-sentido button')[1 + Object.keys(GRUPOS).indexOf(antes.sentido)].click(); // "Tudo" é o primeiro
    $('#f-quem').value = antes.quem; $('#f-busca').value = antes.busca; $('#f-certo').checked = antes.certo;
    Object.assign(filtro, antes); todas = false; pintar();
  });
  $('#ver-todas').addEventListener('click', () => { limpar(); $('#f-ano button').click(); });
  abrirLista($('#lista-mais'), () => { todas = !todas; pintar(); return todas; });
  $('#f-csv').addEventListener('click', () => baixarCSV('mudancas-de-impostos.csv', [['Ano', 'Direção', 'Mudança', 'Antes', 'Depois', 'Explicação', 'Quando', 'Certeza', 'Conferência', 'Situação', 'Fonte', 'Tipo de fonte', 'Endereço', 'Outras fontes', 'Revisão independente'],
    ...m.mudancas.map((x) => [x.ano, (x.rotulo ?? SENTIDO[x.sentido][0]).slice(2), x.titulo, x.antes ?? '', x.depois, x.texto.replaceAll('\n', ' '), x.quando, [nivel(x)[0].slice(2), x.data_aberta ? DATA_ABERTA[0].slice(2) : ''].filter(Boolean).join('; '), [x.parcial ? PARCIAL[0].slice(2) : 'Fonte aberta', x.estimado ? ESTIMADO[0].slice(2) : ''].filter(Boolean).join('; '), x.situacao, x.norma, tipoFonte(x.url), x.url, (x.mais ?? []).map(([, u]) => u).join(' '), x.revisto ? `${textoDaRevisao(x.revisto)} ${x.revisto.registro}` : 'Não revisada'])]));
  pintar();

  // Cada linha da capa leva ao cartão, com a data e a fonte
  const enderecoDe = (x) => `${escreverFiltro({ ano: x.ano, sentido: 'tudo', quem: 'todos', busca: x.titulo, certo: false })}#lista`;
  const irCartao = (x) => (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; // nova aba: o endereço da linha já abre o cartão
    ev.preventDefault();
    location.hash = '#lista'; // antes do filtro: o botão voltar encontra a capa e a lista inteira
    limpar(); $('#f-ano button').click();
    $('#f-busca').value = x.titulo; mudar('busca')(x.titulo);
    $('#lista').scrollIntoView();
    const titulo = $('#lista h3, #lista h4');
    if (titulo) { titulo.tabIndex = -1; titulo.focus({ preventScroll: true }); } // o teclado segue do cartão
  };
  const placar = (id, sentidos) => $(id).replaceChildren(...m.mudancas
    .filter((x) => x.ano === 2027 && x.placar && sentidos.includes(x.sentido))
    .map((x) => el('li', {}, el('a', { href: enderecoDe(x), onclick: irCartao(x) }, el('span', { text: x.placar[0] }), el('b', { text: x.placar[1] })))));
  placar('#placar-sobe', GRUPOS.sobe);
  placar('#placar-desce', GRUPOS.desce);
  // A capa mostra poucas, metade de cada lado: a conta inteira ao lado evita parecer que sobem e descem na mesma medida
  const quantas = (g) => m.mudancas.filter((x) => x.ano === 2027 && GRUPOS[g].includes(x.sentido)).length;
  $('#placar-resto').textContent = `Em 2027, ${quantas('sobe')} mudanças sobem ou começam, ${quantas('desce')} descem ou acabam e ${quantas('aberto')} estão em aberto.`;
  const velha = (Date.now() - Date.parse(m.conferido_em)) / 864e5 > 60;
  por('d-normas', dataLonga(m.conferido_em));
  const niveis = [...Object.entries(CERTEZA).map(([k, v]) => [k, v, (x) => certeza(x) === k]), ['data', DATA_ABERTA, (x) => x.data_aberta], ['parcial', PARCIAL, (x) => x.parcial], ['estimado', ESTIMADO, (x) => x.estimado]];
  $('#legenda-certeza').replaceChildren(...niveis.map(([k, v]) => el('li', {}, selo(k, v), ` ${v[1]}`)));
  $('#m-certeza').replaceChildren(...niveis.map(([k, v, vale]) => {
    const n = m.mudancas.filter(vale).length;
    return el('li', {}, selo(k, v), ` ${n} ${n === 1 ? 'mudança' : 'mudanças'}: ${v[1]}.`);
  }));
  const revistas = m.mudancas.filter(revisada).length;
  $('#i-revisao a').textContent = revistas ? `${revistas} de ${m.mudancas.length} revisadas por alguém de fora` : 'nenhuma revisada por alguém de fora ainda';
  $('#m-revisao').textContent = `${revistas ? `${revistas} das ${m.mudancas.length} mudanças de impostos já foram conferidas` : `Nenhuma das ${m.mudancas.length} mudanças de impostos foi conferida ainda`} por alguém de fora do projeto. A leitura das normas foi do próprio projeto, com ajuda de inteligência artificial. Antes de decidir algo com base num número, abra a fonte dele.`;
  $('#conferido').textContent = `Normas conferidas em ${dataLonga(m.conferido_em)}.${velha ? ' Já faz mais de dois meses: confirme na fonte antes de usar.' : ''}`;
  $('#i-aviso').replaceChildren(el('h3', { text: m.aviso.titulo }), el('p', { text: m.aviso.texto }),
    el('p', { class: 'fonte' }, 'Fontes: ', ...m.aviso.fontes.flatMap(([t, u], i) => [i ? ' e ' : '', el('a', { href: u, text: t })]), '.'));

  const fonte = (x) => [`Fonte: `, el('a', { href: x.url, text: x.fonte }), ...(x.mais ?? []).flatMap(([t, u]) => ['; ', el('a', { href: u, text: t })]), '.'];
  tabela($('#i-cbs'), ['O que você compra', 'CBS'], m.cbs_faixas.linhas, 'CBS por tipo de compra em 2027');
  $('#i-cbs-fonte').replaceChildren(...fonte(m.cbs_faixas));
  // Conta de uma compra. O IBS de 0,1% cai na mesma proporção da CBS. Quem tem desconto na base fica fora
  const faixas = m.cbs_faixas.linhas.filter(([n]) => !n.includes('na base'));
  opcoes($('#k-tipo'), faixas.map(([n, a], i) => [String(i), rotuloFaixa(n, a)]), String(faixas.length - 1));
  const compra = () => {
    const faixa = faixas[$('#k-tipo').value];
    $('#k-tipo-nome').textContent = faixa ? `${faixa[0]} (${faixa[1]})` : '';
    const v = lerReais($('#k-valor').value), a = parseFloat(faixa[1].replace(',', '.')) || 0;
    const ok = v != null && v > 0 && v < 1e9;
    $('#k-valor').setAttribute('aria-invalid', String(!ok && !!$('#k-valor').value.trim()));
    const cbs = v * a / 100, ibs = cbs / 104;
    escrever('#k-saida', !ok ? 'Digite só o valor, como 100 ou 99,90.' : a ? `${dinheiro(cbs)} de CBS e ${dinheiro(ibs)} de IBS. Na nota: ${dinheiro(v + cbs + ibs)}.` : `Nada de CBS nem de IBS. Na nota: ${dinheiro(v)}.`);
  };
  $('#k-valor').addEventListener('input', compra);
  $('#k-tipo').addEventListener('change', compra);
  compra();
  // As três mais novas à vista; as outras, recolhidas, para não empurrar o "Achou um erro?" para longe no celular
  const correcoes = (l) => el('dl', { class: 'boatos' }, ...l.flatMap(([dia, t, x]) => [el('dt', { text: `${t} (${dia})` }), el('dd', { text: x })]));
  const outras = m.correcoes.slice(3);
  $('#m-correcoes').replaceChildren(correcoes(m.correcoes.slice(0, 3)), ...(outras.length ? [el('details', {}, el('summary', { text: `Ver as outras ${outras.length} correções` }), correcoes(outras))] : []));
  tabela($('#i-seletivo'), ['Produto', 'Imposto Seletivo'], m.seletivo.linhas, 'Imposto Seletivo por produto em 2027');
  $('#i-seletivo-fonte').replaceChildren(...fonte(m.seletivo));
  $('#i-calendario').replaceChildren(...m.calendario.map(([quando, oque]) => el('li', {}, el('b', { text: quando }), el('span', { text: oque }))));
  $('#i-boatos').replaceChildren(...m.boatos.itens.flatMap(([b, r]) => [el('dt', { text: `"${b}"` }), el('dd', { text: r })]));
  $('#i-boatos-fonte').replaceChildren(...fonte(m.boatos));
}
