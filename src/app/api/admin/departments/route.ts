import { NextResponse } from 'next/server';
import {
  forbiddenResponse,
  getAuthenticatedContext,
  unauthorizedResponse,
} from '@/lib/api-utils';
import { isDepartmentAdminRole } from '@/lib/auth-helpers';
import { departmentSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured || !ctx.supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }
  if (!ctx.user) return unauthorizedResponse();
  if (!isDepartmentAdminRole(ctx.profile?.role)) {
    return forbiddenResponse('Only administrators can create departments.');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = departmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from('departments')
    .insert({
      name: parsed.data.name,
      code: parsed.data.code.toUpperCase(),
      description: parsed.data.description || null,
      sla_hours: parsed.data.sla_hours,
      is_active: parsed.data.is_active,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await ctx.supabase.from('admin_audit_logs').insert({
    admin_id: ctx.user.id,
    action: 'CREATE_DEPARTMENT',
    entity_type: 'department',
    entity_id: data.id,
    details: { name: data.name, code: data.code },
  });

  return NextResponse.json({ department: data }, { status: 201 });
}

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured || !ctx.supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }
  if (!ctx.user) return unauthorizedResponse();
  if (!isDepartmentAdminRole(ctx.profile?.role)) {
    return forbiddenResponse('Only administrators can update departments.');
  }

  let body: { id?: string } & Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: 'Department id is required.' }, { status: 400 });
  }

  const parsed = departmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.supabase
    .from('departments')
    .update({
      name: parsed.data.name,
      code: parsed.data.code.toUpperCase(),
      description: parsed.data.description || null,
      sla_hours: parsed.data.sla_hours,
      is_active: parsed.data.is_active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', body.id)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ department: data });
}
