-- ════════════════════════════════════════════════════════════
--  TaskShield AI — Supabase Database Initialization Script
--  Run this ONCE in: Supabase → SQL Editor → New Query → Run
-- ════════════════════════════════════════════════════════════

-- ── 1. Users Table ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.users (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       VARCHAR(255) UNIQUE NOT NULL,
    name        VARCHAR(255),
    role        VARCHAR(50) DEFAULT 'EMPLOYEE',
    status      VARCHAR(50) DEFAULT 'ACTIVE',
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── 2. Tasks Table ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tasks (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "requesterId" UUID REFERENCES public.users(id) ON DELETE SET NULL,
    "assigneeId"  UUID REFERENCES public.users(id) ON DELETE SET NULL,
    description   TEXT NOT NULL,
    status        VARCHAR(50) DEFAULT 'PENDING_AI_REVIEW',
    "riskScore"   INT DEFAULT 0,
    created_at    TIMESTAMPTZ DEFAULT NOW(),
    updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. Task Policies Table ──────────────────────────────────
CREATE TABLE IF NOT EXISTS public.task_policies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "taskId"            UUID REFERENCES public.tasks(id) ON DELETE CASCADE UNIQUE,
    "recommendedPolicy" JSONB NOT NULL,
    "opaDecision"       VARCHAR(50),
    expires_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ── 4. Audit Logs Table ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "taskId"          UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    "queryExecuted"   TEXT NOT NULL,
    "gatewayDecision" VARCHAR(50) NOT NULL,
    timestamp         TIMESTAMPTZ DEFAULT NOW()
);

-- ── 5. Seed Mock Users (safe to re-run) ────────────────────
INSERT INTO public.users (id, email, name, role) VALUES 
    ('11111111-1111-1111-1111-111111111111', 'alice@bank.com', 'Alice (Manager)', 'MANAGER'),
    ('22222222-2222-2222-2222-222222222222', 'bob@bank.com',   'Bob (Teller)',    'TELLER')
ON CONFLICT (id) DO NOTHING;

-- ── 6. Enable Row Level Security (RLS) ─────────────────────
ALTER TABLE public.users          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_policies  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs     ENABLE ROW LEVEL SECURITY;

-- ── 7. Allow full access via publishable key (MVP only) ────
--  In production, replace with role-scoped policies.
CREATE POLICY IF NOT EXISTS "allow_all_users"         ON public.users         FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_tasks"         ON public.tasks         FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_task_policies" ON public.task_policies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_audit_logs"    ON public.audit_logs    FOR ALL USING (true) WITH CHECK (true);
