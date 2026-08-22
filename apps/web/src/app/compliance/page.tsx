import { Breadcrumbs } from '../../components/breadcrumbs';
import { Shield, Database, Lock, CheckCircle } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Compliance & Security Standards — TaskFlow',
  description: 'Technical security standards, encryption policies, and data residency.',
};

export default function CompliancePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Breadcrumbs items={[{ label: 'Security & Compliance' }]} />

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-10 backdrop-blur-md glow-border space-y-6">
        <div className="border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 text-indigo-400">
            <Shield className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Security Architecture</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Data Compliance & Security Standards</h1>
          <p className="text-xs text-slate-400 mt-1">Zero-Trust Multitenancy Framework</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-semibold text-xs">
              <Lock className="h-4 w-4" /> Password & Token Encryption
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Bcrypt salt rounds ≥ 12. Constant-time SHA-256 token verification against database hashes.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
              <Database className="h-4 w-4" /> Tenant Isolation
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Row-level logical isolation strictly scoped to authenticated user organization with 403 Forbidden enforcement on boundary crosses.
            </p>
          </div>
        </div>

        <section className="space-y-3 text-xs text-slate-300 leading-relaxed pt-2">
          <h2 className="text-sm font-bold text-white">Intellectual Property & Licensing</h2>
          <p>
            The TaskFlow application and its backend engine are engineered for technical evaluation, demonstrating clean modular architecture, PostgreSQL query optimizations, and asynchronous background worker patterns.
          </p>
        </section>
      </div>
    </div>
  );
}
