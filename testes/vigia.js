// Abre o site publicado como um visitante, no computador e no celular, e falha se algo não carregar.
// Uso: node vigia.js [endereço]
const { chromium } = require('playwright');
const assert = require('assert');
const URL = process.argv[2] ?? 'https://impostosegastosbr.vercel.app/';
const GRAFICOS = ['#r-grafico', '#t-cartao'];

async function visitar(nav, nome, tela) {
  const p = await nav.newPage({ viewport: tela });
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('response', (r) => { if (r.status() >= 400) erros.push(`${r.status()} ${r.url()}`); });
  // A proteção da Vercel às vezes barra robôs. Isso não é queda: avisa e segue, sem tentar passar
  let barrado = false;
  p.on('response', (r) => { if (r.headers()['x-vercel-mitigated']) barrado = true; });
  const r = await p.goto(URL, { waitUntil: 'load', timeout: 60000 });
  if (barrado) { console.log(`::warning::${nome}: a Vercel barrou o robô; a página não foi conferida neste endereço`); return p.close(); }
  assert.equal(r.status(), 200, `${nome}: a página responde`);
  for (const g of GRAFICOS) await p.waitForSelector(`${g} svg`, { state: 'attached', timeout: 60000 });
  const s = await p.evaluate(() => ({
    datas: document.querySelector('#datas-capa').textContent,
    vazios: [...document.querySelectorAll('.grafico')].filter((n) => !n.querySelector('svg')).map((n) => n.id),
    parado: !document.querySelector('#m-atraso').hidden,
  }));
  assert.match(s.datas, /Gastos até \d/, `${nome}: datas preenchidas`);
  assert.deepEqual(s.vazios, [], `${nome}: todos os gráficos desenhados`);
  assert.deepEqual(erros, [], `${nome}: sem erro`);
  assert.equal(s.parado, false, `${nome}: os gastos estão parados há mais de 14 dias`);
  await p.close();
  console.log(`ok ${nome}`);
}

(async () => {
  const nav = await chromium.launch();
  try {
    await visitar(nav, 'computador', { width: 1280, height: 800 });
    await visitar(nav, 'celular', { width: 390, height: 844 });
  } finally { await nav.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
