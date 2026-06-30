import { NumField, TextField, SectionTitle } from './fields';
import { fmtINR } from '../../lib/taxCompute';
import { X } from 'lucide-react';

export const SalaryTab = ({ data, onChange }) => {
  const employers = Array.isArray(data.employers) ? data.employers : [];
  const removeEmployer = (idx) => {
    const next = employers.filter((_, i) => i !== idx);
    onChange({ employers: next });
  };
  return (
    <div data-testid="salary-tab" className="space-y-4">
      {employers.length > 0 && (
        <div>
          <SectionTitle>Employers Imported ({employers.length})</SectionTitle>
          <div className="space-y-1">
            {employers.map((emp, i) => (
              <div key={i} className="flex items-center justify-between text-xs border border-[#E2E8F0] px-3 py-2 bg-[#F8F9FA]"
                   data-testid={`employer-row-${i}`}>
                <div className="font-semibold text-[#0B1D3A]">{emp.name || 'Unnamed Employer'}</div>
                <div className="num text-[#475569]">
                  Salary ₹{fmtINR(emp.gross_salary)} · TDS ₹{fmtINR(emp.tds)}
                </div>
                <button onClick={() => removeEmployer(i)} className="text-[#991B1B] hover:bg-red-50 p-1"
                  data-testid={`remove-employer-${i}`}>
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <div className="text-[11px] text-[#475569] italic mt-1">
              Tip: Upload additional Form 16 PDFs above to aggregate multi-employer salary automatically.
            </div>
          </div>
        </div>
      )}

      <SectionTitle>Employer</SectionTitle>
      <TextField label="Employer Name (current)" k="employer_name" data={data} onChange={onChange} />

      <SectionTitle>Salary u/s 17 — Aggregated</SectionTitle>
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
};
