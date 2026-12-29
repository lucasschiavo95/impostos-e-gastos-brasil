/* Busca, menu de seções, seção atual e volta ao topo. */
import { nomeOrgao } from './util.js';
import { $, el } from './graficos.js';
import { buscarItens } from './conta.js';

const buscar = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json(); };
const guardado = {};
export const trazer = (u) => (guardado[u] ??= buscar(u).catch((erro) => { delete guardado[u]; throw erro; }));

export function buscaGlobal(d, m, e) {
  const campo = $('#g-busca'), lista = $('#g-resultados');
  const irSecao = (id) => {
    const alvo = document.getElementById(id);
    if (location.hash === `#${id}`) alvo?.scrollIntoView();
    else location.hash = `#${id}`;
  };
  // As partes do site, com as palavras que as pessoas usam
  const nomes = (linhas) => (linhas ?? []).map(([n]) => n).join(' ');
  const itens = [
    ['salario', 'Calculadora do imposto no salário', 'salário imposto de renda IR IRPF INSS desconto holerite simulador calculadora isenção 5 mil'],
    ['conta', 'Conta do seu perfil', 'simulador calculadora perfil carro compras IPVA ICMS'],
    ['estados', 'ICMS e IPVA por estado', 'IPVA ICMS estados alíquota'],
    ['cbs-por-compra', 'CBS em cada compra', `CBS alíquota comida alimentos produtos preço ${nomes(m.cbs_faixas?.linhas)}`],
    ['imposto-seletivo', 'Imposto Seletivo por produto', `imposto do pecado bebida ${nomes(m.seletivo?.linhas)}`],
    ['calendario', 'Calendário da reforma tributária', 'reforma tributária datas quando começa IBS CBS'],
    ['boatos', 'Boatos sobre impostos', `boatos fake news mentira ${nomes(m.boatos?.itens)}`],
    ['arrecadacao', 'Quanto cada imposto arrecada', 'arrecadação receita carga tributária PIB isenções renúncias descontos'],
    ['governos', 'Gastos e impostos em cada governo', 'governo presidente Lula Bolsonaro Temer Dilma comparação'],
    ['gastos', 'Para onde vai o dinheiro', `gastos despesas orçamento governo federal aposentadoria INSS Bolsa Família juros ${Object.keys(d.areas?.[d.anos?.at(-1)] ?? {}).join(' ')}`],
    ['poderes', 'Justiça, Congresso e Ministério Público', `STF STJ TSE TST TCU MPU DPU tribunal juiz deputado senador ${Object.keys(Object.values(d.poderes?.anos ?? {}).at(-1) ?? {}).join(' ')}`],
    ['divida', 'Dívida e déficit do governo', 'dívida pública déficit juros PIB'],
    ['cortes', 'Cortes no orçamento', 'cortes bloqueio contingenciamento ministérios programas verba'],
    ['transparencia', 'Emendas parlamentares', 'emendas Pix deputado senador cidade prefeitura'],
    ['cartao', 'Cartão corporativo', 'cartão corporativo sigilo presidente'],
    ['metodo', 'De onde vêm os números', 'metodologia fontes glossário erros confiável'],
  ].map(([id, nome, texto]) => ({ tipo: 'Parte do site', nome, texto, atalho: true, ir: () => irSecao(id) }));
  const repetidos = new Set();
  const vistos = new Set();
  for (const x of m.mudancas ?? []) {
    if (vistos.has(x.titulo)) repetidos.add(x.titulo);
    vistos.add(x.titulo);
  }
  for (const x of m.mudancas ?? []) itens.push({ tipo: 'Imposto', nome: repetidos.has(x.titulo) ? `${x.titulo} · ${x.ano}` : x.titulo, detalhe: String(x.ano), texto: `${x.titulo} ${x.texto} ${x.depois} ${x.ano}`, ir: () => irImposto(x) });
  for (const [sigla, u] of Object.entries(e.ufs ?? {})) itens.push({ tipo: 'Estado', sigla, nome: u.nome, texto: `${u.nome} ${sigla} ICMS IPVA`, ir: () => irEstado(sigla) });
  for (const o of d.orgaos ?? []) itens.push({ tipo: 'Ministério', nome: nomeOrgao(o.nome), texto: o.nome, ir: () => irMinisterio(nomeOrgao(o.nome)) });
  let extra = null;
  const carregarExtra = async () => {
    if (extra) return extra;
    const [em, ...cidades] = await Promise.all([trazer('dados/emendas.json'), ...Object.keys(e.ufs ?? {}).map((uf) => trazer(`dados/cidades/${uf}.json`).then((c) => [uf, c]))]);
    extra = [];
    for (const [n, x] of Object.entries(em.autores ?? {})) extra.push({ tipo: x.tipo === 'parlamentar' ? 'Parlamentar' : x.tipo === 'bancada' ? 'Bancada' : 'Comissão', nome: n, texto: n, ir: () => irAutor(n) });
    for (const [uf, mapa] of cidades) for (const nome of Object.keys(mapa)) if (nome !== 'Governo do estado') extra.push({ tipo: 'Cidade', nome, detalhe: e.ufs[uf].nome, texto: `${nome} ${e.ufs[uf].nome} ${uf}`, ir: () => irCidade(uf, nome) });
    return extra;
  };
  const fechar = () => { lista.hidden = true; lista.replaceChildren(); };
  const escolher = (item) => {
    fechar(); campo.value = ''; item.ir();
    if (compacto()) {
      $('.topo-dentro')?.classList.remove('busca-aberta');
      estadoBotao($('#busca-btn'), false, 'Buscar');
    }
  };
  const irImposto = (x) => {
    $('#f-ano button:nth-of-type(1)')?.click();
    if (x.ano === 2026) $('#f-ano button:nth-of-type(2)')?.click();
    $('#f-sentido button:nth-of-type(1)')?.click();
    const busca = $('#f-busca');
    busca.value = x.titulo; busca.dispatchEvent(new Event('input'));
    irSecao('impostos');
  };
  const irEstado = (sigla) => { $('#u-uf').value = sigla; $('#u-uf').dispatchEvent(new Event('change')); irSecao('estados'); };
  const irMinisterio = (nome) => {
    const mostrar = () => document.dispatchEvent(new CustomEvent('mostrar-ministerio', { detail: nome }));
    if (location.hash === '#cortes') { irSecao('cortes'); mostrar(); return; }
    // A seção rola primeiro; a linha do ministério entra depois, para ficar na tela
    addEventListener('hashchange', () => requestAnimationFrame(mostrar), { once: true });
    irSecao('cortes');
  };
  const irAutor = async (n) => {
    const autor = $('#q-autor');
    autor.dispatchEvent(new Event('focus'));
    await new Promise((ok) => { const t = setInterval(() => { if ([...autor.options].some((o) => o.value === n)) { clearInterval(t); ok(); } }, 50); setTimeout(() => { clearInterval(t); ok(); }, 8000); });
    autor.value = n; autor.dispatchEvent(new Event('change'));
    irSecao('transparencia');
  };
  const irCidade = async (uf, nome) => {
    $('#q-uf').value = uf; $('#q-uf').dispatchEvent(new Event('change'));
    await new Promise((ok) => { const t = setInterval(() => { if (!$('#q-cidade').disabled && [...$('#q-cidade').options].some((o) => o.value === nome)) { clearInterval(t); ok(); } }, 50); setTimeout(() => { clearInterval(t); ok(); }, 8000); });
    $('#q-cidade').value = nome; $('#q-cidade').dispatchEvent(new Event('change'));
    irSecao('transparencia');
  };
  let espera = 0, ativo = -1;
  const botoes = () => [...lista.querySelectorAll('button')];
  const marcar = (i) => {
    const bs = botoes();
    ativo = bs.length ? (i + bs.length) % bs.length : -1;
    bs.forEach((b, n) => b.classList.toggle('ativo', n === ativo));
    bs[ativo]?.focus();
  };
  const pintar = async () => {
    const q = campo.value.trim();
    ativo = -1;
    if (q.length < 2) { fechar(); return; }
    // Mostra logo o que já está na página; cidades e parlamentares entram quando chegarem
    if (!extra) {
      mostrar(buscarItens(itens, q), true);
      try { await carregarExtra(); } catch (erro) { console.error(erro); }
      if (campo.value.trim() !== q || ativo !== -1) return;
    }
    mostrar(buscarItens(itens.concat(extra ?? []), q), false);
  };
  const mostrar = (achados, procurando) => {
    const espere = el('li', {}, el('p', { class: 'nota', text: 'Procurando cidades e parlamentares…' }));
    lista.replaceChildren(...(achados.length ? achados.map((item) => el('li', {}, el('button', { type: 'button', onclick: () => escolher(item) }, item.nome, el('small', { text: item.detalhe ? `${item.tipo} · ${item.detalhe}` : item.tipo })))) : procurando ? [] : [el('li', {}, el('p', { class: 'nota', text: 'Nada encontrado. Tente um imposto, um estado, uma cidade ou um parlamentar.' }))]), ...(procurando ? [espere] : []));
    lista.hidden = false;
  };
  campo.addEventListener('focus', () => carregarExtra().catch(() => {}));
  campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(pintar, 160); });
  campo.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') fechar();
    if (ev.key === 'ArrowDown') { ev.preventDefault(); marcar(ativo + 1); }
    if (ev.key === 'ArrowUp') { ev.preventDefault(); marcar(ativo - 1); }
    if (ev.key === 'Enter') { ev.preventDefault(); (botoes()[ativo] ?? botoes()[0])?.click(); }
  });
  lista.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); marcar(ativo + 1); }
    if (ev.key === 'ArrowUp') { ev.preventDefault(); marcar(ativo - 1); }
    if (ev.key === 'Escape') { fechar(); campo.focus(); }
  });
  document.addEventListener('click', (ev) => { if (!ev.target.closest('.busca-global')) fechar(); });
}

