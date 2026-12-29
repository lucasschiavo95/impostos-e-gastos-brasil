/* Calculadora do salário e conta do perfil. */
import { dinheiro, pct, gravarConsulta, lerConsulta } from './util.js';
import { $, el } from './graficos.js';
import { irMensal, lerReais, erroDeValor } from './ir.js';
import { aliquotaIpva, contaPessoal, mudancasDoPerfil, depoisDoPerfil, noEstado } from './conta.js';
import { opcoes, rotuloFaixa, copiarConta } from './pagina.js';

// Diz qual alíquota a conta usou e, quando há mais de uma no estado, mostra as outras
function textoIpva(estado, carro) {
  const usada = `${String(aliquotaIpva(estado, carro)).replace('.', ',')}%`;
  const partes = [`${estado.nome}: ${usada} sobre o valor informado.`];
  if (estado.ipva !== usada) partes.push(`${estado.ipva_acima ? 'No estado' : 'É a menor do estado'}: ${estado.ipva}.`);
  if (estado.ipva_aviso) partes.push(estado.ipva_aviso);
  return partes.join(' ');
}

// A conta usa a alíquota de hoje; onde ela muda em 2027, diz para quanto e quando
function textoIcms(estado, mudancas = []) {
  const x = estado.icms[1] !== estado.icms[0] && mudancas.find((y) => y.ano === 2027 && y.titulo === `ICMS geral ${noEstado(estado.nome)}`);
  if (!x) return '';
  return x.pendente ? ` Pode ir a ${x.depois} em ${x.quando}: falta confirmar.` : ` Vai a ${x.depois} em ${x.quando}.`;
}

export function calculadora() {
  const salarioUrl = lerConsulta('salario'), depUrl = lerConsulta('dep');
  if (salarioUrl) $('#s-valor').value = salarioUrl;
  if (depUrl && [...$('#s-dep').options].some((o) => o.value === depUrl)) $('#s-dep').value = depUrl;
  const gravar = () => gravarConsulta({ salario: $('#s-valor').value.trim() || null, dep: $('#s-dep').value === '0' ? null : $('#s-dep').value });
  const conta = () => {
    const v = lerReais($('#s-valor').value), dependentes = Number($('#s-dep').value);
    const erro = erroDeValor($('#s-valor').value, { max: 1e7, zero: false }), ok = v != null && !erro;
    $('#s-erro').hidden = !erro;
    if (erro) $('#s-erro').textContent = erro;
    $('#s-valor').setAttribute('aria-invalid', String(!$('#s-erro').hidden));
    $('#s-saida').hidden = !ok;
    $('#s-copiar').hidden = !ok;
    if (!ok) return;
    const r = irMensal(v, { dependentes }), menos = r.antes - r.agora;
    const cartao = (t, n, x) => el('div', { class: 'cartao' }, el('h3', { text: t }), el('p', { class: 'n', text: n }), el('p', { text: x }));
    $('#s-cartoes').replaceChildren(
      cartao('Imposto de renda por mês', dinheiro(r.agora), r.agora ? `${r.agora / v < 0.0005 ? 'Menos de 0,1%' : pct(r.agora / v * 100)} do salário.` : 'Nada é descontado.'),
      cartao('Quanto seria com a regra de 2025', dinheiro(r.antes), menos ? `São ${dinheiro(menos)} a menos por mês.` : 'O valor não mudou.'),
      cartao('Diferença em um ano', dinheiro(menos * 13), menos ? 'Contando 12 salários e o 13º.' : r.antes ? 'O desconto vai só até R$ 7.350 por mês.' : 'Você já não pagava.'),
      cartao('Salário depois dos descontos', dinheiro(v - r.inss - r.agora), `Tirando também ${dinheiro(r.inss)} de INSS.`));
  };
  $('#s-valor').addEventListener('input', () => { conta(); gravar(); });
  $('#s-dep').addEventListener('change', () => { conta(); gravar(); });
  $('#s-copiar').addEventListener('click', () => copiarConta($('#s-copiado'), '#salario', gravar));
  conta();
  if (salarioUrl || depUrl) gravar();
}

