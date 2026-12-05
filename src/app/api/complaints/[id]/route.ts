import { NextResponse } from 'next/server';
import {
  forbiddenResponse,
  getAuthenticatedContext,
  requireStaff,
  unauthorizedResponse,
} from '@/lib/api-utils';
import { complaintAdminUpdateSchema } from '@/lib/validation';

export async function PATCH(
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
  if (!requireStaff(ctx.profile)) {
    return forbiddenResponse('Only staff or administrators can update complaints.');
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = complaintAdminUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const updateFields: Record<string, unknown> = {};
  if (payload.status !== undefined) updateFields.status = payload.status;
  if (payload.priority !== undefined) updateFields.priority = payload.priority;
  if (payload.department_id !== undefined) {
    updateFields.department_id = payload.department_id;
  }
  if (payload.assigned_officer_id !== undefined) {
    updateFields.assigned_officer_id = payload.assigned_officer_id;
  }
  if (payload.rejection_reason !== undefined) {
    updateFields.rejection_reason = payload.rejection_reason;
  }
  if (payload.resolution_note !== undefined) {
    updateFields.resolution_note = payload.resolution_note;
  }
  if (payload.due_at !== undefined) updateFields.due_at = payload.due_at;
  if (payload.verify_resolution) {
    updateFields.resolution_verified_by = ctx.user.id;
    updateFields.resolution_verified_at = new Date().toISOString();
  }

  const { data: existing, error: fetchErr } = await ctx.supabase
    .from('complaints')
    .select('id, status, department_id, assigned_officer_id, citizen_id, complaint_number')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: 'Complaint not found.' }, { status: 404 });
  }

  const { data: updated, error: updateErr } = await ctx.supabase
    .from('complaints')
    .update(updateFields)
    .eq('id', id)
    .select('*')
    .single();

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  // Record assignment record when officer or department changes
  if (
    payload.assigned_officer_id &&
    payload.assigned_officer_id !== existing.assigned_officer_id
  ) {
    const deptId = payload.department_id || updated.department_id;
    if (deptId) {
      await ctx.supabase.from('assignments').insert({
        complaint_id: id,
        department_id: deptId,
        officer_id: payload.assigned_officer_id,
        assigned_by: ctx.user.id,
        status: 'Active',
        notes: payload.note || 'Assigned by administrator',
        due_at: updated.due_at,
      });
    }
  }

  if (payload.note && payload.status === existing.status) {
    await ctx.supabase.from('complaint_status_history').insert({
      complaint_id: id,
      changed_by: ctx.user.id,
      old_status: existing.status,
      new_status: updated.status,
      note: payload.note,
    });
  }

  await ctx.supabase.from('admin_audit_logs').insert({
    admin_id: ctx.user.id,
    action: payload.verify_resolution
      ? 'VERIFY_RESOLUTION'
      : payload.assigned_officer_id
        ? 'ASSIGN_COMPLAINT'
        : 'UPDATE_COMPLAINT',
    entity_type: 'complaint',
    entity_id: id,
    details: {
      complaint_number: existing.complaint_number,
      changes: updateFields,
      note: payload.note || null,
    },
  });

  return NextResponse.json({ complaint: updated });
}
