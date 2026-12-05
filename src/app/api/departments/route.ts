import { NextResponse } from 'next/server';
import { getAuthenticatedContext } from '@/lib/api-utils';
import { seedDepartments } from '@/lib/data';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured || !ctx.supabase) {
    return NextResponse.json({ departments: seedDepartments });
  }

  const { data, error } = await ctx.supabase
    .from('departments')
    .select('*')
    .order('name');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ departments: data ?? [] });
}
