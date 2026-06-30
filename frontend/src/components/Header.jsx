import { Link, useLocation } from 'react-router-dom';
import { FileText, LayoutDashboard } from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_regime-compare-tool/artifacts/myq7luok_Taxpereince%20Logo.jpeg";

export const Header = () => {
  const loc = useLocation();
  return (
    <header className="bg-[#0B1D3A] text-white" data-testid="app-header">
      <div className="icai-stripe" />
      <div className="max-w-[1400px] mx-auto px-6 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3" data-testid="header-logo">
          <img src={LOGO_URL} alt="Taxperience" className="w-10 h-10 rounded-full bg-white object-cover" />
          <div>
            <div className="text-lg leading-tight" style={{fontFamily:'Newsreader', fontWeight:600}}>Taxperience · ITR Studio</div>
            <div className="text-[10px] tracking-[0.2em] text-[#FFC72C] uppercase">Decoding Complexity</div>
          </div>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link to="/app" data-testid="nav-dashboard"
            className={`px-3 py-2 flex items-center gap-2 ${loc.pathname === '/app' ? 'text-[#FFC72C]' : 'text-white/80 hover:text-white'}`}>
            <LayoutDashboard className="w-4 h-4" /> Dashboard
          </Link>
          <a href="#" className="px-3 py-2 text-white/60 cursor-not-allowed flex items-center gap-2">
            <FileText className="w-4 h-4" /> Reports
          </a>
          <span className="kbd ml-3">AY 2025-26</span>
        </nav>
      </div>
    </header>
  );
};

export default Header;
