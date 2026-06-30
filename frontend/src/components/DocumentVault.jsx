import { useEffect, useRef, useState } from 'react';
import { Upload, Trash2, Download, FileText, Loader2, CheckCircle2 } from 'lucide-react';
import { api, API } from '../lib/api';
import { toast } from 'sonner';
import { fmtINR } from '../lib/taxCompute';

const CATEGORIES = [
  { k: 'pan', l: 'PAN Card' },
  { k: 'aadhaar', l: 'Aadhaar' },
  { k: 'form16', l: 'Form 16' },
  { k: 'form16a', l: 'Form 16A' },
  { k: 'ais', l: '26AS / AIS' },
  { k: 'bank_statement', l: 'Bank Statement' },
  { k: 'investment_proof', l: 'Investment Proof' },
  { k: 'rent_receipt', l: 'Rent Receipts' },
  { k: 'other', l: 'Other' },
];

const fmtBytes = (b) => b < 1024 ? `${b}B` : b < 1024*1024 ? `${(b/1024).toFixed(1)}KB` : `${(b/1024/1024).toFixed(1)}MB`;

export const DocumentVault = ({ clientId }) => {
  const [docs, setDocs] = useState([]);
  const [uploading, setUploading] = useState('');
  const refs = useRef({});

  const load = async () => {
    try {
      const r = await api.get(`/documents/by-client/${clientId}`);
      setDocs(r.data);
    } catch { /* ignore */ }
  };
  useEffect(() => { if (clientId) load(); }, [clientId]);

  const handleUpload = async (cat, file) => {
    if (!file) return;
    setUploading(cat);
    const fd = new FormData();
    fd.append('client_id', clientId);
    fd.append('category', cat);
    fd.append('file', file);
    try {
      await api.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(`${CATEGORIES.find(c => c.k === cat)?.l} uploaded`);
      load();
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading('');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this document?')) return;
    try { await api.delete(`/documents/${id}`); load(); } catch { /* ignore */ }
  };

  const byCat = (c) => docs.filter(d => d.category === c);

  return (
    <div data-testid="doc-vault" className="space-y-3">
      <div className="text-[10px] tracking-[0.2em] uppercase text-[#475569] font-semibold border-b border-[#E2E8F0] pb-1">
        Client Document Vault · {docs.length} file(s)
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {CATEGORIES.map(c => {
          const files = byCat(c.k);
          return (
            <div key={c.k} className="border border-[#E2E8F0] bg-white p-3" data-testid={`doc-cat-${c.k}`}>
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-[#0B1D3A]">{c.l}</div>
                <button
                  onClick={() => refs.current[c.k]?.click()}
                  data-testid={`upload-${c.k}-btn`}
                  className="text-[11px] flex items-center gap-1 bg-[#0F4C4F] text-white px-2 py-1 hover:bg-[#0A3537]">
                  {uploading === c.k ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                  Upload
                </button>
                <input ref={el => refs.current[c.k] = el} type="file" className="hidden"
                  data-testid={`upload-${c.k}-input`}
                  onChange={e => handleUpload(c.k, e.target.files?.[0])} />
              </div>
              {files.length === 0 ? (
                <div className="text-[11px] text-[#94A3B8] mt-2 italic">No files</div>
              ) : (
                <div className="mt-2 space-y-1">
                  {files.map(f => (
                    <div key={f.id} className="flex items-center justify-between text-[11px] py-1 border-b border-[#F1F5F9]" data-testid={`doc-${f.id}`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3 h-3 text-[#475569] flex-shrink-0" />
                        <span className="truncate text-[#0F172A]">{f.filename}</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="num text-[#475569]">{fmtBytes(f.size)}</span>
                        <a href={`${API}/documents/${f.id}/download`} target="_blank" rel="noreferrer"
                           className="text-[#0F4C4F] hover:underline" data-testid={`download-${f.id}`}>
                          <Download className="w-3 h-3" />
                        </a>
                        <button onClick={() => remove(f.id)} className="text-[#991B1B]" data-testid={`delete-doc-${f.id}`}>
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-4 p-3 bg-[#E6F0F0] border border-[#0F4C4F]/20 text-xs text-[#0F4C4F] flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4" />
        Files stored securely in Taxperience cloud · OneDrive sync coming soon
      </div>
    </div>
  );
};
