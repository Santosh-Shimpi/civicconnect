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

  const { data, error } = await ctx.supabase
    .from('admin_audit_logs')
    .select('*, profiles(full_name)')
    .order('created_at', { ascending: false })
    .limit(150);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const logs = (data ?? []).map((l) => {
    const prof = l.profiles as { full_name?: string } | null;
    return {
      ...l,
      admin_name: prof?.full_name || 'Staff',
    };
  });

  return NextResponse.json({ logs });
}
