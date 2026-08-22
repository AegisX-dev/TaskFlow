'use client';

import React, { useState, useEffect } from 'react';
import {
  Layers,
  Zap,
  Activity,
  Lock,
  Database,
  Server,
  ArrowRight,
  ExternalLink,
  Code2,
  CheckCircle,
  Terminal,
} from 'lucide-react';
import { TenantSwitcher, PRE_SEEDED_USERS, PreSeededUser } from '../components/tenant-switcher';
import { CrossTenantTester } from '../components/cross-tenant-tester';
import { QueueVisualizer } from '../components/queue-visualizer';
import { TaskBoard } from '../components/task-board';
import { FaqSection } from '../components/faq-section';
import { fetchApi } from '../lib/api';

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<PreSeededUser>(PRE_SEEDED_USERS[0]);
  const [token, setToken] = useState<string>('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Authenticate whenever user persona is switched
  useEffect(() => {
    async function authenticatePersona() {
      setIsAuthenticating(true);
      try {
        const res = await fetchApi('/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            email: currentUser.email,
            password: 'Password123!',
          }),
        });
        setToken(res.tokens.accessToken);
      } catch (err) {
        console.error('Failed to log in as persona:', err);
      } finally {
        setIsAuthenticating(false);
      }
    }
    authenticatePersona();
  }, [currentUser]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      {/* 1. Hero Section (Linear Style) */}
      <section className="relative rounded-2xl linear-panel p-6 sm:p-14 text-center overflow-hidden">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#141516] border border-[#23252a] px-3 py-1 text-xs font-medium text-[#d0d6e0] mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-[#5e6ad2]" />
          <span>Fastify 5 + BullMQ + PostgreSQL Multi-Tenant Architecture</span>
        </div>

        {/* Single H1 with Linear Display negative tracking */}
        <h1 className="text-3xl sm:text-5xl font-semibold tracking-[-1.8px] text-[#f7f8f8] max-w-3xl mx-auto leading-[1.1]">
          Project management engine built for scale.
        </h1>

        <p className="mt-4 text-sm sm:text-base text-[#8a8f98] max-w-2xl mx-auto leading-relaxed font-normal">
          Multi-tenant REST API with cryptographically verified RBAC, asynchronous background queues with exponential backoffs & DLQ, and PostgreSQL full-text search.
        </p>

        {/* Action CTAs */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#live-demo"
            className="linear-btn-primary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs sm:text-sm font-medium"
          >
            <span>Launch Interactive Board</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>

          <a
            href="http://localhost:4000/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="linear-btn-secondary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs sm:text-sm font-medium"
          >
            <Terminal className="h-3.5 w-3.5 text-[#5e6ad2]" />
            <span>Interactive OpenAPI (Swagger)</span>
            <ExternalLink className="h-3 w-3 text-[#8a8f98]" />
          </a>
        </div>

        {/* Key Architectural Metrics Bar */}
        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto pt-8 border-t border-[#23252a] text-left font-mono">
          <div className="p-3 rounded-lg bg-[#010102] border border-[#23252a]">
            <span className="text-[10px] text-[#8a8f98] uppercase tracking-wider block font-sans">Throughput SLA</span>
            <span className="text-base font-semibold text-[#27a644] mt-0.5 block">&lt; 15ms Latency</span>
          </div>
          <div className="p-3 rounded-lg bg-[#010102] border border-[#23252a]">
            <span className="text-[10px] text-[#8a8f98] uppercase tracking-wider block font-sans">Security Standard</span>
            <span className="text-base font-semibold text-[#5e6ad2] mt-0.5 block">Bcrypt 12 + SHA-256</span>
          </div>
          <div className="p-3 rounded-lg bg-[#010102] border border-[#23252a]">
            <span className="text-[10px] text-[#8a8f98] uppercase tracking-wider block font-sans">Queue Retry</span>
            <span className="text-base font-semibold text-[#f59e0b] mt-0.5 block">1s → 2s → 4s DLQ</span>
          </div>
          <div className="p-3 rounded-lg bg-[#010102] border border-[#23252a]">
            <span className="text-[10px] text-[#8a8f98] uppercase tracking-wider block font-sans">Test Coverage</span>
            <span className="text-base font-semibold text-[#d0d6e0] mt-0.5 block">33/33 Tests Passed</span>
          </div>
        </div>
      </section>

      {/* 2. Interactive Tenant & Persona Switcher */}
      <section>
        <TenantSwitcher
          currentUser={currentUser}
          onSelectUser={setCurrentUser}
          isLoading={isAuthenticating}
        />
      </section>

      {/* 3. Cross-Tenant IDOR Attack Simulator */}
      <section>
        <CrossTenantTester currentUser={currentUser} token={token} />
      </section>

      {/* 4. Live Kanban Task Board with Optimistic UI */}
      <section>
        <TaskBoard currentUser={currentUser} token={token} />
      </section>

      {/* 5. BullMQ Async Queue & Worker Visualizer */}
      <section>
        <QueueVisualizer token={token} />
      </section>

      {/* 6. System Architecture Overview */}
      <section id="architecture" className="rounded-xl linear-panel p-6 sm:p-8">
        <div className="flex items-center gap-2 pb-4 border-b border-[#23252a]">
          <Server className="h-4 w-4 text-[#5e6ad2]" />
          <h2 className="text-sm font-semibold text-[#f7f8f8]">System Architecture & Technical Specifications</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="rounded-lg bg-[#010102] border border-[#23252a] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#5e6ad2] font-medium text-xs">
              <Lock className="h-3.5 w-3.5" /> Multi-Tenant Boundary & RBAC
            </div>
            <p className="text-xs text-[#8a8f98] leading-relaxed">
              Organization context is derived purely from signed JWTs (15-min TTL). Client-supplied org IDs are discarded. Every service query guarantees <code className="text-[#d0d6e0] font-mono text-[11px]">WHERE org_id = token.org_id</code>.
            </p>
          </div>

          <div className="rounded-lg bg-[#010102] border border-[#23252a] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#27a644] font-medium text-xs">
              <Activity className="h-3.5 w-3.5" /> Resilient Background Queues
            </div>
            <p className="text-xs text-[#8a8f98] leading-relaxed">
              BullMQ with Redis processes notification jobs with 3 retries, exponential backoffs, Dead-Letter Queue (DLQ) support, and 5-second Redis deduplication locks.
            </p>
          </div>

          <div className="rounded-lg bg-[#010102] border border-[#23252a] p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#f59e0b] font-medium text-xs">
              <Database className="h-3.5 w-3.5" /> PostgreSQL Schema & FTS
            </div>
            <p className="text-xs text-[#8a8f98] leading-relaxed">
              Drizzle ORM manages migration up/down files. Native PostgreSQL <code className="text-[#d0d6e0] font-mono text-[11px]">tsvector</code> GIN indexes provide high-speed full-text search across task titles and descriptions.
            </p>
          </div>
        </div>
      </section>

      {/* 7. FAQ Section */}
      <section>
        <FaqSection />
      </section>

      {/* 8. Sticky Mobile Action CTA */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 p-3 bg-[#010102]/95 border-t border-[#23252a] z-40 flex items-center justify-between gap-2 backdrop-blur-md">
        <span className="text-xs font-medium text-[#f7f8f8]">TaskFlow Showcase</span>
        <a
          href="#live-demo"
          className="linear-btn-primary rounded-md px-3.5 py-1.5 text-xs font-medium"
        >
          Try Live Demo
        </a>
      </div>
    </div>
  );
}
