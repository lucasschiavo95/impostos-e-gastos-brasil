/* Imposto de renda descontado do salário, com as tabelas oficiais de 2026 (testado com os exemplos
   publicados pela Receita Federal). Ao mudar uma tabela, mude também VIGENCIA e os testes. */
export const VIGENCIA = 2026;
// [até, alíquota, parcela a deduzir]
const FAIXAS_IR = [[2428.80, 0, 0], [2826.65, 0.075, 182.16], [3751.05, 0.15, 394.16], [4664.68, 0.225, 675.49], [Infinity, 0.275, 908.73]];
const FAIXAS_INSS = [[1621.00, 0.075], [2902.84, 0.09], [4354.27, 0.12], [8475.55, 0.14]];
const SIMPLIFICADO = 607.20, DEPENDENTE = 189.59;
const centavos = (v) => Math.round((v + 1e-9) * 100) / 100;

// Cada alíquota vale só sobre a parte do salário que cai na faixa; acima do teto não aumenta
export function inss(salario) {
  let antes = 0, total = 0;
  for (const [ate, taxa] of FAIXAS_INSS) {
    if (salario > antes) total += (Math.min(salario, ate) - antes) * taxa;
    antes = ate;
  }
  return centavos(total);
}
export function reducao(salario) { // Lei 15.270/2025
  if (salario <= 5000) return 312.89;
  return salario <= 7350 ? Math.max(0, centavos(978.62 - 0.133145 * salario)) : 0;
}
export function irMensal(salario, { dependentes = 0, previdencia = inss(salario) } = {}) {
  const base = Math.max(0, salario - Math.max(SIMPLIFICADO, previdencia + dependentes * DEPENDENTE));
  const [, taxa, deduzir] = FAIXAS_IR.find(([ate]) => base <= ate);
  const antes = Math.max(0, centavos(base * taxa - deduzir));
  return { inss: previdencia, antes, agora: centavos(Math.max(0, antes - reducao(salario))) };
}
export function erroDeValor(texto, { max, zero = true }) {
  const v = lerReais(texto);
  if (!String(texto).trim()) return '';
  if (v == null) return 'Digite só o valor, como 3.500 ou 3500,00.';
  if (v >= max) return 'Esse valor é grande demais para esta conta. Confira os zeros.';
  return v === 0 && !zero ? 'Digite um valor maior que zero.' : '';
}
// Aceita "5000", "5.000", "5.000,50", "5000.50", "5,000.00", "R$ 5.000" e "3,5 mil"; o resto vira null
export function lerReais(texto) {
  let t = String(texto).replace(/R\$|\s|reais$/gi, '');
  const mil = /^(\d{1,4})([.,]\d{1,3})?mil$/i.exec(t);
  if (mil) return Math.round(Number(mil[1] + (mil[2] ?? '').replace(',', '.')) * 1000);
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replace(/,/g, '').replace(/\.$/, '');
  else if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}
