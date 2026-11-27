
import { BrowserRouter, Routes, Route } from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import VideoUpload from "./pages/VideoUpload";
import { Link } from "react-router-dom";
import { ArrowUpRight, Layers3 } from "lucide-react";

function Placeholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-[1100px]">
      <p className="mb-1 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">Workspace / Analysis</p>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-100">{title}</h1>
      <div className="mt-6 flex min-h-[330px] flex-col items-center justify-center rounded-xl border border-slate-800 bg-[#101827] px-6 text-center">
        <div className="mb-4 rounded-xl border border-slate-700 bg-slate-800/60 p-3 text-blue-400"><Layers3 size={22} /></div>
        <h2 className="text-sm font-semibold text-slate-200">No video selected</h2>
        <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">Upload a video to populate this analysis view with frames, metrics, and model output.</p>
        <Link to="/upload" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-500">Start an analysis <ArrowUpRight size={14} /></Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Dashboard />} />

          <Route path="/upload" element={<VideoUpload />} />

          <Route
            path="/panoptic"
            element={<Placeholder title="Panoptic Results" />}
          />

          <Route
            path="/depth"
            element={<Placeholder title="Depth Estimation" />}
          />

          <Route
            path="/comparison"
            element={<Placeholder title="Model Comparison" />}
          />

          <Route
            path="/evaluation"
            element={<Placeholder title="Model Evaluation" />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
