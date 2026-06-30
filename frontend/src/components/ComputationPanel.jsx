import { useEffect, useState, useRef } from 'react';
import { fmtINR } from '../lib/taxCompute';
import { Sparkles, FileDown } from 'lucide-react';

const Row = ({ label, value, indent = 0, bold = false, accent = false, testid, sign = false }) => {
  const ref = useRef(null);
  const prev = useRef(value);
  useEffect(() => {
    if (prev.current !== value && ref.current) {
      ref.current.classList.remove('flash');
      void ref.current.offsetWidth;
      ref.current.classList.add('flash');
      prev.current = value;
    }
  }, [value]);
  return (
    <tr className="table-row-rule">
      <td className={`py-1.5 ${bold ? 'font-semibold text-[#0B1D3A]' : 'text-[#0F172A]'} ${accent ? 'text-[#0B1D3A]' : ''}`}
          style={{ paddingLeft: 8 + indent * 14 }}>{label}</td>
      <td ref={ref} data-testid={testid}
          className={`py-1.5 text-right num pr-2 ${bold ? 'font-semibold text-[#0B1D3A]' : ''}`}>
        {fmtINR(value, { sign })}
      </td>
    </tr>
  );
};

export const ComputationPanel = ({ computation }) => {
  const [tab, setTab] = useState('compare');
  if (!computation) return null;
  const { old: O, new: N, recommended, savings } = computation;
  const cur = tab === 'old' ? O : tab === 'new' ? N : null;

  return (
    <div className="section-card" data-testid="computation-panel">
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#0B1D3A] text-white">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#FFC72C]" />
          <div className="text-sm tracking-wider uppercase">Live Computation</div>
        </div>
        <button
          onClick={() => printComputation(computation)}
          data-testid="download-computation-btn"
          className="flex items-center gap-1 text-xs text-[#FFC72C] hover:underline"
        >
          <FileDown className="w-3 h-3" /> Print/PDF
        </button>
      </div>

      {/* Regime comparison summary */}
      <div className="p-4 border-b border-[#E2E8F0]">
        <div className="grid grid-cols-2 gap-2" data-testid="regime-comparison">
          <RegimeCard label="Old Regime" tax={O.total_tax} isRec={recommended === 'old'} testid="old-regime-card" />
          <RegimeCard label="New Regime" tax={N.total_tax} isRec={recommended === 'new'} testid="new-regime-card" />
        </div>
        <div className="mt-3 text-center text-xs">
          <span className="text-[#475569]">Save </span>
          <span className="num font-semibold text-[#166534]" data-testid="regime-savings">₹{fmtINR(savings)}</span>
          <span className="text-[#475569]"> by choosing the </span>
          <span className="font-semibold text-[#0B1D3A] uppercase" data-testid="recommended-regime">{recommended}</span>
          <span className="text-[#475569]"> regime</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#E2E8F0]">
        {[
          { k:'compare', l:'Side-by-Side' },
          { k:'old', l:'Old' },
          { k:'new', l:'New' },
        ].map(t => (
          <button key={t.k}
            data-testid={`comp-tab-${t.k}`}
            onClick={() => setTab(t.k)}
            className={`flex-1 py-2 text-xs ${tab === t.k ? 'tab-active bg-white' : 'text-[#475569] bg-[#F8F9FA]'}`}>
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'compare' ? (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-[#475569]">
              <th className="text-left py-2 pl-2">Particulars</th>
              <th className="text-right py-2">Old</th>
              <th className="text-right py-2 pr-2">New</th>
            </tr>
          </thead>
          <tbody>
            <CompareRow label="Net Salary Income" oldV={O.net_salary} newV={N.net_salary} />
            <CompareRow label="House Property" oldV={O.hp_income} newV={N.hp_income} />
            <CompareRow label="Other Sources" oldV={O.other_sources} newV={N.other_sources} />
            <CompareRow label="Gross Total Income" oldV={O.gti} newV={N.gti} bold />
            <CompareRow label="Less: Chapter VI-A" oldV={-O.total_deductions} newV={0} />
            <CompareRow label="Taxable Income" oldV={O.taxable_income} newV={N.taxable_income} bold
              testidOld="old-taxable-income" testidNew="new-taxable-income" />
            <CompareRow label="Tax on Income" oldV={O.base_tax} newV={N.base_tax} />
            <CompareRow label="Rebate u/s 87A" oldV={-O.rebate_87a} newV={-N.rebate_87a} />
            <CompareRow label="Health &amp; Edu Cess @4%" oldV={O.cess} newV={N.cess} />
            <CompareRow label="Total Tax" oldV={O.total_tax} newV={N.total_tax} bold
              testidOld="old-total-tax" testidNew="new-total-tax" />
            <CompareRow label="Less: TDS &amp; Advance Tax" oldV={-O.tds_paid} newV={-N.tds_paid} />
            <CompareRow label={O.refund_or_payable >= 0 ? 'Refund' : 'Tax Payable'}
              oldV={Math.abs(O.refund_or_payable)} newV={Math.abs(N.refund_or_payable)} bold accent
              testidOld="old-refund-payable" testidNew="new-refund-payable" />
          </tbody>
        </table>
      ) : (
        <table className="w-full text-xs">
          <tbody>
            <Row label="Gross Salary" value={cur.gross_salary} />
            <Row label="(–) HRA Exempt u/s 10(13A)" value={-cur.hra_exempt} indent={1} />
            <Row label="(–) LTA Exempt u/s 10(5)" value={-cur.lta_exempt} indent={1} />
            <Row label="(–) Standard Deduction" value={-cur.standard_deduction} indent={1} />
            <Row label="(–) Professional Tax" value={-cur.professional_tax} indent={1} />
            <Row label="Net Salary Income" value={cur.net_salary} bold />
            <Row label="House Property" value={cur.hp_income} />
            <Row label="Other Sources" value={cur.other_sources} />
            <Row label="Gross Total Income" value={cur.gti} bold />
            <Row label="(–) 80C" value={-cur.deductions_80c} indent={1} />
            <Row label="(–) 80D" value={-cur.deductions_80d} indent={1} />
            <Row label="(–) 80CCD(1B)" value={-cur.deductions_80ccd_1b} indent={1} />
            <Row label="(–) 80G" value={-cur.deductions_80g} indent={1} />
            <Row label="(–) 80TTA" value={-cur.deductions_80tta} indent={1} />
            <Row label="(–) 80E" value={-cur.deductions_80e} indent={1} />
            <Row label="(–) Others" value={-cur.deductions_other} indent={1} />
            <Row label="Taxable Income" value={cur.taxable_income} bold />
            <Row label="Tax on Income" value={cur.base_tax} />
            <Row label="Rebate u/s 87A" value={-cur.rebate_87a} indent={1} />
            <Row label="Tax after Rebate" value={cur.tax_after_rebate} />
            <Row label="Health &amp; Edu Cess @4%" value={cur.cess} />
            <Row label="Total Tax" value={cur.total_tax} bold />
            <Row label="Less: TDS &amp; Advance Tax" value={-cur.tds_paid} />
            <Row label={cur.refund_or_payable >= 0 ? 'Refund' : 'Tax Payable'}
                value={Math.abs(cur.refund_or_payable)} bold accent />
          </tbody>
        </table>
      )}
    </div>
  );
};

const CompareRow = ({ label, oldV, newV, bold, accent, testidOld, testidNew }) => {
  const refO = useRef(null), refN = useRef(null);
  const prevO = useRef(oldV), prevN = useRef(newV);
  useEffect(() => {
    if (prevO.current !== oldV && refO.current) {
      refO.current.classList.remove('flash'); void refO.current.offsetWidth; refO.current.classList.add('flash');
      prevO.current = oldV;
    }
    if (prevN.current !== newV && refN.current) {
      refN.current.classList.remove('flash'); void refN.current.offsetWidth; refN.current.classList.add('flash');
      prevN.current = newV;
    }
  }, [oldV, newV]);
  return (
    <tr className="table-row-rule">
      <td className={`py-1.5 pl-2 ${bold ? 'font-semibold text-[#0B1D3A]' : 'text-[#0F172A]'} ${accent ? 'text-[#166534]' : ''}`}>{label}</td>
      <td ref={refO} data-testid={testidOld} className={`py-1.5 text-right num ${bold ? 'font-semibold' : ''}`}>{fmtINR(oldV)}</td>
      <td ref={refN} data-testid={testidNew} className={`py-1.5 text-right num pr-2 ${bold ? 'font-semibold' : ''}`}>{fmtINR(newV)}</td>
    </tr>
  );
};

const RegimeCard = ({ label, tax, isRec, testid }) => (
  <div data-testid={testid}
       className={`border p-3 ${isRec ? 'border-[#FFC72C] bg-[#FEF9C3]' : 'border-[#E2E8F0] bg-white'}`}>
    <div className="text-[10px] tracking-[0.18em] uppercase text-[#475569] flex items-center justify-between">
      {label}
      {isRec && <span className="text-[#0B1D3A] font-bold">★ Pick</span>}
    </div>
    <div className="num text-xl font-semibold mt-1 text-[#0B1D3A]">₹{fmtINR(tax)}</div>
  </div>
);

function printComputation(c) {
  const w = window.open('', '_blank');
  if (!w) return;
  const row = (label, v) => `<tr><td>${label}</td><td style="text-align:right">₹${fmtINR(v)}</td></tr>`;
  const html = `
    <html><head><title>Computation Sheet</title>
    <style>
      body{font-family:'IBM Plex Sans',Arial,sans-serif;color:#0F172A;padding:32px;max-width:780px;margin:auto}
      h1{font-family:Georgia,serif;color:#0B1D3A;border-bottom:3px double #0B1D3A;padding-bottom:8px}
      h2{font-family:Georgia,serif;color:#0B1D3A;margin-top:24px}
      table{width:100%;border-collapse:collapse;font-size:13px}
      td{padding:4px 8px;border-bottom:1px solid #E2E8F0}
      .rec{background:#FEF9C3;padding:8px;border:1px solid #FFC72C;margin:12px 0}
      .num{font-variant-numeric:tabular-nums}
    </style></head><body class="num">
    <h1>Computation of Total Income — AY 2025-26</h1>
    <div class="rec"><b>Recommended Regime:</b> ${c.recommended.toUpperCase()} — saves ₹${fmtINR(c.savings)}</div>
    <h2>Old Regime</h2><table>
      ${row('Net Salary', c.old.net_salary)}
      ${row('House Property', c.old.hp_income)}
      ${row('Other Sources', c.old.other_sources)}
      ${row('Gross Total Income', c.old.gti)}
      ${row('Chapter VI-A Deductions', c.old.total_deductions)}
      ${row('Taxable Income', c.old.taxable_income)}
      ${row('Tax + Cess', c.old.total_tax)}
      ${row(c.old.refund_or_payable>=0?'Refund':'Tax Payable', Math.abs(c.old.refund_or_payable))}
    </table>
    <h2>New Regime</h2><table>
      ${row('Net Salary', c.new.net_salary)}
      ${row('House Property', c.new.hp_income)}
      ${row('Other Sources', c.new.other_sources)}
      ${row('Gross Total Income', c.new.gti)}
      ${row('Taxable Income', c.new.taxable_income)}
      ${row('Tax + Cess', c.new.total_tax)}
      ${row(c.new.refund_or_payable>=0?'Refund':'Tax Payable', Math.abs(c.new.refund_or_payable))}
    </table>
    <p style="font-size:11px;color:#475569;margin-top:24px">Generated by CA ITR Studio. Computed as per Income-tax Act, 1961 — AY 2025-26.</p>
    </body></html>`;
  w.document.write(html); w.document.close(); w.focus(); w.print();
}