const compacto = () => matchMedia('(max-width: 767px)').matches;

// Aberto, o próprio botão diz que serve para fechar
function estadoBotao(b, aberto, nome) {
  b.setAttribute('aria-expanded', String(aberto));
  if (nome === 'Buscar') b.setAttribute('aria-label', aberto ? 'Fechar a busca' : 'Buscar no site');
  else b.querySelector('span').textContent = aberto ? 'Fechar' : nome;
}

export function menuSecoes() {
  const botao = $('#menu-btn'), nav = $('#menu-secoes'), buscaBtn = $('#busca-btn'), painel = $('.topo-dentro');
  if (!botao || !nav || !buscaBtn || !painel) return;
  let abrirAte = 0;
  const fecharMenu = () => { nav.classList.remove('aberto'); painel.classList.remove('menu-aberto'); estadoBotao(botao, false, 'Menu'); };
  const fecharBusca = () => {
    if (!compacto()) return;
    painel.classList.remove('busca-aberta');
    estadoBotao(buscaBtn, false, 'Buscar');
    $('#g-resultados').hidden = true;
  };
  const ajustar = () => {
    if (compacto()) return;
    painel.classList.remove('busca-aberta');
    estadoBotao(buscaBtn, false, 'Buscar');
    fecharMenu();
  };
  botao.addEventListener('click', () => {
    fecharBusca();
    const aberto = nav.classList.toggle('aberto');
    painel.classList.toggle('menu-aberto', aberto);
    estadoBotao(botao, aberto, 'Menu');
    if (aberto) abrirAte = performance.now() + 400;
  });
  buscaBtn.addEventListener('click', () => {
    fecharMenu();
    const aberto = painel.classList.toggle('busca-aberta');
    estadoBotao(buscaBtn, aberto, 'Buscar');
    if (aberto) $('#g-busca').focus();
  });
  nav.addEventListener('click', (ev) => { if (ev.target.closest('a')) fecharMenu(); });
  addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (painel.classList.contains('busca-aberta')) { fecharBusca(); buscaBtn.focus(); return; }
    fecharMenu();
  });
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.topo')) { fecharMenu(); fecharBusca(); }
  });
  addEventListener('scroll', () => { if (nav.classList.contains('aberto') && performance.now() > abrirAte) fecharMenu(); }, { passive: true });
  matchMedia('(max-width: 767px)').addEventListener('change', ajustar);
  ajustar();
}

