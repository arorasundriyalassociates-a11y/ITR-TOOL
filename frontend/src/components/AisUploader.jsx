import { useState, useRef } from 'react';
import { Upload, Loader2, CheckCircle2 } from 'lucide-react';
import { extractAIS } from '../lib/api';
import { toast } from 'sonner';

export const AisUploader = ({ onChange, data }) => {
  const [uploading, setUploading] = useState(false);
  const [done, setDone] = useState(false);
  const ref = useRef(null);

  const handle = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) { toast.error('Upload PDF only'); return; }
    setUploading(true); setDone(false);
    try {
      const res = await extractAIS(file);
      const e = res.data || {};
      // ADD to existing (multi-source aggregation)
      const patch = {
        tds_salary: (data.tds_salary || 0) + (e.tds_salary || 0),
        tds_other: (data.tds_other || 0) + (e.tds_other || 0),
        advance_tax: (data.advance_tax || 0) + (e.advance_tax || 0),
        self_assessment_tax: (data.self_assessment_tax || 0) + (e.self_assessment_tax || 0),
        interest_savings: (data.interest_savings || 0) + (e.interest_savings || 0),
        interest_fd: (data.interest_fd || 0) + (e.interest_fd || 0),
        dividend_income: (data.dividend_income || 0) + (e.dividend_income || 0),
        ltcg_equity: (data.ltcg_equity || 0) + (e.ltcg_equity || 0),
        stcg_equity: (data.stcg_equity || 0) + (e.stcg_equity || 0),
      };
      onChange(patch);
      setDone(true);
      toast.success('26AS / AIS imported — TDS & income added');
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Extraction failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      data-testid="ais-dropzone"
      onClick={() => ref.current?.click()}
      className="dropzone p-4 cursor-pointer flex items-center gap-3"
    >
      <input ref={ref} type="file" accept="application/pdf" className="hidden"
        data-testid="ais-input" onChange={(e) => handle(e.target.files?.[0])} />
      <div className="w-10 h-10 bg-[#0B1D3A] text-[#FFC72C] grid place-items-center">
        {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
      </div>
      <div className="flex-1">
        <div className="text-sm font-semibold text-[#0B1D3A]">
          {uploading ? 'Reading 26AS / AIS…' : done ? 'AIS imported — figures added above' : 'Import 26AS / AIS PDF'}
        </div>
        <div className="text-[11px] text-[#475569]">Auto-aggregates TDS, interest, dividends, capital gains.</div>
      </div>
      {done && <CheckCircle2 className="w-5 h-5 text-[#166534]" />}
    </div>
  );
};
