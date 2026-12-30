/* Cálculos e formatos, sem mexer na página (testados em testes/util.test.mjs). */
import { ACENTOS, NOMES, TRECHOS } from './acentos.js';

const nf = (c) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const N0 = nf(0), N1 = nf(1), N2 = nf(2);
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// Os dados estão em milhões de reais
export function reais(mi) {
  const a = Math.abs(mi), s = mi < 0 ? '−' : '';
  if (a >= 999950) return `${s}R$ ${N2.format(a / 1e6)} trilhões`.replace(/^(−?R\$ 1,\d+) trilhões/, '$1 trilhão');
  if (a >= 99950) return `${s}R$ ${N0.format(a / 1e3)} bilhões`;
  if (a >= 999.5) return `${s}R$ ${N1.format(a / 1e3)} ${a < 1950 ? 'bilhão' : 'bilhões'}`;
  return `${s}R$ ${N0.format(a)} ${Math.round(a) === 1 ? 'milhão' : 'milhões'}`;
}
export const curto = (mi) => reais(mi).replace(/ trilh(ão|ões)/, ' tri').replace(/ bilh(ão|ões)/, ' bi').replace(/ milh(ão|ões)/, ' mi');
export const mil = (v) => (v >= 999.5 ? curto(v / 1e3) : v >= 0.5 ? `R$ ${N0.format(v)} mil` : 'R$ 0'); // de milhares de reais
export const dinheiro = (v) => `${v < 0 ? '−' : ''}R$ ${N2.format(Math.abs(v))}`; // em reais, com centavos
export const pct = (v, casas = 1) => `${nf(casas).format(v)}%`;
export const comSinal = (v) => (Math.abs(v) < 0.05 ? '0,0%' : `${v > 0 ? '+' : '−'}${pct(Math.abs(v))}`);
export const variacao = (antes, depois) => (antes > 0 ? (depois / antes - 1) * 100 : null);

export const diaMes = (iso) => dataLonga(iso).replace(/ de \d{4}$/, ''); // 25 de dezembro
export function dataLonga(iso) { // 2026-12-17 ou 2026-11
  const [a, m, d] = iso.split('-').map(Number);
  return d ? `${d === 1 ? '1º' : d} de ${MESES[m - 1]} de ${a}` : `${MESES[m - 1]} de ${a}`;
}
// Dias desde a última data dos gastos, se já passou de duas semanas: a atualização é semanal. Senão, 0
export function atraso(iso, hoje = new Date()) {
  const dias = Math.floor((hoje - new Date(`${iso}T00:00`)) / 864e5);
  return dias > 14 ? dias : 0;
}
// Quanto falta para uma mudança valer, no calendário de quem lê
// Sem certeza (falta sanção ou decisão da Justiça), passar da data não quer dizer que a mudança valeu
export function prazo(inicio, hoje = new Date(), certo = true) {
  const [a, m, d] = inicio.split('-').map(Number);
  const dias = Math.round((Date.UTC(a, m - 1, d) - Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())) / 864e5);
  return dias <= 0 ? (certo ? 'já vale' : 'a data chegou; confirme na fonte se valeu') : dias === 1 ? 'é amanhã' : `faltam ${dias} dias`;
}
export const soma = (l) => l.reduce((s, v) => s + v, 0);

export const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Nomes de programas vêm em maiúsculas e sem acento
export const nomeOrgao = (n) => n.replace(/^Ministério d[aeo]s? /, '').replace(/ - Orçamento Fiscal.*/, '').replace(', Família e Combate à Fome', '').replace(/^Empreendedorismo.*/, 'Empreendedorismo');

const FORMA = new Map(`${ACENTOS} ${NOMES}`.trim().split(/\s+/).map((p) => [semAcento(p), p]));
export function frase(s) {
  const palavras = s.replace(/\s*\((LEI|CF|MP|EC|MEDIDA|ADCT|STF)\b[^)]*\)?/gi, '').toLowerCase().trim()
    .replace(/[a-zà-ÿ]+/g, (p) => FORMA.get(p) ?? p.replace(/cao$/, 'ção').replace(/coes$/, 'ções'));
  const t = TRECHOS.reduce((x, [de, para]) => x.replace(de, para), palavras);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// Marcas redondas para o eixo, de zero até passar do máximo
