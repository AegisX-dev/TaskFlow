'use client';

import React, { useState, useEffect } from 'react';
import { Activity, Send, CheckCircle2, AlertTriangle, RefreshCw, Clock, Flame, Terminal } from 'lucide-react';
import { fetchApi } from '../lib/api';

interface QueueVisualizerProps {
  token?: string;
}

export function QueueVisualizer({ token }: QueueVisualizerProps) {
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobState, setJobState] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [simulateError, setSimulateError] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  // Trigger task assignment & job creation
  const triggerAssignmentJob = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // 1. Fetch available tasks
      const projectsRes = await fetchApi('/projects', { token });
      const firstProject = projectsRes.data?.[0];
      if (!firstProject) throw new Error('No projects found');

      const tasksRes = await fetchApi(`/projects/${firstProject.id}/tasks`, { token });
      const firstTask = tasksRes.data?.[0];
      if (!firstTask) throw new Error('No tasks found');

      // 2. Fetch members
      const membersRes = await fetchApi('/orgs/members', { token });
      const targetUser = membersRes.data?.[0];
      if (!targetUser) throw new Error('No organization members found');

      // 3. Assign task and enqueue BullMQ job
      const assignRes = await fetchApi(`/tasks/${firstTask.id}/assign`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          userId: targetUser.userId,
          simulateFailure: simulateError,
        }),
      });

      setActiveJobId(assignRes.jobId);
      setJobState({
        id: assignRes.jobId,
        status: 'pending',
        attemptsMade: 0,
        taskTitle: firstTask.title,
        recipient: targetUser.email,
        deduplicated: assignRes.deduplicated,
      });

      if (assignRes.deduplicated) {
        setHistory((prev) => [
          {
            id: assignRes.jobId,
            status: 'deduplicated',
            time: new Date().toLocaleTimeString(),
            message: 'Deduplicated (5s Redis Lock)',
          },
          ...prev.slice(0, 4),
        ]);
      }
    } catch (err: any) {
      console.error('Failed to trigger job:', err);
    } finally {
      setLoading(false);
    }
  };

  // Poll job status every 1s when a job is active
  useEffect(() => {
    if (!activeJobId || !token) return;

    const interval = setInterval(async () => {
      try {
        const job = await fetchApi(`/jobs/${activeJobId}`, { token });
        setJobState((prev: any) => ({ ...prev, ...job }));

        if (job.status === 'completed' || job.status === 'failed') {
          setHistory((prev) => [
            {
              id: job.id,
              status: job.status,
              attemptsMade: job.attemptsMade,
              time: new Date().toLocaleTimeString(),
              failedReason: job.failedReason,
            },
            ...prev.slice(0, 4),
          ]);
          clearInterval(interval);
        }
      } catch (err) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeJobId, token]);

  return (
    <div id="queue-inspector" className="rounded-xl linear-panel p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#23252a]">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#5e6ad2]" />
            <h3 className="text-sm font-semibold text-[#f7f8f8]">BullMQ Async Queue & Worker Monitor</h3>
          </div>
          <p className="text-xs text-[#8a8f98] mt-0.5">
            Real-time visualizer for asynchronous notification jobs, exponential backoffs (1s → 2s → 4s), and Dead-Letter Queue (DLQ).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#8a8f98] cursor-pointer bg-[#141516] px-3 py-1.5 rounded-md border border-[#23252a]">
            <input
              type="checkbox"
              checked={simulateError}
              onChange={(e) => setSimulateError(e.target.checked)}
              className="rounded border-[#34343a] text-[#eb5757] focus:ring-0 bg-[#0f1011]"
            />
            <span className="text-[#eb5757] font-medium flex items-center gap-1">
              <Flame className="h-3 w-3" /> Simulate Worker Failure (3x Retries & DLQ)
            </span>
          </label>

          <button
            onClick={triggerAssignmentJob}
            disabled={loading || !token}
            className="linear-btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            {loading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Enqueue Email Job</span>
          </button>
        </div>
      </div>

      {/* Live Pipeline State */}
      <div className="mt-6">
        <h4 className="text-[11px] font-mono font-medium text-[#8a8f98] uppercase tracking-wider mb-3">
          Pipeline State Machine
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Step 1: Enqueue */}
          <div className={`p-3.5 rounded-lg border transition ${
            jobState ? 'border-[#5e6ad2]/50 bg-[#141516]' : 'border-[#23252a] bg-[#0f1011]'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#f7f8f8]">1. Fastify API</span>
              <CheckCircle2 className={`h-3.5 w-3.5 ${jobState ? 'text-[#5e6ad2]' : 'text-[#62666d]'}`} />
            </div>
            <p className="text-[11px] text-[#8a8f98] mt-1">PostgreSQL write committed, job queued in Redis.</p>
            {jobState?.deduplicated && (
              <span className="mt-2 inline-block text-[10px] text-[#f59e0b] bg-[#f59e0b]/10 border border-[#f59e0b]/30 px-1.5 py-0.5 rounded font-mono">
                Deduplicated (5s lock)
              </span>
            )}
          </div>

          {/* Step 2: Pending in BullMQ */}
          <div className={`p-3.5 rounded-lg border transition ${
            jobState?.status === 'pending'
              ? 'border-[#f59e0b]/60 bg-[#141516] ring-1 ring-[#f59e0b]/30'
              : 'border-[#23252a] bg-[#0f1011]'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#f7f8f8]">2. Redis BullMQ</span>
              <Clock className={`h-3.5 w-3.5 ${jobState?.status === 'pending' ? 'text-[#f59e0b] animate-spin' : 'text-[#62666d]'}`} />
            </div>
            <p className="text-[11px] text-[#8a8f98] mt-1">Status: <span className="font-mono text-[#f59e0b]">{jobState?.status || 'idle'}</span></p>
            <p className="text-[10px] text-[#62666d] mt-0.5">Rate Limit: 50 emails/min</p>
          </div>

          {/* Step 3: Worker Processing */}
          <div className={`p-3.5 rounded-lg border transition ${
            jobState?.status === 'active'
              ? 'border-[#5e6ad2]/60 bg-[#141516] ring-1 ring-[#5e6ad2]/40'
              : 'border-[#23252a] bg-[#0f1011]'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#f7f8f8]">3. BullMQ Worker</span>
              <RefreshCw className={`h-3.5 w-3.5 ${jobState?.status === 'active' ? 'text-[#5e6ad2] animate-spin' : 'text-[#62666d]'}`} />
            </div>
            <p className="text-[11px] text-[#8a8f98] mt-1">
              Attempts: <span className="font-mono text-[#f7f8f8]">{jobState?.attemptsMade ?? 0}/3</span>
            </p>
            <p className="text-[10px] text-[#62666d] mt-0.5">Backoff: 1s → 2s → 4s</p>
          </div>

          {/* Step 4: Final State */}
          <div className={`p-3.5 rounded-lg border transition ${
            jobState?.status === 'completed'
              ? 'border-[#27a644]/50 bg-[#141516]'
              : jobState?.status === 'failed'
              ? 'border-[#eb5757]/50 bg-[#141516]'
              : 'border-[#23252a] bg-[#0f1011]'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#f7f8f8]">4. Outcome</span>
              {jobState?.status === 'completed' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#27a644]" />
              ) : jobState?.status === 'failed' ? (
                <AlertTriangle className="h-3.5 w-3.5 text-[#eb5757]" />
              ) : (
                <span className="text-[#62666d] font-mono text-xs">—</span>
              )}
            </div>
            <p className="text-[11px] text-[#8a8f98] mt-1">
              {jobState?.status === 'completed' && <span className="text-[#27a644] font-medium">Email Dispatched</span>}
              {jobState?.status === 'failed' && <span className="text-[#eb5757] font-medium">Dead-Letter Queue (DLQ)</span>}
              {!jobState && <span className="text-[#62666d]">Waiting for trigger...</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Recent Jobs History Log */}
      {history.length > 0 && (
        <div className="mt-5 border-t border-[#23252a] pt-4">
          <span className="text-xs font-medium text-[#8a8f98]">Recent Job Executions:</span>
          <div className="mt-2 space-y-1.5">
            {history.map((h, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded-md bg-[#010102] border border-[#23252a] text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${h.status === 'completed' ? 'bg-[#27a644]' : h.status === 'failed' ? 'bg-[#eb5757]' : 'bg-[#f59e0b]'}`} />
                  <span className="text-[#d0d6e0] truncate max-w-xs">{h.id}</span>
                </div>
                <div className="flex items-center gap-3 text-[#8a8f98] text-[11px]">
                  <span>{h.time}</span>
                  <span className={`px-1.5 py-0.2 rounded uppercase text-[9px] font-bold ${
                    h.status === 'completed' ? 'bg-[#27a644]/10 text-[#27a644]' : h.status === 'failed' ? 'bg-[#eb5757]/10 text-[#eb5757]' : 'bg-[#f59e0b]/10 text-[#f59e0b]'
                  }`}>
                    {h.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
