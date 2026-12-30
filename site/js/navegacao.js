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
    if (location.hash === `#${id}`) {
      alvo?.scrollIntoView();
      const titulo = alvo?.querySelector('h2, h3, h4');
      if (titulo) { titulo.tabIndex = -1; titulo.focus({ preventScroll: true }); }
    }
    else location.hash = `#${id}`;
  };
  // As partes do site, com as palavras que as pessoas usam
  const nomes = (linhas) => (linhas ?? []).map(([n]) => n).join(' ');
  const itens = [
    ['salario', 'Calculadora do imposto no salário', 'salário imposto de renda IR IRPF INSS desconto holerite contracheque CLT isenção isento 5 mil 5000 simulador calculadora isenção 5 mil dependentes filhos'],
    ['conta', 'Conta do seu perfil', 'simulador calculadora perfil carro compras IPVA ICMS'],
    ['estados', 'ICMS e IPVA por estado', 'IPVA ICMS estados alíquota imposto do carro moto veículo', 'imposto carro veículo'],
    ['cbs-por-compra', 'CBS em cada compra', `CBS alíquota comida alimentos produtos preço Simples Nacional mercado supermercado padaria feira farmácia celular computador eletrodoméstico móveis Netflix médico dentista comprar casa apartamento ${nomes(m.cbs_faixas?.linhas)}`],
    ['imposto-seletivo', 'Imposto Seletivo por produto', `imposto do pecado bebida ${nomes(m.seletivo?.linhas)}`],
    ['calendario', 'Calendário da reforma tributária', 'reforma tributária datas quando começa IBS CBS IVA'],
    ['boatos', 'Boatos sobre impostos', `boatos fake news mentira autônomo ${nomes(m.boatos?.itens)}`],
    ['arrecadacao', 'Quanto cada imposto arrecada', 'arrecadação receita carga tributária PIB isenções renúncias descontos'],
    ['governos', 'Gastos e impostos em cada governo', 'governo presidente Lula Bolsonaro Temer Dilma comparação'],
    ['gastos', 'Para onde vai o dinheiro', `gastos despesas orçamento governo federal aposentadoria INSS Bolsa Família juros aposentado pensão pensionista SUS exército militares forças armadas BPC ${Object.keys(d.areas?.[d.anos?.at(-1)] ?? {}).join(' ')}`],
    ['poderes', 'Justiça, Congresso e Ministério Público', `STF STJ TSE TST TCU MPU DPU tribunal juiz deputado senador ${Object.keys(Object.values(d.poderes?.anos ?? {}).at(-1) ?? {}).join(' ')}`],
    ['divida', 'Dívida e déficit do governo', 'dívida pública déficit juros PIB deve devendo'],
    ['cortes', 'Cortes no orçamento', 'cortes bloqueio contingenciamento ministérios programas verba'],
    ['transparencia', 'Emendas parlamentares', 'emendas Pix deputado senador cidade prefeitura estado', 'cidade município prefeitura'],
    ['cartao', 'Cartão corporativo', 'cartão corporativo sigilo gasta presidente'],
    ['fora', 'O que ainda não está aqui', 'IPTU ISS ITBI imposto da cidade prefeitura municipal taxas locais'],
    ['avisar', 'Avisar um erro', 'erro errado corrigir contato denunciar reclamar ajuda'],
    ['revisao', 'Quem já conferiu', 'revisão contador advogado tributarista confiável'],
    ['metodo', 'De onde vêm os números', 'metodologia fontes glossário confiável'],
  ].map(([id, nome, texto, chave]) => ({ tipo: 'Parte do site', nome, texto: `${texto} ${chave ?? ''}`, chave, atalho: true, simulador: id === 'salario' || id === 'conta', datas: id === 'calendario', fora: id === 'fora', ir: () => irSecao(id) }));
  const repetidos = new Set();
  const vistos = new Set();
  for (const x of m.mudancas ?? []) {
    if (vistos.has(x.titulo)) repetidos.add(x.titulo);
    vistos.add(x.titulo);
  }
  for (const x of m.mudancas ?? []) itens.push({ tipo: 'Imposto', ano: x.ano, nome: repetidos.has(x.titulo) ? `${x.titulo} · ${x.ano}` : x.titulo, detalhe: String(x.ano), texto: `${x.titulo} ${x.texto} ${x.depois} ${x.ano} ${x.busca ?? ''}`, chave: x.busca, ir: () => irImposto(x) });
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
    if ($('#busca-btn').getAttribute('aria-expanded') === 'true') $('#busca-btn').click();
  };
  const irImposto = (x) => {
    if (location.hash !== '#lista') location.hash = '#lista'; // antes do filtro: o botão voltar encontra a lista como estava
    $('#f-ano button:nth-of-type(1)')?.click();
    if (x.ano === 2026) $('#f-ano button:nth-of-type(2)')?.click();
    $('#f-sentido button:nth-of-type(1)')?.click();
    const busca = $('#f-busca');
    busca.value = x.titulo; busca.dispatchEvent(new Event('input'));
    irSecao('lista'); // direto no cartão achado, abaixo dos filtros
  };
  const irEstado = (sigla) => { $('#u-uf').value = sigla; $('#u-uf').dispatchEvent(new Event('change')); irSecao('estado-escolhido'); };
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
    irSecao('emendas-autor');
  };
  const irCidade = async (uf, nome) => {
    $('#q-uf').value = uf; $('#q-uf').dispatchEvent(new Event('change'));
    await new Promise((ok) => { const t = setInterval(() => { if (!$('#q-cidade').disabled && [...$('#q-cidade').options].some((o) => o.value === nome)) { clearInterval(t); ok(); } }, 50); setTimeout(() => { clearInterval(t); ok(); }, 8000); });
    $('#q-cidade').value = nome; $('#q-cidade').dispatchEvent(new Event('change'));
    irSecao('emendas-cidade'); // direto no quadro: no celular, do alto da seção a resposta fica fora da tela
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
  const botao = (item) => el('li', {}, el('button', { type: 'button', onclick: () => escolher(item) }, item.nome, el('small', { text: item.detalhe ? `${item.tipo} · ${item.detalhe}` : item.tipo })));
  const mostrar = (achados, procurando) => {
    const espere = el('li', {}, el('p', { class: 'nota', text: 'Procurando cidades e parlamentares…' }));
    const perto = achados.aproximado && !procurando ? [el('li', {}, el('p', { class: 'nota', text: 'Nada com todas essas palavras. O mais próximo:' }))] : [];
    if (achados.aproximado && procurando) achados = []; // pode haver uma cidade com esse nome
    lista.replaceChildren(...perto, ...(achados.length ? [...achados, ...(perto.length ? itens.filter((x) => x.fora && !achados.includes(x)) : [])].map(botao) : procurando ? [] : [el('li', {}, el('p', { class: 'nota', text: 'Nada encontrado. Tente uma palavra só, como gasolina, IPVA ou o nome da sua cidade.' })), ...itens.filter((x) => x.fora).map(botao)]), ...(procurando ? [espere] : []));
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
  // Quem sai da busca com Tab não pode ficar com a lista aberta por cima do que vem depois
  document.addEventListener('focusin', (ev) => { if (!ev.target.closest('.busca-global')) fechar(); });
}

// Enquanto os dados não chegam, a busca diz isso em vez de ficar muda; o que já foi digitado vale depois
export function buscaEmEspera() {
  const campo = $('#g-busca'), lista = $('#g-resultados');
  let texto = 'Carregando a busca…';
  const avisar = () => {
    lista.hidden = campo.value.trim().length < 2;
    lista.replaceChildren(...(lista.hidden ? [] : [el('li', {}, el('p', { class: 'nota', text: texto }))]));
  };
  campo.addEventListener('input', avisar);
  return {
    pronta() { campo.removeEventListener('input', avisar); if (campo.value.trim()) campo.dispatchEvent(new Event('input')); },
    falhou() { texto = 'A busca não carregou. Recarregue a página em alguns instantes.'; avisar(); },
  };
}

// Liga tema, menu e busca, e repete o toque dado antes de este código chegar (guardado no <head>)
export function cabecalho() {
  tema();
  menuSecoes();
  removeEventListener('click', window.guardarToque);
  const raiz = document.documentElement, toque = raiz.dataset.toque;
  delete raiz.dataset.toque;
  if (toque) document.getElementById(toque)?.click();
}

function menuSecoes() {
  const botao = $('#menu-btn'), nav = $('#menu-secoes'), buscaBtn = $('#busca-btn'), barra = $('.topo-dentro');
  if (!botao || !nav || !buscaBtn || !barra) return;
  let abrirAte = 0;
  const estado = (b, aberto, fechado, abertoNome) => { b.setAttribute('aria-expanded', String(aberto)); b.setAttribute('aria-label', aberto ? abertoNome : fechado); };
  const menu = (aberto) => { nav.classList.toggle('aberto', aberto); estado(botao, aberto, 'Abrir o menu', 'Fechar o menu'); };
  const busca = (aberto) => {
    barra.classList.toggle('busca-aberta', aberto);
    estado(buscaBtn, aberto, 'Pesquisar', 'Fechar a pesquisa');
    if (!aberto) $('#g-resultados').hidden = true;
  };
  const menuAberto = () => nav.classList.contains('aberto'), buscaAberta = () => barra.classList.contains('busca-aberta');
  // Ao abrir, o foco entra no painel; com Escape, volta para o botão
  botao.addEventListener('click', () => {
    const abrir = !menuAberto();
    busca(false); menu(abrir);
    if (abrir) { abrirAte = performance.now() + 400; nav.querySelector('a').focus({ preventScroll: true }); }
  });
  buscaBtn.addEventListener('click', () => {
    const abrir = !buscaAberta();
    menu(false); busca(abrir);
    if (abrir) $('#g-busca').focus({ preventScroll: true });
  });
  nav.addEventListener('click', (ev) => { if (ev.target.closest('a')) menu(false); });
  addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (buscaAberta()) { busca(false); buscaBtn.focus(); }
    if (menuAberto()) { menu(false); botao.focus(); }
  });
  const recolher = (ev) => { if (!ev.target.closest?.('.topo')) { if (menuAberto()) menu(false); if (buscaAberta()) busca(false); } };
  document.addEventListener('click', recolher);
  document.addEventListener('focusin', recolher);
  addEventListener('scroll', () => { if (menuAberto() && performance.now() > abrirAte) menu(false); }, { passive: true });
  // Se a tela alarga e o botão some, o painel não pode ficar aberto
  addEventListener('resize', () => {
    if (menuAberto() && !botao.offsetParent) menu(false);
    if (buscaAberta() && !buscaBtn.offsetParent) busca(false);
  });
}

