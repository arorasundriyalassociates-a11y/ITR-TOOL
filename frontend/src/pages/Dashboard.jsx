import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Trash2, FileText, Users, Calendar } from 'lucide-react';
import { listClients, createClient, deleteClient, createITR, listITRsByClient } from '../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { daysToDeadline } from '../lib/taxCompute';

export default function Dashboard() {
  const nav = useNavigate();
  const [clients, setClients] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', pan: '', email: '', phone: '', assessment_year: '2025-26', age_category: 'general' });
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    try {
      const rows = await listClients();
      setClients(rows);
    } catch (e) {
      toast.error('Failed to load clients');
    }
  };
  useEffect(() => { refresh(); }, []);

  const onCreate = async () => {
    if (!form.name || !form.pan) { toast.error('Name and PAN are required'); return; }
    setLoading(true);
    try {
      const c = await createClient(form);
      const itr = await createITR({ client_id: c.id, assessment_year: c.assessment_year });
      toast.success('Client created');
      setOpen(false);
      nav(`/itr/${itr.id}`);
    } catch (e) {
      toast.error('Failed to create client');
    } finally {
      setLoading(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm('Delete this client and all their ITRs?')) return;
    try { await deleteClient(id); refresh(); toast.success('Deleted'); }
    catch { toast.error('Delete failed'); }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-10" data-testid="dashboard-page">
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-[10px] tracking-[0.25em] text-[#475569] uppercase">Practice Workspace</div>
          <h1 className="text-4xl mt-2" style={{fontFamily:'Newsreader', fontWeight:600, letterSpacing:'-0.02em'}}>
            Client Ledger
          </h1>
          <p className="text-[#475569] mt-2 text-sm">Manage clients, prepare ITRs with live computation, compare regimes in real time.</p>
        </div>
        <Button
          data-testid="new-client-btn"
          onClick={() => setOpen(true)}
          className="bg-[#FFC72C] hover:bg-[#F0B41A] text-[#0B1D3A] font-semibold rounded-sm gap-2 h-10 px-5"
        >
          <Plus className="w-4 h-4" /> New Client &amp; ITR
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
        <Stat label="Clients" value={clients.length} icon={<Users className="w-4 h-4" />} />
        <Stat label="Assessment Year" value="2025-26" />
        <DeadlineCard />
      </div>

      <div className="section-card">
        <div className="px-5 py-3 border-b border-[#E2E8F0] flex items-center justify-between bg-[#F8F9FA]">
          <div className="text-sm font-semibold text-[#0B1D3A]">Clients</div>
          <div className="text-xs text-[#475569]">{clients.length} record(s)</div>
        </div>
        {clients.length === 0 ? (
          <div className="p-12 text-center text-[#475569]" data-testid="empty-clients">
            <FileText className="w-10 h-10 mx-auto text-[#CBD5E1] mb-3" />
            No clients yet. Click <span className="text-[#0B1D3A] font-semibold">New Client &amp; ITR</span> to begin.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-[#475569] bg-[#F8F9FA]">
                <th className="px-5 py-2">Name</th>
                <th className="px-5 py-2">PAN</th>
                <th className="px-5 py-2">AY</th>
                <th className="px-5 py-2">Email</th>
                <th className="px-5 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(c => (
                <ClientRow key={c.id} client={c} onDelete={() => onDelete(c.id)} />
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="new-client-dialog">
          <DialogHeader><DialogTitle style={{fontFamily:'Newsreader'}}>New Client &amp; ITR</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div><Label>Client Name</Label>
              <Input data-testid="client-name-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            </div>
            <div><Label>PAN</Label>
              <Input data-testid="client-pan-input" value={form.pan} onChange={e => setForm({...form, pan: e.target.value.toUpperCase()})} maxLength={10} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Email</Label>
                <Input data-testid="client-email-input" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
              </div>
              <div><Label>Phone</Label>
                <Input data-testid="client-phone-input" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
              </div>
            </div>
            <div>
              <Label>Age Category</Label>
              <div className="flex gap-2 mt-1">
                {[
                  { v:'general', l:'< 60 yrs' },
                  { v:'senior', l:'Senior 60-79' },
                  { v:'super_senior', l:'Super Senior 80+' },
                ].map(opt => (
                  <button key={opt.v} type="button"
                    data-testid={`age-cat-${opt.v}`}
                    onClick={() => setForm({...form, age_category: opt.v})}
                    className={`px-3 py-1.5 text-xs border rounded-sm ${form.age_category === opt.v ? 'bg-[#0B1D3A] text-white border-[#0B1D3A]' : 'border-[#E2E8F0] text-[#475569]'}`}>
                    {opt.l}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} data-testid="cancel-client-btn">Cancel</Button>
            <Button onClick={onCreate} disabled={loading} className="bg-[#0B1D3A] text-white hover:bg-[#15315E]" data-testid="save-client-btn" id="create-client-submit">
              {loading ? 'Creating…' : 'Create & Open ITR'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const Stat = ({ label, value, icon }) => (
  <div className="section-card p-5">
    <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#475569]">{icon}{label}</div>
    <div className="mt-2 num text-3xl text-[#0B1D3A]" style={{fontFamily:'Newsreader'}}>{value}</div>
  </div>
);

const DeadlineCard = () => {
  const days = daysToDeadline('2025-07-31');
  const isPast = days < 0;
  return (
    <div className="section-card p-5 border-l-4 border-l-[#FFC72C]" data-testid="deadline-card">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#475569]">
        <Calendar className="w-4 h-4" /> ITR Filing Deadline (Non-Audit)
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <div className="num text-3xl text-[#0B1D3A]" style={{fontFamily:'Newsreader'}}>
          {isPast ? `${Math.abs(days)}d ago` : `${days}d left`}
        </div>
        <div className="text-xs text-[#475569]">31 Jul 2025</div>
      </div>
    </div>
  );
};

const ClientRow = ({ client, onDelete }) => {
  const [itrs, setItrs] = useState([]);
  useEffect(() => { listITRsByClient(client.id).then(setItrs).catch(()=>{}); }, [client.id]);
  return (
    <tr className="table-row-rule hover:bg-[#FFFBEB]/40">
      <td className="px-5 py-3 font-semibold text-[#0B1D3A]" data-testid={`client-name-${client.id}`}>{client.name}</td>
      <td className="px-5 py-3 num text-[#0F172A]">{client.pan}</td>
      <td className="px-5 py-3">{client.assessment_year}</td>
      <td className="px-5 py-3 text-[#475569]">{client.email || '—'}</td>
      <td className="px-5 py-3 text-right">
        <div className="inline-flex gap-2">
          {itrs[0] && (
            <Link to={`/itr/${itrs[0].id}`}
              data-testid={`open-itr-${client.id}`}
              className="px-3 py-1.5 bg-[#0B1D3A] text-white text-xs hover:bg-[#15315E]">
              Open ITR
            </Link>
          )}
          <button onClick={onDelete} data-testid={`delete-client-${client.id}`}
            className="px-2 py-1.5 border border-[#E2E8F0] text-[#991B1B] hover:bg-red-50">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
};
