import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  ArrowRight, FileText, Zap, GitCompareArrows, TrendingUp, Share2,
  FileDown, Users, ShieldCheck, Calendar, Sparkles, Upload, FileSpreadsheet
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { daysToDeadline, fmtINR } from '../lib/taxCompute';

const FEATURES = [
  { icon: Upload, title: 'Form 16 Auto-Extract', desc: 'Drop the PDF — Gemini AI reads every figure (gross salary, HRA exempt, 80C, TDS) and pre-fills the form. No more manual punching.' },
  { icon: Zap, title: 'Real-Time Computation', desc: 'No "Calculate" button. Edit any field — the computation pane updates instantly with a soft yellow pulse on changed cells.' },
  { icon: GitCompareArrows, title: 'Old vs New Regime', desc: 'Side-by-side tax comparison, ★ Pick on the cheaper one, exact savings amount. Decision-grade clarity.' },
  { icon: FileSpreadsheet, title: '26AS / AIS Import', desc: 'Upload Annual Information Statement — TDS, interest, dividends, capital gains auto-aggregate into the right buckets.' },
  { icon: Users, title: 'Multi-Employer', desc: 'Job-switchers? Drop both Form 16s — salary and TDS sum automatically. Employer list visible for audit.' },
  { icon: TrendingUp, title: 'Capital Gains Engine', desc: 'Post 23-Jul-24 rates baked in. LTCG 112A @12.5% above ₹1.25L, STCG 111A @20%, LTCG 112 @12.5%. Senior/super-senior slabs.' },
  { icon: FileDown, title: 'ITR-1 JSON Export', desc: 'One-click download in the e-filing portal schema. Drop into the income-tax website and submit.' },
  { icon: Share2, title: 'WhatsApp Share', desc: 'Pre-formatted client summary — regime pick, refund amount, savings — one tap to WhatsApp or email.' },
];

