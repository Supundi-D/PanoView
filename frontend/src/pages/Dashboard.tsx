import { Link } from "react-router-dom";
import {
  Activity, ArrowRight, Clock3, Gauge, Layers3, Plus, Video,
} from "lucide-react";

const metrics = [
  { label: "Videos processed", value: "0", detail: "All time", icon: Video },
  { label: "Panoptic quality", value: "—", detail: "No evaluation data", icon: Layers3 },
  { label: "Avg. processing speed", value: "—", detail: "Frames per second", icon: Gauge },
  { label: "Avg. inference time", value: "—", detail: "Seconds per frame", icon: Clock3 },
];

export default function Dashboard() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-slate-500">
            <span>Workspace</span><span className="text-slate-700">/</span><span className="text-blue-400">Overview</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Overview</h1>
          <p className="mt-1 text-sm text-slate-400">Manage video runs and inspect your segmentation results.</p>
        </div>
        <Link to="/upload" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:bg-blue-500">
          <Plus size={17} /> New analysis
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, detail, icon: Icon }) => (
          <article key={label} className="rounded-xl border border-slate-800/90 bg-[#101827] p-5">
            <div className="flex items-start justify-between">
              <p className="text-sm text-slate-400">{label}</p>
              <span className="rounded-lg border border-slate-700/70 bg-slate-800/60 p-2 text-blue-400"><Icon size={17} /></span>
            </div>
            <p className="mt-5 text-3xl font-semibold tracking-tight text-slate-100">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
        <section className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#101827]">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <div><h2 className="text-sm font-semibold text-slate-100">Recent analyses</h2><p className="mt-1 text-xs text-slate-500">Your uploaded video jobs</p></div>
            <Link to="/upload" className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300">Upload video <ArrowRight size={14} /></Link>
          </div>
          <div className="flex min-h-[250px] flex-col items-center justify-center px-6 py-10 text-center">
            <div className="mb-4 rounded-xl border border-slate-700 bg-slate-800/60 p-3 text-slate-400"><Video size={22} /></div>
            <h3 className="text-sm font-medium text-slate-200">No analyses yet</h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">Upload a driving video to create your first analysis. Processing status and results will appear here.</p>
            <Link to="/upload" className="mt-5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800">Choose a video</Link>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800/90 bg-[#101827]">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-100">Pipeline status</h2>
            <p className="mt-1 text-xs text-slate-500">Analysis components</p>
          </div>
          <div className="space-y-0 px-5">
            {["Feature encoder", "Depth estimation", "Panoptic segmentation", "Depth fusion", "Temporal association"].map((name, index) => (
              <div key={name} className="flex items-center justify-between border-b border-slate-800/70 py-3 last:border-0">
                <div className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-[10px] font-semibold text-slate-400">0{index + 1}</span><span className="text-xs text-slate-300">{name}</span></div>
                <span className="flex items-center gap-1.5 text-[11px] text-slate-500"><Activity size={12} /> Not connected</span>
              </div>
            ))}
          </div>
          <div className="mx-5 mb-5 mt-2 rounded-lg border border-amber-500/15 bg-amber-500/[0.04] p-3 text-xs leading-5 text-amber-200/70">Connect model services to enable end-to-end analysis.</div>
        </section>
      </div>
    </div>
  );
}
