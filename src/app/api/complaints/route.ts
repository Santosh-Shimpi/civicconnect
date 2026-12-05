import { NextResponse } from 'next/server';
import {
  getAuthenticatedContext,
  getClientIp,
  requireStaff,
  unauthorizedResponse,
} from '@/lib/api-utils';
import { departmentsByCategory } from '@/lib/karnataka-data';
import { checkRateLimit } from '@/lib/rate-limit';
import { complaintCreateSchema } from '@/lib/validation';
import { maskPublicCoordinates } from '@/lib/geo-privacy';
import type { Complaint, ComplaintComment, ComplaintImage } from '@/lib/types';

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured || !ctx.supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }

  const staff = requireStaff(ctx.profile);
  const { data: publicFeed, error: feedErr } = await ctx.supabase
    .from('public_complaints_feed')
    .select('*')
    .order('created_at', { ascending: false });

  if (feedErr) {
    return NextResponse.json({ error: feedErr.message }, { status: 500 });
  }

  const authorizedMap = new Map<string, Record<string, unknown>>();
  let userVotes: string[] = [];
  const myComplaintIds = new Set<string>();
const currentUserId = (ctx.user?.id ?? ctx.profile?.id ?? null) as string | null;

  if (ctx.user) {
    const [{ data: ownOrStaffRows }, { data: voteRows }] = await Promise.all([
      ctx.supabase
        .from('complaints')
        .select(
          '*, departments(name), officers(id, employee_code, designation, profiles(full_name)), complaint_status_history(*), complaint_images(*), feedback(*)'
        )
        .order('created_at', { ascending: false }),
      ctx.supabase
        .from('complaint_votes')
        .select('complaint_id')
        .eq('user_id', ctx.user.id),
    ]);

    for (const row of ownOrStaffRows ?? []) {
      authorizedMap.set(row.id as string, row as Record<string, unknown>);
      myComplaintIds.add(String(row.id));
    }
    userVotes = (voteRows ?? []).map((v) => v.complaint_id as string);
  }

  const { data: commentsData } = await ctx.supabase
    .from('complaint_comments')
    .select('*, profiles(full_name, role)')
    .order('created_at', { ascending: true });

  const commentsByComplaint = new Map<string, ComplaintComment[]>();
  for (const raw of commentsData ?? []) {
    const cid = raw.complaint_id as string;
    const prof = raw.profiles as { full_name?: string; role?: string } | null;
    const list = commentsByComplaint.get(cid) || [];
    list.push({
      id: raw.id as string,
      complaint_id: cid,
      author_id: raw.author_id as string,
      author_name: prof?.full_name || 'Civic User',
      author_role: (prof?.role as ComplaintComment['author_role']) || 'citizen',
      message: raw.message as string,
      is_internal: Boolean(raw.is_internal),
      created_at: raw.created_at as string,
    });
    commentsByComplaint.set(cid, list);
  }

  const complaints: Complaint[] = await Promise.all(
    (publicFeed ?? []).map(async (pub) => {
      const authRow = authorizedMap.get(pub.id as string);
      const pubLat = Number(pub.public_latitude ?? 16.21);
      const pubLng = Number(pub.public_longitude ?? 77.35);

      let images: ComplaintImage[] = [];
      let image: string | undefined;
      let resolutionImage: string | undefined;

      if (authRow && Array.isArray(authRow.complaint_images)) {
        images = await Promise.all(
          (authRow.complaint_images as ComplaintImage[]).map(async (img) => {
            const { data: signed } = await ctx.supabase!.storage
              .from('civic-complaint-media')
              .createSignedUrl(img.storage_path, 3600);
            return { ...img, signed_url: signed?.signedUrl };
          })
        );
        image = images.find((i) => i.image_type === 'before')?.signed_url;
        resolutionImage = images.find(
          (i) => i.image_type === 'after'
        )?.signed_url;
      }

      const history = authRow && Array.isArray(authRow.complaint_status_history)
        ? (authRow.complaint_status_history as {
            new_status: string;
            note?: string | null;
            created_at: string;
          }[]).map(
            (h) =>
              `${h.new_status}${h.note ? ` · ${h.note}` : ''} (${new Date(
                h.created_at
              ).toLocaleDateString('en-IN')})`
          )
        : [`Status: ${pub.status}`];

      const officerData = authRow?.officers as {
        id?: string;
        profiles?: { full_name?: string };
      } | null;

      const fbArray = authRow?.feedback as unknown[] | undefined;
      const fb = Array.isArray(fbArray) ? fbArray[0] : authRow?.feedback;

      return {
        id: pub.id as string,
        complaint_number: pub.complaint_number as string,
        citizen_id:
  (authRow?.citizen_id as string | undefined) ??
(myComplaintIds.has(String(pub.id)) ? (currentUserId ?? undefined) : undefined) ??
undefined,
        title: pub.title as string,
        description: pub.description as string,
        category: pub.category as Complaint['category'],
        status: pub.status as Complaint['status'],
        priority: pub.priority as Complaint['priority'],
        state: (pub.state as string) || 'Karnataka',
        district: pub.district as string,
        taluk: pub.taluk as string,
        area: pub.locality as string,
        department: (pub.department_name as string) || 'General Civic Services',
        department_id: (pub.department_id as string) || null,
        assigned_officer_id:
          (authRow?.assigned_officer_id as string | null) ?? null,
        assigned_officer_name: officerData?.profiles?.full_name ?? null,
        votes: Number(pub.votes_count ?? 0),
        has_voted: userVotes.includes(pub.id as string),
        latitude:
          authRow && (staff || authRow.citizen_id === ctx.user?.id)
            ? Number(authRow.latitude ?? pubLat)
            : pubLat,
        longitude:
          authRow && (staff || authRow.citizen_id === ctx.user?.id)
            ? Number(authRow.longitude ?? pubLng)
            : pubLng,
        public_latitude: pubLat,
        public_longitude: pubLng,
        is_public: true,
        rejection_reason: (pub.rejection_reason as string | null) ?? null,
        resolution_note: (pub.resolution_note as string | null) ?? null,
        resolution_verified_at:
          (pub.resolution_verified_at as string | null) ?? null,
        reopen_count: Number(pub.reopen_count ?? 0),
        due_at: (pub.due_at as string | null) ?? null,
        createdAt: pub.created_at as string,
        updatedAt: pub.updated_at as string,
        resolvedAt: (pub.resolved_at as string | null) ?? null,
        image,
        resolutionImage,
        images,
        updates: history,
        comments: commentsByComplaint.get(pub.id as string) || [],
        feedback: (fb as Complaint['feedback']) ?? null,
      };
    })
  );

  return NextResponse.json({ complaints, userVotes });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx.configured || !ctx.supabase) {
    return NextResponse.json(
      { error: 'Supabase is not configured.' },
      { status: 503 }
    );
  }
  if (!ctx.user) {
    return unauthorizedResponse();
  }

  const rl = checkRateLimit(
    `complaint:create:${ctx.user.id}:${getClientIp(request)}`,
    10,
    10 * 60 * 1000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many submissions. Please wait a few minutes before trying again.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = complaintCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Validation failed.' },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const deptName =
    departmentsByCategory[data.category as keyof typeof departmentsByCategory] ||
    'General Civic Services';

  const { data: dept } = await ctx.supabase
    .from('departments')
    .select('id, sla_hours')
    .eq('name', deptName)
    .maybeSingle();

  const slaHours = dept?.sla_hours ?? 72;
  const dueAt = new Date(Date.now() + slaHours * 3600000).toISOString();
  const masked = maskPublicCoordinates(
    data.latitude,
    data.longitude,
    `${ctx.user.id}-${Date.now()}`
  );

  const { data: inserted, error } = await ctx.supabase
    .from('complaints')
    .insert({
      complaint_number: '',
      citizen_id: ctx.user.id,
      department_id: dept?.id ?? null,
      title: data.title,
      description: data.description,
      category: data.category,
      status: 'Submitted',
      priority: data.priority,
      state: 'Karnataka',
      district: data.district,
      taluk: data.taluk,
      locality: data.area,
      latitude: data.latitude,
      longitude: data.longitude,
      public_latitude: masked.publicLatitude,
      public_longitude: masked.publicLongitude,
      due_at: dueAt,
      is_public: data.is_public,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(
    {
      complaint: {
        ...inserted,
        area: inserted.locality,
        department: deptName,
        votes: 0,
        createdAt: inserted.created_at,
        updates: ['Complaint submitted'],
      },
    },
    { status: 201 }
  );
}
