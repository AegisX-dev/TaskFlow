import Link from 'next/link';
import { Layers, ArrowLeft, ShieldAlert } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="text-center max-w-md p-8 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-950/80 border border-rose-800/60 text-rose-400 mb-4">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <span className="font-mono text-xs text-rose-400 font-bold uppercase tracking-widest">Error 404</span>
        <h1 className="text-2xl font-bold text-white mt-1">Resource Not Found</h1>
        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          The requested route or multi-tenant resource does not exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
