import { NumField, SectionTitle } from './fields';

export const HousePropertyTab = ({ data, onChange }) => (
  <div data-testid="hp-tab" className="space-y-4">
    <SectionTitle>Property Details</SectionTitle>
    <div>
      <label className="text-xs text-[#475569] font-medium">Property Type</label>
      <div className="flex gap-2 mt-1">
        {[
          { v: 'self_occupied', l: 'Self Occupied' },
          { v: 'let_out', l: 'Let Out' },
        ].map(opt => (
          <button key={opt.v}
            data-testid={`hp-type-${opt.v}`}
            onClick={() => onChange({ hp_type: opt.v })}
            className={`px-3 py-1.5 text-sm border rounded-sm ${data.hp_type === opt.v ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]' : 'border-[#E2E8F0] text-[#475569]'}`}>
            {opt.l}
          </button>
        ))}
      </div>
    </div>
    <SectionTitle>Income / Loss</SectionTitle>
    <div className="grid grid-cols-2 gap-4">
      <NumField label="Annual Value (Rent Received)" k="hp_annual_value" data={data} onChange={onChange} hint="0 for Self Occupied" />
      <NumField label="Municipal Tax Paid" k="hp_municipal_tax" data={data} onChange={onChange} />
      <NumField label="Interest on Housing Loan" k="hp_interest_loan" data={data} onChange={onChange}
        testid="hp-interest-input" hint="SOP cap ₹2L (old only)" />
    </div>
    <div className="text-xs text-[#475569] bg-[#F8F9FA] border border-[#E2E8F0] p-3 rounded-sm">
      <b className="text-[#0B1D3A]">Note:</b> Standard deduction of 30% on NAV is auto-applied for Let-Out property. SOP interest deduction is not available in New Regime.
    </div>
  </div>
);