// O tema segue o aparelho até a pessoa escolher outro; voltar ao do aparelho apaga a escolha
function tema() {
  const botao = $('#tema-btn'), raiz = document.documentElement;
  if (!botao) return;
  const aparelho = matchMedia('(prefers-color-scheme: dark)'), recolhido = matchMedia('(max-width: 55.99em)');
  const escuro = () => (raiz.dataset.theme ? raiz.dataset.theme === 'dark' : aparelho.matches);
  const pintar = () => {
    botao.classList.toggle('escuro', escuro());
    botao.title = escuro() ? 'Usar tema claro' : 'Usar tema escuro';
    botao.setAttribute('aria-label', botao.title);
    botao.querySelector('span').textContent = botao.title;
  };
  // Com o menu recolhido, a barra fica só com busca e menu: o tema é o último item do menu
  const lugar = () => (recolhido.matches ? $('#menu-secoes').append(botao) : $('.acoes-topo').append(botao));
  botao.addEventListener('click', () => {
    const novo = escuro() ? 'light' : 'dark', igual = (novo === 'dark') === aparelho.matches;
    if (igual) delete raiz.dataset.theme; else raiz.dataset.theme = novo;
    try { if (igual) localStorage.removeItem('tema'); else localStorage.setItem('tema', novo); } catch { /* sem armazenamento, vale só nesta visita */ }
    pintar();
  });
  aparelho.addEventListener('change', pintar);
  recolhido.addEventListener('change', lugar);
  lugar(); pintar();
  botao.hidden = false;
}