export function marcas(max, n = 4) {
  if (!(max > 0)) return [0, 1];
  const bruto = max / n, p = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].find((m) => m * p >= bruto) * p;
  const l = [];
  for (let v = 0; v < max + passo * 0.999; v += passo) l.push(+v.toPrecision(12));
  return l;
}
// Singular de uma palavra já sem acento: "combustiveis" e "combustivel" têm de achar a mesma coisa
export function singular(p) {
  if (p.length <= 3) return p;
  for (const [fim, troca] of [['oes', 'ao'], ['aes', 'ao'], ['veis', 'vel'], ['ais', 'al'], ['ns', 'm'], ['res', 'r'], ['zes', 'z'], ['s', '']]) if (p.endsWith(fim)) return p.slice(0, -fim.length) + troca;
  return p;
}
// Direção na tela → sentidos nos dados
export const GRUPOS = { sobe: ['sobe', 'novo'], desce: ['desce', 'acaba'], aberto: ['aberto'] };
// Quanto dá para confiar: norma publicada e lida, falta um passo (sanção ou lei que só a imprensa mostrou) ou sem decisão
export const certeza = (x) => (x.sentido === 'aberto' ? 'aberto' : x.pendente ? 'pendente' : 'definido');
export function filtrar(lista, { ano, sentido, quem, busca = '', certo = false }) {
  const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
  return lista.filter((m) => m.ano === ano && (sentido === 'tudo' || GRUPOS[sentido].includes(m.sentido)) && (quem === 'todos' || m.quem.includes(quem)) && (!certo || certeza(m) === 'definido')
    && palavras.every((p) => {
      const t = semAcento(`${m.titulo} ${m.texto} ${m.depois} ${m.busca ?? ''}`);
      // Compara com o começo das palavras: "cide" não é "decide" e "posto" não é "imposto". Valor com pontuação ("1,9%") procura no texto
      return /[^a-z0-9]/.test(p) ? t.includes(p) : t.split(/[^a-z0-9]+/).some((x) => x.startsWith(p) || singular(x).startsWith(singular(p)));
    })).sort((a, b) => (semAcento(b.titulo) === semAcento(busca).trim()) - (semAcento(a.titulo) === semAcento(busca).trim())); // o de título igual vem primeiro
}
// Filtros no endereço da página, para compartilhar. Valor desconhecido vira o padrão
export function lerFiltro(consulta) {
  const q = new URLSearchParams(consulta), um = (k, ok, padrao) => (ok.includes(q.get(k)) ? q.get(k) : padrao);
  return { ano: Number(um('ano', ['2026', '2027'], '2027')), sentido: um('direcao', Object.keys(GRUPOS), 'tudo'), quem: um('quem', ['pessoas', 'consumo', 'empresas'], 'todos'), busca: (q.get('busca') ?? '').slice(0, 60), certo: q.get('certo') === '1' };
}
export function escreverFiltro({ ano, sentido, quem, busca, certo }) {
  const q = new URLSearchParams();
  if (ano !== 2027) q.set('ano', ano);
  if (sentido !== 'tudo') q.set('direcao', sentido);
  if (quem !== 'todos') q.set('quem', quem);
  if (busca.trim()) q.set('busca', busca.trim());
  if (certo) q.set('certo', '1');
  return q.size ? `?${q}` : '';
}
// Grava os filtros da lista sem apagar a conta dos simuladores, e na ordem de sempre
export function gravarFiltro(filtro) {
  const resto = new URLSearchParams(location.search);
  for (const k of ['ano', 'direcao', 'quem', 'busca', 'certo']) resto.delete(k);
  const q = new URLSearchParams(escreverFiltro(filtro).replace(/^\?/, ''));
  for (const [k, v] of resto) q.set(k, v);
  const busca = q.toString();
  try { history.replaceState(null, '', location.pathname + (busca ? `?${busca}` : '') + location.hash); } catch { /* página incorporada em outra: o endereço não muda */ }
}
// Troca só as chaves pedidas e mantém o resto do endereço, inclusive a conta dos simuladores
export function gravarConsulta(pares) {
  const q = new URLSearchParams(location.search);
  for (const [k, v] of Object.entries(pares)) {
    if (v == null || v === '') q.delete(k);
    else q.set(k, String(v));
  }
  const busca = q.toString();
  try { history.replaceState(null, '', location.pathname + (busca ? `?${busca}` : '') + location.hash); } catch { /* página incorporada em outra: o endereço não muda */ }
}
export function lerConsulta(chave) {
  return new URLSearchParams(location.search).get(chave);
}
