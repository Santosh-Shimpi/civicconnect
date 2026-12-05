import { NextResponse } from 'next/server';
import { getAuthenticatedContext, unauthorizedResponse } from '@/lib/api-utils';
import { feedbackCreateSchema } from '@/lib/validation';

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = feedbackCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from('feedback')
    .insert({
      complaint_id: id,
      citizen_id: ctx.user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment || null,
      was_resolved_satisfactorily: parsed.data.was_resolved_satisfactorily,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ feedback: data }, { status: 201 });
}
