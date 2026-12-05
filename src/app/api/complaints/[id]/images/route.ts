import { NextResponse } from 'next/server';
import {
  forbiddenResponse,
  getAuthenticatedContext,
  requireStaff,
  unauthorizedResponse,
} from '@/lib/api-utils';
import { checkRateLimit } from '@/lib/rate-limit';
import { validateImageBuffer } from '@/lib/validation';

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

  const rl = checkRateLimit(`upload:${ctx.user.id}`, 15, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Upload rate limit exceeded.' },
      { status: 429 }
    );
  }

  const formData = await request.formData();
  const file = formData.get('file');
  const imageType = formData.get('image_type') === 'after' ? 'after' : 'before';

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Image file is required.' }, { status: 400 });
  }

  const staff = requireStaff(ctx.profile);
  if (imageType === 'after' && !staff) {
    return forbiddenResponse('Only staff can upload resolution proof images.');
  }

  const { data: complaint } = await ctx.supabase
    .from('complaints')
    .select('id, citizen_id')
    .eq('id', id)
    .maybeSingle();

  if (!complaint) {
    return NextResponse.json({ error: 'Complaint not found.' }, { status: 404 });
  }
  if (imageType === 'before' && complaint.citizen_id !== ctx.user.id && !staff) {
    return forbiddenResponse('You can only upload photos to your own complaint.');
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateImageBuffer(bytes, file.type);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const path = `${ctx.user.id}/${id}/${imageType}-${Date.now()}.${validation.ext}`;
  const { error: uploadErr } = await ctx.supabase.storage
    .from('civic-complaint-media')
    .upload(path, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json({ error: uploadErr.message }, { status: 400 });
  }

  const { data: imgRow, error: insertErr } = await ctx.supabase
    .from('complaint_images')
    .insert({
      complaint_id: id,
      uploaded_by: ctx.user.id,
      storage_path: path,
      image_type: imageType,
      mime_type: file.type,
      file_size: bytes.byteLength,
    })
    .select('*')
    .single();

  if (insertErr) {
    return NextResponse.json({ error: insertErr.message }, { status: 400 });
  }

  return NextResponse.json({ image: imgRow }, { status: 201 });
}