// O tema segue o aparelho até a pessoa escolher outro; voltar ao do aparelho apaga a escolha
export function tema() {
  const botao = $('#tema-btn'), nav = $('#menu-secoes'), raiz = document.documentElement;
  if (!botao || !nav) return;
  const aparelho = matchMedia('(prefers-color-scheme: dark)'), estreita = matchMedia('(max-width: 767px)');
  const escuro = () => (raiz.dataset.theme ? raiz.dataset.theme === 'dark' : aparelho.matches);
  const pintar = () => {
    botao.classList.toggle('escuro', escuro());
    botao.querySelector('span').textContent = escuro() ? 'Usar tema claro' : 'Usar tema escuro';
    botao.title = botao.textContent;
    botao.setAttribute('aria-label', botao.textContent);
  };
  // No celular ele é o último item do menu; a ordem do teclado acompanha
  const lugar = () => (estreita.matches ? nav.after(botao) : nav.before(botao));
  botao.addEventListener('click', () => {
    const novo = escuro() ? 'light' : 'dark', igual = (novo === 'dark') === aparelho.matches;
    if (igual) delete raiz.dataset.theme; else raiz.dataset.theme = novo;
    try { if (igual) localStorage.removeItem('tema'); else localStorage.setItem('tema', novo); } catch { /* sem armazenamento, vale só nesta visita */ }
    pintar();
  });
  aparelho.addEventListener('change', pintar);
  estreita.addEventListener('change', lugar);
  lugar(); pintar();
  botao.hidden = false;
}