export function ajustarRolagem() {
  const topo = $('.topo');
  if (!topo) return () => {};
  const aplicar = () => {
    const raiz = document.documentElement.style;
    raiz.scrollPaddingTop = `${Math.ceil(topo.offsetHeight) + 10}px`;
    raiz.setProperty('--topo', `${topo.offsetHeight}px`);
  };
  const irAoHash = () => {
    aplicar();
    const id = location.hash.slice(1);
    const alvo = id && document.getElementById(id);
    // Com o menu ou a busca abertos, a pessoa está escolhendo aonde ir: a página não se mexe
    if (!alvo || $('#menu-secoes.aberto, .busca-aberta')) return;
    // Quem já entrou num campo da página não perde o foco nem o lugar
    const campo = document.activeElement;
    if (campo?.matches('input, select, textarea') && !campo.closest('.topo')) return;
    alvo.scrollIntoView();
    const titulo = alvo.matches('h1, h2') ? alvo : alvo.querySelector('h2, h1') ?? alvo.querySelector('h3') ?? (alvo.matches('[role="group"]') ? alvo : null);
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

// Girar o celular muda a altura de tudo: sem isto, a pessoa cai em outra parte da página
export function manterLugar() {
  const topo = $('.topo');
  let largura = innerWidth, lugar = null, pedido = 0;
  const guardar = () => {
    pedido = 0;
    if (innerWidth !== largura) return; // a rolagem que o próprio giro provoca não conta
    lugar = null;
    if (scrollY < 200) return;
    const base = topo.offsetHeight + 24, em = (y, quais) => document.elementFromPoint(innerWidth / 2, y)?.closest(quais);
    // Quanto menor o trecho marcado, mais exata a volta; a seção inteira é o último recurso
    for (const [quais, desce] of [...[0, 30, 60, 100, 150].map((n) => ['main li, main tr, main p, main h2, main h3, main h4, main button, main label, main dd', n]), ['main section', 0]]) {
      const alvo = em(base + desce, quais);
      if (alvo) { lugar = { alvo, desce, parte: (base + desce - alvo.getBoundingClientRect().top) / alvo.offsetHeight }; return; }
    }
  };
  const voltar = () => {
    if (!lugar?.alvo.isConnected) return;
    const r = lugar.alvo.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + r.height * lugar.parte - topo.offsetHeight - 24 - lugar.desce, behavior: 'instant' });
  };
  // Guarda a cada quadro, sem esperar a rolagem parar: em aparelho lento, o giro chegaria antes
  addEventListener('scroll', () => { pedido ||= requestAnimationFrame(guardar); }, { passive: true });
  guardar();
  addEventListener('resize', () => {
    if (innerWidth === largura) return; // teclado ou barra do navegador: só muda a altura
    requestAnimationFrame(() => { voltar(); setTimeout(() => { voltar(); largura = innerWidth; }, 200); });
  });
}

const PARTES = [
  { menu: '#impostos', ids: ['impostos', 'arrecadacao', 'estados'] },
  { menu: '#salario', ids: ['salario', 'conta'] },
  { menu: '#gastos', ids: ['gastos', 'governos', 'poderes', 'divida'] },
  { menu: '#transparencia', ids: ['transparencia', 'cortes'] },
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