export default function Landing() {
  const days = daysToDeadline('2025-07-31');
  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0F172A]" data-testid="landing-page">
      {/* HERO */}
      <section className="bg-[#0F4C4F] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 30% 20%, #FFC72C 0, transparent 50%), radial-gradient(circle at 80% 60%, #0A3537 0, transparent 50%)',
        }} />
        <div className="relative max-w-[1400px] mx-auto px-6 pt-10 pb-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3 mb-6">
              <img src="https://customer-assets.emergentagent.com/job_regime-compare-tool/artifacts/myq7luok_Taxpereince%20Logo.jpeg"
                   alt="Taxperience" className="w-12 h-12 rounded-full bg-white" data-testid="brand-logo" />
              <div>
                <div className="text-sm font-semibold tracking-wide" style={{fontFamily:'Newsreader'}}>Taxperience</div>
                <div className="text-[10px] tracking-[0.25em] uppercase text-[#FFC72C]">Decoding Complexity</div>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-3 py-1 text-[11px] tracking-[0.2em] uppercase text-[#FFC72C]">
              <Sparkles className="w-3 h-3" /> Built by a CA, for CAs
            </div>
            <h1 className="mt-6 text-[2.75rem] sm:text-6xl lg:text-7xl leading-[1.02] tracking-[-0.02em]"
                style={{ fontFamily: 'Newsreader', fontWeight: 500 }}>
              ITRs filed at the<br />
              <span className="text-[#FFC72C] italic">speed of thought.</span>
            </h1>
            <p className="mt-6 text-white/75 text-lg max-w-xl leading-relaxed">
              Form 16 auto-extracted. Computation that updates as you type. Old vs New regime
              compared automatically. The tool you wished existed.
            </p>
            <div className="mt-8 flex flex-wrap gap-3" data-testid="hero-ctas">
              <Link to="/app">
                <Button data-testid="enter-workspace-btn"
                  className="bg-[#FFC72C] hover:bg-[#F0B41A] text-[#0B1D3A] font-semibold rounded-sm gap-2 h-12 px-7 text-base">
                  Open Practice Workspace <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <a href="#features">
                <Button variant="outline" data-testid="see-features-btn"
                  className="bg-transparent border-white/30 text-white hover:bg-white/10 hover:text-white rounded-sm h-12 px-6">
                  See all features
                </Button>
              </a>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 max-w-md">
              <Metric value="< 25s" label="Form 16 → filled" />
              <Metric value="0 ms" label="Compute lag" />
              <Metric value="7" label="ITR sections" />
            </div>
          </div>

          {/* Live preview card */}
          <div className="lg:col-span-5">
            <LiveDemoCard />
          </div>
        </div>

        {/* Deadline strip */}
        <div className="relative bg-[#FFC72C] text-[#0B1D3A]">
          <div className="max-w-[1400px] mx-auto px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <Calendar className="w-4 h-4" />
              {days < 0 ? `ITR deadline was ${Math.abs(days)} days ago — file revised/belated returns now` : `${days} days to ITR filing deadline — 31 Jul 2025`}
            </div>
            <Link to="/app" className="text-xs font-bold uppercase tracking-[0.18em] hover:underline">
              Start Filing →
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURE GRID */}
      <section id="features" className="max-w-[1400px] mx-auto px-6 py-20">
        <div className="max-w-2xl">
          <div className="text-[11px] tracking-[0.25em] uppercase text-[#475569]">The Toolkit</div>
          <h2 className="mt-3 text-4xl sm:text-5xl tracking-[-0.02em]" style={{ fontFamily: 'Newsreader', fontWeight: 500 }}>
            Every painful step of ITR filing,<br />redesigned.
          </h2>
        </div>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#E2E8F0] border border-[#E2E8F0]" data-testid="feature-grid">
          {FEATURES.map((f, i) => <FeatureCell key={i} {...f} index={i} />)}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-white border-y border-[#E2E8F0]">
        <div className="max-w-[1400px] mx-auto px-6 py-20 grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <div className="text-[11px] tracking-[0.25em] uppercase text-[#475569]">Workflow</div>
            <h2 className="mt-3 text-4xl tracking-[-0.02em]" style={{ fontFamily: 'Newsreader', fontWeight: 500 }}>
              Three steps.<br />Five minutes. Done.
            </h2>
            <p className="mt-4 text-[#475569] text-sm leading-relaxed">
              No training, no manuals. Drop a Form 16 and the system pre-fills 18 fields. You verify, share, file.
            </p>
            <Link to="/app">
              <Button data-testid="how-it-works-cta"
                className="mt-6 bg-[#0B1D3A] hover:bg-[#15315E] text-white rounded-sm h-11 px-6 gap-2">
                Try it now <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
          <div className="lg:col-span-8 space-y-4">
            <Step n={1} title="Create the client" body="Name, PAN, age category (general / senior / super-senior). Auto-creates an ITR for AY 2025-26." />
            <Step n={2} title="Drop the Form 16 PDF" body="Gemini AI extracts gross salary, HRA exempt, LTA, 80C, 80D, 80CCD(1B), TDS, professional tax — all in one pass. Multi-employer? Drop the next one — values aggregate." />
            <Step n={3} title="Watch numbers light up" body="Right pane shows live computation. Old vs New regime, savings, refund/payable. Hit ‘Share’ to send a polished summary to the client. Hit ‘ITR-1 JSON’ to download and upload to the portal." />
          </div>
        </div>
      </section>

      {/* WHY IT'S DIFFERENT */}
      <section className="max-w-[1400px] mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-2 gap-px bg-[#E2E8F0] border border-[#E2E8F0]">
          <ComparePane title="Most ITR tools" tone="dim" items={[
            'Manually punch every Form 16 figure',
            'Click ‘Compute’ — wait 1-2 minutes',
            'Switch screens to read tax',
            'Guess which regime is cheaper',
            'WhatsApp the client a screenshot',
          ]} />
          <ComparePane title="CA ITR Studio" tone="bright" items={[
            'PDF in → fields filled in 25 seconds',
            'Numbers update as you type',
            'Split-screen — entry and computation both visible',
            'Old vs New shown side-by-side with ★ Pick',
            'One-tap WhatsApp share with branded summary',
          ]} />
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="bg-[#0F4C4F] text-white">
        <div className="max-w-[1400px] mx-auto px-6 py-14 grid md:grid-cols-3 gap-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-[#FFC72C] flex-shrink-0 mt-1" />
            <div>
              <div className="font-semibold">Computation engine</div>
              <div className="text-sm text-white/70">AY 2025-26 slabs, 87A rebate, 4% cess, marginal relief, post-23-Jul-24 capital gains.</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FileText className="w-6 h-6 text-[#FFC72C] flex-shrink-0 mt-1" />
            <div>
              <div className="font-semibold">e-Filing portal compatible</div>
              <div className="text-sm text-white/70">ITR-1 JSON export aligned to the official schema — upload and submit.</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Sparkles className="w-6 h-6 text-[#FFC72C] flex-shrink-0 mt-1" />
            <div>
              <div className="font-semibold">Designed for CAs</div>
              <div className="text-sm text-white/70">Dense tabular layout, tabular-numeral fonts, ICAI palette. Built for practice.</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-[1400px] mx-auto px-6 py-24 text-center">
        <div className="text-[11px] tracking-[0.25em] uppercase text-[#475569]">Open the workspace</div>
        <h2 className="mt-4 text-5xl sm:text-6xl tracking-[-0.02em]" style={{ fontFamily: 'Newsreader', fontWeight: 500 }}>
          File the next ITR<br /><span className="italic text-[#15315E]">in five minutes.</span>
        </h2>
        <Link to="/app">
          <Button data-testid="footer-enter-btn"
            className="mt-8 bg-[#FFC72C] hover:bg-[#F0B41A] text-[#0B1D3A] font-semibold rounded-sm gap-2 h-12 px-8 text-base">
            Enter Practice Workspace <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </section>

      <footer className="border-t border-[#E2E8F0] py-6 text-center text-[11px] text-[#475569]">
        CA ITR Studio · AY 2025-26 · Built for Chartered Accountants in practice
      </footer>
    </div>
  );
}

