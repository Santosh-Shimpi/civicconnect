import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/api-utils';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured) {
    return NextResponse.json({ mode: 'local-preview', profile: null });
  }
  if (!ctx.user) {
    return NextResponse.json({ mode: 'supabase', profile: null }, { status: 401 });
  }
  return NextResponse.json({
    mode: 'supabase',
    profile: ctx.profile,
  });
}
