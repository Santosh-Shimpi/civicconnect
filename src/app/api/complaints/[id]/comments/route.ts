import { NextResponse } from 'next/server';
import {
  getAuthenticatedContext,
  requireStaff,
  unauthorizedResponse,
} from '@/lib/api-utils';
import { checkRateLimit } from '@/lib/rate-limit';
import { commentCreateSchema } from '@/lib/validation';

export async function POST(
  request: Request,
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

  const rl = checkRateLimit(`comment:${ctx.user.id}`, 20, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = commentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const isInternal = parsed.data.is_internal && requireStaff(ctx.profile);
  const { data, error } = await ctx.supabase
    .from('complaint_comments')
    .insert({
      complaint_id: id,
      author_id: ctx.user.id,
      message: parsed.data.message,
      is_internal: isInternal,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ comment: data }, { status: 201 });
}
