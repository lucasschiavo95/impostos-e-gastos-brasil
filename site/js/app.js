/* Abre o site: carrega os dados e liga cada parte. */
import { dataLonga } from './util.js';
import { $, el } from './graficos.js';
import { buscaGlobal, menuSecoes, acompanharSecao, voltarAoTopo, ajustarRolagem } from './navegacao.js';
import { buscar, por, botoesCSV, botoesImagem, rolaveis, conferencia, camposDeValor } from './pagina.js';
import { impostos } from './impostos.js';
import { calculadora, contaPerfil } from './simuladores.js';
import { arrecadacao, peso, governos, estados, gastos, encargos, poderes, contas, cortes } from './orcamento.js';
import { transparencia, procurarEmendas } from './transparencia.js';

// Cada arquivo carrega sozinho: o que não chega vira null e derruba só as partes que dependem dele
const ler = (n) => buscar(`dados/${n}.json`).catch((erro) => { console.error(erro); return null; });
const [d, m, c, e] = await Promise.all(['contas', 'mudancas', 'contexto', 'estados'].map(ler));
const deNovo = () => el('button', { type: 'button', text: 'Tentar de novo', onclick: () => location.reload() });
// Na parte que falhou ficam só o título e o aviso
const falhou = (raiz) => {
  raiz.classList.add('falhou');
  const titulo = raiz.querySelector('h2, h3'), aviso = el('p', { class: 'erro' }, 'Esta parte não carregou. ', deNovo());
  if (titulo) titulo.after(aviso); else raiz.prepend(aviso);
};
const secao = (id) => [$(`#${id}`)], paineis = (...ids) => [...new Set(ids.map((id) => $(id).closest('.painel')))];

const datas = () => {
  $('#datas-capa').replaceChildren(el('span', { text: `Gastos até ${dataLonga(d.atualizado)}. Arrecadação até ${dataLonga(d.ultima_receita)}.` }), el('a', { href: '#metodo', text: 'Todas as datas' }));
  por('d-orcamento', dataLonga(d.atualizado)); por('d-receita', dataLonga(d.ultima_receita)); por('d-cartao', dataLonga(d.mes_cartao));
  por('mes-bcb', dataLonga(d.contas_publicas.mes)); por('mes-ipca', dataLonga(d.mes_ipca)); por('mes-uf', dataLonga(d.estados.mes)); por('ano-atual', d.anos.at(-1));
  $('#m-parcial').hidden = !d.parcial;
};
if (m) $('#lede').textContent = m.abertura;
const partes = [
  [[], datas],
  [secao('impostos'), () => impostos(m)],
  [secao('salario'), calculadora],
  [secao('conta'), () => contaPerfil(m ?? {}, e ?? {})],
  [paineis('#r-ano', '#r-grafico'), () => arrecadacao(d)],
  [paineis('#p-carga', '#n-barras'), () => peso(c)],
  [secao('governos'), () => governos(d)],
  [secao('estados'), () => estados(d, e)],
  [secao('gastos'), () => { gastos(d); encargos(d, m); }],
  [secao('poderes'), () => poderes(d)],
  [secao('divida'), () => contas(d)],
  [secao('cortes'), () => cortes(d, m)],
  [paineis('#t-emendas', '#t-cartao', '#e-areas'), () => transparencia(d)],
  [paineis('#q-uf'), () => procurarEmendas(e ?? {})],
  [[], () => buscaGlobal(d ?? {}, m ?? {}, e ?? {})],
];
for (const [raizes, fn] of partes) {
  try { fn(); } catch (erro) { console.error(erro); raizes.forEach(falhou); }
}
if (![d, m, c, e].every(Boolean)) {
  $('#falha-dados').replaceChildren([d, m, c, e].some(Boolean) ? 'Uma parte dos dados não carregou. O resto da página funciona. ' : 'Não foi possível carregar os dados. Só a calculadora do salário funciona agora. ', deNovo());
  $('#falha-dados').hidden = false;
}
if (!m) {
  $('#m-certeza').replaceChildren(el('li', { text: 'Esta lista não carregou.' }));
  $('#m-correcoes').replaceChildren(el('dd', { text: 'Esta lista não carregou.' }));
}
menuSecoes();
acompanharSecao();
voltarAoTopo();
buscar('dados/conferencia.json').then(conferencia).catch((erro) => { console.error(erro); $('#m-conferencia').hidden = true; });
botoesCSV();
botoesImagem();
rolaveis();
camposDeValor();
// Por último: botões e avisos mudam a altura da página. Dois quadros depois, acerta o que ainda mudou, se ninguém rolou
const irAoHash = ajustarRolagem();
irAoHash();
const y = scrollY;
requestAnimationFrame(() => requestAnimationFrame(() => { if (Math.abs(scrollY - y) < 2) irAoHash(); }));
