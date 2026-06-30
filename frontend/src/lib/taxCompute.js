// Pure client-side tax computation — AY 2025-26 (FY 2024-25)
// Mirrors backend /api/compute. All values in INR.

const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const r10 = (x) => Math.round(x / 10) * 10;

const basicExemptionOld = (age) => ({ general: 250000, senior: 300000, super_senior: 500000 }[age] || 250000);

function taxOld(income, age = 'general') {
  const be = basicExemptionOld(age);
  const slabs = [[be, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]];
  let t = 0, prev = 0;
  for (const [limit, rate] of slabs) {
    if (income > prev) { t += (Math.min(income, limit) - prev) * rate; prev = limit; } else break;
  }
  return t;
}

function taxNew(income) {
  const slabs = [[300000, 0], [700000, 0.05], [1000000, 0.10],
                 [1200000, 0.15], [1500000, 0.20], [Infinity, 0.30]];
  let t = 0, prev = 0;
  for (const [limit, rate] of slabs) {
    if (income > prev) { t += (Math.min(income, limit) - prev) * rate; prev = limit; } else break;
  }
  return t;
}

export function computeTax(d, ageCategory = 'general') {
  const g = (k) => num(d[k]);

  const grossSalary = g('gross_salary');
  const hraExempt = g('hra_exempt');
  const ltaExempt = g('lta_exempt');
  const profTax = g('professional_tax');

  const stdDedOld = grossSalary > 0 ? 50000 : 0;
  const stdDedNew = grossSalary > 0 ? 75000 : 0;

  const salaryAfterExempt = Math.max(0, grossSalary - hraExempt - ltaExempt);
  const netSalaryOld = Math.max(0, salaryAfterExempt - stdDedOld - profTax);
  const netSalaryNew = Math.max(0, salaryAfterExempt - stdDedNew);

  const av = g('hp_annual_value');
  const mt = g('hp_municipal_tax');
  const nav = Math.max(0, av - mt);
  const std30 = nav * 0.30;
  const interest = g('hp_interest_loan');
  const hpType = d.hp_type || 'self_occupied';
  let hpOld = 0, hpNew = 0;
  if (hpType === 'self_occupied') {
    hpOld = -Math.min(interest, 200000);
    hpNew = 0;
  } else {
    hpOld = nav - std30 - interest;
    hpNew = nav - std30 - interest;
  }

  const otherSources = g('interest_savings') + g('interest_fd') + g('dividend_income') + g('other_income');

  // Capital gains (effective 23-Jul-2024)
  const ltcgEq = g('ltcg_equity');
  const stcgEq = g('stcg_equity');
  const ltcgOth = g('ltcg_other');
  const stcgOth = g('stcg_other');
  const ltcgEqTaxable = Math.max(0, ltcgEq - 125000);
  const cgSpecialTax = ltcgEqTaxable * 0.125 + stcgEq * 0.20 + ltcgOth * 0.125;

  const gtiOld = netSalaryOld + hpOld + otherSources + stcgOth;
  const gtiNew = netSalaryNew + hpNew + otherSources + stcgOth;

  const d80c = Math.min(g('sec_80c'), 150000);
  const d80d = Math.min(g('sec_80d'), 100000);
  const d80ccd1b = Math.min(g('sec_80ccd_1b'), 50000);
  const d80g = g('sec_80g');
  const d80ttaLimit = (ageCategory === 'senior' || ageCategory === 'super_senior') ? 50000 : 10000;
  const d80tta = Math.min(g('sec_80tta'), d80ttaLimit);
  const d80e = g('sec_80e');
  const dOther = g('other_deductions');
  const totalDedOld = d80c + d80d + d80ccd1b + d80g + d80tta + d80e + dOther;

  const taxableOld = r10(Math.max(0, gtiOld - totalDedOld));
  const taxableNew = r10(Math.max(0, gtiNew));

  const baseOldSlab = taxOld(taxableOld, ageCategory);
  const baseNewSlab = taxNew(taxableNew);
  const baseOld = baseOldSlab + cgSpecialTax;
  const baseNew = baseNewSlab + cgSpecialTax;

  // 87A on slab portion only
  const rebateOld = taxableOld <= 500000 ? Math.min(baseOldSlab, 12500) : 0;
  const rebateNew = taxableNew <= 700000 ? Math.min(baseNewSlab, 25000) : 0;

  let afterRebOld = Math.max(0, baseOld - rebateOld);
  let afterRebNew = Math.max(0, baseNew - rebateNew);

  // Marginal relief
  if (taxableNew > 700000 && taxableNew <= 800000) {
    const excess = taxableNew - 700000;
    if (afterRebNew > excess) afterRebNew = excess;
  }
  if (taxableOld > 500000 && taxableOld <= 510000) {
    const excess = taxableOld - 500000;
    if (afterRebOld > excess) afterRebOld = excess;
  }

  const cessOld = afterRebOld * 0.04;
  const cessNew = afterRebNew * 0.04;
  const totalOld = afterRebOld + cessOld;
  const totalNew = afterRebNew + cessNew;

  const tdsTotal = g('tds_salary') + g('tds_other') + g('advance_tax') + g('self_assessment_tax');
  const refundOld = tdsTotal - totalOld;
  const refundNew = tdsTotal - totalNew;

  const recommended = totalNew <= totalOld ? 'new' : 'old';
  const savings = Math.abs(totalOld - totalNew);

  const buildBreak = (regime) => {
    const is_old = regime === 'old';
    return {
      gross_salary: grossSalary,
      hra_exempt: hraExempt,
      lta_exempt: ltaExempt,
      standard_deduction: is_old ? stdDedOld : stdDedNew,
      professional_tax: is_old ? profTax : 0,
      net_salary: is_old ? netSalaryOld : netSalaryNew,
      hp_income: is_old ? hpOld : hpNew,
      other_sources: otherSources,
      stcg_other: stcgOth,
      ltcg_equity_taxable: ltcgEqTaxable,
      stcg_equity: stcgEq,
      ltcg_other: ltcgOth,
      cg_special_tax: cgSpecialTax,
      gti: is_old ? gtiOld : gtiNew,
      deductions_80c: is_old ? d80c : 0,
      deductions_80d: is_old ? d80d : 0,
      deductions_80ccd_1b: is_old ? d80ccd1b : 0,
      deductions_80g: is_old ? d80g : 0,
      deductions_80tta: is_old ? d80tta : 0,
      deductions_80e: is_old ? d80e : 0,
      deductions_other: is_old ? dOther : 0,
      total_deductions: is_old ? totalDedOld : 0,
      taxable_income: is_old ? taxableOld : taxableNew,
      base_tax: is_old ? baseOld : baseNew,
      rebate_87a: is_old ? rebateOld : rebateNew,
      tax_after_rebate: is_old ? afterRebOld : afterRebNew,
      cess: is_old ? cessOld : cessNew,
      total_tax: is_old ? totalOld : totalNew,
      tds_paid: tdsTotal,
      refund_or_payable: is_old ? refundOld : refundNew,
    };
  };

  return { old: buildBreak('old'), new: buildBreak('new'), recommended, savings };
}

export const fmtINR = (n, { sign = false } = {}) => {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  const v = Math.round(Number(n));
  const absStr = Math.abs(v).toLocaleString('en-IN');
  if (v < 0) return `(${absStr})`;
  return sign && v > 0 ? `+${absStr}` : absStr;
};

export const daysToDeadline = (deadline = '2025-07-31') => {
  const dl = new Date(deadline);
  const now = new Date();
  return Math.ceil((dl - now) / (1000 * 60 * 60 * 24));
};
