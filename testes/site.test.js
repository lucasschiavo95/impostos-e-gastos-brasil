// Abre o site em três formatos e confere: sem erro, sem rolagem lateral, filtros e gráficos funcionando.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), assert = require('assert');
const servir = require('./servir');
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const FOTOS = process.env.FOTOS;
(async () => {
  const { url, fechar } = await servir();
  const nav = await chromium.launch();
  const formatos = {
    claro: { viewport: { width: 1280, height: 900 }, colorScheme: 'light' },
    escuro: { viewport: { width: 1280, height: 900 }, colorScheme: 'dark' },
    celular: { viewport: { width: 360, height: 740 }, colorScheme: 'light', hasTouch: true, isMobile: true },
  };
  const formato = async ([nome, opc]) => {
    const p = await nav.newPage(opc), erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
    await p.goto(url); await p.waitForSelector('#t-cartao svg');
    if (FOTOS) await p.screenshot({ path: `${FOTOS}/${nome}.png`, fullPage: true });
    const larg = await p.evaluate(() => document.documentElement.scrollWidth) - opc.viewport.width; // innerWidth cresce junto no celular
    assert.ok(larg <= 0, `${nome}: rolagem lateral de ${larg}px`);
    assert.ok(await p.locator('.topo').evaluate((n) => n.getBoundingClientRect().height < 64), `${nome}: cabeçalho compacto`);
    assert.equal(await p.locator('#menu-secoes').evaluate((n) => n.scrollWidth <= n.clientWidth + 1), true, `${nome}: menu sem corte`);
    assert.equal(await p.locator('#ao-topo').evaluate((n) => getComputedStyle(n).position), 'fixed', `${nome}: topo fora do cabeçalho`);
    const abrirBusca = async () => { if (await p.locator('#busca-btn').isVisible() && !(await p.locator('#g-busca').isVisible())) { await p.click('#busca-btn'); await p.locator('#g-busca').waitFor(); } };
    for (const s of ['#r-grafico', '#p-carga', '#g-grafico', '#v-divida', '#v-deficit', '#o-grafico', '#t-emendas', '#t-cartao']) assert.ok(await p.locator(`${s} svg`).count(), `${nome}: ${s}`);
    assert.equal(await p.locator('#v-governos-gasto li').count(), 4, `${nome}: gasto dos governos`);
    assert.equal(await p.locator('#v-governos-receita li').count(), 2, `${nome}: arrecadação dos governos`);
    for (const s of ['#i-cbs tr', '#i-seletivo tr', '#i-calendario li', '#i-boatos dt', '#p-bases li', '#n-barras li', '#e-areas li', '#s-cartoes .cartao']) assert.ok(await p.locator(s).count() > 3, `${nome}: ${s}`);
    { const n = nome === 'celular' ? 6 : 9; assert.equal(await p.locator('#lista > li').count(), n, `${nome}: começa com ${n} cartões`); }
    await p.click('#lista-mais');
    const total = await p.locator('#lista > li').count();
    await p.click('#f-sentido button:nth-of-type(2)');
    const sobe = await p.locator('#lista > li').count();
    assert.ok(sobe > 0 && sobe < total, `${nome}: filtro de direção`);
    await p.click('#f-ano button:nth-of-type(2)');
    assert.ok(await p.locator('#lista > li').count(), `${nome}: 2026`);
    assert.match(p.url(), /ano=2026&direcao=sobe/);
    await p.fill('#f-busca', 'combustíveis'); assert.ok(await p.locator('#lista > li').count(), `${nome}: busca`);
    await p.fill('#f-busca', 'xyz'); assert.match(await p.textContent('#contagem'), /Nenhuma/);
    assert.match(await p.textContent('#k-saida'), /10,40 de CBS e R\$\s0,10 de IBS.*110,50/);
    await p.selectOption('#k-tipo', '0'); assert.match(await p.textContent('#k-saida'), /Nada de CBS/);
    await p.fill('#k-valor', 'abc'); assert.match(await p.textContent('#k-saida'), /Digite/);
    assert.equal(await p.locator('#m-correcoes dt').evaluateAll((ns) => ns.filter((n) => n.checkVisibility()).length), 3, `${nome}: três correções à vista`);
    assert.ok(await p.locator('#m-correcoes details dt').count() > 3, `${nome}: as outras correções, recolhidas`);
    await p.fill('#s-valor', '5.000'); assert.match(await p.textContent('#s-cartoes .n'), /R\$\s0,00/);
    await p.fill('#s-valor', '0'); assert.match(await p.textContent('#s-erro'), /maior que zero/); await p.fill('#s-valor', '999999999'); assert.match(await p.textContent('#s-erro'), /grande demais/);
    await p.fill('#s-valor', 'abc'); assert.ok(await p.isVisible('#s-erro') && !(await p.isVisible('#s-saida')), `${nome}: valor inválido`);
    await p.fill('#s-valor', '6.000'); assert.match(await p.textContent('#s-cartoes'), /179,75/);
    assert.equal(await p.locator('#p-aviso').isVisible(), false, `${nome}: aviso só depois da conta`);
    await p.fill('#p-salario', '6.000'); await p.selectOption('#p-uf', 'SP'); await p.fill('#p-carro', '50.000'); await p.fill('#p-compras', '2.000');
    assert.equal(await p.locator('#p-aviso').isVisible(), true, `${nome}: aviso de não somar os cartões`);
    assert.match(await p.textContent('#p-saida'), /385,10/);
    assert.match(await p.textContent('#p-saida'), /IPVA do carro por ano/);
    assert.match(await p.textContent('#p-saida'), /R\$\s2\.000,00/);
    assert.match(await p.textContent('#p-saida'), /ICMS já no preço, por mês/);
    assert.match(await p.textContent('#p-saida'), /R\$\s360,00/);
    assert.match(await p.textContent('#p-saida'), /Do salário, por mês/);
    assert.match(await p.textContent('#p-saida'), /Nas compras/);
    assert.match(await p.textContent('#p-saida'), /170,56 de CBS e R\$\s1,64 de IBS, sobre o valor sem o ICMS/);
    assert.ok(!(await p.textContent('#p-saida')).match(/total/i), `${nome}: conta sem total único`);
    assert.ok(await p.locator('#p-perfil li').count() > 2, `${nome}: resumo de 2027`);
    assert.ok(!(await p.locator('#p-perfil').textContent()).includes('Limite do MEI'), `${nome}: resumo sem item fora do perfil`);
    assert.match(await p.textContent('#p-perfil'), /IPVA de carro híbrido em São Paulo/);
    assert.ok(!(await p.locator('#p-perfil').textContent()).includes('Cashback'), `${nome}: cashback fora do perfil de R$ 6 mil`);
    const ufAntes = await p.inputValue('#p-uf');
    for (const [uf, texto, perfil] of [['MS', /Vai a 19% em 11 de março/, /ICMS geral em Mato Grosso do Sul/], ['SE', /Pode ir a 20,5% em 1º de abril de 2027: falta confirmar/, /ICMS geral em Sergipe.*Falta confirmar/]]) {
      await p.selectOption('#p-uf', uf); assert.match(await p.textContent('#p-saida'), texto, `${nome}: avisa da alta do ICMS em ${uf}`); assert.match(await p.textContent('#p-perfil'), perfil);
    }
    await p.selectOption('#p-uf', ufAntes);
    await p.fill('#p-salario', 'abc'); assert.ok(await p.isVisible('#p-erro'), `${nome}: perfil inválido`);
    assert.match(await p.textContent('#p-saida'), /R\$\s2\.000,00/);
    await p.fill('#p-salario', '6.000');
    assert.equal(await p.locator('#v-governos-tabela tbody tr').count(), 4, `${nome}: quatro governos`);
    if (nome === 'celular') {
      await p.locator('#v-tabela').locator('xpath=ancestor::details[1]/summary').click();
      assert.equal(await p.locator('#v-tabela tbody tr').first().locator('td').nth(3).evaluate((n) => getComputedStyle(n, '::before').content), '"Resultado: "', `${nome}: resultado da dívida à vista`);
      assert.ok(await p.locator('#v-tabela').evaluate((n) => n.scrollWidth <= n.clientWidth + 1), `${nome}: tabela da dívida cabe`);
      await p.locator('#t-tabela').locator('xpath=ancestor::details[1]/summary').click();
      assert.equal(await p.locator('#t-tabela tbody tr').first().locator('td').last().evaluate((n) => getComputedStyle(n, '::before').content), '"Total: "', `${nome}: total das emendas à vista`);
      assert.ok(await p.locator('#t-tabela').evaluate((n) => n.scrollWidth <= n.clientWidth + 1), `${nome}: tabela das emendas cabe`);
      assert.equal(await p.locator('#p-ver').isVisible(), true, `${nome}: botão para o resultado da conta`);
      assert.equal(await p.locator('#cortes .so-largo').isVisible(), false, `${nome}: texto da coluna oculta`);
      assert.equal(await p.locator('#cortes .so-celular').isVisible(), true, `${nome}: nota das colunas do celular`);
      assert.match(await p.locator('#p-cbs option:checked').textContent(), /Roupa e o resto/);
      const cabeTipo = await p.locator('#p-cbs').evaluate((s) => {
        const antes = document.body.style.fontFamily;
        document.body.style.fontFamily = '"DejaVu Sans", sans-serif';
        const cs = getComputedStyle(s), ctx = document.createElement('canvas').getContext('2d');
        ctx.font = cs.font;
        const folga = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 44;
        const cabe = [...s.options].every((o) => ctx.measureText(o.text).width <= s.clientWidth - folga);
        document.body.style.fontFamily = antes;
        return cabe;
      });
      assert.ok(cabeTipo, `${nome}: tipo de compra cabe no campo`);
      assert.match(await p.locator('#p-cbs-nome').textContent(), /salvo regras próprias/);
      assert.ok(await p.locator('.capa .nota a').evaluateAll((ns) => ns.length > 0 && ns.every((n) => n.getBoundingClientRect().height >= 44)), `${nome}: links da capa fáceis de tocar`);
      const cabe = () => p.locator('#v-governos-tabela').evaluate((n) => n.scrollWidth <= n.clientWidth + 1);
      assert.ok(await cabe(), `${nome}: quadro dos governos cabe na tela`);
      const trocados = await p.evaluate(() => ['#v-governos-tabela', '#v-tabela', '#t-tabela'].flatMap((q) => {
        const nomes = [...document.querySelectorAll(`${q} thead th`)].map((n) => n.textContent);
        return [...document.querySelectorAll(`${q} tbody tr:first-child td`)].filter((n) => !getComputedStyle(n, '::before').content.includes(nomes[n.cellIndex])).map((n) => `${q} ${n.textContent}`);
      }));
      assert.deepEqual(trocados, [], `${nome}: no celular, cada valor leva o nome da sua coluna`);
      await p.evaluate(() => { document.body.style.fontFamily = '"DejaVu Sans", sans-serif'; });
      assert.ok(await cabe(), `${nome}: quadro dos governos cabe com fonte mais larga`);
      await p.evaluate(() => { document.body.style.fontFamily = ''; });
    }
    if (nome === 'claro') {
      await p.goto(`${url}#estados`); await p.waitForSelector('#u-tabela tbody tr');
      await p.waitForFunction(() => {
        const h = document.querySelector('#estados h2').getBoundingClientRect();
        const topo = document.querySelector('.topo').getBoundingClientRect();
        return h.top >= topo.bottom - 1 && h.top < topo.bottom + 220;
      });
    }
    assert.match(await p.textContent('#v-governos-tabela'), /Dilma Rousseff/);
    assert.equal(await p.locator('footer a[href="#quem-faz"]').count(), 1);
    assert.match(await p.textContent('#i-revisao'), /inteligência artificial.*(nenhuma revisada|de \d+ revisadas) por alguém de fora/);
    // O selo de ano parcial aparece uma vez em cada gráfico que termina num ano aberto, e em nenhum outro
    const selos = await p.evaluate(async () => {
      const d = await (await fetch('dados/contas.json')).json(), aberto = (mes) => !mes.endsWith('-12');
      const deveria = { 'r-grafico': aberto(d.ultima_receita), 'g-grafico': d.parcial, 'o-grafico': aberto(d.poderes.mes), 'v-divida': aberto(d.contas_publicas.mes), 'v-deficit': aberto(d.contas_publicas.mes), 't-emendas': d.parcial, 't-cartao': Object.values(d.cartao).at(-1)[2] < 12 };
      return Object.entries(deveria).map(([id, sim]) => [id, sim ? 1 : 0, document.querySelectorAll(`#selo-${id}`).length]);
    });
    for (const [id, esperado, achado] of selos) assert.equal(achado, esperado, `selo de ano parcial em ${id}`);
    assert.match(await p.textContent('#quem-faz + p'), /projeto pessoal.*Não tem financiamento nem anúncios/);
    assert.match(await p.textContent('#v-governos-leitura'), /A média esconde a diferença entre os anos.*, em 20\d\d, a R\$\s.*, em 20\d\d; no segundo/);
    assert.match(await p.textContent('#v-governos-tabela'), /sem dados nesta base/);
    assert.ok(await p.locator(':is(.grafico, .legenda) + button[data-imagem]').count() >= 8, `${nome}: botão de imagem`);
    await abrirBusca();
    await p.fill('#g-busca', 'IPVA');
    await p.waitForSelector('#g-resultados:not([hidden]) button');
    const buscaIpva = await p.textContent('#g-resultados');
    assert.match(buscaIpva, /IPVA no Amazonas · 2026/);
    assert.match(buscaIpva, /IPVA no Amazonas · 2027/);
    assert.match(buscaIpva, /IPVA no Acre em 2028/);
    assert.doesNotMatch(buscaIpva, /IPVA no Acre em 2028 · 2027/);
    await p.keyboard.press('Escape');
    await abrirBusca();
    await p.fill('#g-busca', 'Campinas');
    await p.waitForSelector('#g-resultados:not([hidden]) button');
    assert.match(await p.textContent('#g-resultados'), /Campinas/);
    await p.fill('#g-busca', 'ipva amazonas'); await p.waitForFunction(() => document.querySelector('#g-resultados button')?.textContent.includes('Amazonas'));
    assert.match(await p.locator('#g-resultados button').first().textContent(), /2027/, `${nome}: no empate, a busca mostra o ano mais novo primeiro`);
    await p.fill('#g-busca', 'campinas'); await p.waitForFunction(() => document.querySelector('#g-resultados button')?.textContent.includes('Campinas'));
    await p.click('#g-resultados button');
    await p.waitForSelector('#q-cidade-saida li');
    await p.evaluate(() => scrollTo(0, 0));
    await abrirBusca();
    await p.fill('#g-busca', 'Campinas');
    await p.waitForSelector('#g-resultados:not([hidden]) button');
    await p.click('#g-resultados button');
    await p.waitForFunction(() => document.querySelector('#transparencia h2').getBoundingClientRect().top < innerHeight);
    assert.match(await p.textContent('#q-cidade-saida .leitura'), /^Campinas recebeu/);
    await abrirBusca();
    await p.fill('#g-busca', 'xyzxyz');
    await p.waitForFunction(() => document.querySelector('#g-resultados')?.textContent.includes('Nada encontrado'));
    await p.keyboard.press('Escape');
    await abrirBusca();
    await p.fill('#g-busca', 'Saude');
    await p.waitForSelector('#g-resultados:not([hidden]) button');
    await p.click('#g-resultados button');
    await p.waitForSelector('#c-orgaos tr.destaque');
    assert.match(await p.textContent('#c-orgaos tr.destaque'), /Saúde/);
    await p.waitForFunction(() => { const r = document.querySelector('#c-orgaos tr.destaque').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    assert.match(await p.textContent('#m-certeza'), /1 mudança:/); assert.match(await p.textContent('#m-revisao'), /de fora do projeto/);
    const caixa = await p.locator('#p-carga svg').boundingBox();
    await p.locator('#p-carga svg').hover({ position: { x: caixa.width / 2, y: 60 } }); assert.match(await p.textContent('#dica'), /OCDE/);
    await p.click('#r-barras li:nth-child(3) button');
    assert.equal(await p.textContent('#r-titulo'), (await p.locator('#r-barras button[aria-pressed=true] .nome').evaluate((n) => n.firstChild.textContent)));
    await p.selectOption('#g-ano', '2025'); await p.check('#g-divida');
    assert.match(await p.textContent('#g-barras li:first-child .nome'), /Amortização/);
    assert.ok(await p.locator('#x-partes details').count() >= 6, `${nome}: encargos abertos`);
    await p.click('#x-partes summary'); assert.ok(await p.locator('#x-partes li').first().isVisible(), `${nome}: itens dos encargos`);
    // Estados
    assert.equal(await p.locator('#u-tabela tbody tr').count(), 27, `${nome}: 27 estados`);
    await p.selectOption('#u-uf', 'SE'); assert.match(await p.textContent('#u-cartoes'), /19% → 20,5%/);
    await p.selectOption('#u-uf', 'RJ'); assert.match(await p.textContent('#u-cartoes'), /22%.*fundo.*R\$\s2\.000 por ano/);
    await p.selectOption('#u-ordem', 'icms'); assert.match(await p.textContent('#u-tabela tbody tr'), /Maranhão23%/);
    assert.ok(await p.locator('#u-tabela').evaluate((n) => n.parentElement.scrollWidth <= n.parentElement.clientWidth + 12), `${nome}: quadro dos estados cabe na tela`);
    // Outros Poderes
    await p.selectOption('#o-ano', '2025'); assert.equal(await p.locator('#o-barras li').count(), 14, `${nome}: 14 órgãos`);
    assert.match(await p.textContent('#o-leitura'), /Em 2025, custaram R\$\s86,5 bilhões/);
    await p.click('#o-barras li:first-child button'); assert.equal(await p.textContent('#o-titulo'), 'Justiça do Trabalho');
    await p.click('#o-todos'); assert.ok(await p.locator('#o-tipos li').count() >= 6 && !(await p.isVisible('#o-todos')), `${nome}: todos juntos`);
    // Emendas por cidade e por autor
    await p.selectOption('#q-uf', 'SP'); await p.waitForSelector('#q-cidade:not([disabled])');
    assert.ok(await p.locator('#q-cidade option').count() > 600, `${nome}: cidades de SP`);
    await p.selectOption('#q-cidade', 'Campinas'); await p.waitForSelector('#q-cidade-saida li');
    assert.match(await p.textContent('#q-cidade-saida .leitura'), /^Campinas recebeu R\$\s\d+ mi de emendas/);
    await p.locator('#q-autor').scrollIntoViewIfNeeded();
    await p.waitForFunction(() => document.querySelectorAll('#q-autor option').length > 500);
    await p.selectOption('#q-autor', 'Bancada: Ceará'); await p.waitForSelector('#q-autor-saida li');
    assert.match(await p.textContent('#q-autor-saida'), /reservados em \d{4}.*Fortaleza \(CE\)/);
    // Fontes, certeza e tabela de conferência
    assert.ok(await p.locator('.fontes tbody tr').count() >= 10 && await p.locator('#m-comparacao tbody tr').count() >= 8, `${nome}: fontes e conferência`);
    assert.match(await p.textContent('#metodo'), /dividido pela média do IPCA/);
    assert.match(await p.textContent('.aviso-capa'), /não é consultoria tributária/);
    assert.ok(await p.locator('.aviso-capa').evaluate((n) => n.getBoundingClientRect().top < innerHeight), `${nome}: aviso da capa na primeira tela`);
    assert.equal(await p.locator('#m-certeza li').count(), 6); assert.equal(await p.locator('#legenda-certeza li').count(), 6);
    assert.equal(await p.locator('.secao .origem').count(), 11, `${nome}: data e origem no topo de cada parte`);
    assert.ok(await p.locator('.selo.estimado').count() >= 4, `${nome}: estimativas marcadas`);
    // A ordem da página é a do menu, e cada parte de dados diz como ler e que cuidado ter
    const ordem = await p.evaluate(() => [...new Set([...document.querySelectorAll('.secao')].map((s) => (s.querySelector('.nesta-parte a') ?? { hash: `#${s.id}` }).hash))]);
    assert.deepEqual(ordem, await p.$$eval('#menu-secoes a', (n) => n.map((a) => a.hash)), `${nome}: seções na ordem do menu`);
    assert.equal(await p.locator('.secao .guia').count(), 9, `${nome}: como ler e cuidado`);
    assert.ok(await p.locator('details > .rolar + button').count() >= 8, `${nome}: CSV nas tabelas`);
    await p.fill('#f-busca', ''); await p.click('#f-ano button:nth-of-type(1)'); await p.click('#f-sentido button:nth-of-type(1)'); await p.check('#f-certo');
    assert.equal(await p.locator('#lista .selo:not(.definido, .data, .parcial)').count(), 0, `${nome}: só o definido`); assert.match(p.url(), /certo=1/);
    const cbs = await p.locator('#lista li', { hasText: 'CBS, o novo imposto federal' }).first().textContent();
    assert.match(cbs, /Regra definida.*Data pode mudar.*plenário do STF ainda vai julgar/s, `${nome}: regra e data têm certezas separadas`);
    await p.selectOption('#u-uf', 'MA'); assert.match(await p.textContent('#u-fonte'), /não abriu para nós/);
    await p.click('#c-acoes-f button:nth-of-type(2)');
    await p.evaluate(() => { document.querySelectorAll('details').forEach((x) => { x.open = true; }); });
    await p.evaluate(axe);
    const falhas = await p.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`));
    assert.deepEqual(falhas, [], `${nome}: acessibilidade`);
    assert.ok(!/NaN|undefined|null/.test(await p.innerText('body')), `${nome}: texto quebrado`);
    assert.deepEqual(erros, [], nome);
    if (nome === 'claro') { // Endereço compartilhado abre com os filtros
      await p.goto(`${url}?ano=2026&direcao=desce&quem=pessoas`); await p.waitForSelector('#t-cartao svg');
      assert.equal(await p.locator('#f-ano [aria-pressed=true]').textContent(), 'Já mudou em 2026');
      assert.ok(await p.locator('#lista .desce').count() && !(await p.locator('#lista .sobe').count()));
    }
    if (nome === 'claro') { // Um arquivo que falha derruba só a seção dele
      await p.route('**/estados.json', (r) => r.abort()); await p.goto(url); await p.waitForSelector('#t-cartao svg');
      assert.match(await p.textContent('#estados .sub'), /não carregou/); assert.ok(await p.locator('#o-barras li').count() === 14);
      await p.unroute('**/estados.json');
      await p.goto(`${url}?salario=5.000&dep=1#salario`); await p.waitForSelector('#s-cartoes .cartao');
      assert.equal(await p.inputValue('#s-valor'), '5.000');
      assert.equal(await p.inputValue('#s-dep'), '1');
      assert.match(await p.textContent('#s-cartoes'), /R\$\s0,00/);
      await p.goto(`${url}?conta=6.000&uf=SP&carro=50.000&compras=2.000#conta`); await p.waitForSelector('#p-saida .cartao');
      assert.match(await p.textContent('#p-saida'), /385,10/);
      assert.equal(await p.locator('#p-copiar').isVisible(), true);
      assert.equal(await p.locator('#p-ver').isVisible(), false, 'computador: resultado já fica abaixo da conta');
      await p.goto(`${url}?ano=2026&direcao=sobe&salario=5.000#impostos`); await p.waitForSelector('#t-cartao svg');
      assert.match(p.url(), /ano=2026/); assert.match(p.url(), /salario=5\.000/);
      await p.fill('#s-valor', 'abc'); assert.equal(await p.locator('#s-copiar').isVisible(), false);
      await p.route('**/contas.json', (r) => r.abort()); await p.goto(url); await p.waitForSelector('#falha-dados:not([hidden])');
      assert.match(await p.innerText('#falha-dados'), /não carregaram/);
      assert.match(await p.textContent('#gastos .sub'), /não carregou/);
      assert.match(await p.textContent('#r-grafico'), /não carregou/);
      await p.setViewportSize({ width: 390, height: 844 }); await p.click('#menu-btn');
      assert.ok(await p.locator('#menu-secoes a').first().isVisible(), `${nome}: sem os dados, o menu ainda abre`);
      await p.click('#busca-btn'); await p.fill('#g-busca', 'ipva'); assert.match(await p.textContent('#g-resultados'), /busca não carregou/);
    }
    console.log('ok', nome, `(${total} mudanças em 2027)`);
    await p.close();
  };
  const computador = async () => {
  const largo = await nav.newPage({ viewport: { width: 1280, height: 900 } });
  await largo.goto(url); await largo.waitForSelector('#t-cartao svg');
  assert.equal(await largo.locator('#menu-btn').isVisible(), false, 'computador: menu de seções recolhido');
  assert.equal(await largo.locator('#menu-secoes > a').count(), 5, 'computador: cinco partes no menu');
  assert.equal(await largo.locator('#menu-secoes > a[href="#impostos"]').isVisible(), true, 'computador: impostos à vista');
  assert.deepEqual(await largo.locator('.topo button').evaluateAll((ns) => ns.filter((n) => n.offsetParent).map((n) => n.id)), ['busca-btn', 'tema-btn'], 'computador: à direita, só os ícones de busca e tema');
  assert.ok(await largo.locator('#datas-capa').evaluate((n) => n.getBoundingClientRect().bottom < innerHeight && /Gastos até/.test(n.textContent)), 'computador: datas da capa na primeira tela');
  // A barra é sempre a mesma: mesma altura, mesmo lugar e mesmos itens, no alto, no meio e depois de abrir um link
  const barra = (p) => p.evaluate(() => { const r = document.querySelector('.topo').getBoundingClientRect(); return [r.top, r.height, [...document.querySelectorAll('.topo :is(a, input, button)')].filter((n) => n.offsetParent).length]; });
  const noAlto = await barra(largo);
  assert.ok(noAlto[1] < 64, 'computador: cabeçalho em uma linha');
  assert.ok(await largo.evaluate(() => { const r = document.querySelector('#menu-secoes').getBoundingClientRect(); return Math.abs((r.left + r.right) / 2 - document.documentElement.clientWidth / 2) < 3; }), 'computador: categorias no centro');
  await largo.mouse.move(640, 500);
  for (const passo of [1500, 3000, -400]) {
    await largo.mouse.wheel(0, passo); await largo.waitForTimeout(250);
    assert.deepEqual(await barra(largo), noAlto, 'computador: cabeçalho igual ao rolar');
  }
  await largo.click('#busca-btn');
  assert.equal(await largo.evaluate(() => document.activeElement.id), 'g-busca', 'computador: a busca abre pronta para digitar');
  assert.equal((await barra(largo))[1], noAlto[1], 'computador: abrir a busca não muda a altura da barra');
  await largo.fill('#g-busca', 'campinas'); await largo.waitForSelector('#g-resultados button');
  assert.ok(await largo.locator('#g-resultados button').first().evaluate((x) => { const r = x.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }), 'computador: busca funciona no meio da página');
  await largo.fill('#g-busca', ''); await largo.keyboard.press('Escape');
  assert.deepEqual(await largo.evaluate(() => [document.activeElement.id, !!document.querySelector('#g-busca').offsetParent]), ['busca-btn', false], 'computador: Escape fecha a busca e volta ao ícone');
  // Cada tema vale para a tela inteira: no claro, barra e capa também são claras
  // Botão principal, ação e escolha têm de ser diferentes à vista, e todos reagem ao mouse
  const botoes = await largo.evaluate(() => ['.atalhos a', '.atalhos a + a', '#f-csv', '#filtros .grupo [aria-pressed="false"]', '#filtros .grupo [aria-pressed="true"]'].map((s) => { const c = getComputedStyle(document.querySelector(s)); return { fundo: c.backgroundColor, borda: c.borderTopColor, canto: c.borderRadius }; }));
  assert.equal(new Set(botoes.map((b) => b.canto)).size, 1, 'botões: mesmo canto');
  assert.equal(new Set([botoes[0], botoes[2], botoes[3]].map((b) => b.fundo)).size, 3, 'botões: principal, ação e escolha com fundos diferentes');
  assert.equal(botoes[1].fundo, botoes[2].fundo, 'botões: um principal só na capa');
  assert.notEqual(botoes[3].fundo, botoes[4].fundo, 'botões: opção ligada diferente da desligada');
  await largo.locator('#f-csv').hover();
  assert.notEqual(await largo.locator('#f-csv').evaluate((n) => getComputedStyle(n).backgroundColor), botoes[2].fundo, 'botões: reagem ao mouse');
  await largo.evaluate(() => scrollTo(0, 0));
  const luz = () => largo.evaluate(() => ['.topo', '.capa', 'body'].map((s) => { const [r, g, b] = getComputedStyle(document.querySelector(s)).backgroundColor.match(/[\d.]+/g).map(Number); return (r * 299 + g * 587 + b * 114) / 1000; }));
  await largo.emulateMedia({ colorScheme: 'light' });
  assert.ok((await luz()).every((v) => v > 225), 'tema claro: barra, capa e página claras');
  await largo.emulateMedia({ colorScheme: 'dark' });
  assert.ok((await luz()).every((v) => v < 50), 'tema escuro: barra, capa e página escuras');
  await largo.emulateMedia({ colorScheme: null });
  // Tema: troca, fica guardado e volta a seguir o aparelho
  const fundo = () => largo.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const claro = await fundo();
  await largo.click('#tema-btn');
  const escuro = await fundo();
  assert.notEqual(claro, escuro, 'tema: o botão troca as cores');
  assert.equal(await largo.getAttribute('#tema-btn', 'aria-label'), 'Usar tema claro', 'tema: o botão diz o que faz');
  await largo.reload(); await largo.waitForSelector('#t-cartao svg');
  assert.equal(await fundo(), escuro, 'tema: a escolha fica guardada');
  await largo.click('#tema-btn');
  assert.deepEqual([await fundo(), await largo.evaluate(() => localStorage.getItem('tema'))], [claro, null], 'tema: volta a seguir o aparelho');
  await largo.evaluate(() => scrollTo(0, 0));
  // Notebook com zoom de 150% ainda mostra as cinco partes; abaixo de 56em, vira menu. Nada se encosta
  for (const [width, menu] of [[1280, false], [910, false], [896, false], [895, true]]) {
    await largo.setViewportSize({ width, height: 800 });
    assert.equal(await largo.locator('#menu-btn').isVisible(), menu, `cabeçalho em ${width}`);
    if (!menu) assert.ok(await largo.evaluate(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return r('.marca-nome').right + 12 <= r('#menu-secoes').left && r('#menu-secoes').right + 12 <= r('.acoes-topo').left && r('.topo').height < 70; }), `cabeçalho em ${width}: uma linha, com espaço`);
  }
  await largo.setViewportSize({ width: 1280, height: 800 });
  await largo.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  assert.ok(await largo.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#menu-secoes > a, #busca-btn, #tema-btn')].every((n) => n.getBoundingClientRect().right <= innerWidth)), 'computador: cabeçalho cabe com a letra em dobro');
  await largo.evaluate(() => { document.documentElement.style.fontSize = ''; });
  await largo.click('#menu-secoes a[href="#metodo"]');
  await largo.waitForFunction(() => document.activeElement?.textContent?.startsWith('Metodologia'));
  await largo.evaluate(() => scrollTo(0, 0));
  await largo.click('#menu-secoes a[href="#metodo"]');
  await largo.waitForFunction(() => document.activeElement?.textContent?.startsWith('Metodologia') && document.querySelector('#metodo h2').getBoundingClientRect().top < innerHeight);
  await largo.click('#menu-secoes a[href="#gastos"]');
  await largo.waitForFunction(() => document.querySelector('#menu-secoes a[href="#gastos"]')?.getAttribute('aria-current') === 'true');
  assert.equal(await largo.locator('#governos .nesta-parte a[href="#poderes"]').isVisible(), true, 'computador: poderes dentro de gastos');
  await largo.locator('#estados').scrollIntoViewIfNeeded();
  await largo.waitForFunction(() => document.querySelector('#menu-secoes a[href="#impostos"]')?.getAttribute('aria-current') === 'true');
  assert.equal(await largo.locator('#estados .nesta-parte a[href="#estados"]').getAttribute('aria-current'), 'true', 'computador: estados marca impostos');
  await largo.close();
  };
  // Como visitante, no computador e no celular: busca, listas que abrem, link da cidade e do estado
  const telas = { computador: { viewport: { width: 1280, height: 800 } }, celular: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } };
  const visitante = async ([nome, opc]) => {
    const p = await nav.newPage(opc);
    await p.goto(url); await p.waitForSelector('#t-cartao svg');
    assert.ok(await p.locator('.capa a[href="#conta"]').evaluate((n) => n.getBoundingClientRect().bottom < innerHeight * 0.75), `${nome}: simuladores logo na abertura`);
    await p.click('#s-valor'); await p.keyboard.type('3500');
    assert.equal(await p.inputValue('#s-valor'), '3500', `${nome}: digitar no salário troca o valor do exemplo`);
    await p.evaluate(() => scrollTo(0, 0));
    const procurar = async (q) => {
      if (!(await p.locator('#g-busca').isVisible())) await p.click('#busca-btn');
      await p.fill('#g-busca', ''); await p.waitForFunction(() => document.querySelector('#g-resultados').hidden);
      await p.fill('#g-busca', q);
      await p.waitForFunction(() => { const l = document.querySelector('#g-resultados'); return !l.hidden && !l.textContent.includes('Procurando'); });
      return p.locator('#g-resultados li button').first().evaluate((b) => b.firstChild.textContent);
    };
    for (const [q, espera] of [['rj', 'Rio de Janeiro'], ['ipva sp', 'São Paulo'], ['mei', 'Limite do MEI'], ['perdão mei', 'Limite do MEI'], ['ir', 'Calculadora do imposto no salário'], ['stf', 'Justiça, Congresso e Ministério Público'], ['arroz', 'CBS em cada compra'], ['pix', 'Boatos sobre impostos'], ['divida', 'Dívida e déficit do governo'],
      ['cerveja', 'Imposto Seletivo por produto'], ['aposentadoria', 'Para onde vai o dinheiro'], ['campinnas', 'Campinas'], ['nikolas', 'Nikolas Ferreira'], ['shein', '"Taxa das blusinhas"'], ['supermercado', 'CBS em cada compra'], ['quando começa a cbs?', 'Calendário da reforma tributária'], ['quanto vou pagar de ipva', 'ICMS e IPVA por estado'], ['minha cidade', 'Emendas parlamentares'], ['bitcoin', 'O que ainda não está aqui'], ['a gasolina vai subir?', 'ICMS da gasolina'], ['sou mei, quanto vou pagar', 'Limite do MEI'], ['deputado do meu estado', 'Emendas parlamentares'], ['cartao corporativo', 'Cartão corporativo']]) assert.equal(await procurar(q), espera, `${nome}: busca "${q}"`);
    await p.locator('#g-resultados li button').first().click();
    // O foco no título é o último passo da navegação: antes dele a página ainda pode rolar
    await p.waitForFunction(() => { const c = document.querySelector('#cartao'), y = c.getBoundingClientRect().top; return y >= 0 && y < 200 && c.contains(document.activeElement); });
    // Tocar numa barra mostra o gráfico dela na tela, sem perder o lugar na lista
    for (const x of ['r', 'g', 'o']) {
      const barra = p.locator(`#${x}-barras button`).nth(6), item = await barra.locator('.nome').evaluate((n) => n.firstChild.textContent);
      await barra.evaluate((n) => n.scrollIntoView({ block: 'center' }));
      await barra.click();
      await p.waitForFunction((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, `#${x}-titulo`, { timeout: 5000 });
      assert.equal((await p.textContent(`#${x}-titulo`)).trim(), item.trim(), `${nome}: gráfico de ${item}`);
      if (await p.locator('.volta').count()) {
        await p.locator('.volta').click();
        await p.waitForFunction((s) => { const n = document.querySelector(s), r = n.getBoundingClientRect(); return n === document.activeElement && r.top >= 0 && r.bottom <= innerHeight; }, `#${x}-barras [aria-pressed="true"]`, { timeout: 5000 });
      } else assert.ok(await p.locator(`#${x}-barras [aria-pressed="true"]`).evaluate((n) => n === document.activeElement), `${nome}: foco fica na barra escolhida`);
    }
    await p.evaluate(() => new Promise((ok) => { let y = -1, n = 0; const t = setInterval(() => { n = scrollY === y ? n + 1 : 0; y = scrollY; if (n > 4) { clearInterval(t); ok(); } }, 50); })); // a volta à lista rola aos poucos
    assert.ok(await p.locator('input:not([type="checkbox"]), select').evaluateAll((ns) => ns.every((n) => parseFloat(getComputedStyle(n).fontSize) >= 16)), `${nome}: campos sem zoom automático no iPhone`);
    for (const id of ['#lista-mais', '#g-mais', '#c-mais']) {
      const meio = () => p.locator(id).evaluate((n) => { n.scrollIntoView({ block: 'center' }); return [scrollY, n.getBoundingClientRect().top]; });
      const [y] = await meio();
      await p.click(id); await p.waitForTimeout(250);
      const depois = await p.evaluate(() => scrollY);
      assert.ok(Math.abs(depois - y) < 3, `${nome}: ${id} abre sem tirar a página do lugar (de ${y} para ${depois})`);
      const [, alto] = await meio();
      await p.click(id); await p.waitForTimeout(250);
      assert.ok(Math.abs(await p.locator(id).evaluate((n) => n.getBoundingClientRect().top) - alto) < 3, `${nome}: ${id} fecha com o botão no lugar`);
    }
    await p.selectOption('#u-uf', 'MG');
    await p.selectOption('#q-uf', 'SP'); await p.waitForSelector('#q-cidade:not([disabled])');
    await p.selectOption('#q-cidade', 'Campinas'); await p.waitForSelector('#q-cidade-saida .leitura');
    const lido = await p.textContent('#q-cidade-saida .leitura');
    await p.reload(); await p.waitForSelector('#q-cidade-saida .leitura');
    assert.equal(await p.textContent('#q-cidade-saida .leitura'), lido, `${nome}: a cidade volta ao recarregar`);
    assert.equal(await p.inputValue('#u-uf'), 'MG', `${nome}: o estado volta ao recarregar`);
    await p.goto(`${url}?cidade=SP:Atlantida&estado=XX`); await p.waitForSelector('#q-cidade:not([disabled])', { state: 'attached' });
    assert.equal(await p.inputValue('#u-uf') + await p.inputValue('#q-cidade'), 'SP', `${nome}: endereço errado abre o padrão`);
    for (const id of ['salario', 'governos', 'gastos', 'divida', 'cortes', 'transparencia', 'metodo', 'cartao', 'fora']) {
      await p.goto('about:blank'); await p.goto(`${url}#${id}`); await p.waitForSelector('#t-cartao svg', { state: 'attached' }); await p.waitForSelector('#m-comparacao tbody tr', { state: 'attached' });
      await p.waitForTimeout(300);
      const topo = await p.locator(`#${id}`).evaluate((n) => n.getBoundingClientRect().top - document.querySelector('.topo').offsetHeight);
      assert.ok(topo >= 0 && topo < 40, `${nome}: link para #${id} abre na seção (${Math.round(topo)}px abaixo do cabeçalho)`);
    }
    await p.close();
    console.log('ok visitante', nome);
  };
  const celularPequeno = async () => {
  // No celular pequeno, escolher na busca leva à resposta, sem precisar rolar
  const pequeno = await nav.newPage({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true });
  for (const [q, resposta] of [['contagem', '#q-cidade-saida .leitura'], ['nikolas', '#q-autor-saida'], ['bahia', '#u-cartoes']]) {
    await pequeno.goto('about:blank'); await pequeno.goto(url); await pequeno.waitForSelector('#t-cartao svg', { state: 'attached' });
    await pequeno.click('#busca-btn'); await pequeno.fill('#g-busca', q); await pequeno.waitForFunction((x) => document.querySelector('#g-resultados button')?.innerText.toLowerCase().includes(x), q);
    await pequeno.locator('#g-resultados button').first().click(); await pequeno.waitForFunction((s) => document.querySelector(s)?.innerText, resposta); await pequeno.waitForTimeout(400);
    const [alto, tela, barra] = await pequeno.evaluate((s) => [document.querySelector(s).getBoundingClientRect().top, innerHeight, document.querySelector('.topo').offsetHeight], resposta);
    assert.ok(alto >= barra && alto < tela - 80, `busca por ${q}: a resposta aparece na tela (${Math.round(alto)} de ${tela})`);
  }
  // Cada linha da capa abre o seu cartão, com data e fonte à vista
  await pequeno.goto('about:blank'); await pequeno.goto(url); await pequeno.waitForSelector('.placar li a');
  const esperados = await pequeno.evaluate(async () => { const m = await (await fetch('dados/mudancas.json')).json(); return Object.fromEntries(m.mudancas.filter((x) => x.ano === 2027 && x.placar).map((x) => [x.placar[0], x.titulo])); });
  assert.equal(await pequeno.locator('.placar li a').count(), 8);
  for (const linha of await pequeno.locator('.placar li a').all()) {
    const nome = (await linha.locator('span').textContent()).replace(/\s/g, ' '); await linha.click(); await pequeno.waitForTimeout(250);
    const [titulo, alto] = await pequeno.evaluate(() => { const c = document.querySelector('#lista > li'); return [c.querySelector('h3, h4').textContent.replace(/\s/g, ' '), c.getBoundingClientRect().top]; });
    assert.equal(titulo, esperados[nome], `capa: ${nome} abre o seu cartão`); assert.ok(alto > 40 && alto < 260, `capa: ${nome} deixa o cartão na tela (${Math.round(alto)})`);
  }
  // Voltar traz a capa com a lista inteira; avançar traz o cartão; o endereço da linha abre o cartão em outra aba
  const quantas = () => pequeno.textContent('#contagem');
  await pequeno.goto('about:blank'); await pequeno.goto(url); await pequeno.waitForSelector('.placar li a');
  const gasolina = pequeno.locator('.placar li a', { hasText: 'gasolina' }), endereco = await gasolina.getAttribute('href');
  await gasolina.click(); await pequeno.waitForFunction(() => document.querySelector('#contagem').textContent === '1 mudança');
  await pequeno.goBack(); await pequeno.waitForFunction(() => document.querySelector('#contagem').textContent !== '1 mudança'); assert.equal(await pequeno.inputValue('#f-busca'), '');
  await pequeno.goForward(); await pequeno.waitForFunction(() => document.querySelector('#contagem').textContent === '1 mudança'); assert.equal(await pequeno.textContent('#lista h3, #lista h4'), 'ICMS da gasolina');
  await pequeno.goto('about:blank'); await pequeno.goto(new URL(endereco, url).href); await pequeno.waitForSelector('#lista > li'); assert.equal(await quantas(), '1 mudança', 'capa: a linha aberta em outra aba mostra o seu cartão');
  // Sem mouse, o botão não fica aceso depois do toque, e o item de tema tem a mesma letra dos outros do menu
  await pequeno.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  const fundoMenu = () => pequeno.locator('#menu-btn').evaluate((n) => getComputedStyle(n).backgroundColor), apagado = await fundoMenu();
  await pequeno.tap('#menu-btn');
  assert.equal(new Set(await pequeno.evaluate(() => [...document.querySelectorAll('#menu-secoes > *')].map((n) => getComputedStyle(n).fontWeight))).size, 1, 'menu: itens com o mesmo peso');
  await pequeno.tap('#menu-btn'); await pequeno.waitForTimeout(100);
  assert.equal(await fundoMenu(), apagado, 'menu fechado: botão apagado depois do toque');
  // Alto contraste do sistema: barra, legenda e filtro ligado continuam visíveis
  await pequeno.emulateMedia({ forcedColors: 'active' });
  const corDeFundo = (s) => pequeno.evaluate((x) => getComputedStyle(document.querySelector(x)).backgroundColor, s);
  assert.notEqual(await corDeFundo('#gastos .barras .cheia'), await corDeFundo('body'), 'alto contraste: as barras aparecem');
  assert.notEqual(await corDeFundo('#f-ano button[aria-pressed="true"]'), await corDeFundo('#f-ano button[aria-pressed="false"]'), 'alto contraste: o filtro ligado se distingue');
  assert.notEqual(await corDeFundo('#t-legenda li:nth-child(1) i'), await corDeFundo('#t-legenda li:nth-child(2) i'), 'alto contraste: a legenda tem as cores');
  // Escolher uma área, trocar o ano e só então tocar em "Voltar à lista": a volta ainda funciona
  await pequeno.emulateMedia({ forcedColors: 'none', reducedMotion: 'reduce' });
  const falhas = []; pequeno.on('pageerror', (e) => falhas.push(e.message));
  await pequeno.locator('#gastos .barras button').nth(2).click(); await pequeno.waitForSelector('#gastos .volta');
  const ano = pequeno.locator('#gastos select').first(); await ano.selectOption({ index: 1 }); await pequeno.waitForTimeout(150);
  await pequeno.locator('#gastos .volta').first().click(); await pequeno.waitForTimeout(250);
  assert.deepEqual(falhas, [], 'voltar à lista depois de trocar o ano'); assert.ok(await pequeno.evaluate(() => !!document.activeElement.closest('#gastos .barras')), 'voltar à lista: o foco chega à lista');
  // A imagem baixada se explica sozinha: título, o que mede, legenda, fonte e endereço do site
  await pequeno.evaluate(() => { window.escritos = []; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { window.escritos.push(t); return f.call(this, t, ...r); }; });
  for (const [g, partes] of [['#t-emendas', [...(await pequeno.locator('#selo-t-emendas').allTextContents()), 'Emendas parlamentares', 'bilhões de reais', 'De relator', 'Portal da Transparência']], ['#v-divida', ['Tamanho da dívida', 'porcentagem do PIB', 'Banco Central']], ['#o-grafico', ['Congresso', 'Tesouro Nacional']]]) {
    await pequeno.evaluate(() => { window.escritos.length = 0; });
    const [arquivo] = await Promise.all([pequeno.waitForEvent('download'), pequeno.locator(`${g} ~ button[data-imagem]`).first().click()]);
    assert.match(arquivo.suggestedFilename(), /\.png$/);
    const texto = (await pequeno.evaluate(() => window.escritos.join(' ')));
    for (const parte of [...partes, new URL(url).host]) assert.ok(texto.includes(parte), `imagem de ${g} traz "${parte}": ${texto}`);
  }
  await pequeno.close(); console.log('ok busca leva à resposta');
  };
  const girar = async () => {
  // Girar o celular não tira a pessoa do lugar, e letra em 200% não cria rolagem para o lado
  const giro = await nav.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await giro.goto(url); await giro.waitForSelector('#t-cartao svg');
  // Com 60 ms: quem gira logo depois de rolar
  for (const [id, pausa] of ['estados', 'gastos', 'transparencia', 'metodo'].flatMap((x) => [[x, 350], [x, 60]])) {
    await giro.setViewportSize({ width: 390, height: 844 }); await giro.waitForTimeout(350);
    await giro.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await giro.waitForTimeout(350);
    await giro.evaluate((x) => { const n = document.getElementById(x); scrollTo({ top: scrollY + n.getBoundingClientRect().top + 700, behavior: 'instant' }); }, id); await giro.waitForTimeout(pausa);
    await giro.setViewportSize({ width: 844, height: 390 }); await giro.waitForTimeout(500);
    assert.ok(await giro.evaluate((x) => { const r = document.getElementById(x).getBoundingClientRect(); return r.top < 120 && r.bottom > 100; }, id), `girar o celular em ${id} ${pausa} ms depois de rolar mantém a seção`);
  }
  await giro.setViewportSize({ width: 390, height: 844 }); await giro.addStyleTag({ content: 'html { font-size: 200% !important }' }); await giro.waitForTimeout(300);
  assert.equal(await giro.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'letra em 200% cabe na tela');
  await giro.close(); console.log('ok girar e letra grande');

  };
  const semJavaScript = async () => {
  // Quem lê sem JavaScript (buscadores, leitores automáticos) recebe a abertura e as datas, e nenhum aviso de falha
  const cru = await nav.newPage({ javaScriptEnabled: false }), pronta = await nav.newPage();
  await cru.goto(url); await pronta.goto(url); await pronta.waitForSelector('#t-cartao svg');
  const semJs = await cru.content();
  assert.ok(!/Não foi possível|não carregou|não carregaram|Carregando|Nenhum programa/.test(semJs), 'sem JavaScript: sem aviso de falha na página');
  for (const id of ['#lede', '#datas-capa', '#placar-sobe', '#placar-desce', '#placar-resto']) assert.equal(await cru.textContent(id), await pronta.textContent(id), `sem JavaScript: ${id} igual ao da página pronta (rode scripts/escrever_pagina.py)`);
  const datas = (p) => p.locator('[class^="d-"], [class^="mes-"], .ano-atual').evaluateAll((ns) => ns.map((n) => `${n.className}: ${n.textContent}`));
  const escritas = await datas(cru);
  assert.ok(escritas.length > 20 && escritas.every((t) => /\d{4}$/.test(t)), 'sem JavaScript: nenhuma data vazia');
  assert.deepEqual(escritas, await datas(pronta), 'sem JavaScript: datas iguais às da página pronta');
  const conf = JSON.parse(fs.readFileSync(path.join(__dirname, '../site/dados/conferencia.json')));
  assert.match(await cru.textContent('#m-situacao'), new RegExp(`${conf.testes} aprovados.*${conf.itens.length} de ${conf.itens.length}`), 'situação dos dados igual à última conferência');
  assert.equal(await pronta.locator('#m-comparacao tbody tr').count(), conf.itens.length, 'tabela de comparação completa');
  await pronta.clock.setFixedTime(new Date('2027-06-01T12:00:00')); await pronta.reload(); await pronta.waitForSelector('#m-atraso:not([hidden])');
  assert.match(await pronta.textContent('#m-atraso'), /parados há \d+ dias/, 'aviso quando a atualização para');
  for (const width of [390, 1280]) {
    await cru.setViewportSize({ width, height: 800 });
    for (const b of ['#menu-btn', '#busca-btn', '#g-busca', '#tema-btn']) assert.equal(await cru.isVisible(b), false, `sem JavaScript ${width}: ${b} não aparece, porque não funcionaria`);
    assert.equal(await cru.locator('#menu-secoes a:visible').count(), 5, `sem JavaScript ${width}: categorias à vista`);
  }
  // Rede lenta: o toque dado antes de o código chegar vale, e o que foi digitado antes dos dados é procurado depois
  const lenta = await nav.newPage({ viewport: { width: 390, height: 844 } });
  const segurar = (ms) => async (r) => { await new Promise((ok) => setTimeout(ok, ms)); await r.continue(); };
  await lenta.route('**/js/app.js', segurar(700)); await lenta.route('**/dados/*.json', segurar(1500));
  await lenta.goto(`${url}#estados`, { waitUntil: 'commit' }); await lenta.locator('#busca-btn').click(); await lenta.waitForSelector('#g-busca:visible');
  await lenta.fill('#g-busca', 'gasolina'); assert.match(await lenta.textContent('#g-resultados'), /Carregando a busca/);
  await lenta.waitForSelector('#g-resultados button'); assert.match(await lenta.textContent('#g-resultados'), /ICMS da gasolina/);
  assert.equal(await lenta.evaluate(() => document.activeElement.id), 'g-busca', 'rede lenta: a chegada dos dados não tira a pessoa da busca');
  await lenta.close();
  // A internet cai no meio: o aviso traz como tentar de novo, e o foco não se perde
  const semRede = await nav.newPage(); let caiu = true;
  await semRede.route(/dados\/(cidades\/|emendas\.json)/, (r) => (caiu ? r.abort() : r.continue()));
  await semRede.goto(url); await semRede.waitForSelector('#t-cartao svg');
  await semRede.locator('#q-autor').focus(); await semRede.waitForSelector('#q-autor-saida .erro + button');
  await semRede.selectOption('#q-uf', 'CE'); await semRede.waitForSelector('#q-cidade-saida .erro + button');
  await semRede.click('#q-cidade-saida button'); await semRede.waitForFunction(() => document.activeElement?.matches('#q-cidade-saida .erro + button'));
  caiu = false;
  await semRede.click('#q-cidade-saida button'); await semRede.waitForSelector('#q-cidade:not([disabled]):focus');
  await semRede.click('#q-autor-saida button'); await semRede.waitForFunction(() => document.activeElement?.id === 'q-autor' && document.activeElement.options.length > 500);
  assert.equal(await semRede.locator('#q-cidade-saida .erro, #q-autor-saida .erro').count(), 0, 'a rede voltou: some o aviso');
  await semRede.close();
  const depois = await nav.newPage();
  await depois.clock.setFixedTime(new Date('2027-04-15T12:00:00-03:00')); await depois.goto(url); await depois.waitForSelector('#t-cartao svg'); await depois.click('#lista-mais');
  const vale = (nome) => depois.locator('#lista li', { hasText: nome }).first().locator('dl').textContent();
  for (const nome of ['CBS, o novo imposto federal', 'ICMS geral em Sergipe']) assert.match(await vale(nome), /a data chegou; confirme na fonte/, `${nome}: não afirma que já vale`);
  assert.match(await vale('ICMS da gasolina'), /já vale/); await depois.close();
  await pronta.emulateMedia({ media: 'print', colorScheme: 'dark' });
  assert.equal(await pronta.locator('.atalhos').isVisible(), false, 'impressão: sem botões, que no papel não levam a nada');
  assert.deepEqual(await pronta.evaluate(() => ['.capa h1', '.capa .lede', '.capa .nota', '#placar-sobe'].map((s) => getComputedStyle(document.querySelector(s)).color)), Array(4).fill('rgb(26, 26, 26)'), 'impressão: texto da capa escuro');
  // O navegador não imprime fundos: sem o aviso no estilo, sumiam as barras e as cores da legenda
  assert.deepEqual(await pronta.evaluate(() => ['.barras .cheia', '.barras .oca', '.legenda i'].map((s) => getComputedStyle(document.querySelector(s)).printColorAdjust)), Array(3).fill('exact'), 'impressão: barras e legenda com cor');
  assert.deepEqual(await pronta.evaluate(() => [...document.querySelectorAll('main button')].filter((b) => b.checkVisibility() && !b.closest('.barras') && b.getAttribute('aria-pressed') !== 'true').map((b) => b.textContent)), [], 'impressão: nenhum botão sem uso no papel');
  await cru.close(); await pronta.close();
  console.log('ok sem JavaScript');
  };
  const tabletE320 = async () => {
  const tablet = await nav.newPage({ viewport: { width: 768, height: 1024 } });
  await tablet.goto(url); await tablet.waitForSelector('#t-cartao svg');
  assert.deepEqual(await tablet.locator('.topo button').evaluateAll((ns) => ns.filter((n) => n.offsetParent).map((n) => n.id)), ['busca-btn', 'menu-btn'], 'tablet: na barra, só busca e menu');
  assert.ok(await tablet.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'tablet: sem rolagem lateral');
  assert.ok(await tablet.locator('.topo').evaluate((n) => n.getBoundingClientRect().height < 64), 'tablet: cabeçalho em uma linha');
  // A capa é curta: no celular, o conteúdo começa antes da segunda tela acabar
  await tablet.setViewportSize({ width: 390, height: 844 });
  assert.ok(await tablet.locator('.capa').evaluate((n) => n.offsetHeight < innerHeight * 1.9), 'celular: capa curta');
  assert.equal(await tablet.locator('.placar li').count(), 8, 'capa: oito mudanças');
  assert.match(await tablet.textContent('#placar-resto'), /\d+ mudanças sobem ou começam, \d+ descem ou acabam e \d+ estão em aberto/, 'capa: conta de todas as mudanças');
  // A busca acha os assuntos do site pelas palavras que as pessoas usam
  await tablet.click('#busca-btn');
  for (const [q, nome] of [['cortes', 'Cortes no orçamento'], ['iptu', 'O que ainda não está aqui'], ['erro', 'Avisar um erro'], ['itcmd', 'Imposto sobre herança e doação'], ['desoneração', 'INSS patronal de 17 setores'], ['dependentes', 'Calculadora do imposto no salário'], ['simples', 'CBS em cada compra']]) {
    await tablet.fill('#g-busca', q);
    await tablet.waitForFunction((n) => document.querySelector('#g-resultados button')?.textContent.startsWith(n), nome, { timeout: 5000 });
  }
  // Escolher um imposto mostra o cartão dele no alto da tela, não só a seção
  await tablet.fill('#g-busca', 'itcmd');
  await tablet.waitForFunction(() => document.querySelector('#g-resultados button')?.textContent.startsWith('Imposto sobre herança'));
  await tablet.click('#g-resultados button');
  await tablet.waitForFunction(() => { const c = document.querySelector('#lista li h3'), y = c.getBoundingClientRect().top; return c.textContent === 'Imposto sobre herança e doação' && y > 60 && y < 260; });
  // E há saída para a lista inteira: pelo botão ao lado da contagem e pelo link da capa
  const contagem = () => tablet.textContent('#contagem');
  assert.equal(await contagem(), '1 mudança', 'busca: um cartão');
  await tablet.click('#f-limpar');
  const todas = await contagem();
  assert.match(todas, /^[2-9]\d mudanças$/, 'botão volta à lista inteira');
  assert.deepEqual([await tablet.isVisible('#f-limpar'), await tablet.inputValue('#f-busca'), new URL(tablet.url()).search], [false, '', ''], 'filtros limpos');
  await tablet.goto(`${url}?ano=2026&direcao=desce&certo=1&busca=renda`); await tablet.waitForSelector('#t-cartao svg');
  assert.notEqual(await contagem(), todas);
  await tablet.click('#ver-todas');
  assert.equal(await contagem(), todas, 'capa: "Ver todas" mostra todas, mesmo com filtro');
  // O clique num link leva o foco ao título um quadro depois: não pode tirá-lo de quem já entrou num campo
  await tablet.waitForTimeout(200);
  const focado = await tablet.evaluate(() => new Promise((ok) => {
    location.hash = '#gastos'; document.querySelector('#f-busca').focus();
    setTimeout(() => ok(document.activeElement.id), 300);
  }));
  assert.equal(focado, 'f-busca', 'o foco fica no campo em uso');
  // Fonte que não abriu aparece no próprio cartão, não só na metodologia
  const parcial = JSON.parse(fs.readFileSync(path.join(__dirname, '../site/dados/mudancas.json'))).mudancas.find((x) => x.parcial && x.ano === 2027);
  if (parcial) {
    await tablet.goto(`${url}?busca=${encodeURIComponent(parcial.titulo)}`); await tablet.waitForSelector('#t-cartao svg');
    assert.match(await tablet.textContent('#lista'), /Conferido em parte.*não abriu na última releitura/s, 'cartão: conferido em parte');
  }
  // Revisão de fora, com dado inventado só aqui: o cartão mostra o resultado, o escopo e os links, e a contagem anda
  await tablet.route('**/dados/mudancas.json', async (rota) => {
    const m = await (await rota.fetch()).json();
    m.mudancas[0].revisto = { quem: 'Pessoa de teste', data: '2027-01-10', conferiu: ['valor', 'data'], fonte: 'https://exemplo.gov.br/lei', resultado: 'confirmado', registro: 'https://github.com/exemplo/issues/1', depois: m.mudancas[0].depois };
    await rota.fulfill({ json: m });
  });
  await tablet.goto(url); await tablet.waitForSelector('#t-cartao svg');
  const revisto = tablet.locator('#lista .mudanca').first();
  assert.match(await revisto.textContent(), /Confirmada por Pessoa de teste \(identificação declarada\), de fora do projeto, em 10\/01\/2027\. Conferiu o valor e a data\. fonte consultada; registro público/, 'cartão: revisão de fora');
  assert.equal(await revisto.locator('a[href="https://github.com/exemplo/issues/1"]').count(), 1);
  assert.match(await tablet.textContent('#m-revisao'), /^1 das \d+ mudanças/);
  assert.match(await tablet.textContent('#revisao'), /declarados por quem revisou.*não confere diploma/, 'credencial é declarada, não certificada');
  await tablet.unroute('**/dados/mudancas.json');
  await tablet.goto(url); await tablet.waitForSelector('#t-cartao svg');
  // Em tela baixa, o botão Topo não cobre o menu aberto
  await tablet.setViewportSize({ width: 320, height: 256 });
  for (const y of [3000, 2800]) { await tablet.evaluate((v) => scrollTo(0, v), y); await tablet.waitForTimeout(150); }
  await tablet.waitForSelector('#ao-topo:not([hidden])');
  await tablet.click('#menu-btn');
  assert.equal(await tablet.evaluate(() => { const r = document.querySelector('#ao-topo').getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('#menu-secoes'); }), true, 'tela baixa: o botão Topo fica atrás do menu');
  await tablet.keyboard.press('Escape'); await tablet.evaluate(() => scrollTo(0, 0)); await tablet.waitForTimeout(200); await tablet.setViewportSize({ width: 768, height: 1024 }); await tablet.waitForTimeout(300);
  // O menu abre por cima: a página não se mexe, o foco entra nele e o Escape devolve ao botão
  const tituloEm = () => tablet.locator('h1').evaluate((x) => x.getBoundingClientRect().top);
  const antesDoMenu = await tituloEm();
  await tablet.click('#menu-btn');
  assert.equal(await tituloEm(), antesDoMenu, 'tablet: o menu não empurra a página');
  assert.equal(await tablet.evaluate(() => document.activeElement.getAttribute('href')), '#impostos', 'tablet: o foco entra no menu');
  await tablet.keyboard.press('Escape');
  assert.deepEqual(await tablet.evaluate(() => [document.activeElement.id, document.querySelector('#menu-btn').getAttribute('aria-expanded')]), ['menu-btn', 'false'], 'tablet: Escape fecha e volta ao botão');
  await tablet.click('#menu-btn');
  assert.equal(await tablet.locator('#menu-secoes a[href="#metodo"]').isVisible(), true, 'tablet: Metodologia no menu');
  assert.equal(await tablet.locator('#menu-secoes a[href="#gastos"]').isVisible(), true, 'tablet: gastos no menu');
  assert.equal(await tablet.locator('#menu-secoes > a').count(), 5, 'tablet: cinco partes no menu');
  assert.equal(await tablet.locator('#menu-secoes').evaluate((n) => n.scrollWidth <= n.clientWidth + 1), true, 'tablet: menu sem corte');
  await tablet.close();
  const estreito = await nav.newPage({ viewport: { width: 320, height: 700 } });
  await estreito.goto(url); await estreito.waitForSelector('#t-cartao svg');
  assert.ok(await estreito.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '320: sem rolagem lateral');
  assert.match(await estreito.locator('.marca').innerText(), /Impostos e gastos/);
  await estreito.evaluate(() => { document.body.style.fontFamily = '"DejaVu Sans", sans-serif'; });
  // Só com teclado: ao sair do menu ou da busca com Tab, o painel fecha e não cobre o que recebeu o foco
  for (const [botao, painel] of [['#menu-btn', '#menu-secoes'], ['#busca-btn', '#g-busca']]) {
    await estreito.evaluate(() => scrollTo(0, 0));
    await estreito.locator(botao).focus(); await estreito.keyboard.press('Enter');
    await estreito.locator(painel).waitFor({ state: 'visible' });
    if (painel === '#g-busca') await estreito.keyboard.type('ipva');
    for (let i = 0; i < 40 && await estreito.evaluate(() => Boolean(document.activeElement.closest('.topo'))); i++) await estreito.keyboard.press('Tab');
    assert.equal(await estreito.evaluate(() => Boolean(document.activeElement.closest('main, .capa'))), true, `320: Tab sai de ${painel}`);
    assert.equal(await estreito.locator(painel).isVisible(), false, `320: ${painel} fecha quando o foco sai dele`);
    assert.equal(await estreito.locator(botao).getAttribute('aria-expanded'), 'false', `320: ${botao} avisa que fechou`);
  }
  // Quem ouve a página ou copia o texto não pode receber "INSSobrigatória" nem "CuidadoNão"
  assert.deepEqual(await estreito.evaluate(() => [...document.querySelectorAll('.etiqueta, .guia dd')].filter((n) => n.previousSibling && !/\s$/.test(n.previousSibling.textContent)).map((n) => n.parentElement.textContent.slice(0, 60))), [], 'etiqueta ou aviso colado na palavra anterior');
  assert.deepEqual(await estreito.evaluate(() => [...document.querySelectorAll('[title]')].map((n) => n.title).filter((t) => /(cao|coes)\b|\bsaude\b/.test(t))), [], 'nome de programa sem acento');
  assert.ok(await estreito.locator('.topo').evaluate((n) => n.getBoundingClientRect().height < 64), '320: cabeçalho cabe com fonte mais larga');
  await estreito.evaluate(() => { document.body.style.fontFamily = ''; });
  assert.ok(await estreito.locator('.topo').evaluate((n) => n.getBoundingClientRect().height < 64), '320: cabeçalho em uma linha');
  await estreito.locator('#conta').scrollIntoViewIfNeeded();
  assert.equal(await estreito.locator('.marca').evaluate((n) => n.scrollWidth <= n.clientWidth + 1), true, '320: nome do site cabe com os três botões');
  await estreito.evaluate(() => scrollTo(0, 800));
  await estreito.waitForTimeout(100);
  await estreito.evaluate(() => scrollTo(0, 1200));
  await estreito.waitForTimeout(200);
  assert.equal(await estreito.locator('#ao-topo').isVisible(), false, '320: Topo não cobre os números de quem está descendo');
  await estreito.evaluate(() => scrollTo(0, 900));
  await estreito.waitForSelector('#ao-topo:not([hidden])');
  assert.equal(await estreito.locator('.topo #ao-topo').count(), 0, '320: topo fora do cabeçalho');
  const baixo = await nav.newPage({ viewport: { width: 360, height: 640 } });
  await baixo.goto(url); await baixo.waitForSelector('#t-cartao svg');
  await baixo.evaluate(() => scrollTo(0, 1500));
  await baixo.click('#menu-btn');
  await baixo.waitForTimeout(500);
  for (const w of [320, 344, 360, 390, 430]) {
    await baixo.setViewportSize({ width: w, height: 640 });
    for (const letra of ['', '"DejaVu Sans", sans-serif']) {
      await baixo.evaluate((f) => { document.body.style.fontFamily = f; }, letra);
      assert.ok(await baixo.evaluate(() => {
        const nome = document.querySelector('.marca-nome').getBoundingClientRect(), pais = document.querySelector('.marca-pais').getBoundingClientRect();
        return document.querySelector('.topo').offsetHeight < 64 && pais.height > 0 && nome.right <= document.querySelector('#busca-btn').getBoundingClientRect().left;
      }), `${w}: nome inteiro do site ao lado dos botões ${letra}`);
    }
    await baixo.evaluate(() => { document.body.style.fontFamily = ''; });
  }
  await baixo.setViewportSize({ width: 360, height: 640 });
  assert.equal(await baixo.getAttribute('#menu-btn', 'aria-label'), 'Fechar o menu', '360x640: menu aberto mostra como fechar');
  assert.equal(await baixo.locator('#tema-btn').evaluate((n) => { const r = n.getBoundingClientRect(); return r.height >= 44 && r.bottom <= innerHeight && n.innerText.startsWith('Usar tema'); }), true, '360x640: tema no fim do menu, com nome');
  assert.equal(await baixo.locator('#menu-secoes').evaluate((n) => n.classList.contains('aberto')), true, '360x640: menu abre com a página rolada');
  assert.equal(await baixo.locator('#menu-secoes').evaluate((n) => n.scrollWidth <= n.clientWidth + 1), true, '360x640: menu em uma coluna');
  await baixo.locator('#menu-secoes').evaluate((n) => { n.scrollTop = n.scrollHeight; });
  assert.equal(await baixo.locator('#menu-secoes a[href="#metodo"]').evaluate((n) => { const r = n.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), true, '360x640: Metodologia alcançável rolando o menu');
  await baixo.close();
  // Navegador de dentro de um aplicativo, com a tela mais baixa: cada atalho da capa deixa o campo à vista
  const app = await nav.newPage({ viewport: { width: 360, height: 560 }, isMobile: true, hasTouch: true });
  await app.goto(url); await app.waitForSelector('#t-cartao svg');
  for (const [atalho, campo] of [['#salario', '#s-valor'], ['#conta', '#p-salario'], ['#estado-escolhido', '#u-uf'], ['#cbs-por-compra', '#k-valor'], ['#emendas-cidade', '#q-uf']]) {
    await app.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await app.locator(`.capa a[href="${atalho}"]`).first().tap();
    await app.waitForFunction((c) => { const r = document.querySelector(c).getBoundingClientRect(); return r.top >= document.querySelector('.topo').offsetHeight && r.bottom <= innerHeight; }, campo, { timeout: 5000 })
      .catch(() => assert.fail(`360x560: o atalho ${atalho} não deixa ${campo} à vista`));
  }
  await app.close();
  const cabeTipo = await estreito.locator('#p-cbs').evaluate((s) => {
    document.body.style.fontFamily = '"DejaVu Sans", sans-serif';
    const cs = getComputedStyle(s), ctx = document.createElement('canvas').getContext('2d');
    ctx.font = cs.font;
    const folga = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 44;
    return [...s.options].every((o) => ctx.measureText(o.text).width <= s.clientWidth - folga);
  });
  assert.ok(cabeTipo, '320: tipo de compra cabe no campo');
  await estreito.close();
  console.log('ok tablet e 320');
  };
  // Três por vez: cada etapa abre as próprias páginas e não depende das outras
  const fila = [girar, ...Object.entries(formatos).map((f) => () => formato(f)), ...Object.entries(telas).map((t) => () => visitante(t)), tabletE320, celularPequeno, computador, semJavaScript];
  await Promise.all([1, 2, 3].map(async () => { while (fila.length) await fila.shift()(); }));
  await nav.close(); fechar();
})().catch((e) => { console.error(e); process.exit(1); });