// ---------- conta do perfil ----------
const aliquotaCbs = (t) => (t === 'zero' ? 0 : parseFloat(String(t).replace(',', '.')) || 0);
export function contaPerfil(m, e) {
  const ufs = Object.entries(e.ufs ?? {}).map(([sigla, u]) => ({ ...u, sigla })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const nomes = ufs.map((u) => u.nome);
  opcoes($('#p-uf'), [['', 'Escolha o estado'], ...ufs.map((u) => [u.sigla, u.nome])], '');
  const faixas = (m.cbs_faixas?.linhas ?? []).filter(([n]) => !n.includes('na base'));
  if (faixas.length) opcoes($('#p-cbs'), faixas.map(([n, a], i) => [String(i), rotuloFaixa(n, a)]), String(faixas.length - 1));
  const contaUrl = lerConsulta('conta'), depUrl = lerConsulta('cdep'), ufUrl = lerConsulta('uf'), carroUrl = lerConsulta('carro'), comprasUrl = lerConsulta('compras'), cbsUrl = lerConsulta('cbs');
  if (contaUrl) $('#p-salario').value = contaUrl;
  if (depUrl && [...$('#p-dep').options].some((o) => o.value === depUrl)) $('#p-dep').value = depUrl;
  if (ufUrl && ufs.some((u) => u.sigla === ufUrl)) $('#p-uf').value = ufUrl;
  if (carroUrl) $('#p-carro').value = carroUrl;
  if (comprasUrl) $('#p-compras').value = comprasUrl;
  if (cbsUrl && [...$('#p-cbs').options].some((o) => o.value === cbsUrl)) $('#p-cbs').value = cbsUrl;
  const gravar = () => gravarConsulta({
    conta: $('#p-salario').value.trim() || null,
    cdep: $('#p-dep').value === '0' ? null : $('#p-dep').value,
    uf: $('#p-uf').value || null,
    carro: $('#p-carro').value.trim() || null,
    compras: $('#p-compras').value.trim() || null,
    cbs: $('#p-cbs').value === String(Math.max(0, faixas.length - 1)) ? null : $('#p-cbs').value,
  });
  const lerCampo = (id) => { const t = $(id).value.trim(); return t ? lerReais(t) : 0; };
  const erroDe = (id) => erroDeValor($(id).value, { max: 1e8 });
  const valido = (v) => v != null && v >= 0 && v < 1e8;
  const pintar = () => {
    const bruto = { salario: lerCampo('#p-salario'), carro: lerCampo('#p-carro'), compras: lerCampo('#p-compras') };
    const ruim = ['#p-salario', '#p-carro', '#p-compras'].find(erroDe);
    const erro = $('#p-erro');
    erro.hidden = !ruim;
    if (ruim) erro.textContent = erroDe(ruim);
    if (ruim) $(ruim).closest('label').after(erro);
    else $('#conta .controles').after(erro);
    ['#p-salario', '#p-carro', '#p-compras'].forEach((id) => $(id).setAttribute('aria-invalid', String(id === ruim)));
    const salario = valido(bruto.salario) ? bruto.salario : 0;
    const carro = valido(bruto.carro) ? bruto.carro : 0;
    const compras = valido(bruto.compras) ? bruto.compras : 0;
    const estado = ufs.find((u) => u.sigla === $('#p-uf').value);
    const faixaCbs = faixas[$('#p-cbs').value];
    $('#p-cbs-nome').textContent = faixaCbs ? `${faixaCbs[0]} (${faixaCbs[1]})` : '';
    const cbs = faixas.length ? aliquotaCbs(faixaCbs?.[1]) : null;
    const r = contaPessoal({ salario, dependentes: Number($('#p-dep').value), estado, carro, compras, cbs });
    const cartao = (t, n, x) => el('div', { class: 'cartao' }, el('h3', { text: t }), el('p', { class: 'n', text: n }), el('p', { text: x }));
    const grupo = (titulo, cartoes) => (cartoes.length ? el('div', { class: 'grupo-conta' }, el('h3', { text: titulo }), el('div', { class: 'cartoes' }, ...cartoes)) : null);
    const salarioCartoes = [], carroCartoes = [], compraCartoes = [];
    if (r.ir != null) {
      salarioCartoes.push(cartao('Imposto de renda por mês', dinheiro(r.ir), r.ir ? `${dinheiro(r.irAno)} em 12 meses, sem o 13º.` : 'Nada é descontado.'));
      salarioCartoes.push(cartao('INSS por mês', dinheiro(r.inss), `${dinheiro(r.inssAno)} em 12 meses.`));
    }
    if (r.ipva != null) carroCartoes.push(cartao('IPVA do carro por ano', dinheiro(r.ipva), textoIpva(estado, carro)));
    if (r.icms != null) compraCartoes.push(cartao('ICMS já no preço, por mês', dinheiro(r.icms), `${String(r.icmsAliquota).replace('.', ',')}% já dentro do preço, ${noEstado(estado.nome)}.${textoIcms(estado, m.mudancas)}`));
    if (r.cbs != null) compraCartoes.push(cartao('CBS e IBS a partir de março de 2027', dinheiro(r.cbs + r.ibs), `${dinheiro(r.cbs)} de CBS e ${dinheiro(r.ibs)} de IBS, ${r.icms != null ? 'sobre o valor sem o ICMS' : 'no máximo: escolha o estado para tirar o ICMS da conta'}. Na maior parte, entram no lugar de impostos que já existem.`));
    const grupos = [grupo('Do salário, por mês', salarioCartoes), grupo('Do carro, por ano', carroCartoes), grupo('Nas compras', compraCartoes)].filter(Boolean);
    $('#p-aviso').hidden = grupos.length === 0;
    $('#p-ver').hidden = grupos.length === 0;
    $('#p-copiar').hidden = grupos.length === 0;
    $('#p-saida').replaceChildren(...(grupos.length ? grupos : [el('p', { class: 'nota', text: 'Preencha o salário, o carro ou as compras para ver cada imposto em separado.' })]));
    const perfil = { salario, estado, carro, compras };
    const lista = mudancasDoPerfil(m.mudancas ?? [], perfil, nomes);
    $('#p-perfil-painel').hidden = !(salario || estado || carro || compras);
    $('#p-perfil-vazio').hidden = lista.length > 0;
    $('#p-perfil-vazio').textContent = lista.length ? '' : 'Nenhuma mudança de 2027 desta lista cabe nesse perfil.';
    $('#p-perfil').replaceChildren(...lista.map((x) => el('li', {}, el('a', { href: '#impostos', text: x.titulo }), ` — ${depoisDoPerfil(x, estado)}. ${x.quando}.${x.data_aberta ? ' A data pode mudar.' : ''}${x.pendente ? ' Falta confirmar.' : ''}`)));
    $('#p-perfil').querySelectorAll('a').forEach((a, i) => a.addEventListener('click', () => {
      const busca = $('#f-busca');
      if (!busca) return;
      $('#f-ano button:nth-of-type(1)')?.click();
      $('#f-sentido button:nth-of-type(1)')?.click();
      busca.value = lista[i].titulo;
      busca.dispatchEvent(new Event('input'));
    }));
  };
  ['#p-salario', '#p-carro', '#p-compras'].forEach((id) => $(id).addEventListener('input', () => { pintar(); gravar(); }));
  ['#p-dep', '#p-uf', '#p-cbs'].forEach((id) => $(id).addEventListener('change', () => { pintar(); gravar(); }));
  $('#p-ver').addEventListener('click', () => {
    $('#p-saida').setAttribute('tabindex', '-1');
    $('#p-saida').scrollIntoView({ block: 'start' });
    $('#p-saida').focus({ preventScroll: true });
  });
  $('#p-copiar').addEventListener('click', () => copiarConta($('#p-copiado'), '#conta', gravar));
  pintar();
  if (contaUrl || depUrl || ufUrl || carroUrl || comprasUrl || cbsUrl) gravar();
}
