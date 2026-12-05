import { NextResponse } from 'next/server';
import {
  forbiddenResponse,
  getAuthenticatedContext,
  requireStaff,
  unauthorizedResponse,
} from '@/lib/api-utils';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured || !ctx.supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }
  if (!ctx.user) return unauthorizedResponse();
  if (!requireStaff(ctx.profile)) return forbiddenResponse();

  const [{ data: profiles, error: profErr }, { data: complaints }] =
    await Promise.all([
      ctx.supabase
        .from('profiles')
        .select('id, full_name, email, district, role')
        .eq('role', 'citizen')
        .order('created_at', { ascending: false }),
      ctx.supabase.from('complaints').select('citizen_id, status'),
    ]);

  if (profErr) {
    return NextResponse.json({ error: profErr.message }, { status: 500 });
  }

  const statsMap = new Map<string, { reports: number; resolved: number }>();
  for (const c of complaints ?? []) {
    const cid = c.citizen_id as string;
    const cur = statsMap.get(cid) || { reports: 0, resolved: 0 };
    cur.reports += 1;
    if (c.status === 'Resolved') cur.resolved += 1;
    statsMap.set(cid, cur);
  }

  const citizens = (profiles ?? []).map((p) => {
    const st = statsMap.get(p.id as string) || { reports: 0, resolved: 0 };
    return {
      id: p.id,
      full_name: p.full_name || 'Citizen',
      email: p.email || '',
      district: p.district || 'Raichur',
      reports: st.reports,
      resolved: st.resolved,
    };
  });

  return NextResponse.json({ citizens });
}
