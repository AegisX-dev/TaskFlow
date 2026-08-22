'use client';

import React from 'react';
import { Building2, User, Shield, Key } from 'lucide-react';

export interface PreSeededUser {
  id: string;
  email: string;
  fullName: string;
  orgName: string;
  role: 'org_admin' | 'member';
  description: string;
}

export const PRE_SEEDED_USERS: PreSeededUser[] = [
  {
    id: 'alice',
    email: 'admin@acme.com',
    fullName: 'Alice Walker',
    orgName: 'Acme Corporation',
    role: 'org_admin',
    description: 'Org 1 Admin — Full control of Acme Corp projects & members',
  },
  {
    id: 'bob',
    email: 'bob@acme.com',
    fullName: 'Bob Smith',
    orgName: 'Acme Corporation',
    role: 'member',
    description: 'Org 1 Member — Can manage tasks, cannot delete projects',
  },
  {
    id: 'charlie',
    email: 'admin@cyberdyne.com',
    fullName: 'Charlie Davis',
    orgName: 'CyberDyne Systems',
    role: 'org_admin',
    description: 'Org 2 Admin — Full control of CyberDyne Systems',
  },
  {
    id: 'dave',
    email: 'dave@cyberdyne.com',
    fullName: 'Dave Miller',
    orgName: 'CyberDyne Systems',
    role: 'member',
    description: 'Org 2 Member — Isolated within CyberDyne tenant',
  },
  {
    id: 'eve',
    email: 'eve@freelance.com',
    fullName: 'Eve Johnson',
    orgName: 'Acme Corporation',
    role: 'member',
    description: 'Org 1/2 Dual Member — External collaborator',
  },
];

interface TenantSwitcherProps {
  currentUser: PreSeededUser;
  onSelectUser: (user: PreSeededUser) => void;
  isLoading?: boolean;
}

export function TenantSwitcher({ currentUser, onSelectUser, isLoading }: TenantSwitcherProps) {
  return (
    <div className="rounded-xl linear-panel p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#23252a]">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#5e6ad2]" />
            <h2 className="text-sm font-semibold text-[#f7f8f8]">Active Tenant & User Persona</h2>
          </div>
          <p className="text-xs text-[#8a8f98] mt-0.5">
            Switch user persona instantly to test RBAC and strict multi-tenant data isolation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#141516] border border-[#23252a] px-2.5 py-1 text-xs font-mono text-[#d0d6e0]">
            <Key className="h-3 w-3 text-[#5e6ad2]" /> JWT Active
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
              currentUser.role === 'org_admin'
                ? 'bg-[#18191a] text-[#f59e0b] border border-[#f59e0b]/30'
                : 'bg-[#18191a] text-[#5e6ad2] border border-[#5e6ad2]/30'
            }`}
          >
            <Shield className="h-3 w-3" /> {currentUser.role === 'org_admin' ? 'Org Admin' : 'Member'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
        {PRE_SEEDED_USERS.map((user) => {
          const isSelected = currentUser.email === user.email;
          return (
            <button
              key={user.id}
              onClick={() => onSelectUser(user)}
              disabled={isLoading}
              className={`flex flex-col text-left p-3 rounded-lg border transition-all duration-150 ${
                isSelected
                  ? 'border-[#5e6ad2] bg-[#141516] shadow-sm ring-1 ring-[#5e6ad2]/50'
                  : 'border-[#23252a] bg-[#0f1011] hover:border-[#34343a] hover:bg-[#141516]'
              } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className="font-medium text-xs text-[#f7f8f8] truncate flex items-center gap-1.5">
                  <User className="h-3 w-3 text-[#8a8f98]" />
                  {user.fullName}
                </span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                    user.role === 'org_admin' ? 'bg-[#f59e0b]/10 text-[#f59e0b]' : 'bg-[#18191a] text-[#8a8f98]'
                  }`}
                >
                  {user.role === 'org_admin' ? 'ADMIN' : 'MEMBER'}
                </span>
              </div>
              <span className="text-[11px] text-[#5e6ad2] font-medium truncate">{user.orgName}</span>
              <span className="text-[10px] text-[#8a8f98] mt-1 line-clamp-2 leading-relaxed">
                {user.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
