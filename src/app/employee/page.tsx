"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Shield, AlertTriangle, CheckCircle, Clock, Plus, X,
  Search, Bell, LayoutDashboard, UserCheck, Activity,
  Brain, ChevronDown, ChevronUp, Lock, RefreshCw,
  LogOut,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { getSession, logout, type AuthUser } from "@/lib/auth";

type AIResult = {
  decision: string;
  riskReason: string;
  recommendedPolicy: any;
  task: any;
};

const statusStyle: Record<string, string> = {
  ACTIVE: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  REVOKED: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  PENDING_AI_REVIEW: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  PENDING_MANAGER: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
};

export default function EmployeeDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // ── Auth guard ────────────────────────────────────────────────────────
  useEffect(() => {
    const session = getSession();
    if (!session) { router.replace('/'); return; }
    if (session.role !== 'EMPLOYEE') { router.replace('/manager'); return; }
    setUser(session);
  }, [router]);

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      // For employee, fetch where they are the requester
      const { data, error } = await supabase
        .from('tasks')
        .select('*, requester:users!requesterId(name,email), assignee:users!assigneeId(name,email), policy:task_policies(*)')
        .eq('requesterId', user.id)
        .order('created_at', { ascending: false });

      if (error?.code === 'PGRST205') {
        window.location.href = '/setup';
        return;
      }
      if (data) setTasks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSubmitting(true);
    setErrorMsg("");
    setAiResult(null);
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          requesterId: user.id,
          // Hardcoding assignee to the current user for simplicity in this demo,
          // though typically this might be selected or inferred.
          assigneeId: user.id 
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to create task");

      setAiResult({
        decision: data.decision,
        riskReason: data.riskReason,
        recommendedPolicy: data.recommendedPolicy,
        task: data.task,
      });
      setDescription("");
      await fetchTasks();
    } catch (err: any) {
      setErrorMsg(err.message || "Error. Ensure Supabase tables exist.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => { logout(); router.push('/'); };

  const getRiskColor = (score: number) => {
    if (score >= 75) return { text: 'text-rose-400', bar: 'bg-rose-500', dot: 'bg-rose-500' };
    if (score >= 45) return { text: 'text-amber-400', bar: 'bg-amber-500', dot: 'bg-amber-500' };
    return { text: 'text-emerald-400', bar: 'bg-emerald-500', dot: 'bg-emerald-500' };
  };

  if (!user) return null;

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* ── Sidebar ───────────────────────────────────────────────────── */}
      <aside className="w-64 shrink-0 border-r border-white/[0.06] bg-slate-900/50 backdrop-blur-md flex flex-col p-5">
        <div className="flex items-center gap-2.5 mb-8 px-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Shield size={18} className="text-white" />
          </div>
          <span className="text-white font-extrabold text-xl tracking-tight">TaskShield</span>
        </div>

        <div className="flex items-center gap-2 px-3 py-2 mb-6 rounded-xl bg-blue-500/10 border border-blue-500/20">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
          <span className="text-blue-300 text-xs font-bold tracking-wider uppercase">Employee Portal</span>
        </div>

        <nav className="flex-1 space-y-1">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all bg-blue-600/20 text-blue-300 border border-blue-500/25 shadow-sm">
            <LayoutDashboard size={17} /> My Requests
          </button>
        </nav>

        <div className="pt-4 border-t border-white/[0.06]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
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
        <header className="sticky top-0 z-10 flex justify-between items-center px-8 py-4 bg-slate-950/80 backdrop-blur-md border-b border-white/[0.06] shadow-sm">
          <div className="flex items-center gap-3 bg-white/[0.04] border border-white/[0.08] px-4 py-2.5 rounded-xl w-80 focus-within:border-blue-500/50 transition-all">
            <Search size={15} className="text-slate-500 shrink-0" />
            <input type="text" placeholder="Search my requests..." className="bg-transparent outline-none text-sm text-slate-300 placeholder:text-slate-600 w-full" />
          </div>
          <div className="flex items-center gap-4">
            <button className="relative p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-400 hover:text-slate-200 transition-colors">
              <Bell size={18} />
            </button>
            <button onClick={fetchTasks} className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-400 hover:text-blue-400 transition-colors" title="Refresh">
              <RefreshCw size={16} />
            </button>
            <button
              onClick={() => { setAiResult(null); setShowModal(true); }}
              className="group flex items-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-500/25 active:scale-[0.98]">
              <Plus size={16} className="group-hover:rotate-90 transition-transform duration-200" /> New Request
            </button>
          </div>
        </header>

        <div className="flex-1 p-8 max-w-7xl mx-auto w-full">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h1 className="text-3xl font-black text-white tracking-tight">My Requests</h1>
              <p className="text-slate-400 mt-1 text-sm">Track your access requests and view AI policy decisions.</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs font-bold">System Protected</span>
            </div>
          </div>

          <section>
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                <Brain className="animate-pulse mb-4 text-blue-400" size={36} />
                <p className="font-medium">Syncing live data...</p>
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 bg-slate-900/40 border border-dashed border-white/10 rounded-2xl text-slate-500">
                <Shield size={48} className="mb-4 text-slate-700" />
                <p className="font-semibold text-slate-400">No requests yet.</p>
                <p className="text-sm mt-1">Click "New Request" to ask for access.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => {
                  const risk = getRiskColor(task.riskScore ?? 0);
                  const isExpanded = expandedTaskId === task.id;
                  return (
                    <div key={task.id} className="bg-slate-900/60 border border-white/[0.07] rounded-2xl hover:border-white/10 transition-colors overflow-hidden">
                      <div
                        className="flex items-center gap-4 px-6 py-4 cursor-pointer"
                        onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}>
                        <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${risk.dot}`} />

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-100 truncate">{task.description}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Submitted on {new Date(task.created_at).toLocaleString()}
                          </p>
                        </div>

                        <div className="hidden md:flex flex-col items-end gap-1 w-24 shrink-0">
                          <div className="flex justify-between w-full">
                            <span className="text-[10px] text-slate-500">Risk Score</span>
                            <span className={`text-[11px] font-black ${risk.text}`}>{task.riskScore ?? 0}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-white/10">
                            <div className={`h-1.5 rounded-full ${risk.bar}`} style={{ width: `${task.riskScore ?? 0}%` }} />
                          </div>
                        </div>

                        <span className={`ml-4 flex items-center gap-1.5 text-[10px] font-bold px-3 py-1 rounded-full border uppercase tracking-wide shrink-0 ${statusStyle[task.status] || 'text-slate-400 bg-slate-500/10 border-slate-500/20'}`}>
                          {task.status.replace('_', ' ')}
                        </span>
                        {isExpanded ? <ChevronUp size={16} className="text-slate-500 shrink-0" /> : <ChevronDown size={16} className="text-slate-500 shrink-0" />}
                      </div>

                      {/* Expanded Policy View */}
                      {isExpanded && task.policy?.recommendedPolicy && (
                        <div className="px-6 pb-5 pt-2 border-t border-white/[0.06]">
                          <div className="flex items-center gap-2 mb-3">
                            <Lock size={13} className="text-blue-400" />
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">AI-Generated Security Policy</span>
                          </div>
                          <pre className="bg-black/40 border border-white/[0.06] text-emerald-400 text-xs p-4 rounded-xl overflow-x-auto leading-relaxed font-mono">
                            {JSON.stringify(task.policy.recommendedPolicy, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* ── Create Task Modal ── */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-white/10 p-8 rounded-3xl w-full max-w-lg relative shadow-2xl">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full p-1.5 transition-colors">
              <X size={18} />
            </button>

            {!aiResult ? (
              <>
                <div className="mb-7">
                  <div className="w-12 h-12 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-2xl flex items-center justify-center mb-4">
                    <Brain size={24} />
                  </div>
                  <h2 className="text-2xl font-bold text-white">Request Access</h2>
                  <p className="text-slate-400 text-sm mt-1">Describe your task in plain English. Groq AI will analyze risk and generate a security policy.</p>
                </div>

                {errorMsg && (
                  <div className="mb-5 p-4 bg-rose-500/10 text-rose-400 rounded-xl border border-rose-500/20 text-sm flex items-start gap-3">
                    <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleCreateTask} className="flex flex-col gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-300 mb-2">Business Justification</label>
                    <textarea
                      required rows={4}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all resize-none placeholder:text-slate-600 text-sm"
                      placeholder="e.g., I need to review John Doe's mortgage records to process his Q3 loan application..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold py-3.5 rounded-xl flex justify-center items-center gap-2 transition-all shadow-lg shadow-blue-500/25 disabled:opacity-60 disabled:cursor-not-allowed">
                    {isSubmitting ? (
                      <>
                        <Brain size={18} className="animate-pulse" />
                        Analyzing Risk...
                      </>
                    ) : (
                      <>
                        <Shield size={18} />
                        Analyze & Submit
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 border
                  ${aiResult.decision === 'ALLOW' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
                  {aiResult.decision === 'ALLOW' ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
                </div>
                <h2 className="text-2xl font-bold text-white mb-1">AI Analysis Complete</h2>
                <p className="text-sm text-slate-400 mb-6">{aiResult.riskReason}</p>

                <div className={`flex items-center justify-between p-4 rounded-xl border mb-5 font-semibold
                  ${aiResult.decision === 'ALLOW' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-rose-500/10 border-rose-500/20 text-rose-400'}`}>
                  <span>Decision</span>
                  <span className="text-lg">{aiResult.decision === 'ALLOW' ? '✅ ALLOW' : '🚫 DENY'}</span>
                </div>

                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Lock size={13} className="text-blue-400" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Generated Security Policy</span>
                  </div>
                  <pre className="bg-black/40 border border-white/[0.06] text-emerald-400 text-xs p-4 rounded-xl overflow-x-auto leading-relaxed font-mono max-h-52">
                    {JSON.stringify(aiResult.recommendedPolicy, null, 2)}
                  </pre>
                </div>

                <button
                  onClick={() => setShowModal(false)}
                  className="w-full bg-white/10 text-white font-semibold py-3 rounded-xl hover:bg-white/20 transition-all">
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
