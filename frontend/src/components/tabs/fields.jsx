import { Input } from '../ui/input';

export const NumField = ({ label, k, data, onChange, testid, hint }) => (
  <div>
    <div className="flex items-baseline justify-between">
      <label className="text-xs text-[#475569] font-medium">{label}</label>
      {hint && <span className="text-[10px] text-[#94A3B8]">{hint}</span>}
    </div>
    <Input
      type="number"
      data-testid={testid || `field-${k}`}
      value={data[k] ?? 0}
      onChange={(e) => onChange({ [k]: Number(e.target.value) || 0 })}
      className="num rounded-sm text-right h-9"
      step="any"
    />
  </div>
);

export const TextField = ({ label, k, data, onChange, testid }) => (
  <div>
    <label className="text-xs text-[#475569] font-medium">{label}</label>
    <Input
      data-testid={testid || `field-${k}`}
      value={data[k] ?? ''}
      onChange={(e) => onChange({ [k]: e.target.value })}
      className="rounded-sm h-9"
    />
  </div>
);

export const SectionTitle = ({ children }) => (
  <div className="text-[10px] tracking-[0.2em] uppercase text-[#475569] font-semibold border-b border-[#E2E8F0] pb-1 mb-3 mt-2">
    {children}
  </div>
);
