import { NextResponse } from 'next/server';
import {
  forbiddenResponse,
  getAuthenticatedContext,
  requireStaff,
  unauthorizedResponse,
} from '@/lib/api-utils';
import { isDepartmentAdminRole, isSuperAdminRole } from '@/lib/auth-helpers';
import { officerCreateSchema } from '@/lib/validation';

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
    .from('officers')
    .select('*, profiles(full_name, email), departments(name)')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const officers = (data ?? []).map((o) => {
    const prof = o.profiles as { full_name?: string; email?: string } | null;
    const dept = o.departments as { name?: string } | null;
    return {
      ...o,
      full_name: prof?.full_name || '',
      email: prof?.email || '',
      department_name: dept?.name || '',
    };
  });

  return NextResponse.json({ officers });
}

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
    return forbiddenResponse('Administrator permissions required.');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = officerCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  if (
    parsed.data.role === 'department_admin' &&
    !isSuperAdminRole(ctx.profile?.role)
  ) {
    return forbiddenResponse(
      'Only a super administrator can assign department administrator roles.'
    );
  }

  const { data: targetProfile } = await ctx.supabase
    .from('profiles')
    .select('id, email, full_name')
    .eq('email', parsed.data.email.toLowerCase())
    .maybeSingle();

  if (!targetProfile) {
    return NextResponse.json(
      {
        error:
          'No registered user found with that email. Have the staff member register an account first.',
      },
      { status: 404 }
    );
  }

  if (isSuperAdminRole(ctx.profile?.role)) {
    const { error: roleErr } = await ctx.supabase
      .from('profiles')
      .update({ role: parsed.data.role })
      .eq('id', targetProfile.id);
    if (roleErr) {
      return NextResponse.json({ error: roleErr.message }, { status: 400 });
    }
  }

  const { data: officer, error } = await ctx.supabase
    .from('officers')
    .upsert(
      {
        profile_id: targetProfile.id,
        department_id: parsed.data.department_id,
        employee_code: parsed.data.employee_code,
        designation: parsed.data.designation,
        district: parsed.data.district,
        taluk: parsed.data.taluk || null,
        is_active: true,
      },
      { onConflict: 'profile_id' }
    )
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await ctx.supabase.from('admin_audit_logs').insert({
    admin_id: ctx.user.id,
    action: 'ASSIGN_OFFICER_PROFILE',
    entity_type: 'officer',
    entity_id: officer.id,
    details: {
      email: parsed.data.email,
      employee_code: parsed.data.employee_code,
      role: parsed.data.role,
    },
  });

  return NextResponse.json({ officer }, { status: 201 });
}
