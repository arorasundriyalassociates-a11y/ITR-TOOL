import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ChevronLeft, Upload, Loader2, CheckCircle2, Share2, Download } from 'lucide-react';
import { getITR, updateITR, getClient, extractForm16, exportITRJson } from '../lib/api';
import { computeTax } from '../lib/taxCompute';
import { toast } from 'sonner';
import { ComputationPanel } from '../components/ComputationPanel';
import { SalaryTab } from '../components/tabs/SalaryTab';
import { HousePropertyTab } from '../components/tabs/HousePropertyTab';
import { OtherSourcesTab } from '../components/tabs/OtherSourcesTab';
import { DeductionsTab } from '../components/tabs/DeductionsTab';
import { TaxesPaidTab } from '../components/tabs/TaxesPaidTab';
import { CapitalGainsTab } from '../components/tabs/CapitalGainsTab';
import { DocumentVault } from '../components/DocumentVault';
import { ShareDialog } from '../components/ShareDialog';
import { Button } from '../components/ui/button';

const TABS = [
  { key: 'salary', label: 'Salary', alt: 'salary' },
  { key: 'hp', label: 'House Property', alt: 'house' },
  { key: 'cg', label: 'Capital Gains', alt: 'cg' },
  { key: 'other', label: 'Other Sources', alt: 'other' },
  { key: 'ded', label: 'Deductions', alt: 'deductions' },
  { key: 'taxes', label: 'Taxes Paid', alt: 'tds' },
  { key: 'docs', label: 'Documents', alt: 'docs' },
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
  const [shareOpen, setShareOpen] = useState(false);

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

  const computation = useMemo(() => data ? computeTax(data, client?.age_category || 'general') : null, [data, client]);

  const downloadJson = async () => {
    try {
      const j = await exportITRJson(id);
      const blob = new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `ITR-1_${client?.pan || 'export'}_AY${data?.assessment_year || '2025-26'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('ITR-1 JSON downloaded');
    } catch {
      toast.error('Export failed');
    }
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) { toast.error('Please upload a PDF'); return; }
    setUploading(true); setExtracted(false);
    try {
      const res = await extractForm16(file);
      const e = res.data || {};
      // ADD to existing values (multi-employer aggregation)
      const add = (k) => (data[k] || 0) + (e[k] || 0);
      const empList = Array.isArray(data.employers) ? [...data.employers] : [];
      if (e.employer_name) empList.push({ name: e.employer_name, gross_salary: e.gross_salary || 0, tds: e.tds_salary || 0 });
      const patch = {
        employer_name: e.employer_name || data.employer_name,
        employers: empList,
        gross_salary: add('gross_salary'),
        basic_salary: add('basic_salary'),
        hra_received: add('hra_received'),
        hra_exempt: add('hra_exempt'),
        lta_exempt: add('lta_exempt'),
        other_allowances: add('other_allowances'),
        perquisites: add('perquisites'),
        professional_tax: add('professional_tax'),
        sec_80c: add('sec_80c'),
        sec_80d: add('sec_80d'),
        sec_80ccd_1b: add('sec_80ccd_1b'),
        sec_80g: add('sec_80g'),
        sec_80tta: add('sec_80tta'),
        sec_80e: add('sec_80e'),
        tds_salary: add('tds_salary'),
      };
      onChange(patch);
      setExtracted(true);
      toast.success(`Form 16 imported${empList.length > 1 ? ` (employer ${empList.length} added)` : ''}`);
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
          <Link to="/app" className="text-[#475569] hover:text-[#0B1D3A] flex items-center gap-1 text-sm" data-testid="back-to-dashboard">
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
          <Button onClick={downloadJson} data-testid="export-json-btn"
            variant="outline" className="h-8 rounded-sm border-[#0B1D3A] text-[#0B1D3A]">
            <Download className="w-3 h-3 mr-1" /> ITR-1 JSON
          </Button>
          <Button onClick={() => setShareOpen(true)} data-testid="share-btn"
            className="bg-[#FFC72C] hover:bg-[#F0B41A] text-[#0B1D3A] h-8 rounded-sm font-semibold">
            <Share2 className="w-3 h-3 mr-1" /> Share
          </Button>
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
                  data-testid-alt={`tab-${t.alt}`}
                  onClick={() => setTab(t.key)}
                  className={`px-4 py-3 text-sm ${tab === t.key ? 'tab-active bg-white' : 'text-[#475569] hover:text-[#0B1D3A]'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="p-6">
              {tab === 'salary' && <SalaryTab data={data} onChange={onChange} />}
              {tab === 'hp' && <HousePropertyTab data={data} onChange={onChange} />}
              {tab === 'cg' && <CapitalGainsTab data={data} onChange={onChange} />}
              {tab === 'other' && <OtherSourcesTab data={data} onChange={onChange} />}
              {tab === 'ded' && <DeductionsTab data={data} onChange={onChange} />}
              {tab === 'taxes' && <TaxesPaidTab data={data} onChange={onChange} />}
              {tab === 'docs' && <DocumentVault clientId={data.client_id} />}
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
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} itrId={id} />
    </div>
  );
}
