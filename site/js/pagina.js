/* Peças comuns da página: campos, botões, cópia do link e tabelas. */
import { curto, comSinal } from './util.js';
import { $, el, tabela, baixarCSV, baixarImagem } from './graficos.js';

export const buscar = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); };
export const por = (classe, t) => document.querySelectorAll(`.${classe}`).forEach((n) => { n.textContent = t; });
export const opcoes = (s, pares, v) => { s.replaceChildren(...pares.map(([k, t]) => new Option(t, k, k === v, k === v))); };
export const faixaCurta = {
  'Cesta básica: arroz, feijão, carnes, leite, pão francês, café, açúcar': 'Cesta básica',
  'Frutas, verduras e ovos da lista da lei': 'Frutas e verduras',
  'Remédios para câncer, diabetes, HIV e coração, e os do Farmácia Popular': 'Remédios graves',
  'Absorventes e coletores menstruais': 'Absorventes',
  'Consultas, exames e hospitais': 'Consultas',
  'Escola e faculdade': 'Ensino',
  'Ônibus urbano e metrô': 'Ônibus e metrô',
  'Os demais remédios': 'Outros remédios',
  'Produtos de higiene e limpeza da lista da lei': 'Higiene',
  'Teatro, show, cinema e jornalismo nacionais; jogo de clube': 'Teatro e cinema',
  'Restaurante, bar e lanchonete': 'Restaurante',
  'Hotel e parque de diversão': 'Hotel e parque',
  'Ônibus entre cidades ou estados e avião de empresa regional': 'Ônibus e avião',
  'Advogado, contador, arquiteto, engenheiro, veterinário e outros com conselho': 'Com conselho',
  'Roupa, eletrônico, internet, streaming, luz e o resto, salvo regras próprias': 'Roupa e o resto',
};
export const rotuloFaixa = (n, a) => `${faixaCurta[n] ?? n} (${a})`;
export function botoes(no, pares, ativo, aoEscolher) {
  const bs = pares.map(([k, t]) => el('button', { type: 'button', 'aria-pressed': String(k === ativo), text: t, onclick: () => {
    bs.forEach((b) => b.setAttribute('aria-pressed', String(b === bs[pares.findIndex((p) => p[0] === k)])));
    aoEscolher(k);
  } }));
  no.append(...bs);
}

// Tocar num campo de valor já preenchido seleciona tudo: o que se digita troca o número em vez de emendar nele
export function camposDeValor() {
  document.querySelectorAll('input[inputmode="decimal"]').forEach((n) => {
    let chegou = false;
    n.addEventListener('focus', () => { chegou = true; });
    n.addEventListener('click', () => { if (chegou && n.selectionStart === n.selectionEnd) n.select(); chegou = false; });
  });
}

// Abre ou fecha uma lista. Ao abrir, a página fica onde está, com os itens novos à vista; ao fechar, o botão fica no lugar
export function abrirLista(botao, mudar) {
  botao.addEventListener('click', () => {
    const y = scrollY, topo = botao.getBoundingClientRect().top;
    const cresceu = mudar();
    const firmar = () => scrollTo({ top: cresceu ? y : scrollY + botao.getBoundingClientRect().top - topo, behavior: 'instant' });
    firmar();
    requestAnimationFrame(firmar);
  });
}

export const SENTIDO = {
  sobe: ['▲ Sobe', 'sobe'], novo: ['▲ Começa a ser cobrado', 'sobe'],
  desce: ['▼ Desce', 'desce'], acaba: ['▼ Acaba', 'desce'],
  aberto: ['◆ Em aberto', 'aberto'],
};
// Que tipo de fonte é, pelo endereço
export const tipoFonte = (u) => (u.includes('agenciabrasil') ? 'notícia pública' : /planalto\.gov|camara\.leg/.test(u) ? 'texto da lei' : 'página oficial');
export const CERTEZA = {
  definido: ['✓ Definido', 'a lei ou a decisão já foi publicada; aparece como "Regra definida" quando só a data está em aberto'],
  pendente: ['… Falta confirmar', 'falta a sanção, ou só a imprensa mostrou parte da informação'],
  aberto: ['? Depende de decisão', 'ainda não há regra final'],
};
// Vale junto com os de cima: a mudança pode estar definida e a nossa leitura, incompleta
export const DATA_ABERTA = ['◷ Data pode mudar', 'a regra já existe, mas a Justiça ainda vai decidir quando ela começa'];
export const PARCIAL = ['! Conferido em parte', 'a página oficial não abriu na última releitura; o número bate com outra publicação'];
export const ESTIMADO = ['≈ Conta do site', 'nós calculamos a partir da lei ou de uma tabela; não há número oficial pronto para comparar'];
export const QUEM = { pessoas: 'Pessoas', consumo: 'Quem compra', empresas: 'Empresas' };

