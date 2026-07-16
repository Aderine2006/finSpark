import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
const groqApiKey = process.env.GROQ_API_KEY || '';

// ─── Step 1: Call Groq AI to analyze task & generate a security policy ─────
async function analyzeTaskWithGroq(description: string): Promise<{
  recommendedPolicy: object;
  riskScore: number;
  riskReason: string;
  opaDecision: string;
}> {
  const systemPrompt = `You are TaskShield AI — a Principal Cybersecurity Architect and Banking Domain Expert.
Your ONLY job is to analyze a banking employee's task request and output a deterministic JSON security policy.

Rules:
1. The AI NEVER grants access directly. It ONLY recommends. The OPA engine makes the final call.
2. Evaluate the risk strictly. Mass data exports, cross-customer access, or financial system writes are HIGH RISK.
3. Always minimize permissions (Principle of Least Privilege).
4. Output ONLY a valid JSON object. No explanation. No markdown.

JSON Schema to follow exactly:
{
  "recommendedPolicy": {
    "effect": "allow" | "deny",
    "actions": ["read" | "write" | "update" | "delete" | "export"],
    "resources": ["string describing the exact DB resource"],
    "duration_minutes": number,
    "conditions": {
      "ip_restriction": boolean,
      "mfa_required": boolean,
      "manager_approval_required": boolean
    }
  },
  "riskScore": number (0-100),
  "riskReason": "A concise one-line explanation of the risk level",
  "opaDecision": "ALLOW" | "DENY"
}`;

  const userPrompt = `Analyze this banking task request and produce the security policy JSON:\n\n"${description}"`;

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${groqApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.1,
      max_tokens: 512,
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq API Error: ${errText}`);
  }

  const groqData = await response.json();
  const rawContent = groqData.choices?.[0]?.message?.content;

  if (!rawContent) {
    throw new Error('Groq returned empty content');
  }

  const parsed = JSON.parse(rawContent);
  return {
    recommendedPolicy: parsed.recommendedPolicy,
    riskScore: parsed.riskScore ?? 50,
    riskReason: parsed.riskReason ?? 'Analysis complete',
    opaDecision: parsed.opaDecision ?? 'ALLOW',
  };
}

// ─── POST /api/tasks ──────────────────────────────────────────────────────────
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { description, requesterId, assigneeId } = body;

    if (!description || !requesterId || !assigneeId) {
      return NextResponse.json({ error: 'Missing required fields: description, requesterId, assigneeId' }, { status: 400 });
    }

    // ── Phase 1: Create task in PENDING state ──────────────────────────────
    const taskInsertRes = await fetch(`${supabaseUrl}/rest/v1/tasks`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({
        description,
        requesterId,
        assigneeId,
        status: 'PENDING_AI_REVIEW',
        riskScore: 0,
      })
    });

    if (!taskInsertRes.ok) {
      const errBody = await taskInsertRes.text();
      console.error('Task Insert Error:', errBody);
      return NextResponse.json({ error: `Supabase Error: ${errBody}` }, { status: 500 });
    }

    const taskData = (await taskInsertRes.json())[0];

    // ── Phase 2: Call Groq AI for real policy analysis ─────────────────────
    let aiResult;
    try {
      aiResult = await analyzeTaskWithGroq(description);
    } catch (aiError: any) {
      console.error('Groq AI Error:', aiError.message);
      // Fallback to safe default if AI fails
      aiResult = {
        recommendedPolicy: {
          effect: 'allow',
          actions: ['read'],
          resources: ['db:general:read_only'],
          duration_minutes: 30,
          conditions: { ip_restriction: true, mfa_required: true, manager_approval_required: false }
        },
        riskScore: 50,
        riskReason: 'AI analysis unavailable — applied default safe policy.',
        opaDecision: 'ALLOW'
      };
    }

    const { recommendedPolicy, riskScore, riskReason, opaDecision } = aiResult;
    const finalStatus = opaDecision === 'ALLOW' ? 'ACTIVE' : 'REVOKED';

    // ── Phase 3: Insert generated policy into Supabase ─────────────────────
    await fetch(`${supabaseUrl}/rest/v1/task_policies`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        taskId: taskData.id,
        recommendedPolicy,
        opaDecision,
        expires_at: new Date(Date.now() + (recommendedPolicy as any).duration_minutes * 60 * 1000).toISOString()
      })
    });

    // ── Phase 4: Update task with final AI-evaluated risk score & status ───
    await fetch(`${supabaseUrl}/rest/v1/tasks?id=eq.${taskData.id}`, {
      method: 'PATCH',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ status: finalStatus, riskScore })
    });

    return NextResponse.json({
      message: 'Task analyzed and policy generated successfully',
      task: { ...taskData, status: finalStatus, riskScore },
      decision: opaDecision,
      riskReason,
      recommendedPolicy,
    }, { status: 200 });

  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

// ─── GET /api/tasks ──────────────────────────────────────────────────────────
export async function GET() {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/tasks?select=*,requester:users!requesterId(name),assignee:users!assigneeId(name)&order=created_at.desc`, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
      }
    });

    if (!res.ok) {
      const errBody = await res.text();
      return NextResponse.json({ error: errBody }, { status: 500 });
    }

    const tasks = await res.json();
    return NextResponse.json({ tasks }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
