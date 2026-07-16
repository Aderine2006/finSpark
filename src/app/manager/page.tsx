"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Shield, AlertTriangle, CheckCircle, Clock, X,
  Search, Bell, LayoutDashboard, Activity,
  Brain, ChevronDown, ChevronUp, Lock, RefreshCw,
  LogOut, UserCheck, TrendingUp, FileText,
  CheckSquare, XSquare, Zap, Eye,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { getSession, logout, type AuthUser } from "@/lib/auth";

type Task = {
  id: string;
  description: string;
  status: string;
  riskScore: number;
  created_at: string;
  requester?: { name: string; email?: string; role?: string };
  assignee?: { name: string; email?: string; role?: string };
  policy?: {
    recommendedPolicy: any;
    opaDecision: string;
    expires_at?: string;
  };
};

type AuditLog = {
  id: string;
  taskId: string;
  queryExecuted: string;
  gatewayDecision: string;
  timestamp: string;
};

type NavItem = 'overview' | 'pending' | 'active' | 'audit';

const getRisk = (score: number) => {
  if (score >= 75) return { label: 'HIGH', text: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20', bar: 'bg-rose-500', dot: 'bg-rose-500' };
  if (score >= 45) return { label: 'MEDIUM', text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', bar: 'bg-amber-500', dot: 'bg-amber-500' };
  return { label: 'LOW', text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', bar: 'bg-emerald-500', dot: 'bg-emerald-500' };
};

const statusStyle: Record<string, string> = {
  ACTIVE: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  REVOKED: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  PENDING_AI_REVIEW: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  PENDING_MANAGER: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
};

export default function ManagerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [nav, setNav] = useState<NavItem>('overview');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // ── Auth guard ────────────────────────────────────────────────────────
  useEffect(() => {
    const session = getSession();
    if (!session) { router.replace('/'); return; }
    if (session.role !== 'MANAGER') { router.replace('/employee'); return; }
    setUser(session);
  }, [router]);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Fetch data ────────────────────────────────────────────────────────
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, requester:users!requesterId(name,email,role), assignee:users!assigneeId(name,email,role), policy:task_policies(*)')
        .order('created_at', { ascending: false });

      if (error?.code === 'PGRST205') { router.replace('/setup'); return; }
      if (data) setTasks(data as Task[]);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, [router]);

  const fetchAuditLogs = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('audit_logs')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(20);
      if (data) setAuditLogs(data as AuditLog[]);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchTasks();
    fetchAuditLogs();
  }, [user, fetchTasks, fetchAuditLogs]);

  // ── Task action (approve/deny/revoke) ─────────────────────────────────
  const handleAction = async (taskId: string, action: 'APPROVE' | 'DENY' | 'REVOKE') => {
    setActionLoading(taskId + action);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error('Action failed');
      showToast(`Task ${action === 'APPROVE' ? 'approved ✅' : action === 'DENY' ? 'denied 🚫' : 'revoked 🔒'}`);
      await fetchTasks();
    } catch {
      showToast('Action failed. Try again.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleLogout = () => { logout(); router.push('/'); };

  // ── Derived data ──────────────────────────────────────────────────────
  const filtered = tasks.filter(t =>
    t.description.toLowerCase().includes(search.toLowerCase()) ||
    (t.requester?.name || '').toLowerCase().includes(search.toLowerCase())
  );

  const pending = filtered.filter(t => t.status === 'PENDING_AI_REVIEW' || t.status === 'PENDING_MANAGER');
  const active = filtered.filter(t => t.status === 'ACTIVE');
  const revoked = filtered.filter(t => t.status === 'REVOKED');
  const highRisk = tasks.filter(t => t.riskScore >= 75);

  const stats = [
    { label: 'Total Requests', value: tasks.length, icon: LayoutDashboard, color: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-500/20' },
    { label: 'Pending Review', value: pending.length, icon: Clock, color: 'from-amber-500 to-orange-500', shadow: 'shadow-amber-500/20' },
    { label: 'Active Permits', value: active.length, icon: CheckCircle, color: 'from-emerald-500 to-teal-500', shadow: 'shadow-emerald-500/20' },
    { label: 'High Risk / Revoked', value: highRisk.length + revoked.length, icon: AlertTriangle, color: 'from-rose-500 to-pink-600', shadow: 'shadow-rose-500/20' },
  ];

  const navItems: { id: NavItem; label: string; icon: any; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'pending', label: 'Pending Requests', icon: Clock, badge: pending.length },
    { id: 'active', label: 'Active Permits', icon: CheckCircle, badge: active.length },
    { id: 'audit', label: 'Audit Log', icon: FileText },
  ];

  if (!user) return null;

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">

      {/* ── Toast ─────────────────────────────────────────────────────── */}
      {toast && (
        <div className={`fixed top-5 right-5 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl border text-sm font-semibold transition-all
          ${toast.type === 'success'
            ? 'bg-emerald-950 border-emerald-500/30 text-emerald-300'
            : 'bg-rose-950 border-rose-500/30 text-rose-300'}`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
          {toast.msg}
        </div>
      )}

      {/* ── Sidebar ───────────────────────────────────────────────────── */}
      <aside className="w-64 shrink-0 border-r border-white/[0.06] bg-slate-900/50 backdrop-blur-md flex flex-col p-5">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8 px-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
            <Shield size={18} className="text-white" />
          </div>
          <span className="text-white font-extrabold text-xl tracking-tight">TaskShield</span>
        </div>

        {/* Role badge */}
        <div className="flex items-center gap-2 px-3 py-2 mb-6 rounded-xl bg-violet-500/10 border border-violet-500/20">
          <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
          <span className="text-violet-300 text-xs font-bold tracking-wider uppercase">Manager Portal</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-1">
          {navItems.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => setNav(id)}
              className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                ${nav === id
                  ? 'bg-violet-600/20 text-violet-300 border border-violet-500/25 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'}`}
            >
              <div className="flex items-center gap-3">
                <Icon size={17} />
                {label}
              </div>
              {badge != null && badge > 0 && (
                <span className="bg-amber-500 text-black text-[10px] font-bold min-w-5 h-5 rounded-full flex items-center justify-center px-1.5">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* User card */}
        <div className="pt-4 border-t border-white/[0.06]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {user.avatar}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-400 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/10 border border-white/[0.06] hover:border-rose-500/20 text-slate-400 hover:text-rose-400 text-sm font-medium transition-all"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main ──────────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between px-8 py-4 bg-slate-950/80 backdrop-blur-md border-b border-white/[0.06]">
          <div className="flex items-center gap-3 bg-white/[0.04] border border-white/[0.08] px-4 py-2.5 rounded-xl w-72 focus-within:border-violet-500/50 transition-all">
            <Search size={15} className="text-slate-500 shrink-0" />
            <input
              type="text"
              placeholder="Search requests or employees…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="bg-transparent outline-none text-sm text-slate-300 placeholder:text-slate-600 w-full"
            />
          </div>
          <div className="flex items-center gap-3">
            <button className="relative p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-400 hover:text-slate-200 transition-colors">
              <Bell size={18} />
              {pending.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-slate-950" />
              )}
            </button>
            <button
              onClick={() => { fetchTasks(); fetchAuditLogs(); }}
              className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-400 hover:text-violet-400 transition-colors"
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
            <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs font-bold">System Protected</span>
            </div>
          </div>
        </header>

        <div className="flex-1 p-8 max-w-7xl mx-auto w-full">

          {/* ── Overview ─────────────────────────────────────────────── */}
          {nav === 'overview' && (
            <>
              <div className="mb-8">
                <h1 className="text-3xl font-black text-white tracking-tight">Security Overview</h1>
                <p className="text-slate-400 mt-1 text-sm">AI-powered JIT access governance · Manager view</p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {stats.map(({ label, value, icon: Icon, color, shadow }) => (
                  <div key={label} className="bg-slate-900/60 border border-white/[0.07] rounded-2xl p-5">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 shadow-lg ${shadow}`}>
                      <Icon size={20} className="text-white" />
                    </div>
                    <p className="text-3xl font-black text-white">{value}</p>
                    <p className="text-xs text-slate-400 mt-1 font-medium">{label}</p>
                  </div>
                ))}
              </div>

              {/* Recent tasks preview */}
              <div className="bg-slate-900/60 border border-white/[0.07] rounded-2xl p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-base font-bold text-white">Recent Requests</h2>
                  <button onClick={() => setNav('pending')} className="text-xs text-violet-400 hover:text-violet-300 font-semibold transition-colors">
                    View Pending →
                  </button>
                </div>
                {loading ? (
                  <div className="flex items-center justify-center py-12 text-slate-500">
                    <Brain className="animate-pulse mr-2" size={20} /> Loading…
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filtered.slice(0, 6).map(task => {
                      const risk = getRisk(task.riskScore ?? 0);
                      return (
                        <div key={task.id} className="flex items-center gap-4 px-4 py-3 rounded-xl bg-white/[0.03] border border-white/[0.05] hover:border-white/10 transition-colors">
                          <div className={`w-2 h-2 rounded-full shrink-0 ${risk.dot}`} />
                          <p className="flex-1 text-sm text-slate-200 truncate">{task.description}</p>
                          <span className="text-xs text-slate-500">{task.requester?.name || 'Unknown'}</span>
                          <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase ${statusStyle[task.status] || 'text-slate-400 bg-slate-500/10 border-slate-500/20'}`}>
                            {task.status.replace('_', ' ')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ── Pending Requests ──────────────────────────────────────── */}
          {nav === 'pending' && (
            <>
              <div className="mb-8">
                <h1 className="text-3xl font-black text-white tracking-tight">Pending Requests</h1>
                <p className="text-slate-400 mt-1 text-sm">Review and take action on AI-analyzed access requests</p>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-20 text-slate-500">
                  <Brain className="animate-pulse mr-2" size={24} /> Syncing…
                </div>
              ) : pending.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-slate-900/40 border border-dashed border-white/10 rounded-2xl text-slate-500">
                  <CheckCircle size={40} className="mb-4 text-emerald-500/40" />
                  <p className="font-semibold text-slate-400">All clear! No pending requests.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pending.map(task => {
                    const risk = getRisk(task.riskScore ?? 0);
                    const isExp = expandedId === task.id;
                    const isActing = actionLoading?.startsWith(task.id);
                    return (
                      <div key={task.id} className="bg-slate-900/60 border border-white/[0.07] rounded-2xl overflow-hidden hover:border-white/10 transition-colors">
                        <div className="flex items-center gap-4 px-6 py-4 cursor-pointer" onClick={() => setExpandedId(isExp ? null : task.id)}>
                          <div className={`w-2 h-2 rounded-full shrink-0 ${risk.dot} animate-pulse`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-100 truncate">{task.description}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {task.requester?.name || 'Unknown'} · {new Date(task.created_at).toLocaleString()}
                            </p>
                          </div>
                          {/* Risk score */}
                          <div className="hidden md:flex flex-col items-end gap-1 w-24 shrink-0">
                            <div className="flex justify-between w-full">
                              <span className="text-[10px] text-slate-500">Risk</span>
                              <span className={`text-[11px] font-black ${risk.text}`}>{task.riskScore ?? 0}</span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-white/10">
                              <div className={`h-1.5 rounded-full ${risk.bar}`} style={{ width: `${task.riskScore ?? 0}%` }} />
                            </div>
                          </div>
                          <span className={`text-[10px] font-bold px-3 py-1 rounded-full border uppercase tracking-wide ${risk.bg} ${risk.text} ${risk.border}`}>
                            {risk.label}
                          </span>
                          {isExp ? <ChevronUp size={15} className="text-slate-500 shrink-0" /> : <ChevronDown size={15} className="text-slate-500 shrink-0" />}
                        </div>

                        {/* Expanded view */}
                        {isExp && (
                          <div className="px-6 pb-6 pt-3 border-t border-white/[0.06]">
                            {/* Policy */}
                            {task.policy?.recommendedPolicy && (
                              <div className="mb-5">
                                <div className="flex items-center gap-2 mb-2">
                                  <Lock size={13} className="text-violet-400" />
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">AI-Generated Security Policy</span>
                                </div>
                                <pre className="bg-black/40 border border-white/[0.06] text-emerald-400 text-xs p-4 rounded-xl overflow-x-auto leading-relaxed font-mono">
                                  {JSON.stringify(task.policy.recommendedPolicy, null, 2)}
                                </pre>
                              </div>
                            )}
                            {/* Action buttons */}
                            <div className="flex gap-3">
                              <button
                                onClick={() => handleAction(task.id, 'APPROVE')}
                                disabled={!!isActing}
                                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/20 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                              >
                                <CheckSquare size={15} />
                                {actionLoading === task.id + 'APPROVE' ? 'Approving…' : 'Approve'}
                              </button>
                              <button
                                onClick={() => handleAction(task.id, 'DENY')}
                                disabled={!!isActing}
                                className="flex items-center gap-2 px-5 py-2.5 bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                              >
                                <XSquare size={15} />
                                {actionLoading === task.id + 'DENY' ? 'Denying…' : 'Deny'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Active Permits ────────────────────────────────────────── */}
          {nav === 'active' && (
            <>
              <div className="mb-8">
                <h1 className="text-3xl font-black text-white tracking-tight">Active Permits</h1>
                <p className="text-slate-400 mt-1 text-sm">Currently active JIT access grants — revoke if suspicious</p>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-20 text-slate-500">
                  <Brain className="animate-pulse mr-2" size={24} /> Loading…
                </div>
              ) : active.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-slate-900/40 border border-dashed border-white/10 rounded-2xl text-slate-500">
                  <Shield size={40} className="mb-4 text-slate-600" />
                  <p className="font-semibold text-slate-400">No active permits at this time.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {active.map(task => {
                    const risk = getRisk(task.riskScore ?? 0);
                    const isExp = expandedId === task.id;
                    return (
                      <div key={task.id} className="bg-slate-900/60 border border-emerald-500/10 rounded-2xl overflow-hidden hover:border-emerald-500/20 transition-colors">
                        <div className="flex items-center gap-4 px-6 py-4 cursor-pointer" onClick={() => setExpandedId(isExp ? null : task.id)}>
                          <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-100 truncate">{task.description}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {task.requester?.name} → {task.assignee?.name} · {new Date(task.created_at).toLocaleString()}
                            </p>
                          </div>
                          <span className={`text-[11px] font-black px-3 py-1 rounded-full border ${risk.bg} ${risk.text} ${risk.border}`}>
                            Risk {task.riskScore ?? 0}
                          </span>
                          <span className="text-[10px] font-bold px-3 py-1 rounded-full border text-emerald-400 bg-emerald-500/10 border-emerald-500/20 uppercase">
                            Active
                          </span>
                          {isExp ? <ChevronUp size={15} className="text-slate-500 shrink-0" /> : <ChevronDown size={15} className="text-slate-500 shrink-0" />}
                        </div>

                        {isExp && (
                          <div className="px-6 pb-5 pt-3 border-t border-white/[0.06]">
                            {task.policy?.recommendedPolicy && (
                              <div className="mb-4">
                                <div className="flex items-center gap-2 mb-2">
                                  <Eye size={13} className="text-violet-400" />
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Active Policy Details</span>
                                </div>
                                <pre className="bg-black/40 border border-white/[0.06] text-emerald-400 text-xs p-4 rounded-xl overflow-x-auto font-mono leading-relaxed">
                                  {JSON.stringify(task.policy.recommendedPolicy, null, 2)}
                                </pre>
                              </div>
                            )}
                            <button
                              onClick={() => handleAction(task.id, 'REVOKE')}
                              disabled={actionLoading === task.id + 'REVOKE'}
                              className="flex items-center gap-2 px-5 py-2.5 bg-rose-500/10 border border-rose-500/25 text-rose-400 hover:bg-rose-500/20 rounded-xl text-sm font-bold transition-all"
                            >
                              <Zap size={14} />
                              {actionLoading === task.id + 'REVOKE' ? 'Revoking…' : 'Revoke Access'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Audit Log ────────────────────────────────────────────── */}
          {nav === 'audit' && (
            <>
              <div className="mb-8">
                <h1 className="text-3xl font-black text-white tracking-tight">Audit Log</h1>
                <p className="text-slate-400 mt-1 text-sm">Immutable gateway decision trail</p>
              </div>

              <div className="bg-slate-900/60 border border-white/[0.07] rounded-2xl overflow-hidden">
                {auditLogs.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                    <Activity size={36} className="mb-4 text-slate-700" />
                    <p className="font-semibold">No audit entries yet.</p>
                    <p className="text-xs mt-1">Gateway decisions will appear here.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.05]">
                    {auditLogs.map(log => (
                      <div key={log.id} className="flex items-center gap-4 px-6 py-4 hover:bg-white/[0.02] transition-colors">
                        <div className={`shrink-0 flex items-center gap-1.5 text-[10px] font-black px-3 py-1.5 rounded-full border uppercase
                          ${log.gatewayDecision === 'ALLOW'
                            ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                            : 'text-rose-400 bg-rose-500/10 border-rose-500/20'}`}>
                          {log.gatewayDecision === 'ALLOW' ? <CheckCircle size={10} /> : <AlertTriangle size={10} />}
                          {log.gatewayDecision}
                        </div>
                        <p className="flex-1 text-xs text-slate-400 font-mono truncate">{log.queryExecuted}</p>
                        <span className="text-xs text-slate-600 shrink-0">{new Date(log.timestamp).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All tasks summary */}
              <div className="mt-6 bg-slate-900/60 border border-white/[0.07] rounded-2xl p-6">
                <h3 className="text-sm font-bold text-slate-300 mb-4 flex items-center gap-2">
                  <TrendingUp size={15} className="text-violet-400" /> All Task Decisions
                </h3>
                <div className="space-y-2">
                  {filtered.map(task => {
                    const risk = getRisk(task.riskScore ?? 0);
                    return (
                      <div key={task.id} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                        <div className={`w-1.5 h-1.5 rounded-full ${risk.dot}`} />
                        <p className="flex-1 text-xs text-slate-400 truncate">{task.description}</p>
                        <span className="text-[10px] text-slate-500">{task.requester?.name}</span>
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase ${statusStyle[task.status] || 'text-slate-400 bg-slate-500/10 border-slate-500/20'}`}>
                          {task.status.replace('PENDING_AI_REVIEW', 'PENDING').replace('_', ' ')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

        </div>
      </main>
    </div>
  );
}