// Ao descer, a linha do nome e da busca sai da tela; ao subir, volta
let saltoAte = 0;
export function encolherTopo() {
  const topo = $('.topo');
  let antes = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY, passo = y - antes;
    if (y < 120 || performance.now() < saltoAte) topo.classList.remove('compacto');
    else if (Math.abs(passo) < 6) return;
    else topo.classList.toggle('compacto', passo > 0 && $('#g-resultados').hidden);
    antes = y;
  }, { passive: true });
}

export function ajustarRolagem() {
  const topo = $('.topo');
  if (!topo) return () => {};
  const aplicar = () => {
    const raiz = document.documentElement.style;
    raiz.scrollPaddingTop = `${Math.ceil(topo.offsetHeight) + 10}px`;
    raiz.setProperty('--topo', `${topo.offsetHeight}px`);
    raiz.setProperty('--linha-de-cima', `${$('#menu-secoes').offsetTop}px`);
  };
  const irAoHash = () => {
    aplicar();
    const id = location.hash.slice(1);
    const alvo = id && document.getElementById(id);
    if (!alvo) return;
    // Quem chega por um link vê o cabeçalho inteiro, com o título logo abaixo
    saltoAte = performance.now() + 300;
    topo.classList.remove('compacto');
    alvo.scrollIntoView();
    const titulo = alvo.matches('h1, h2') ? alvo : alvo.querySelector('h2, h1') ?? alvo.querySelector('h3');
    if (titulo) {
      if (!titulo.hasAttribute('tabindex')) titulo.setAttribute('tabindex', '-1');
      titulo.focus({ preventScroll: true });
    }
  };
  new ResizeObserver(aplicar).observe(topo);
  addEventListener('hashchange', () => requestAnimationFrame(irAoHash));
  // O mesmo link de novo não muda o endereço, e sem isto a página não volta à seção
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    const id = a?.getAttribute('href').slice(1);
    if (id && location.hash === `#${id}`) requestAnimationFrame(irAoHash);
  });
  aplicar();
  return irAoHash;
}

const PARTES = [
  { menu: '#impostos', ids: ['impostos', 'arrecadacao', 'estados'] },
  { menu: '#salario', ids: ['salario', 'conta'] },
  { menu: '#governos', ids: ['governos', 'gastos', 'poderes', 'divida'] },
  { menu: '#transparencia', ids: ['cortes', 'transparencia'] },
  { menu: '#metodo', ids: ['metodo'] },
];

export function acompanharSecao() {
  const links = [...document.querySelectorAll('#menu-secoes a')];
  const secoes = PARTES.flatMap((p) => p.ids.map((id) => document.getElementById(id)).filter(Boolean))
    .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  const marcar = () => {
    const atual = secoes.filter((s) => s.getBoundingClientRect().top < $('.topo').offsetHeight + 24).at(-1);
    const parte = PARTES.find((p) => atual && p.ids.includes(atual.id));
    links.forEach((a) => {
      if (parte && a.getAttribute('href') === parte.menu) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.nesta-parte a').forEach((a) => {
      if (atual && a.getAttribute('href') === `#${atual.id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', marcar, { passive: true });
  addEventListener('hashchange', () => requestAnimationFrame(marcar));
  marcar();
}

export function voltarAoTopo() {
  const botao = $('#ao-topo');
  if (!botao) return;
  // Em tela estreita o botão cobriria os números da direita: só aparece ao rolar para cima
  const estreita = matchMedia('(max-width: 1240px)');
  let antes = scrollY;
  const ver = () => {
    const y = scrollY;
    if (y < 700) botao.hidden = true;
    else if (!estreita.matches || y < antes) botao.hidden = false;
    else if (y > antes) botao.hidden = true;
    antes = y;
  };
  botao.addEventListener('click', () => {
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* página incorporada em outra: o endereço não muda */ }
    scrollTo({ top: 0, behavior: 'auto' });
  });
  addEventListener('scroll', ver, { passive: true });
  ver();
}