const Metric = ({ value, label }) => (
  <div>
    <div className="text-3xl num text-[#FFC72C]" style={{ fontFamily: 'Newsreader', fontWeight: 600 }}>{value}</div>
    <div className="text-[10px] uppercase tracking-[0.18em] text-white/60 mt-1">{label}</div>
  </div>
);

const FeatureCell = ({ icon: Icon, title, desc, index }) => (
  <div className="bg-white p-6 hover:bg-[#FFFBEB] transition-colors group" data-testid={`feature-${index}`}>
    <div className="w-10 h-10 bg-[#0B1D3A] text-[#FFC72C] grid place-items-center group-hover:bg-[#FFC72C] group-hover:text-[#0B1D3A] transition-colors">
      <Icon className="w-5 h-5" />
    </div>
    <div className="mt-4 font-semibold text-[#0B1D3A]" style={{ fontFamily: 'Newsreader', fontSize: '1.15rem' }}>
      {title}
    </div>
    <div className="text-xs text-[#475569] mt-2 leading-relaxed">{desc}</div>
  </div>
);

const Step = ({ n, title, body }) => (
  <div className="flex gap-5 border border-[#E2E8F0] p-5 bg-[#F8F9FA] hover:bg-white transition-colors">
    <div className="w-12 h-12 bg-[#0B1D3A] text-[#FFC72C] grid place-items-center text-lg" style={{ fontFamily: 'Newsreader', fontWeight: 600 }}>
      {n}
    </div>
    <div>
      <div className="font-semibold text-[#0B1D3A]" style={{ fontFamily: 'Newsreader', fontSize: '1.15rem' }}>{title}</div>
      <div className="text-sm text-[#475569] mt-1 leading-relaxed">{body}</div>
    </div>
  </div>
);

