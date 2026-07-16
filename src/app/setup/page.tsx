"use client";

import { useState } from "react";
import { Shield, CheckCircle, Copy, ExternalLink, AlertTriangle, Terminal, ChevronRight } from "lucide-react";

const SQL = `-- ════════════════════════════════════════════════════
--  TaskShield AI — Supabase Initialization Script
-- ════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'EMPLOYEE',
    status VARCHAR(50) DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "requesterId" UUID REFERENCES public.users(id) ON DELETE SET NULL,
    "assigneeId"  UUID REFERENCES public.users(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING_AI_REVIEW',
    "riskScore" INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.task_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "taskId" UUID REFERENCES public.tasks(id) ON DELETE CASCADE UNIQUE,
    "recommendedPolicy" JSONB NOT NULL,
    "opaDecision" VARCHAR(50),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "taskId" UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    "queryExecuted" TEXT NOT NULL,
    "gatewayDecision" VARCHAR(50) NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.users (id, email, name, role) VALUES 
    ('11111111-1111-1111-1111-111111111111', 'alice@bank.com', 'Alice (Manager)', 'MANAGER'),
    ('22222222-2222-2222-2222-222222222222', 'bob@bank.com',   'Bob (Teller)',    'TELLER')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_policies  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs     ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_all_users' AND tablename = 'users') THEN
    CREATE POLICY allow_all_users ON public.users FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_all_tasks' AND tablename = 'tasks') THEN
    CREATE POLICY allow_all_tasks ON public.tasks FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_all_task_policies' AND tablename = 'task_policies') THEN
    CREATE POLICY allow_all_task_policies ON public.task_policies FOR ALL USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'allow_all_audit_logs' AND tablename = 'audit_logs') THEN
    CREATE POLICY allow_all_audit_logs ON public.audit_logs FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;`;

export default function SetupPage() {
  const [copied, setCopied] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<null | { ok: boolean; message: string }>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(SQL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleVerify = async () => {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch('/api/setup');
      const data = await res.json();
      if (data.status === 'already_exists') {
        setVerifyResult({ ok: true, message: '✅ Tables verified! Redirecting to dashboard...' });
        setTimeout(() => { window.location.href = '/'; }, 1500);
      } else {
        setVerifyResult({ ok: false, message: '❌ Tables not found yet. Run the SQL above and try again.' });
      }
    } catch {
      setVerifyResult({ ok: false, message: '❌ Could not reach the server.' });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-start justify-center pt-16 px-4">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg">
            <Shield size={30} className="text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">TaskShield AI</h1>
            <p className="text-slate-500 text-sm mt-0.5">One-time database setup required</p>
          </div>
        </div>

        {/* Alert */}
        <div className="flex items-start gap-4 p-5 bg-amber-50 border border-amber-200 rounded-2xl mb-8 shadow-sm">
          <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={22} />
          <div>
            <p className="font-semibold text-amber-800 mb-1">Database tables not found in Supabase</p>
            <p className="text-amber-700 text-sm">
              Your Supabase project <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-xs">mvicfnkyabczkdroxian</code> is connected, but the tables don't exist yet.
              Follow the 3 steps below to initialize the database.
            </p>
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-5 mb-8">
          {/* Step 1 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center shrink-0">1</span>
              <div>
                <h2 className="font-semibold text-slate-900">Open the Supabase SQL Editor</h2>
                <p className="text-sm text-slate-500">Opens directly to your project</p>
              </div>
              <a
                href="https://supabase.com/dashboard/project/mvicfnkyabczkdroxian/sql/new"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto flex items-center gap-2 bg-slate-900 hover:bg-black text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-sm hover:shadow-md">
                Open SQL Editor <ExternalLink size={14} />
              </a>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center shrink-0">2</span>
              <div className="flex-1">
                <h2 className="font-semibold text-slate-900">Copy the SQL below and paste it into the editor</h2>
                <p className="text-sm text-slate-500">Click the copy button, paste in Supabase, then click Run</p>
              </div>
              <button
                onClick={handleCopy}
                className={`ml-auto flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl transition-all border shrink-0
                  ${copied ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
                {copied ? <><CheckCircle size={14} /> Copied!</> : <><Copy size={14} /> Copy SQL</>}
              </button>
            </div>
            <div className="relative">
              <div className="flex items-center gap-2 bg-slate-800 text-slate-400 px-4 py-2 rounded-t-xl border-b border-slate-700 text-xs">
                <Terminal size={13} />
                <span>supabase_init.sql</span>
              </div>
              <pre className="bg-slate-900 text-emerald-400 text-xs p-5 rounded-b-xl overflow-x-auto leading-relaxed font-mono max-h-64 overflow-y-auto">
                {SQL}
              </pre>
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center shrink-0">3</span>
              <div className="flex-1">
                <h2 className="font-semibold text-slate-900">Verify & Go to Dashboard</h2>
                <p className="text-sm text-slate-500">Click verify after running the SQL to confirm tables are created</p>
              </div>
              <button
                onClick={handleVerify}
                disabled={verifying}
                className="ml-auto flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-60 disabled:cursor-not-allowed shrink-0">
                {verifying ? 'Verifying...' : <><CheckCircle size={14} /> Verify Setup</>}
                {!verifying && <ChevronRight size={14} />}
              </button>
            </div>
            {verifyResult && (
              <div className={`mt-4 p-4 rounded-xl text-sm font-medium border ${verifyResult.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                {verifyResult.message}
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-slate-400 pb-10">
          Already set up? <a href="/" className="text-blue-500 hover:underline">Go to Dashboard →</a>
        </p>
      </div>
    </div>
  );
}
