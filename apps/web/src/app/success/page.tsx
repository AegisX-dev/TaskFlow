import Link from 'next/link';
import { CheckCircle2, ArrowLeft, ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Action Completed — TaskFlow',
  description: 'Thank you page for completed actions.',
};

export default function SuccessPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="text-center max-w-md p-8 rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md glow-border">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 mb-4">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <span className="font-mono text-xs text-emerald-400 font-bold uppercase tracking-widest">Success</span>
        <h1 className="text-2xl font-bold text-white mt-1">Action Completed</h1>
        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          Your request was processed successfully and dispatched across the asynchronous pipeline.
        </p>
        <div className="mt-6 flex justify-center gap-3">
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
