import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, Upload, Loader2, CheckCircle2, FileText } from 'lucide-react';
import { getITR, updateITR, getClient, extractForm16 } from '../lib/api';
import { computeTax } from '../lib/taxCompute';
import { toast } from 'sonner';
import { ComputationPanel } from '../components/ComputationPanel';
import { SalaryTab } from '../components/tabs/SalaryTab';
import { HousePropertyTab } from '../components/tabs/HousePropertyTab';
import { OtherSourcesTab } from '../components/tabs/OtherSourcesTab';
import { DeductionsTab } from '../components/tabs/DeductionsTab';
import { TaxesPaidTab } from '../components/tabs/TaxesPaidTab';

const TABS = [
  { key: 'salary', label: 'Salary' },
  { key: 'hp', label: 'House Property' },
  { key: 'other', label: 'Other Sources' },
  { key: 'ded', label: 'Deductions' },
  { key: 'taxes', label: 'Taxes Paid' },
];

export default function ITREditor() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('salary');
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [extracted, setExtracted] = useState(false);
  const fileRef = useRef(null);
  const saveTimer = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const itr = await getITR(id);
        setData(itr);
        const c = await getClient(itr.client_id);
        setClient(c);
      } catch (e) {
        toast.error('Could not load ITR');
      }
    })();
  }, [id]);

  const onChange = useCallback((patch) => {
    setData(prev => {
      const next = { ...prev, ...patch };
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(async () => {
        setSaving(true);
        try { await updateITR(id, patch); } catch (_e) { /* ignore */ } finally { setSaving(false); }
      }, 600);
      return next;
    });
  }, [id]);

  const computation = useMemo(() => data ? computeTax(data) : null, [data]);

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) { toast.error('Please upload a PDF'); return; }
    setUploading(true); setExtracted(false);
    try {
      const res = await extractForm16(file);
      const e = res.data || {};
      const patch = {
        employer_name: e.employer_name || data.employer_name,
        gross_salary: e.gross_salary || 0,
        basic_salary: e.basic_salary || 0,
        hra_received: e.hra_received || 0,
        hra_exempt: e.hra_exempt || 0,
        lta_exempt: e.lta_exempt || 0,
        other_allowances: e.other_allowances || 0,
        perquisites: e.perquisites || 0,
        professional_tax: e.professional_tax || 0,
        sec_80c: e.sec_80c || 0,
        sec_80d: e.sec_80d || 0,
        sec_80ccd_1b: e.sec_80ccd_1b || 0,
        sec_80g: e.sec_80g || 0,
        sec_80tta: e.sec_80tta || 0,
        sec_80e: e.sec_80e || 0,
        tds_salary: e.tds_salary || 0,
      };
      onChange(patch);
      setExtracted(true);
      toast.success('Form 16 extracted — figures pre-filled');
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Extraction failed';
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  if (!data || !client) {
    return <div className="p-10 text-center text-[#475569]" data-testid="itr-loading">Loading ITR…</div>;
  }

  return (
    <div className="max-w-[1500px] mx-auto px-6 py-6" data-testid="itr-editor">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-[#475569] hover:text-[#0B1D3A] flex items-center gap-1 text-sm" data-testid="back-to-dashboard">
            <ChevronLeft className="w-4 h-4" /> Dashboard
          </Link>
          <span className="text-[#CBD5E1]">/</span>
          <div>
            <div className="text-[10px] tracking-[0.2em] uppercase text-[#475569]">Client</div>
            <div className="font-semibold text-[#0B1D3A]" data-testid="itr-client-name">{client.name} <span className="text-[#475569] num font-normal text-xs ml-1">{client.pan}</span></div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#475569]">
          <span>AY {data.assessment_year}</span>
          <span className={`flex items-center gap-1 ${saving ? 'text-[#0B1D3A]' : 'text-[#166534]'}`} data-testid="autosave-status">
            {saving ? <><Loader2 className="w-3 h-3 animate-spin" /> Saving…</> : <><CheckCircle2 className="w-3 h-3" /> Saved</>}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT PANE — DATA ENTRY */}
        <div className="lg:col-span-8 space-y-5">
          {/* Form 16 drop zone */}
          <div
            className={`dropzone ${dragging ? 'drag' : ''} p-6 cursor-pointer`}
            data-testid="form16-dropzone"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]); }}
          >
            <input ref={fileRef} type="file" accept="application/pdf" className="hidden" data-testid="form16-input"
              onChange={(e) => handleFile(e.target.files?.[0])} />
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#0B1D3A] text-[#FFC72C] grid place-items-center">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
              </div>
              <div className="flex-1">
                <div className="font-semibold text-[#0B1D3A]" style={{fontFamily:'Newsreader', fontSize:'1.15rem'}}>
                  {uploading ? 'Extracting Form 16…' : extracted ? 'Form 16 imported successfully' : 'Drop Form 16 PDF here'}
                </div>
                <div className="text-xs text-[#475569] mt-1">
                  {uploading ? 'Reading every figure with AI — usually 10–25 seconds.' : 'Or click to browse. All figures auto-fill in the form below.'}
                </div>
              </div>
              {extracted && <CheckCircle2 className="w-6 h-6 text-[#166534]" data-testid="form16-extracted-indicator" />}
            </div>
          </div>

          {/* Tabs */}
          <div className="section-card">
            <div className="flex border-b border-[#E2E8F0] bg-[#F8F9FA]" data-testid="itr-tabs">
              {TABS.map(t => (
                <button key={t.key}
                  data-testid={`tab-${t.key}`}
                  onClick={() => setTab(t.key)}
                  className={`px-4 py-3 text-sm ${tab === t.key ? 'tab-active bg-white' : 'text-[#475569] hover:text-[#0B1D3A]'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="p-6">
              {tab === 'salary' && <SalaryTab data={data} onChange={onChange} />}
              {tab === 'hp' && <HousePropertyTab data={data} onChange={onChange} />}
              {tab === 'other' && <OtherSourcesTab data={data} onChange={onChange} />}
              {tab === 'ded' && <DeductionsTab data={data} onChange={onChange} />}
              {tab === 'taxes' && <TaxesPaidTab data={data} onChange={onChange} />}
            </div>
          </div>
        </div>

        {/* RIGHT PANE — LIVE COMPUTATION */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-4">
            <ComputationPanel computation={computation} />
          </div>
        </aside>
      </div>
    </div>
  );
}
