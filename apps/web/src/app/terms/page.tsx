import { Breadcrumbs } from '../../components/breadcrumbs';
import { FileText, Shield } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service — TaskFlow',
  description: 'TaskFlow Terms of Service and acceptable usage policies.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Breadcrumbs items={[{ label: 'Terms of Service' }]} />

      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-10 backdrop-blur-md glow-border space-y-6">
        <div className="border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2 text-sky-400">
            <FileText className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Legal Document</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Terms of Service</h1>
          <p className="text-xs text-slate-400 mt-1">Last Updated: August 2026</p>
        </div>

        <section className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <h2 className="text-sm font-bold text-white">1. Multi-Tenant Account & Workspace Access</h2>
          <p>
            By accessing or using the TaskFlow platform, you agree to bound by these terms. Each organization operates within isolated logical boundaries. Attempts to perform unauthorized cross-tenant data access, spoof tenant context, or breach tenant isolation boundaries are strictly prohibited and monitored.
          </p>
        </section>

        <section className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <h2 className="text-sm font-bold text-white">2. Rate Limiting & Acceptable API Usage</h2>
          <p>
            To maintain high platform availability, API endpoints are rate-limited (e.g. 10 requests/minute on authentication routes and 100 requests/minute on general REST endpoints). Automated scraping, DoS attacks, or attempting to bypass Redis rate limiters will result in immediate IP banning.
          </p>
        </section>

        <section className="space-y-3 text-xs text-slate-300 leading-relaxed">
          <h2 className="text-sm font-bold text-white">3. Data Ownership & Intellectual Property</h2>
          <p>
            Organizations retain all rights and intellectual property in their project data, tasks, and task comments. TaskFlow claims no ownership over user-submitted content.
          </p>
        </section>
      </div>
    </div>
  );
}
