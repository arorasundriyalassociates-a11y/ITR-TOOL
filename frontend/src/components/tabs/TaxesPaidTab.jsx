import { NumField, SectionTitle } from './fields';
import { AisUploader } from '../AisUploader';

export const TaxesPaidTab = ({ data, onChange }) => (
  <div data-testid="taxes-tab" className="space-y-4">
    <AisUploader data={data} onChange={onChange} />
    <SectionTitle>Taxes Already Paid</SectionTitle>
    <div className="grid grid-cols-2 gap-4">
      <NumField label="TDS on Salary (Form 16)" k="tds_salary" data={data} onChange={onChange} testid="tds-salary-input" />
      <NumField label="TDS on Other Income (Form 16A / 26AS)" k="tds_other" data={data} onChange={onChange} />
      <NumField label="Advance Tax Paid" k="advance_tax" data={data} onChange={onChange} />
      <NumField label="Self-Assessment Tax Paid" k="self_assessment_tax" data={data} onChange={onChange} />
    </div>
  </div>
);