const ComparePane = ({ title, tone, items }) => (
  <div className={`p-8 ${tone === 'bright' ? 'bg-white' : 'bg-[#F8F9FA]'}`}>
    <div className={`text-[11px] tracking-[0.25em] uppercase ${tone === 'bright' ? 'text-[#0B1D3A]' : 'text-[#475569]'}`}>
      {tone === 'bright' ? '✦ The new way' : 'The old way'}
    </div>
    <h3 className={`mt-3 text-3xl ${tone === 'bright' ? 'text-[#0B1D3A]' : 'text-[#94A3B8]'}`}
        style={{ fontFamily: 'Newsreader', fontWeight: 500 }}>{title}</h3>
    <ul className="mt-6 space-y-3">
      {items.map((it, i) => (
        <li key={i} className={`flex gap-3 text-sm ${tone === 'bright' ? 'text-[#0F172A]' : 'text-[#94A3B8] line-through'}`}>
          <span className={`mt-0.5 ${tone === 'bright' ? 'text-[#FFC72C]' : 'text-[#CBD5E1]'}`}>{tone === 'bright' ? '★' : '○'}</span>
          {it}
        </li>
      ))}
    </ul>
  </div>
);

// Animated mini demo: salary income tick + regime comparison flash
const LiveDemoCard = () => {
  const [gross, setGross] = useState(800000);
  useEffect(() => {
    const seq = [800000, 1200000, 1500000, 1800000];
    let i = 0;
    const t = setInterval(() => { i = (i + 1) % seq.length; setGross(seq[i]); }, 1800);
    return () => clearInterval(t);
  }, []);
  // tiny inline computation (subset)
  const taxableOld = Math.max(0, gross - 50000 - 150000);
  const taxableNew = Math.max(0, gross - 75000);
  const slabOld = (i) => {
    const s = [[250000, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]];
    let t = 0, p = 0;
    for (const [l, r] of s) { if (i > p) { t += (Math.min(i, l) - p) * r; p = l; } else break; }
    return t;
  };
  const slabNew = (i) => {
    const s = [[300000, 0], [700000, 0.05], [1000000, 0.1], [1200000, 0.15], [1500000, 0.2], [Infinity, 0.3]];
    let t = 0, p = 0;
    for (const [l, r] of s) { if (i > p) { t += (Math.min(i, l) - p) * r; p = l; } else break; }
    return t;
  };
  const o = slabOld(taxableOld) * 1.04;
  const n = slabNew(taxableNew) * 1.04;
  const rec = n <= o ? 'new' : 'old';
  return (
    <div className="bg-white border border-white/20 shadow-2xl shadow-black/40" data-testid="demo-card">
      <div className="bg-[#15315E] text-white px-4 py-2 text-[10px] tracking-[0.2em] uppercase flex items-center justify-between">
        <span><Sparkles className="w-3 h-3 inline mr-1 text-[#FFC72C]" /> Live Demo</span>
        <span className="text-[#FFC72C]">AY 2025-26</span>
      </div>
      <div className="p-5 bg-[#F8F9FA] border-b border-[#E2E8F0]">
        <div className="text-[10px] uppercase tracking-[0.2em] text-[#475569]">Gross Salary</div>
        <div key={gross} className="num text-3xl text-[#0B1D3A] mt-1 flash" style={{ fontFamily: 'Newsreader', fontWeight: 600 }}>
          ₹{fmtINR(gross)}
        </div>
      </div>
      <div className="p-5 grid grid-cols-2 gap-3">
        <DemoRegime label="Old Regime" tax={o} pick={rec === 'old'} />
        <DemoRegime label="New Regime" tax={n} pick={rec === 'new'} />
      </div>
      <div className="px-5 pb-5 text-center text-xs text-[#475569]">
        Save <span className="num font-semibold text-[#166534]">₹{fmtINR(Math.abs(o - n))}</span> with the <span className="font-semibold text-[#0B1D3A] uppercase">{rec}</span> regime
      </div>
    </div>
  );
};

const DemoRegime = ({ label, tax, pick }) => (
  <div className={`border p-3 ${pick ? 'border-[#FFC72C] bg-[#FEF9C3]' : 'border-[#E2E8F0] bg-white'}`}>
    <div className="text-[10px] tracking-[0.18em] uppercase text-[#475569] flex items-center justify-between">
      {label} {pick && <span className="text-[#0B1D3A] font-bold">★</span>}
    </div>
    <div key={tax} className="num text-xl font-semibold mt-1 text-[#0B1D3A] flash">₹{fmtINR(tax)}</div>
  </div>
);
