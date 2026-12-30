/* Abre o site: carrega os dados e liga cada parte. */
import { dataLonga, atraso } from './util.js';
import { $, el } from './graficos.js';
import { buscaGlobal, buscaEmEspera, cabecalho, acompanharSecao, voltarAoTopo, ajustarRolagem, manterLugar } from './navegacao.js';
import { buscar, por, botoesCSV, botoesImagem, rolaveis, conferencia, camposDeValor } from './pagina.js';
import { impostos } from './impostos.js';
import { calculadora, contaPerfil } from './simuladores.js';
import { arrecadacao, peso, governos, estados, gastos, encargos, poderes, contas, cortes } from './orcamento.js';
import { transparencia, procurarEmendas } from './transparencia.js';

// O cabeçalho aparece antes dos dados, então tem de funcionar antes deles, e mesmo se eles falharem
cabecalho();
const espera = buscaEmEspera();

try {
  const [d, m, c, e] = await Promise.all(['contas', 'mudancas', 'contexto', 'estados'].map((n) => buscar(`dados/${n}.json`).catch((erro) => { if (n === 'contas' || n === 'mudancas') throw erro; console.error(erro); return {}; })));
  $('#lede').textContent = m.abertura;
  $('#datas-capa').replaceChildren(el('span', { text: `Gastos até ${dataLonga(d.atualizado)}. Arrecadação até ${dataLonga(d.ultima_receita)}.` }), el('a', { href: '#situacao', text: 'Situação dos dados' }));
  por('d-orcamento', dataLonga(d.atualizado)); por('d-receita', dataLonga(d.ultima_receita)); por('d-cartao', dataLonga(d.mes_cartao));
  por('mes-bcb', dataLonga(d.contas_publicas.mes)); por('mes-ipca', dataLonga(d.mes_ipca)); por('ano-atual', d.anos.at(-1));
  $('#m-parcial').hidden = !d.parcial;
  const parado = atraso(d.atualizado);
  $('#m-atraso').hidden = !parado;
  $('#m-atraso').textContent = parado ? `Os gastos estão parados há ${parado} dias. A fonte ou a atualização semanal pode ter falhado.` : '';
  // Se uma parte falhar, as outras continuam de pé
  const partes = { impostos: () => impostos(m), salario: calculadora, conta: () => contaPerfil(m, e), arrecadacao: () => { arrecadacao(d); peso(c); }, governos: () => governos(d), estados: () => estados(d, e), gastos: () => { gastos(d); encargos(d, m); }, poderes: () => poderes(d), divida: () => contas(d), cortes: () => cortes(d, m), transparencia: () => { transparencia(d); procurarEmendas(e); } };
  for (const [id, fn] of Object.entries(partes)) {
    try { fn(); } catch (erro) { console.error(id, erro); $(`#${id} .sub`).textContent = 'Esta parte não carregou. Recarregue a página em alguns instantes.'; }
  }
  try { buscaGlobal(d, m, e); espera.pronta(); } catch (erro) { console.error('busca', erro); espera.falhou(); }
  acompanharSecao();
  voltarAoTopo();
  manterLugar();
  const conferido = buscar('dados/conferencia.json').then(conferencia).catch((erro) => { console.error(erro); $('#m-conferencia').hidden = true; });
  botoesCSV();
  botoesImagem();
  rolaveis();
  camposDeValor();
  // Por último: botões, avisos e a tabela de conferência, que chega depois, mudam a altura da página.
  // Acerta de novo a cada mudança, até a pessoa mexer
  const irAoHash = ajustarRolagem();
  let mexeu = false;
  for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(ev, () => { mexeu = true; }, { once: true, passive: true });
  const acertar = () => { if (!mexeu) irAoHash(); };
  acertar();
  requestAnimationFrame(() => requestAnimationFrame(acertar));
  conferido.then(() => requestAnimationFrame(acertar));
} catch (e) {
  console.error(e);
  espera.falhou();
  $('#falha-dados').textContent = 'Os gráficos e os simuladores não carregaram. Recarregue a página em alguns instantes.';
  $('#falha-dados').hidden = false;
  document.querySelectorAll('.grafico').forEach((n) => n.replaceChildren(el('p', { class: 'erro', text: 'O gráfico não carregou.' })));
  document.querySelectorAll('.secao .sub').forEach((n) => { n.textContent = 'Esta parte não carregou. Recarregue a página em alguns instantes.'; });
}
