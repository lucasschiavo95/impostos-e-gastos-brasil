/* Elementos, dica, barras, linhas, colunas e tabelas. */
import { marcas } from './util.js';

export const $ = (s) => document.querySelector(s);
// Não deixa o R$ se separar do número no fim da linha
const juntar = (t) => (typeof t === 'string' ? t.replace(/R\$ (?=\d)/g, 'R$\u00a0') : t);
export const escrever = (s, t) => { $(s).textContent = juntar(t); };
export function el(tag, attrs = {}, ...filhos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = juntar(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  e.append(...filhos.flat().filter((f) => f != null).map(juntar));
  return e;
}
const svg = (tag, attrs = {}, texto) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (texto != null) e.textContent = texto;
  return e;
};

export function mostrarDica(ev, titulo, itens) {
  const d = $('#dica');
  d.replaceChildren(el('strong', { text: titulo }), ...itens.map(({ cor, texto }) => {
    const i = cor && el('i'); if (i) i.style.background = cor;
    return el('div', {}, i, texto);
  }));
  d.hidden = false;
  const { offsetWidth: w, offsetHeight: h } = d;
  let x = ev.clientX + 14, y = ev.clientY + 14;
  if (x + w > innerWidth - 8) x = ev.clientX - w - 14;
  if (y + h > innerHeight - 8) y = ev.clientY - h - 14;
  d.style.left = `${Math.max(8, x)}px`; d.style.top = `${Math.max(8, y)}px`;
}
const esconder = () => { $('#dica').hidden = true; };
addEventListener('scroll', esconder, { passive: true });
function ligarDica(no, fn) {
  no.addEventListener('pointermove', fn);
  no.addEventListener('pointerdown', fn);
  no.addEventListener('pointerleave', (ev) => { if (ev.pointerType !== 'touch') esconder(); });
}

// Desenha agora e de novo quando a largura muda
const desenhos = new WeakMap();
const observador = new ResizeObserver((l) => l.forEach(({ target }) => {
  const d = desenhos.get(target);
  if (d && Math.abs(d.w - target.clientWidth) > 3) { d.w = target.clientWidth; d.fn(); }
}));
function desenhar(no, fn) {
  desenhos.set(no, { w: no.clientWidth, fn });
  observador.observe(no);
  fn();
}

// Em tela estreita o gráfico fica abaixo da lista inteira: leva até ele e oferece a volta, para o toque ter resposta à vista
const comMovimento = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
function irAoDetalhe(lista, titulo) {
  const painel = titulo.closest('.painel'), topo = painel.getBoundingClientRect().top;
  if (painel.contains(lista) || (topo >= 0 && topo < innerHeight / 2)) return;
  let volta = painel.querySelector('.volta');
  if (!volta) { volta = el('button', { type: 'button', class: 'volta', text: '← Voltar à lista' }); titulo.before(volta); }
  volta.onclick = () => {
    // Trocar o ano redesenha a lista sem nada escolhido: a volta leva ao começo dela
    const barra = lista.querySelector('[aria-pressed="true"]') ?? lista.querySelector('button');
    if (!barra) return;
    barra.scrollIntoView({ block: 'center', behavior: comMovimento() });
    barra.focus({ preventScroll: true });
    volta.remove();
  };
  titulo.tabIndex = -1;
  titulo.focus({ preventScroll: true });
  painel.scrollIntoView({ block: 'start', behavior: comMovimento() });
}

