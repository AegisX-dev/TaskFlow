'use client';

import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

const FAQS = [
  {
    q: 'How does TaskFlow enforce strict multi-tenant isolation and IDOR defense?',
    a: 'TaskFlow derives the tenant organization ID (org_id) exclusively from the cryptographically verified JWT access token. Client-provided org_id values in request bodies or query parameters are discarded. Every database query enforces WHERE org_id = token.org_id. Cross-tenant access attempts immediately yield HTTP 403 Forbidden with zero data leakage.',
  },
  {
    q: 'How does the BullMQ background queue handle worker failures and retries?',
    a: 'Notification jobs are enqueued with 3 retry attempts and exponential backoffs (1s → 2s → 4s). If all attempts fail, the job transitions to the failed state and is preserved in a Dead-Letter Queue (DLQ) for operator inspection and re-playability.',
  },
  {
    q: 'How does assignment deduplication and rate limiting work?',
    a: 'When an assignment occurs, a Redis key dedup:assign:<task_id>:<user_id> is set with a 5-second TTL. Rapid duplicate assignments return the existing job ID without duplicate email dispatches. The worker enforces a global rate limit of 50 emails/minute.',
  },
  {
    q: 'What database indexing strategy is applied for PostgreSQL?',
    a: 'TaskFlow implements compound B-Tree indexes on (org_id, deleted_at), (project_id, status, deleted_at), and (project_id, due_date). For full-text search, a GIN index is established on a generated PostgreSQL tsvector column across title and description.',
  },
  {
    q: 'How does TaskFlow ensure token rotation and secure session management?',
    a: 'Access tokens have a 15-minute TTL. 7-day refresh tokens are cryptographically generated using 40 random bytes and hashed with SHA-256 before database storage. Refreshing revokes the old token and issues a fresh pair. Users can revoke all sessions across devices via POST /auth/logout-all.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div id="faq" className="rounded-xl linear-panel p-4 sm:p-6">
      <div className="flex items-center gap-2 pb-4 border-b border-[#23252a]">
        <HelpCircle className="h-4 w-4 text-[#5e6ad2]" />
        <h3 className="text-sm font-semibold text-[#f7f8f8]">Technical FAQ & Implementation Notes</h3>
      </div>

      <div className="mt-4 space-y-2.5">
        {FAQS.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div
              key={index}
              className="rounded-lg bg-[#010102] border border-[#23252a] transition overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex items-center justify-between w-full p-4 text-left text-xs font-medium text-[#f7f8f8] hover:text-[#5e6ad2] transition"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#8a8f98] shrink-0 transition-transform duration-150 ${
                    isOpen ? 'rotate-180 text-[#5e6ad2]' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-4 pb-4 text-xs text-[#8a8f98] leading-relaxed border-t border-[#23252a]/60 pt-3 font-normal">
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
