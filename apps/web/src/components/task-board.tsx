'use client';

import React, { useState, useEffect } from 'react';
import {
  FolderKanban,
  Search,
  Plus,
  User,
  AlertCircle,
  Clock,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { fetchApi } from '../lib/api';
import { PreSeededUser } from './tenant-switcher';

interface TaskBoardProps {
  currentUser: PreSeededUser;
  token?: string;
}

export function TaskBoard({ currentUser, token }: TaskBoardProps) {
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('medium');

  // 1. Fetch projects
  useEffect(() => {
    if (!token) return;
    async function loadProjects() {
      try {
        const res = await fetchApi('/projects', { token });
        setProjects(res.data || []);
        if (res.data && res.data.length > 0) {
          setSelectedProjectId(res.data[0].id);
        }
      } catch (err) {
        console.error('Failed to load projects:', err);
      }
    }
    loadProjects();
  }, [token, currentUser]);

  // 2. Fetch tasks
  useEffect(() => {
    if (!token || !selectedProjectId) return;
    async function loadTasks() {
      setLoading(true);
      try {
        if (searchQuery.trim().length > 0) {
          const res = await fetchApi(`/tasks/search?q=${encodeURIComponent(searchQuery)}`, { token });
          setTasks(res.data || []);
        } else {
          const filterParam = statusFilter !== 'all' ? `&status=${statusFilter}` : '';
          const res = await fetchApi(`/projects/${selectedProjectId}/tasks?limit=50${filterParam}`, { token });
          setTasks(res.data || []);
        }
      } catch (err) {
        console.error('Failed to load tasks:', err);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
  }, [token, selectedProjectId, searchQuery, statusFilter]);

  // Handle Optimistic Status Change
  const handleStatusChange = async (taskId: string, newStatus: string) => {
    if (!token) return;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      await fetchApi(`/tasks/${taskId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (err) {
      console.error('Status update failed:', err);
    }
  };

  // Create new task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedProjectId || !newTaskTitle) return;

    try {
      const newTask = await fetchApi(`/projects/${selectedProjectId}/tasks`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          title: newTaskTitle,
          description: newTaskDesc,
          priority: newTaskPriority,
          status: 'todo',
        }),
      });

      setTasks((prev) => [newTask, ...prev]);
      setNewTaskTitle('');
      setNewTaskDesc('');
      setShowNewTaskModal(false);
    } catch (err) {
      console.error('Failed to create task:', err);
    }
  };

  const columns = [
    { id: 'todo', title: 'To Do', color: '#8a8f98' },
    { id: 'in_progress', title: 'In Progress', color: '#5e6ad2' },
    { id: 'review', title: 'In Review', color: '#f59e0b' },
    { id: 'done', title: 'Done', color: '#27a644' },
  ];

  return (
    <div id="live-demo" className="rounded-xl linear-panel p-4 sm:p-6">
      {/* Header controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#23252a]">
        <div>
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-[#5e6ad2]" />
            <h3 className="text-sm font-semibold text-[#f7f8f8]">Project Tasks & Kanban Board</h3>
          </div>
          <p className="text-xs text-[#8a8f98] mt-0.5">
            Optimistic UI updates, multi-status filters, and full-text search across tenant scoped tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Project Selector */}
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="rounded-md border border-[#23252a] bg-[#141516] px-3 py-1.5 text-xs font-medium text-[#f7f8f8] focus:border-[#5e6ad2] focus:outline-none"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Full-text search */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8a8f98]" />
            <input
              type="text"
              placeholder="FTS Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-md border border-[#23252a] bg-[#141516] pl-8 pr-3 py-1.5 text-xs text-[#f7f8f8] placeholder-[#62666d] focus:border-[#5e6ad2] focus:outline-none w-36 sm:w-44 font-mono"
            />
          </div>

          <button
            onClick={() => setShowNewTaskModal(true)}
            className="linear-btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" /> New Task
          </button>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-5">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div key={col.id} className="rounded-lg bg-[#010102] border border-[#23252a] p-3 flex flex-col min-h-[400px]">
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-[#23252a]">
                <span className="text-xs font-medium text-[#f7f8f8] flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: col.color }}
                  />
                  {col.title}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0f1011] border border-[#23252a] font-mono text-[#8a8f98]">
                  {colTasks.length}
                </span>
              </div>

              <div className="space-y-2 flex-1">
                {colTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-md linear-panel linear-panel-hover p-3 transition-all duration-150 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-medium text-[#f7f8f8] leading-snug line-clamp-2 group-hover:text-[#ffffff]">
                        {task.title}
                      </h4>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-mono uppercase shrink-0 ${
                          task.priority === 'urgent'
                            ? 'bg-[#eb5757]/10 text-[#eb5757] border border-[#eb5757]/30'
                            : task.priority === 'high'
                            ? 'bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/30'
                            : task.priority === 'medium'
                            ? 'bg-[#5e6ad2]/10 text-[#5e6ad2] border border-[#5e6ad2]/30'
                            : 'bg-[#18191a] text-[#8a8f98]'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    {task.description && (
                      <p className="text-[11px] text-[#8a8f98] mt-1.5 line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-3 pt-2 border-t border-[#23252a] flex items-center justify-between text-[10px] text-[#8a8f98]">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3 w-3 text-[#62666d]" />
                        <span className="truncate max-w-[90px]">{task.assignments?.[0]?.user?.fullName || 'Unassigned'}</span>
                      </div>

                      {/* Move status dropdown */}
                      <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(task.id, e.target.value)}
                        className="rounded bg-[#141516] border border-[#23252a] text-[10px] text-[#d0d6e0] px-1.5 py-0.5 cursor-pointer focus:outline-none hover:border-[#34343a]"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="review">Review</option>
                        <option value="done">Done</option>
                      </select>
                    </div>
                  </div>
                ))}

                {colTasks.length === 0 && (
                  <div className="h-24 flex items-center justify-center border border-dashed border-[#23252a] rounded-md text-[#62666d] text-xs">
                    No tasks
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Task Modal */}
      {showNewTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl linear-panel p-6 shadow-2xl">
            <h3 className="text-sm font-semibold text-[#f7f8f8] mb-4">Create New Project Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#8a8f98] mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g. Implement Zero-Trust Gateway"
                  className="w-full rounded-md border border-[#23252a] bg-[#141516] px-3 py-2 text-xs text-[#f7f8f8] placeholder-[#62666d] focus:border-[#5e6ad2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8a8f98] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  placeholder="Task scope and deliverables..."
                  className="w-full rounded-md border border-[#23252a] bg-[#141516] px-3 py-2 text-xs text-[#f7f8f8] placeholder-[#62666d] focus:border-[#5e6ad2] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8a8f98] mb-1">Priority</label>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value)}
                  className="w-full rounded-md border border-[#23252a] bg-[#141516] px-3 py-2 text-xs text-[#f7f8f8] focus:border-[#5e6ad2] focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowNewTaskModal(false)}
                  className="linear-btn-secondary rounded-md px-3 py-1.5 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="linear-btn-primary rounded-md px-4 py-1.5 text-xs font-medium"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
