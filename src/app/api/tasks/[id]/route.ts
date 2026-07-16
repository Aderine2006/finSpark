import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

// ─── PATCH /api/tasks/:id ─────────────────────────────────────────────────────
// Used by Manager Dashboard to approve, deny, or revoke a task.
// Body: { action: 'APPROVE' | 'DENY' | 'REVOKE' }
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action } = body as { action: 'APPROVE' | 'DENY' | 'REVOKE' };

    if (!id || !action) {
      return NextResponse.json({ error: 'Missing id or action' }, { status: 400 });
    }

    const statusMap: Record<string, string> = {
      APPROVE: 'ACTIVE',
      DENY: 'REVOKED',
      REVOKE: 'REVOKED',
    };

    const newStatus = statusMap[action];
    if (!newStatus) {
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }

    const res = await fetch(`${supabaseUrl}/rest/v1/tasks?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
      },
      body: JSON.stringify({ status: newStatus }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      return NextResponse.json({ error: errBody }, { status: 500 });
    }

    const updated = await res.json();
    return NextResponse.json({ task: updated[0], status: newStatus }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ─── GET /api/tasks/:id ───────────────────────────────────────────────────────
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const res = await fetch(
      `${supabaseUrl}/rest/v1/tasks?id=eq.${id}&select=*,requester:users!requesterId(name,email,role),assignee:users!assigneeId(name,email,role),policy:task_policies(*)`,
      {
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
        },
      }
    );

    if (!res.ok) {
      const errBody = await res.text();
      return NextResponse.json({ error: errBody }, { status: 500 });
    }

    const data = await res.json();
    return NextResponse.json({ task: data[0] ?? null }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
