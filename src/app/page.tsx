"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Shield, Eye, EyeOff, Lock, Mail, AlertTriangle, Brain, Fingerprint } from "lucide-react";
import { login, getSession } from "@/lib/auth";

const DEMO_CREDS = [
  {
    label: "Manager",
    email: "alice@bank.com",
    password: "manager123",
    role: "MANAGER",
    color: "from-violet-600 to-indigo-600",
    bg: "bg-violet-50",
    border: "border-violet-200",
    text: "text-violet-700",
    badge: "bg-violet-100 text-violet-700 border-violet-200",
    icon: "👑",
    desc: "Approve, deny & revoke access requests",
  },
  {
    label: "Employee",
    email: "bob@bank.com",
    password: "employee123",
    role: "EMPLOYEE",
    color: "from-blue-600 to-cyan-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-700",
    badge: "bg-blue-100 text-blue-700 border-blue-200",
    icon: "💼",
    desc: "Submit requests & track your access permits",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const session = getSession();
    if (session) {
      router.replace(session.role === "MANAGER" ? "/manager" : "/employee");
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600)); // simulate auth latency
    const user = login(email, password);
    if (!user) {
      setError("Invalid credentials. Try the quick-login buttons below.");
      setLoading(false);
      return;
    }
    router.push(user.role === "MANAGER" ? "/manager" : "/employee");
  };

  const quickLogin = async (cred: (typeof DEMO_CREDS)[0]) => {
    setLoading(true);
    setError("");
    await new Promise((r) => setTimeout(r, 400));
    const user = login(cred.email, cred.password);
    if (user) router.push(user.role === "MANAGER" ? "/manager" : "/employee");
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen flex bg-slate-950 overflow-hidden">
      {/* ── Left panel: branding ─────────────────────────────────────────── */}
      <div className="hidden lg:flex w-1/2 relative flex-col items-center justify-center p-16 overflow-hidden">
        {/* Animated background grid */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(rgba(99,102,241,.4) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,.4) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        {/* Glow orbs */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 text-center max-w-md">
          {/* Logo */}
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/40">
              <Shield size={34} className="text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-black text-white tracking-tight mb-4">
            Task<span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">Shield</span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed mb-10">
            AI-powered Just-In-Time access governance for banking operations. Every request analyzed by Groq LLM. Every permit audited.
          </p>

          {/* Feature pills */}
          {[
            { icon: Brain, label: "Groq AI Risk Analysis" },
            { icon: Lock, label: "OPA Policy Engine" },
            { icon: Fingerprint, label: "Role-Based Access Control" },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-3 mb-3 bg-white/5 border border-white/10 rounded-xl px-5 py-3 text-left"
            >
              <div className="w-8 h-8 rounded-lg bg-violet-500/20 border border-violet-400/20 flex items-center justify-center shrink-0">
                <Icon size={15} className="text-violet-400" />
              </div>
              <span className="text-slate-300 text-sm font-medium">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right panel: login form ──────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 text-white font-extrabold text-2xl mb-10 justify-center">
            <Shield size={28} className="text-violet-400" />
            TaskShield
          </div>

          <div className="bg-white/[0.04] border border-white/10 rounded-3xl p-8 backdrop-blur-md shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-1">Welcome back</h2>
            <p className="text-slate-400 text-sm mb-8">Sign in to your account to continue</p>

            {/* Quick-login role cards */}
            <div className="grid grid-cols-2 gap-3 mb-7">
              {DEMO_CREDS.map((cred) => (
                <button
                  key={cred.role}
                  onClick={() => quickLogin(cred)}
                  disabled={loading}
                  className={`group relative flex flex-col items-center gap-2 p-4 rounded-2xl border bg-white/5 border-white/10 hover:border-white/25 hover:bg-white/10 transition-all duration-200 text-center disabled:opacity-50 cursor-pointer`}
                >
                  <span className="text-2xl">{cred.icon}</span>
                  <span className="text-xs font-bold text-white">{cred.label}</span>
                  <span className="text-[10px] text-slate-400 leading-tight">{cred.desc}</span>
                  <span
                    className={`absolute top-2 right-2 text-[9px] font-bold px-2 py-0.5 rounded-full border ${cred.badge}`}
                  >
                    {cred.role}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 mb-7">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-slate-500 text-xs">or sign in manually</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              {error && (
                <div className="flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm rounded-xl px-4 py-3">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alice@bank.com"
                    className="w-full bg-white/5 border border-white/10 text-white placeholder:text-slate-600 rounded-xl pl-10 pr-4 py-3 text-sm outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    className="w-full bg-white/5 border border-white/10 text-white placeholder:text-slate-600 rounded-xl pl-10 pr-11 py-3 text-sm outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-violet-500/25 disabled:opacity-60 disabled:cursor-not-allowed active:scale-[0.98]"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    <Shield size={16} />
                    Sign In to TaskShield
                  </>
                )}
              </button>
            </form>

            {/* Demo hint */}
            <div className="mt-6 p-4 bg-white/[0.03] border border-white/[0.06] rounded-xl">
              <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-2">Demo Credentials</p>
              <div className="space-y-1">
                <p className="text-xs text-slate-400">
                  <span className="text-slate-300 font-mono">alice@bank.com</span> / manager123 → Manager
                </p>
                <p className="text-xs text-slate-400">
                  <span className="text-slate-300 font-mono">bob@bank.com</span> / employee123 → Employee
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
