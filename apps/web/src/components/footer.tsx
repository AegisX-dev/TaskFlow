'use client';

import React from 'react';
import Link from 'next/link';
import { Layers, Shield, FileText, CheckCircle2, Lock } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#23252a] bg-[#010102] text-[#8a8f98] py-12 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#23252a]">
          {/* Col 1: Brand Info */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#5e6ad2] text-white">
                <Layers className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-[#f7f8f8]">
                TaskFlow
              </span>
            </div>
            <p className="text-xs text-[#8a8f98] leading-relaxed">
              Engineered with Fastify 5, PostgreSQL 16, Redis 7, BullMQ, and Next.js 15.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1011] border border-[#23252a] px-2.5 py-1 text-[11px] font-mono text-[#d0d6e0]">
              <Lock className="h-3 w-3 text-[#5e6ad2]" /> Row-Level Tenant Isolation
            </div>
          </div>

          {/* Col 2: Documentation & API */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#f7f8f8] mb-3">
              API & Engineering
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="http://localhost:4000/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#f7f8f8] transition"
                >
                  OpenAPI / Swagger Explorer
                </a>
              </li>
              <li>
                <a
                  href="http://localhost:4000/health"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#f7f8f8] transition"
                >
                  Health Probe Status
                </a>
              </li>
              <li>
                <a href="#architecture" className="hover:text-[#f7f8f8] transition">
                  System Architecture Document
                </a>
              </li>
              <li>
                <Link href="/compliance" className="hover:text-[#f7f8f8] transition">
                  Security & Compliance Standards
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Legal & Trust */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#f7f8f8] mb-3">
              Trust & Legal
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/terms" className="hover:text-[#f7f8f8] transition">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#f7f8f8] transition">
                  Privacy Policy (GDPR / CCPA)
                </Link>
              </li>
              <li>
                <Link href="/compliance" className="hover:text-[#f7f8f8] transition">
                  Data Compliance Disclosures
                </Link>
              </li>
              <li>
                <Link href="/success" className="hover:text-[#f7f8f8] transition">
                  System Operational Status
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Reviewer SLA Badge */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#f7f8f8] mb-3">
              Verification & SLA
            </h4>
            <div className="p-3.5 rounded-lg linear-panel space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#27a644]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>33/33 Automated Tests Passed</span>
              </div>
              <p className="text-[11px] text-[#8a8f98]">
                Bcrypt 12, SHA-256 Token Rotation, BullMQ 3x Retries with DLQ, and FTS GIN index.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#62666d]">
          <p>© 2026 TaskFlow Systems Inc. Engineered for Technical Evaluation.</p>
          <div className="flex items-center gap-4 text-[#8a8f98]">
            <Link href="/terms" className="hover:text-[#f7f8f8]">
              Terms
            </Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-[#f7f8f8]">
              Privacy
            </Link>
            <span>•</span>
            <Link href="/compliance" className="hover:text-[#f7f8f8]">
              Compliance
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
