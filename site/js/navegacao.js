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
  const itens = [
    { tipo: 'Estado', nome: 'IPVA e ICMS por estado', texto: 'IPVA ICMS estados alíquota', atalho: true, ir: () => irSecao('estados') },
  ];
  const repetidos = new Set();
  const vistos = new Set();
  for (const x of m.mudancas ?? []) {
    if (vistos.has(x.titulo)) repetidos.add(x.titulo);
    vistos.add(x.titulo);
  }
  for (const x of m.mudancas ?? []) itens.push({ tipo: 'Imposto', nome: repetidos.has(x.titulo) ? `${x.titulo} · ${x.ano}` : x.titulo, detalhe: String(x.ano), texto: `${x.titulo} ${x.texto} ${x.depois} ${x.ano}`, ir: () => irImposto(x) });
  for (const [sigla, u] of Object.entries(e.ufs ?? {})) itens.push({ tipo: 'Estado', nome: u.nome, texto: `${u.nome} ${sigla} ICMS IPVA`, ir: () => irEstado(sigla) });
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
      $('#busca-btn')?.setAttribute('aria-expanded', 'false');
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
  const irMinisterio = (nome) => { irSecao('cortes'); document.dispatchEvent(new CustomEvent('mostrar-ministerio', { detail: nome })); };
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
    let todos = itens;
    try { todos = itens.concat(await carregarExtra()); } catch (erro) { console.error(erro); }
    if (campo.value.trim() !== q) return;
    const achados = buscarItens(todos, q);
    lista.replaceChildren(...(achados.length ? achados.map((item) => el('li', {}, el('button', { type: 'button', onclick: () => escolher(item) }, item.nome, el('small', { text: item.detalhe ? `${item.tipo} · ${item.detalhe}` : item.tipo })))) : [el('li', {}, el('p', { class: 'nota', text: 'Nada encontrado com essa palavra.' }))]));
    lista.hidden = false;
  };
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

export function menuSecoes() {
  const botao = $('#menu-btn'), nav = $('#menu-secoes'), buscaBtn = $('#busca-btn'), painel = $('.topo-dentro');
  if (!botao || !nav || !buscaBtn || !painel) return;
  const fecharMenu = () => { nav.classList.remove('aberto'); painel.classList.remove('menu-aberto'); botao.setAttribute('aria-expanded', 'false'); };
  const fecharBusca = () => {
    if (!compacto()) return;
    painel.classList.remove('busca-aberta');
    buscaBtn.setAttribute('aria-expanded', 'false');
    $('#g-resultados').hidden = true;
  };
  const ajustar = () => {
    if (compacto()) return;
    painel.classList.remove('busca-aberta');
    buscaBtn.setAttribute('aria-expanded', 'false');
    fecharMenu();
  };
  botao.addEventListener('click', () => {
    fecharBusca();
    const aberto = nav.classList.toggle('aberto');
    painel.classList.toggle('menu-aberto', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
  });
  buscaBtn.addEventListener('click', () => {
    fecharMenu();
    const aberto = painel.classList.toggle('busca-aberta');
    buscaBtn.setAttribute('aria-expanded', String(aberto));
    if (aberto) $('#g-busca').focus();
  });
  nav.addEventListener('click', (ev) => { if (ev.target.closest('a')) fecharMenu(); });
  $('#atalhos-grupo')?.addEventListener('click', (ev) => { if (ev.target.closest('a')) fecharMenu(); });
  addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (painel.classList.contains('busca-aberta')) { fecharBusca(); buscaBtn.focus(); return; }
    fecharMenu();
  });
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest('.topo')) { fecharMenu(); fecharBusca(); }
  });
  addEventListener('scroll', () => { if (nav.classList.contains('aberto')) fecharMenu(); }, { passive: true });
  matchMedia('(max-width: 767px)').addEventListener('change', ajustar);
  ajustar();
}

export function ajustarRolagem() {
  const topo = $('.topo');
  if (!topo) return () => {};
  const aplicar = () => {
    document.documentElement.style.scrollPaddingTop = `${Math.ceil(topo.offsetHeight) + 10}px`;
  };
  const irAoHash = () => {
    aplicar();
    const id = location.hash.slice(1);
    const alvo = id && document.getElementById(id);
    if (alvo) alvo.scrollIntoView();
  };
  new ResizeObserver(aplicar).observe(topo);
  addEventListener('hashchange', () => requestAnimationFrame(irAoHash));
  aplicar();
  return irAoHash;
}

const PARTES = [
  { menu: '#impostos', ids: ['impostos'] },
  { menu: '#salario', ids: ['salario', 'conta'], atalhos: [['#salario', 'Seu salário'], ['#conta', 'Sua conta']] },
  { menu: '#arrecadacao', ids: ['arrecadacao', 'estados'], atalhos: [['#arrecadacao', 'Quanto arrecada'], ['#estados', 'Estados']] },
  { menu: '#gastos', ids: ['governos', 'gastos', 'poderes', 'divida', 'cortes'], atalhos: [['#governos', 'Governos'], ['#gastos', 'Para onde vai o dinheiro'], ['#poderes', 'Poderes públicos'], ['#divida', 'Dívida'], ['#cortes', 'Cortes']] },
  { menu: '#transparencia', ids: ['transparencia'] },
  { menu: '#metodo', ids: ['metodo'] },
];

export function acompanharSecao() {
  const links = [...document.querySelectorAll('#menu-secoes a')];
  const atalhos = $('#atalhos-grupo');
  const secoes = PARTES.flatMap((p) => p.ids.map((id) => document.getElementById(id)).filter(Boolean))
    .sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  let parteVista = null, secaoVista = null;
  const marcar = () => {
    const atual = secoes.filter((s) => s.getBoundingClientRect().top < $('.topo').offsetHeight + 24).at(-1);
    const parte = PARTES.find((p) => atual && p.ids.includes(atual.id));
    links.forEach((a) => {
      if (parte && a.getAttribute('href') === parte.menu) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    if (!atalhos) return;
    if (parte?.atalhos !== parteVista) {
      parteVista = parte?.atalhos || null;
      if (!parteVista) { atalhos.hidden = true; atalhos.replaceChildren(); }
      else {
        atalhos.hidden = false;
        atalhos.replaceChildren(...parteVista.map(([href, nome]) => el('a', { href, text: nome })));
      }
      $('.topo-dentro')?.classList.toggle('com-atalhos', Boolean(parteVista));
    }
    if (!parteVista || !atual) return;
    atalhos.querySelectorAll('a').forEach((a) => {
      if (a.getAttribute('href') === `#${atual.id}`) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    if (atual?.id !== secaoVista) {
      secaoVista = atual?.id || null;
      const atualA = atalhos.querySelector('a[aria-current="true"]');
      if (atualA) {
        const esq = atualA.offsetLeft, dir = esq + atualA.offsetWidth;
        if (esq < atalhos.scrollLeft) atalhos.scrollLeft = esq;
        else if (dir > atalhos.scrollLeft + atalhos.clientWidth) atalhos.scrollLeft = dir - atalhos.clientWidth;
      }
    }
  };
  addEventListener('scroll', marcar, { passive: true });
  addEventListener('hashchange', () => requestAnimationFrame(marcar));
  marcar();
}

export function voltarAoTopo() {
  const botao = $('#ao-topo');
  if (!botao) return;
  const ver = () => { botao.hidden = scrollY < 700; };
  botao.addEventListener('click', () => {
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* página incorporada em outra: o endereço não muda */ }
    scrollTo({ top: 0, behavior: 'auto' });
  });
  addEventListener('scroll', ver, { passive: true });
  ver();
}
