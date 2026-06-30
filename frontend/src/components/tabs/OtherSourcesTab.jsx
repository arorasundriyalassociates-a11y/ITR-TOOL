import { NumField, SectionTitle } from './fields';

export const OtherSourcesTab = ({ data, onChange }) => (
  <div data-testid="other-tab" className="space-y-4">
    <SectionTitle>Income from Other Sources</SectionTitle>
    <div className="grid grid-cols-2 gap-4">
      <NumField label="Interest — Savings Account" k="interest_savings" data={data} onChange={onChange} hint="80TTA up to ₹10k" />
      <NumField label="Interest — Fixed Deposits" k="interest_fd" data={data} onChange={onChange} />
      <NumField label="Dividend Income" k="dividend_income" data={data} onChange={onChange} />
      <NumField label="Any Other Income" k="other_income" data={data} onChange={onChange} />
    </div>
  </div>
);
