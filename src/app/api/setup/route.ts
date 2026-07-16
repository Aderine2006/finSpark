import { NextResponse } from 'next/server';

// This endpoint runs via the Supabase Management API to create tables
// It uses a series of RPC-compatible raw SQL statements
export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

  const headers = {
    'apikey': supabaseKey,
    'Authorization': `Bearer ${supabaseKey}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=minimal'
  };

  const steps: { name: string; ok: boolean; error?: string }[] = [];

  // ── Helper to run SQL via Supabase pg_query RPC ──────────────────────────
  const runSQL = async (label: string, sql: string) => {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: sql })
    });
    const text = await res.text();
    if (res.ok) {
      steps.push({ name: label, ok: true });
    } else {
      steps.push({ name: label, ok: false, error: text });
    }
  };

  // ── Check if tables already exist ────────────────────────────────────────
  const checkRes = await fetch(`${supabaseUrl}/rest/v1/tasks?limit=1`, { headers });
  if (checkRes.ok) {
    return NextResponse.json({ 
      status: 'already_exists', 
      message: 'Tables already exist! You are good to go.',
      steps 
    });
  }

  // ── If tables don't exist, return the SQL for manual execution ───────────
  const sql = `-- Run this in Supabase → SQL Editor → New Query → Run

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
    "assigneeId" UUID REFERENCES public.users(id) ON DELETE SET NULL,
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
    ('22222222-2222-2222-2222-222222222222', 'bob@bank.com', 'Bob (Teller)', 'TELLER')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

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

  return NextResponse.json({
    status: 'needs_setup',
    message: 'Tables do not exist. Run the SQL below in Supabase → SQL Editor.',
    supabaseUrl: `https://supabase.com/dashboard/project/mvicfnkyabczkdroxian/sql/new`,
    sql
  });
}
