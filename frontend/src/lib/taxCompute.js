// Pure client-side tax computation — AY 2025-26 (FY 2024-25)
// Mirrors backend /api/compute. All values in INR.

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const r10 = (x) => Math.round(x / 10) * 10;

function taxOld(income) {
  // Non-senior. Slabs: 0-2.5L: 0, 2.5L-5L: 5%, 5L-10L: 20%, >10L: 30%
  const slabs = [[250000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30]];
  let t = 0, prev = 0;
  for (const [limit, rate] of slabs) {
    if (income > prev) {
      const taxed = Math.min(income, limit) - prev;
      t += taxed * rate;
      prev = limit;
    } else break;
  }
  return t;
}

function taxNew(income) {
  // AY 2025-26 new regime: 0-3L: 0, 3-7L: 5%, 7-10L: 10%, 10-12L: 15%, 12-15L: 20%, >15L: 30%
  const slabs = [
    [300000, 0], [700000, 0.05], [1000000, 0.10],
    [1200000, 0.15], [1500000, 0.20], [Infinity, 0.30],
  ];
  let t = 0, prev = 0;
  for (const [limit, rate] of slabs) {
    if (income > prev) {
      const taxed = Math.min(income, limit) - prev;
      t += taxed * rate;
      prev = limit;
    } else break;
  }
  return t;
}

export function computeTax(d) {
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

  // House Property
  const av = g('hp_annual_value');
  const mt = g('hp_municipal_tax');
  const nav = Math.max(0, av - mt);
  const std30 = nav * 0.30;
  const interest = g('hp_interest_loan');
  const hpType = d.hp_type || 'self_occupied';
  let hpOld = 0, hpNew = 0;
  if (hpType === 'self_occupied') {
    hpOld = -Math.min(interest, 200000);
    hpNew = 0; // SOP interest not allowed in new regime
  } else {
    hpOld = nav - std30 - interest;
    hpNew = nav - std30 - interest;
  }

  const otherSources = g('interest_savings') + g('interest_fd') + g('dividend_income') + g('other_income');

  const gtiOld = netSalaryOld + hpOld + otherSources;
  const gtiNew = netSalaryNew + hpNew + otherSources;

  // Chapter VI-A
  const d80c = Math.min(g('sec_80c'), 150000);
  const d80d = Math.min(g('sec_80d'), 100000);
  const d80ccd1b = Math.min(g('sec_80ccd_1b'), 50000);
  const d80g = g('sec_80g');
  const d80tta = Math.min(g('sec_80tta'), 10000);
  const d80e = g('sec_80e');
  const dOther = g('other_deductions');
  const totalDedOld = d80c + d80d + d80ccd1b + d80g + d80tta + d80e + dOther;

  const taxableOld = r10(Math.max(0, gtiOld - totalDedOld));
  const taxableNew = r10(Math.max(0, gtiNew));

  const baseOld = taxOld(taxableOld);
  const baseNew = taxNew(taxableNew);

  const rebateOld = taxableOld <= 500000 ? Math.min(baseOld, 12500) : 0;
  const rebateNew = taxableNew <= 700000 ? Math.min(baseNew, 25000) : 0;

  const afterRebOld = Math.max(0, baseOld - rebateOld);
  const afterRebNew = Math.max(0, baseNew - rebateNew);

  const cessOld = afterRebOld * 0.04;
  const cessNew = afterRebNew * 0.04;

  const totalOld = afterRebOld + cessOld;
  const totalNew = afterRebNew + cessNew;

  const tdsTotal = g('tds_salary') + g('tds_other') + g('advance_tax') + g('self_assessment_tax');
  const refundOld = tdsTotal - totalOld;
  const refundNew = tdsTotal - totalNew;

  const recommended = totalNew <= totalOld ? 'new' : 'old';
  const savings = Math.abs(totalOld - totalNew);

  const buildBreak = (regime) => ({
    gross_salary: grossSalary,
    hra_exempt: hraExempt,
    lta_exempt: ltaExempt,
    standard_deduction: regime === 'old' ? stdDedOld : stdDedNew,
    professional_tax: regime === 'old' ? profTax : 0,
    net_salary: regime === 'old' ? netSalaryOld : netSalaryNew,
    hp_income: regime === 'old' ? hpOld : hpNew,
    other_sources: otherSources,
    gti: regime === 'old' ? gtiOld : gtiNew,
    deductions_80c: regime === 'old' ? d80c : 0,
    deductions_80d: regime === 'old' ? d80d : 0,
    deductions_80ccd_1b: regime === 'old' ? d80ccd1b : 0,
    deductions_80g: regime === 'old' ? d80g : 0,
    deductions_80tta: regime === 'old' ? d80tta : 0,
    deductions_80e: regime === 'old' ? d80e : 0,
    deductions_other: regime === 'old' ? dOther : 0,
    total_deductions: regime === 'old' ? totalDedOld : 0,
    taxable_income: regime === 'old' ? taxableOld : taxableNew,
    base_tax: regime === 'old' ? baseOld : baseNew,
    rebate_87a: regime === 'old' ? rebateOld : rebateNew,
    tax_after_rebate: regime === 'old' ? afterRebOld : afterRebNew,
    cess: regime === 'old' ? cessOld : cessNew,
    total_tax: regime === 'old' ? totalOld : totalNew,
    tds_paid: tdsTotal,
    refund_or_payable: regime === 'old' ? refundOld : refundNew,
  });

  return {
    old: buildBreak('old'),
    new: buildBreak('new'),
    recommended,
    savings,
  };
}

export const fmtINR = (n, { sign = false } = {}) => {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  const v = Math.round(Number(n));
  const absStr = Math.abs(v).toLocaleString('en-IN');
  if (v < 0) return `(${absStr})`;
  return sign && v > 0 ? `+${absStr}` : absStr;
};
