import { NumField, TextField, SectionTitle } from './fields';

export const SalaryTab = ({ data, onChange }) => (
  <div data-testid="salary-tab" className="space-y-4">
    <SectionTitle>Employer</SectionTitle>
    <TextField label="Employer Name" k="employer_name" data={data} onChange={onChange} />

    <SectionTitle>Salary u/s 17</SectionTitle>
    <div className="grid grid-cols-2 gap-4">
      <NumField label="Gross Salary (incl. perqs)" k="gross_salary" data={data} onChange={onChange} testid="gross-salary-input" />
      <NumField label="Basic Salary" k="basic_salary" data={data} onChange={onChange} />
      <NumField label="HRA Received" k="hra_received" data={data} onChange={onChange} />
      <NumField label="HRA Exempt u/s 10(13A)" k="hra_exempt" data={data} onChange={onChange} testid="hra-exempt-input" hint="Old regime only" />
      <NumField label="LTA Exempt u/s 10(5)" k="lta_exempt" data={data} onChange={onChange} />
      <NumField label="Other Allowances" k="other_allowances" data={data} onChange={onChange} />
      <NumField label="Perquisites" k="perquisites" data={data} onChange={onChange} />
      <NumField label="Professional Tax u/s 16(iii)" k="professional_tax" data={data} onChange={onChange} hint="Max ₹2,500" />
    </div>
  </div>
);