export async function copiarConta(aviso, hash, gravar) {
  gravar();
  const url = `${location.origin}${location.pathname}${location.search}${hash}`;
  try {
    await navigator.clipboard.writeText(url);
    aviso.textContent = 'Link copiado.';
  } catch {
    aviso.textContent = 'Não foi possível copiar. O endereço da página já guarda esta conta.';
  }
}

export const real = (d, ano, v) => v * d.fator[ano];
export const ehParcial = (d, ano) => d.parcial && +ano === d.anos.at(-1);
// A arrecadação sai um mês depois: o ano fica em curso até a Receita publicar dezembro
export const receitaParcial = (d, ano) => ano === d.ultima_receita.slice(0, 4) && !d.ultima_receita.endsWith('-12');
// Selo ao lado do título do gráfico: o último ano ainda não é final. Sem texto, o selo sai
export function seloDoAno(grafico, texto) {
  const painel = grafico.closest('.painel'), id = `selo-${grafico.id}`;
  let p = document.getElementById(id);
  if (!texto) { p?.remove(); return; }
  if (!p) {
    const titulo = [...painel.querySelectorAll('h3')].filter((h) => h.compareDocumentPosition(grafico) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1);
    p = el('p', { class: 'selos', id });
    titulo.after(p);
  }
  p.replaceChildren(el('b', { class: 'selo emcurso', text: texto }));
}
export const bi = (v) => curto(v).replace('R$ ', '');

export function botoesImagem() {
  document.querySelectorAll('.grafico').forEach((n) => {
    // A legenda fica junto do gráfico; o botão vem depois dela
    const fim = n.nextElementSibling?.classList.contains('legenda') ? n.nextElementSibling : n;
    if (fim.nextElementSibling?.dataset?.imagem) return;
    const b = el('button', { type: 'button', text: 'Baixar imagem', 'data-imagem': '1' });
    b.addEventListener('click', () => baixarImagem(n, `${n.id || 'grafico'}.png`).catch((erro) => console.error(erro)));
    fim.after(b);
  });
}

export function conferencia({ itens: l }) {
  tabela($('#m-comparacao'), ['Em reais', 'Este site', 'Outra fonte', 'Diferença'], l.map(([item, nosso, oficial, fonte]) => [el('span', {}, item, el('small', { text: fonte })), curto(nosso).slice(3), curto(oficial).slice(3), comSinal((nosso / oficial - 1) * 100)]), 'Comparação dos totais do site com outra fonte oficial');
}

// Toda tabela fechada em "Ver em tabela" ganha um botão para baixar
export function botoesCSV() {
  document.querySelectorAll('details > .rolar').forEach((n) => {
    const b = el('button', { type: 'button', text: 'Baixar CSV' });
    b.addEventListener('click', () => baixarCSV(`${n.querySelector('caption').textContent.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-')}.csv`, [...n.querySelectorAll('tr')].map((tr) => [...tr.cells].map((c) => c.textContent))));
    n.after(b);
  });
}

export function rolaveis() {
  const ver = (n) => {
    const passa = n.scrollWidth > n.clientWidth + 1;
    for (const [k, v] of Object.entries({ tabindex: '0', role: 'region', 'aria-label': n.querySelector('caption')?.textContent ?? 'Tabela' })) passa ? n.setAttribute(k, v) : n.removeAttribute(k);
    let aviso = n.nextElementSibling?.classList?.contains('lado') ? n.nextElementSibling : null;
    if (passa && !aviso) { aviso = el('p', { class: 'nota lado', text: 'Arraste a tabela para o lado para ver o resto.' }); n.after(aviso); }
    if (aviso) aviso.hidden = !passa;
  };
  const obs = new ResizeObserver((l) => l.forEach((e) => ver(e.target)));
  document.querySelectorAll('.rolar').forEach((n) => obs.observe(n));
}
