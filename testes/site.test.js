// Abre o site em três formatos e confere: sem erro, sem rolagem lateral, filtros e gráficos funcionando.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const RAIZ = path.join(__dirname, '..', 'site'), FOTOS = process.env.FOTOS;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const servidor = http.createServer((q, r) => {
  const arq = path.join(RAIZ, q.url === '/' ? 'index.html' : q.url.split('?')[0]);
  if (!arq.startsWith(RAIZ) || !fs.existsSync(arq)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TIPOS[path.extname(arq)] || 'application/octet-stream' }); fs.createReadStream(arq).pipe(r);
});
(async () => {
  await new Promise((ok) => servidor.listen(0, ok));
  const url = `http://localhost:${servidor.address().port}/`;
  const nav = await chromium.launch();
  for (const [nome, opc] of Object.entries({
    claro: { viewport: { width: 1280, height: 900 }, colorScheme: 'light' },
    escuro: { viewport: { width: 1280, height: 900 }, colorScheme: 'dark' },
    celular: { viewport: { width: 360, height: 740 }, colorScheme: 'light', hasTouch: true, isMobile: true },
  })) {
    const p = await nav.newPage(opc), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
    await p.goto(url); await p.waitForSelector('#t-cartao svg');
    if (FOTOS) await p.screenshot({ path: `${FOTOS}/${nome}.png`, fullPage: true });
    const larg = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(larg <= 0, `${nome}: rolagem lateral de ${larg}px`);
    for (const s of ['#r-grafico', '#g-grafico', '#t-emendas', '#t-cartao']) assert.ok(await p.locator(`${s} svg`).count(), `${nome}: ${s}`);
    const total = await p.locator('#lista > li').count();
    await p.click('#f-sentido button:nth-of-type(2)');
    const sobe = await p.locator('#lista > li').count();
    assert.ok(sobe > 0 && sobe < total, `${nome}: filtro de direção`);
    await p.click('#f-ano button:nth-of-type(2)');
    assert.ok(await p.locator('#lista > li').count(), `${nome}: 2026`);
    await p.click('#r-barras li:nth-child(3) button');
    assert.equal(await p.textContent('#r-titulo'), (await p.locator('#r-barras button[aria-pressed=true] .nome').evaluate((n) => n.firstChild.textContent)));
    await p.selectOption('#g-ano', '2025'); await p.check('#g-divida');
    assert.match(await p.textContent('#g-barras li:first-child .nome'), /Amortização/);
    await p.click('#c-acoes-f button:nth-of-type(2)');
    assert.ok(!/NaN|undefined|null/.test(await p.innerText('body')), `${nome}: texto quebrado`);
    assert.deepEqual(erros, [], nome);
    console.log('ok', nome, `(${total} mudanças em 2027)`);
    await p.close();
  }
  await nav.close(); servidor.close();
})().catch((e) => { console.error(e); process.exit(1); });
