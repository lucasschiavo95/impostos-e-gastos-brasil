// Abre a página inteira, com tudo expandido, em dez larguras, nos dois temas, com letra ampliada e com fonte larga. Em cada uma procura
// rolagem lateral, texto cortado ou fora da tela, rótulo de gráfico sobreposto, botão pequeno demais no celular, valor separado do R$ no fim da linha e falhas do axe.
// No fim planta sete defeitos numa página boa e exige que a procura ache cada um: um teste que nunca reclama não prova nada.
const { chromium } = require('playwright');
const fs = require('fs'), assert = require('assert');
const servir = require('./servir');
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

// [largura, tema, ampliação da letra, fonte]. A fonte do sistema muda de um aparelho para outro; a DejaVu é das mais largas
const TELAS = [[320, 'light', 1], [360, 'dark', 1], [390, 'light', 1.5], [430, 'light', 1], [600, 'light', 1], [768, 'light', 1], [820, 'dark', 1], [1024, 'light', 1], [1280, 'dark', 2], [1920, 'light', 1],
  [320, 'light', 1, 'DejaVu Sans'], [390, 'light', 1.5, 'DejaVu Sans'], [820, 'dark', 1, 'DejaVu Sans']];

const DEFEITOS = {
  'ROLAGEM': () => { const d = document.createElement('div'); d.style.cssText = 'width:3000px;height:9px'; document.querySelector('main').append(d); },
  'FORA': () => { const p = document.createElement('p'); p.textContent = 'Texto que saiu da tela'; p.style.cssText = 'position:relative;left:-90px'; document.querySelector('main').append(p); },
  'CORTADO': () => { const p = document.createElement('p'); p.textContent = 'Texto comprido que não cabe no espaço'; p.style.cssText = 'width:60px;white-space:nowrap;overflow:hidden'; document.querySelector('main').append(p); },
  'SOBREPOSTO': () => { const t = document.querySelector('.grafico svg text'); t.after(t.cloneNode(true)); },
  'TOQUE': () => { const b = document.createElement('button'); b.textContent = 'Pequeno'; b.style.cssText = 'min-height:0;height:20px;padding:0'; document.querySelector('main').append(b); },
  'PARTIDO': () => { const p = document.createElement('p'); p.textContent = 'Foram R$ 7'; p.style.cssText = 'width:1ch'; document.querySelector('main').append(p); },
  'color-contrast': () => { const p = document.createElement('p'); p.textContent = 'Texto apagado'; p.style.cssText = 'color:#ccc;background:#fff'; document.querySelector('main').append(p); },
};

async function abrir(nav, url, [largura, tema, letra, fonte]) {
  const celular = largura < 800;
  const contexto = await nav.newContext({ viewport: { width: largura, height: 800 }, isMobile: celular, hasTouch: celular, colorScheme: tema });
  const p = await contexto.newPage();
  // Antes de a página desenhar, porque os gráficos medem o espaço ao abrir
  if (fonte) await p.addInitScript((f) => addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: `body { font-family: "${f}", sans-serif !important }` }))), fonte);
  await p.goto(url, { waitUntil: 'networkidle' });
  if (letra > 1) await p.addStyleTag({ content: `html{font-size:${letra * 100}%!important}` });
  for (const s of ['#lista-mais', '#g-mais', '#c-mais']) await p.click(s);
  await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await p.waitForTimeout(500); // os gráficos se redesenham quando a largura ou a letra muda
  await p.evaluate(axe);
  return p;
}

