import { NumField, SectionTitle } from './fields';

export const CapitalGainsTab = ({ data, onChange }) => (
  <div data-testid="cg-tab" className="space-y-4">
    <SectionTitle>Equity Shares / Equity Mutual Funds</SectionTitle>
    <div className="grid grid-cols-2 gap-4">
      <NumField label="LTCG — Equity (sec 112A)" k="ltcg_equity" data={data} onChange={onChange}
        testid="ltcg-equity-input" hint="@12.5% above ₹1.25L" />
      <NumField label="STCG — Equity (sec 111A)" k="stcg_equity" data={data} onChange={onChange}
        testid="stcg-equity-input" hint="@20% flat" />
    </div>
    <SectionTitle>Other Assets (Property / Debt MF / Gold etc.)</SectionTitle>
    <div className="grid grid-cols-2 gap-4">
      <NumField label="LTCG — Other (sec 112)" k="ltcg_other" data={data} onChange={onChange}
        hint="@12.5% (post 23-Jul-24, no indexation)" />
      <NumField label="STCG — Other" k="stcg_other" data={data} onChange={onChange}
        hint="Added to slab income" />
    </div>
    <div className="text-xs text-[#475569] bg-[#FEF9C3] border border-[#FFC72C] p-3 rounded-sm">
      <b className="text-[#0B1D3A]">Note:</b> Rates effective from 23 July 2024 per Finance (No.2) Act, 2024. 87A rebate does NOT apply on special-rate capital gains.
    </div>
  </div>
);
