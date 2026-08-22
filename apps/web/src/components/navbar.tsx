'use client';

import React from 'react';
import Link from 'next/link';
import { Layers, Github, ExternalLink, ShieldCheck, Terminal } from 'lucide-react';

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 h-14 border-b border-[#23252a] bg-[#010102]/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#5e6ad2] text-white shadow-sm transition-transform duration-150 group-hover:scale-105">
              <Layers className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-[#f7f8f8]">
              TaskFlow
            </span>
            <span className="hidden sm:inline-block text-[11px] font-mono text-[#8a8f98] bg-[#0f1011] border border-[#23252a] px-2 py-0.5 rounded-full">
              v1.0.0
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-5 text-[13px] text-[#8a8f98]">
            <a href="#live-demo" className="hover:text-[#f7f8f8] transition-colors">
              Kanban Board
            </a>
            <a href="#queue-inspector" className="hover:text-[#f7f8f8] transition-colors">
              BullMQ Queue
            </a>
            <a href="#architecture" className="hover:text-[#f7f8f8] transition-colors">
              Architecture
            </a>
            <a href="#faq" className="hover:text-[#f7f8f8] transition-colors">
              FAQ
            </a>
          </nav>
        </div>

        {/* Right CTA / Meta */}
        <div className="flex items-center gap-3">
          <a
            href="http://localhost:4000/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="linear-btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
          >
            <Terminal className="h-3.5 w-3.5 text-[#5e6ad2]" />
            <span>OpenAPI Docs</span>
            <ExternalLink className="h-3 w-3 text-[#8a8f98]" />
          </a>

          <a
            href="https://github.com/AegisX-dev/TaskFlow"
            target="_blank"
            rel="noopener noreferrer"
            className="linear-btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium"
          >
            <Github className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">GitHub Repository</span>
            <span className="sm:hidden">GitHub</span>
          </a>
        </div>
      </div>
    </header>
  );
}