const procurar = (p) => p.evaluate(async () => {
  const largura = document.documentElement.clientWidth, achados = new Set();
  const visivel = (e) => e.checkVisibility({ visibilityProperty: true });
  const nome = (e) => `${e.id || e.tagName.toLowerCase()} "${e.textContent.trim().slice(0, 40)}"`;
  const sobra = document.documentElement.scrollWidth - largura;
  if (sobra > 0) achados.add(`ROLAGEM de ${sobra}px`);
  for (const e of document.querySelectorAll('body *')) {
    const temTexto = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (!temTexto || !visivel(e) || e.closest('.rolar, .pular, .so-leitor, .busca-rotulo')) continue;
    const b = e.getBoundingClientRect();
    if (b.width && (b.right > largura + 1 || b.left < -1)) achados.add(`FORA ${nome(e)}`);
    if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible') achados.add(`CORTADO ${nome(e)}`);
  }
  const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), trecho = document.createRange();
  for (let n = textos.nextNode(); n; n = textos.nextNode()) {
    if (!n.data.includes('R$ ') || !visivel(n.parentElement) || n.parentElement.closest('option, script')) continue;
    for (const m of n.data.matchAll(/R\$ (?=\d)/g)) {
      trecho.setStart(n, m.index); trecho.setEnd(n, m.index + 4);
      if (new Set([...trecho.getClientRects()].map((r) => Math.round(r.top))).size > 1) achados.add(`PARTIDO "${n.data.slice(Math.max(0, m.index - 15), m.index + 10)}"`);
    }
  }
  for (const svg of document.querySelectorAll('.grafico svg')) {
    const s = svg.getBoundingClientRect();
    const textos = [...svg.querySelectorAll('text')].filter((t) => visivel(t) && t.textContent.trim()).map((t) => [t.textContent, t.getBoundingClientRect()]);
    textos.forEach(([t, a], i) => {
      if (a.left < s.left - 2 || a.right > s.right + 2) achados.add(`FORA do gráfico ${svg.parentNode.id} "${t}"`);
      for (const [u, b] of textos.slice(i + 1)) {
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 3 && b.top < a.bottom - 3) achados.add(`SOBREPOSTO ${svg.parentNode.id} "${t}" e "${u}"`);
      }
    });
  }
  if (largura < 800) {
    for (const e of document.querySelectorAll('button, select, input:not([type=checkbox]), summary')) {
      const h = visivel(e) ? e.getBoundingClientRect().height : 0;
      if (h && h < 40) achados.add(`TOQUE de ${Math.round(h)}px ${nome(e)}`);
    }
  }
  const { violations } = await window.axe.run(document, { resultTypes: ['violations'] });
  return [...achados, ...violations.map((v) => `axe ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`)];
});

(async () => {
  const { url, fechar } = await servir();
  const nav = await chromium.launch();
  const problemas = [];
  const conferir = async (tela) => {
    const p = await abrir(nav, url, tela), achados = await procurar(p);
    const rotulo = `${tela[0]}px, ${tela[1] === 'dark' ? 'escuro' : 'claro'}${tela[2] > 1 ? `, letra ${tela[2] * 100}%` : ''}${tela[3] ? ', fonte larga' : ''}`;
    console.log(achados.length ? `ERRO ${rotulo}` : `ok ${rotulo}`);
    problemas.push(...achados.map((a) => `${rotulo}: ${a}`));
    await p.context().close();
  };
  const plantar = async () => {
    const p = await abrir(nav, url, [390, 'light', 1]);
    let percebidos = 0;
    for (const [marca, defeito] of Object.entries(DEFEITOS)) {
      await p.evaluate(defeito);
      const achados = await procurar(p);
      if (achados.some((a) => a.includes(marca))) percebidos++;
      else problemas.push(`defeito plantado e não percebido: ${marca}`);
    }
    console.log(`${percebidos} de ${Object.keys(DEFEITOS).length} defeitos plantados foram percebidos`);
    await p.context().close();
  };
  // Quatro por vez: com todas juntas, a máquina do GitHub fica sem folga
  const fila = [plantar, ...TELAS.map((t) => () => conferir(t))];
  await Promise.all([1, 2, 3, 4].map(async () => { while (fila.length) await fila.shift()(); }));
  await nav.close(); fechar();
  assert.deepEqual(problemas, []);
})().catch((e) => { console.error(e); process.exit(1); });