// itens: [{nome, valor, cheia, oca, etiqueta}]; cheia e oca na mesma escala
export function barras(no, itens, { ativo, aoEscolher, maximo, detalhe } = {}) {
  const escolher = (nome) => {
    aoEscolher(nome);
    no.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true }); // a lista é redesenhada: o foco volta para a barra
    if (detalhe) irAoDetalhe(no, $(detalhe));
  };
  const max = maximo ?? Math.max(...itens.map((i) => Math.max(i.cheia, i.oca ?? 0)));
  no.replaceChildren(...itens.map((i) => {
    const larg = (v) => `width:${Math.max(0, (v / max) * 100).toFixed(2)}%`;
    const [tag, attrs] = aoEscolher ? ['button', { type: 'button', 'aria-pressed': String(i.nome === ativo), onclick: () => escolher(i.nome) }] : ['div', { class: 'item' }];
    return el('li', {}, el(tag, { ...attrs, title: i.dica },
      el('span', { class: 'nome' }, i.nome, i.etiqueta ? [' ', el('span', { class: 'etiqueta', text: i.etiqueta })] : null),
      el('span', { class: 'valor', text: i.valor }),
      el('span', { class: 'trilho', 'aria-hidden': 'true' },
        i.oca != null ? el('span', { class: 'oca', style: larg(i.oca) }) : null, el('span', { class: 'cheia', style: larg(i.cheia) }))));
  }));
}

