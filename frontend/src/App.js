import "@/App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/Dashboard";
import ITREditor from "@/pages/ITREditor";
import Header from "@/components/Header";

const Shell = ({ children }) => {
  const loc = useLocation();
  const isLanding = loc.pathname === "/";
  return (
    <>
      {!isLanding && <Header />}
      {children}
    </>
  );
};

function App() {
  return (
    <div className="App min-h-screen bg-[#F8F9FA]">
      <BrowserRouter>
        <Shell>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/app" element={<Dashboard />} />
            <Route path="/itr/:id" element={<ITREditor />} />
          </Routes>
        </Shell>
        <Toaster position="top-right" richColors />
      </BrowserRouter>
    </div>
  );
}

export default App;
