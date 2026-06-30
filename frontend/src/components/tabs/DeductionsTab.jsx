import { NumField, SectionTitle } from './fields';

export const DeductionsTab = ({ data, onChange }) => (
  <div data-testid="ded-tab" className="space-y-4">
    <SectionTitle>Chapter VI-A Deductions (Old Regime)</SectionTitle>
    <div className="grid grid-cols-2 gap-4">
      <NumField label="80C — LIC/PPF/ELSS/EPF/Tuition" k="sec_80c" data={data} onChange={onChange} testid="sec-80c-input" hint="Max ₹1,50,000" />
      <NumField label="80D — Health Insurance" k="sec_80d" data={data} onChange={onChange} hint="Self/Parents" />
      <NumField label="80CCD(1B) — NPS Additional" k="sec_80ccd_1b" data={data} onChange={onChange} hint="Max ₹50,000" />
      <NumField label="80G — Donations" k="sec_80g" data={data} onChange={onChange} />
      <NumField label="80TTA — Savings Interest" k="sec_80tta" data={data} onChange={onChange} hint="Max ₹10,000" />
      <NumField label="80E — Education Loan Interest" k="sec_80e" data={data} onChange={onChange} />
      <NumField label="Other Deductions" k="other_deductions" data={data} onChange={onChange} />
    </div>
    <div className="text-xs text-[#475569] bg-[#FEF9C3] border border-[#FFC72C] p-3 rounded-sm">
      <b className="text-[#0B1D3A]">Tip:</b> These deductions apply only under the <b>Old Regime</b>. The New Regime offers higher standard deduction (₹75,000) but disallows Chapter VI-A.
    </div>
  </div>
);
