import { NextResponse } from 'next/server';
import { getAuthenticatedContext, unauthorizedResponse } from '@/lib/api-utils';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured || !ctx.supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }
  if (!ctx.user) return unauthorizedResponse();

  const rl = checkRateLimit(`vote:${ctx.user.id}`, 40, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  const { data: existing } = await ctx.supabase
    .from('complaint_votes')
    .select('id')
    .eq('complaint_id', id)
    .eq('user_id', ctx.user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await ctx.supabase
      .from('complaint_votes')
      .delete()
      .eq('id', existing.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ voted: false });
  }

  const { error } = await ctx.supabase
    .from('complaint_votes')
    .insert({ complaint_id: id, user_id: ctx.user.id });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ voted: true });
}
