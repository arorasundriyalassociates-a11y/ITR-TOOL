import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Dashboard from "@/pages/Dashboard";
import ITREditor from "@/pages/ITREditor";
import Header from "@/components/Header";

function App() {
  return (
    <div className="App min-h-screen bg-[#F8F9FA]">
      <BrowserRouter>
        <Header />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/itr/:id" element={<ITREditor />} />
        </Routes>
        <Toaster position="top-right" richColors />
      </BrowserRouter>
    </div>
  );
}

export default App;
