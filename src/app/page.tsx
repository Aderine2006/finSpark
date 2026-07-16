"use client";

import { useEffect, useState } from "react";
import {
  Shield, AlertTriangle, CheckCircle, Clock, Plus, X,
  Search, Bell, Settings, LayoutDashboard, UserCheck,
  Activity, Brain, ChevronDown, ChevronUp, Lock, RefreshCw
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";

type AIResult = {
  decision: string;
  riskReason: string;
  recommendedPolicy: any;
  task: any;
};

export default function Home() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [aiResult, setAiResult] = useState<AIResult | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, requester:users!requesterId(name), assignee:users!assigneeId(name)')
        .order('created_at', { ascending: false });

      // Redirect to setup page if tables don't exist yet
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
  };

  useEffect(() => { fetchTasks(); }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg("");
    setAiResult(null);
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          requesterId: '11111111-1111-1111-1111-111111111111',
          assigneeId: '22222222-2222-2222-2222-222222222222'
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

  const getRiskColor = (score: number) => {
    if (score >= 75) return { text: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200', bar: 'bg-rose-500' };
    if (score >= 45) return { text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', bar: 'bg-amber-500' };
    return { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: 'bg-emerald-500' };
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 font-sans">
      {/* ── Sidebar ── */}
      <aside className="w-64 border-r border-slate-200 bg-white p-6 flex flex-col shadow-sm">
        <div className="flex items-center gap-3 text-blue-600 font-extrabold text-2xl mb-12 tracking-tight">
          <Shield size={32} />
          <span>TaskShield</span>
        </div>
        <nav className="flex-1 space-y-1">
          {[
            { icon: LayoutDashboard, label: 'Overview', active: true },
            { icon: UserCheck, label: 'My Tasks' },
            { icon: Activity, label: 'SOC Alerts' },
            { icon: Settings, label: 'Policy Engine' },
          ].map(({ icon: Icon, label, active }) => (
            <a key={label} href="#"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all text-sm
                ${active ? 'text-blue-700 bg-blue-50 shadow-sm' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}>
              <Icon size={18} />
              {label}
            </a>
          ))}
        </nav>

        <div className="mt-auto pt-6 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">AM</div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Alice Manager</p>
              <p className="text-xs text-slate-400">alice@bank.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 overflow-y-auto flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-10 flex justify-between items-center px-8 py-4 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
          <div className="flex items-center gap-3 bg-slate-100 px-4 py-2 rounded-full border border-slate-200 w-80 focus-within:ring-2 ring-blue-500/20 transition-all">
            <Search size={16} className="text-slate-400 shrink-0" />
            <input type="text" placeholder="Search tasks or policies..." className="bg-transparent border-none outline-none text-sm text-slate-700 w-full placeholder:text-slate-400" />
          </div>
          <div className="flex items-center gap-4">
            <button className="relative text-slate-400 hover:text-slate-600 transition-colors p-2 rounded-full hover:bg-slate-100">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-white"></span>
            </button>
            <button
              onClick={() => fetchTasks()}
              className="text-slate-400 hover:text-blue-600 p-2 rounded-full hover:bg-blue-50 transition-colors" title="Refresh">
              <RefreshCw size={18} />
            </button>
            <button
              onClick={() => { setAiResult(null); setShowModal(true); }}
              className="group flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-5 py-2.5 rounded-full text-sm font-semibold transition-all shadow-md hover:shadow-lg active:scale-95">
              <Plus size={16} className="group-hover:rotate-90 transition-transform duration-200" /> New Task
            </button>
          </div>
        </header>

        <div className="flex-1 p-8 max-w-7xl mx-auto w-full">
          {/* Page Title */}
          <div className="flex justify-between items-end mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Security Overview</h1>
              <p className="text-slate-500 mt-1 text-sm">AI-powered JIT access governance for banking operations.</p>
            </div>
            <span className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200 text-sm font-semibold shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              System Protected
            </span>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-5 mb-10">
            {[
              { label: 'Total Tasks', value: tasks.length, icon: LayoutDashboard, color: 'text-blue-600 bg-blue-50 border-blue-200' },
              { label: 'Active Permits', value: tasks.filter(t => t.status === 'ACTIVE').length, icon: CheckCircle, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
              { label: 'High Risk / Revoked', value: tasks.filter(t => t.status === 'REVOKED' || (t.riskScore ?? 0) >= 75).length, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50 border-rose-200' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center ${color}`}>
                  <Icon size={22} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">{value}</p>
                  <p className="text-sm text-slate-500">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Tasks Section */}
          <section>
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-semibold text-slate-800">Task Access Permits</h2>
              <span className="text-xs text-slate-400">{tasks.length} record(s)</span>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                <Brain className="animate-pulse mb-4 text-blue-400" size={36} />
                <p className="font-medium">Syncing live data from Supabase...</p>
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-dashed border-slate-300 text-slate-400">
                <Shield size={48} className="mb-4 text-slate-200" />
                <p className="font-semibold text-slate-600">No tasks yet.</p>
                <p className="text-sm mt-1">Run the SQL init script in Supabase, then click "New Task".</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => {
                  const risk = getRiskColor(task.riskScore ?? 0);
                  const isExpanded = expandedTaskId === task.id;
                  return (
                    <div key={task.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                      <div
                        className="flex items-center gap-4 px-6 py-4 cursor-pointer"
                        onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}>
                        {/* Status dot */}
                        <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${task.status === 'ACTIVE' ? 'bg-emerald-500' : task.status === 'REVOKED' ? 'bg-rose-500' : 'bg-amber-400'}`} />

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{task.description}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {task.requester?.name || 'Unknown'} → {task.assignee?.name || 'Unknown'} · {new Date(task.created_at).toLocaleString()}
                          </p>
                        </div>

                        {/* Risk bar */}
                        <div className="hidden md:flex flex-col items-end gap-1 w-28">
                          <div className="flex justify-between w-full">
                            <span className="text-xs text-slate-500">Risk</span>
                            <span className={`text-xs font-bold ${risk.text}`}>{task.riskScore ?? 0}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100">
                            <div className={`h-1.5 rounded-full ${risk.bar}`} style={{ width: `${task.riskScore ?? 0}%` }} />
                          </div>
                        </div>

                        <span className={`ml-4 flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full border uppercase tracking-wide shrink-0
                          ${task.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' :
                            task.status === 'REVOKED' ? 'bg-rose-50 text-rose-600 border-rose-200' :
                            'bg-amber-50 text-amber-600 border-amber-200'}`}>
                          {task.status === 'ACTIVE' ? <CheckCircle size={11}/> : task.status === 'REVOKED' ? <AlertTriangle size={11}/> : <Clock size={11}/>}
                          {task.status}
                        </span>
                        {isExpanded ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
                      </div>

                      {/* Expanded Policy View */}
                      {isExpanded && (
                        <div className="px-6 pb-5 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-2 mb-3">
                            <Lock size={14} className="text-blue-500" />
                            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">AI-Generated Security Policy</span>
                          </div>
                          <pre className="bg-slate-900 text-emerald-400 text-xs p-4 rounded-xl overflow-x-auto leading-relaxed font-mono">
                            {JSON.stringify({ id: task.id, status: task.status, riskScore: task.riskScore }, null, 2)}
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
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 p-8 rounded-3xl w-full max-w-lg relative shadow-2xl">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full p-1.5 transition-colors">
              <X size={18} />
            </button>

            {!aiResult ? (
              <>
                <div className="mb-7">
                  <div className="w-12 h-12 bg-blue-50 border border-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-4">
                    <Brain size={24} />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">Request Access</h2>
                  <p className="text-slate-500 text-sm mt-1">Describe your task in plain English. Groq AI (Llama 3.3 70B) will analyze risk and generate a least-privilege security policy.</p>
                </div>

                {errorMsg && (
                  <div className="mb-5 p-4 bg-rose-50 text-rose-700 rounded-xl border border-rose-200 text-sm flex items-start gap-3">
                    <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleCreateTask} className="flex flex-col gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Business Justification</label>
                    <textarea
                      required rows={4}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all resize-none placeholder:text-slate-400 text-sm"
                      placeholder="e.g., I need to review John Doe's mortgage records to process his Q3 loan application..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-slate-900 hover:bg-black text-white font-semibold py-3.5 rounded-xl flex justify-center items-center gap-2 transition-all shadow-md disabled:opacity-60 disabled:cursor-not-allowed">
                    {isSubmitting ? (
                      <>
                        <Brain size={18} className="animate-pulse" />
                        Groq AI is analyzing risk & crafting policy...
                      </>
                    ) : (
                      <>
                        <Shield size={18} />
                        Analyze with AI & Generate Policy
                      </>
                    )}
                  </button>
                </form>
              </>
            ) : (
              /* AI Result Screen */
              <div>
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 border
                  ${aiResult.decision === 'ALLOW' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-rose-50 border-rose-200 text-rose-600'}`}>
                  {aiResult.decision === 'ALLOW' ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-1">AI Analysis Complete</h2>
                <p className="text-sm text-slate-500 mb-6">{aiResult.riskReason}</p>

                <div className={`flex items-center justify-between p-4 rounded-xl border mb-5 font-semibold
                  ${aiResult.decision === 'ALLOW' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                  <span>OPA Gateway Decision</span>
                  <span className="text-lg">{aiResult.decision === 'ALLOW' ? '✅ ALLOW' : '🚫 DENY'}</span>
                </div>

                <div className="mb-5">
                  <div className="flex items-center gap-2 mb-2">
                    <Lock size={13} className="text-blue-500" />
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Generated Security Policy</span>
                  </div>
                  <pre className="bg-slate-900 text-emerald-400 text-xs p-4 rounded-xl overflow-x-auto leading-relaxed font-mono max-h-52">
                    {JSON.stringify(aiResult.recommendedPolicy, null, 2)}
                  </pre>
                </div>

                <button
                  onClick={() => setShowModal(false)}
                  className="w-full bg-slate-900 text-white font-semibold py-3 rounded-xl hover:bg-black transition-all shadow-md">
                  Close & View Dashboard
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
