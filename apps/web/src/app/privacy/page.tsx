import { Breadcrumbs } from '../../components/breadcrumbs';
import { ShieldCheck, Lock } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — TaskFlow',
  description: 'TaskFlow Privacy Policy, GDPR and CCPA compliance disclosures.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Breadcrumbs items={[{ label: 'Privacy Policy' }]} />

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-10 backdrop-blur-md glow-border space-y-6">
        <div className="border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Privacy & Compliance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Privacy Policy & Data Rights</h1>
          <p className="text-xs text-slate-400 mt-1">GDPR & CCPA Compliant • Last Updated: August 2026</p>
        </div>

        <section className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <h2 className="text-sm font-bold text-white">1. Information We Collect</h2>
          <p>
            We collect user emails, hashed passwords (Bcrypt cost 12), project names, tasks, assignments, and audit logs solely for providing project management capabilities. We never sell your personal or organizational data.
          </p>
        </section>

        <section className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <h2 className="text-sm font-bold text-white">2. Token Storage & Cryptographic Security</h2>
          <p>
            JWT access tokens are issued with a 15-minute TTL. Long-lived refresh tokens are cryptographically generated using 40-byte random bytes and hashed using SHA-256 prior to database persistence. Tokens can be revoked globally via multi-device logout.
          </p>
        </section>

        <section className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <h2 className="text-sm font-bold text-white">3. Data Subject Rights (GDPR / CCPA)</h2>
          <p>
            Users have the right to request export of their personal data or complete account deletion. Soft-deleted tasks and projects are marked with timestamps and removed according to organizational retention schedules.
          </p>
        </section>
      </div>
    </div>
  );
}