function eixos(no, h, m, pontos, max, formato) {
  const w = no.clientWidth;
  const s = svg('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: 'img' });
  const ms = marcas(max), topo = ms.at(-1);
  const y = (v) => h - m.b - (v / topo) * (h - m.t - m.b);
  for (const v of ms) {
    s.append(svg('line', { x1: m.l, x2: w - m.r, y1: y(v), y2: y(v), class: v ? 'grade' : 'base' }));
    s.append(svg('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, v ? formato(v).replace(/,0(?= |$)/, '') : formato(0).replace(/ mi$/, '')));
  }
  return { s, w, y };
}
const nomeAno = (p, i, n, w) => (w / n < 34 && (n - 1 - i) % 2 ? '' : w / n < 46 && n > 8 ? `’${p.ano.slice(2)}` : p.ano);

// Uma série por ano; o ano em curso, ainda incompleto, sai tracejado
export function linha(no, pontos, { formato, dica, rotulo, fim = false, cor = 'var(--escolha)' }) {
  desenhar(no, () => {
    const h = 260, m = { t: 26, r: 26, b: 26, l: 48 };
    const { s, w, y } = eixos(no, h, m, pontos, Math.max(...pontos.map((p) => p.v)), formato);
    s.setAttribute('aria-label', rotulo);
    const x = (i) => m.l + 12 + (i * (w - m.l - m.r - 12)) / Math.max(1, pontos.length - 1);
    const cam = (l, de = 0) => l.map((p, i) => `${i ? 'L' : 'M'}${x(i + de)},${y(p.v)}`).join('');
    const cheios = pontos.filter((p) => !p.parcial), n = cheios.length;
    s.append(svg('path', { d: cam(cheios), fill: 'none', stroke: cor, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
    if (n < pontos.length) s.append(svg('path', { d: cam(pontos.slice(n - 1), n - 1), fill: 'none', stroke: cor, 'stroke-width': 2, 'stroke-dasharray': '4 4' }));
    pontos.forEach((p, i) => {
      s.append(svg('circle', { cx: x(i), cy: y(p.v), r: 4, fill: p.parcial ? 'var(--painel)' : cor, stroke: p.parcial ? cor : 'var(--painel)', 'stroke-width': 2 }));
      s.append(svg('text', { x: x(i), y: h - 6, 'text-anchor': 'middle' }, nomeAno(p, i, pontos.length, w - m.l - m.r)));
    });
    // Rótulo no começo e no último ano fechado (ou no último ponto, com fim); vai para baixo quando a linha sobe em seguida
    for (const i of new Set([0, fim ? pontos.length - 1 : n - 1])) {
      const sobe = pontos[i + 1]?.v > pontos[i].v;
      s.append(svg('text', { x: x(i), y: y(pontos[i].v) + (sobe ? 20 : -11), 'text-anchor': i ? 'middle' : 'start', class: 'forte' }, formato(pontos[i].v)));
    }
    ligarDica(s, (ev) => {
      const cx = ev.clientX - s.getBoundingClientRect().left;
      const i = pontos.reduce((a, _, j) => (Math.abs(x(j) - cx) < Math.abs(x(a) - cx) ? j : a), 0);
      mostrarDica(ev, pontos[i].ano + (pontos[i].parcial ? ' (até agora)' : ''), dica(pontos[i]));
    });
    no.replaceChildren(s);
  });
}

// Várias séries no mesmo eixo. series: [{nome, cor, valores}]; valores pode ser mais curto que anos
export function linhas(no, anos, series, { formato, rotulo }) {
  desenhar(no, () => {
    const h = 270, m = { t: 16, r: 44, b: 26, l: 42 };
    const { s, w, y } = eixos(no, h, m, anos, Math.max(...series.flatMap((x) => x.valores)), (v) => formato(v, 0));
    s.setAttribute('aria-label', rotulo);
    const x = (i) => m.l + 8 + (i * (w - m.l - m.r - 8)) / (anos.length - 1);
    anos.forEach((a, i) => s.append(svg('text', { x: x(i), y: h - 6, 'text-anchor': 'middle' }, nomeAno({ ano: a }, i, anos.length, w - m.l - m.r))));
    const guia = svg('line', { y1: m.t, y2: h - m.b, class: 'base', visibility: 'hidden' });
    s.append(guia);
    for (const { cor, valores } of series) {
      s.append(svg('path', { d: valores.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(''), fill: 'none', stroke: cor, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      const n = valores.length - 1;
      s.append(svg('circle', { cx: x(n), cy: y(valores[n]), r: 4, fill: cor, stroke: 'var(--painel)', 'stroke-width': 2 }));
    }
    // Rótulos do fim, afastados quando ficam perto demais
    let ultimo = -Infinity;
    for (const { valores } of series.toSorted((a, b) => b.valores.at(-1) - a.valores.at(-1))) {
      const n = valores.length - 1;
      ultimo = Math.max(ultimo + 14, y(valores[n]) + 4);
      s.append(svg('text', { x: x(anos.length - 1) + 8, y: ultimo, class: 'forte' }, formato(valores[n], 0)));
    }
    ligarDica(s, (ev) => {
      const cx = ev.clientX - s.getBoundingClientRect().left;
      const i = anos.reduce((a, _, j) => (Math.abs(x(j) - cx) < Math.abs(x(a) - cx) ? j : a), 0);
      guia.setAttribute('x1', x(i)); guia.setAttribute('x2', x(i)); guia.setAttribute('visibility', 'visible');
      mostrarDica(ev, anos[i], series.filter((k) => k.valores[i] != null).map((k) => ({ cor: k.cor, texto: `${k.nome}: ${formato(k.valores[i], 1)}` })));
    });
    s.addEventListener('pointerleave', () => guia.setAttribute('visibility', 'hidden'));
    no.replaceChildren(s);
  });
}

// Colunas empilhadas. series: [{nome, cor}], pontos: [{ano, partes: {nome: v}, parcial}]
export function colunas(no, pontos, series, { formato, rotulo, dica, maximo, rotulos }) {
  desenhar(no, () => {
    const h = 270, m = { t: 22, r: 4, b: 26, l: 42 };
    const total = (p) => series.reduce((a, x) => a + (p.partes[x.nome] ?? 0), 0);
    const { s, w, y } = eixos(no, h, m, pontos, maximo ?? Math.max(...pontos.map(total)), formato);
    s.setAttribute('aria-label', rotulo);
    const passo = (w - m.l - m.r) / pontos.length, larg = Math.min(34, passo * 0.68);
    pontos.forEach((p, i) => {
      const cx = m.l + passo * (i + 0.5);
      const g = svg('g');
      let base = 0;
      for (const x of series) {
        const v = p.partes[x.nome] ?? 0;
        const alt = y(base) - y(base + v);
        if (alt > 0.3) g.append(svg('rect', { x: cx - larg / 2, width: larg, y: y(base + v) + (base + v < total(p) - 1e-9 ? 1 : 0), height: Math.max(0.5, alt - 1), fill: x.cor, opacity: p.parcial ? 0.6 : 1 }));
        base += v;
      }
      // Coluna estreita: rótulo ano sim, ano não, contando do último
      if (rotulos?.(p, i) && (passo > 34 || (pontos.length - 1 - i) % 2 === 0)) {
        // Em tela estreita com fonte larga, o rótulo da última coluna sairia do gráfico: encosta na borda
        const t = formato(base), cabe = cx + t.length * 4.6 < w;
        g.append(svg('text', { x: cabe ? cx : w, y: y(base) - 7, 'text-anchor': cabe ? 'middle' : 'end', class: 'forte' }, t));
      }
      g.append(svg('text', { x: cx, y: h - 6, 'text-anchor': 'middle' }, nomeAno(p, i, pontos.length, w - m.l - m.r)));
      g.append(svg('rect', { x: cx - passo / 2, width: passo, y: 0, height: h, fill: 'transparent' }));
      ligarDica(g, (ev) => mostrarDica(ev, p.ano + (p.parcial ? ' (até agora)' : ''), dica(p)));
      s.append(g);
    });
    no.replaceChildren(s);
  });
}

export function tabela(no, cabecalho, linhas, legenda) {
  const t = no.tagName === 'TABLE' ? no : el('table');
  t.replaceChildren(
    ...(legenda ? [el('caption', { class: 'so-leitor', text: legenda })] : []),
    el('thead', {}, el('tr', {}, ...cabecalho.map((c) => el('th', { scope: 'col', text: c })))),
    el('tbody', {}, ...linhas.map((l) => el('tr', {}, ...l.map((c, i) => {
      const cel = el(i ? 'td' : 'th', i ? { 'data-c': cabecalho[i] } : { scope: 'row' }); // data-c: o nome da coluna, que no celular vai ao lado do valor
      cel.append(juntar(c));
      return cel;
    })))));
  if (t !== no) no.replaceChildren(t);
}

// O que vai escrito em volta do gráfico na imagem: fora da página ela precisa se explicar sozinha
function textosDaImagem(no, svg) {
  const painel = no.closest('.painel'), secao = no.closest('section');
  const antes = (s) => [...(painel?.querySelectorAll(s) ?? [])].filter((n) => n.compareDocumentPosition(no) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1);
  // Na dívida a fonte é uma só para os dois quadros, e vem depois deles
  const fonte = painel?.querySelector('.fonte') ?? [...(secao?.querySelectorAll('.fonte') ?? [])].find((n) => no.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
  const legenda = no.nextElementSibling?.classList.contains('legenda') ? [...no.nextElementSibling.children] : [];
  const limpo = (n) => (n?.textContent ?? '').replace(/\s+/g, ' ').trim();
  return {
    secao: [secao?.querySelector('h2'), ...(antes('.selos')?.querySelectorAll('.selo') ?? [])].map(limpo).filter(Boolean).join(' · '), titulo: limpo(antes('h3, h4')), nota: limpo(antes('.nota')) || (svg.getAttribute('aria-label') ?? ''),
    legenda: legenda.map((li) => [getComputedStyle(li.querySelector('i')).backgroundColor, limpo(li)]),
    fonte: limpo(fonte), site: (location.host + location.pathname).replace(/(index\.html)?$/, '').replace(/\/$/, ''),
  };
}
function emLinhas(ctx, texto, largura) {
  const linhas = [''];
  for (const p of texto.split(' ')) {
    const junto = linhas.at(-1) ? `${linhas.at(-1)} ${p}` : p;
    if (ctx.measureText(junto).width <= largura || !linhas.at(-1)) linhas[linhas.length - 1] = junto;
    else linhas.push(p);
  }
  return linhas;
}

// O SVG usa cores do tema. Na imagem elas precisam ir escritas, senão o arquivo sai sem cor.
export async function baixarImagem(no, nome) {
  const svg = no.querySelector('svg');
  if (!svg) return;
  const clone = svg.cloneNode(true);
  const origem = [svg, ...svg.querySelectorAll('*')], copia = [clone, ...clone.querySelectorAll('*')];
  origem.forEach((n, i) => {
    const cs = getComputedStyle(n);
    if (cs.fill && cs.fill !== 'none') copia[i].setAttribute('fill', cs.fill);
    if (cs.stroke && cs.stroke !== 'none') copia[i].setAttribute('stroke', cs.stroke);
    if (cs.fontSize) copia[i].setAttribute('font-size', cs.fontSize);
    if (cs.fontFamily) copia[i].setAttribute('font-family', cs.fontFamily);
    if (cs.fontWeight) copia[i].setAttribute('font-weight', cs.fontWeight);
    // Sem isto o contorno dos números sai por cima deles
    if (n.matches('text')) for (const k of ['paint-order', 'stroke-width']) copia[i].setAttribute(k, cs.getPropertyValue(k));
    copia[i].removeAttribute('class');
  });
  const w = Number(svg.getAttribute('width')) || svg.clientWidth, h = Number(svg.getAttribute('height')) || svg.clientHeight;
  clone.setAttribute('width', w);
  clone.setAttribute('height', h);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml;charset=utf-8' }));
  const img = new Image();
  await new Promise((ok, falha) => { img.onload = ok; img.onerror = falha; img.src = url; });
  const tela = document.createElement('canvas'), ctx = tela.getContext('2d');
  const estilo = getComputedStyle(no.closest('.painel') ?? document.body), fraca = getComputedStyle(svg.querySelector('text') ?? svg).fill;
  const x = textosDaImagem(no, svg), M = 20, fonte = (peso, px) => { ctx.font = `${peso} ${px}px ${estilo.fontFamily}`; };
  const pedacos = []; // [y, desenho]: primeiro mede, depois pinta, porque mudar o tamanho da tela apaga tudo
  let y = M;
  const escrever = (texto, peso, px, cor) => {
    if (!texto) return;
    fonte(peso, px);
    for (const linha of emLinhas(ctx, texto, w)) {
      const base = y + px;
      pedacos.push(() => { fonte(peso, px); ctx.fillStyle = cor; ctx.fillText(linha, M, base); });
      y += px * 1.4;
    }
  };
  escrever(x.secao, 400, 12, fraca);
  escrever(x.titulo, 650, 18, estilo.color);
  escrever(x.nota, 400, 13, fraca);
  y += 10;
  const topo = y;
  pedacos.push(() => ctx.drawImage(img, M, topo, w, h));
  y += h + 10;
  fonte(400, 13);
  let lx = M;
  for (const [cor, nome] of x.legenda) {
    const larg = 17 + ctx.measureText(nome).width;
    if (lx > M && lx + larg > M + w) { lx = M; y += 20; }
    const [px, py] = [lx, y];
    pedacos.push(() => { fonte(400, 13); ctx.fillStyle = cor; ctx.fillRect(px, py + 2, 11, 11); ctx.fillStyle = estilo.color; ctx.fillText(nome, px + 17, py + 13); });
    lx += larg + 18;
  }
  if (x.legenda.length) y += 28;
  escrever(x.fonte, 400, 12, fraca);
  escrever(x.site, 600, 12, estilo.color);
  tela.width = (w + 2 * M) * 2; tela.height = Math.ceil(y + M - 4) * 2;
  ctx.scale(2, 2);
  ctx.fillStyle = estilo.backgroundColor;
  ctx.fillRect(0, 0, tela.width, tela.height);
  pedacos.forEach((pintar) => pintar());
  URL.revokeObjectURL(url);
  const png = await new Promise((ok) => tela.toBlob(ok, 'image/png'));
  const href = URL.createObjectURL(png);
  el('a', { href, download: nome }).click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function baixarCSV(nome, linhas) {
  const esc = (v) => (/[";\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const url = URL.createObjectURL(new Blob([`\ufeff${linhas.map((l) => l.map(esc).join(';')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }));
  el('a', { href: url, download: nome }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
