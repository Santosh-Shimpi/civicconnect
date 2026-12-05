import { z } from 'zod';
import { categories, districts, taluksByDistrict } from './karnataka-data';
import { isWithinKarnatakaBounds } from './geo-privacy';

export const STATUS_VALUES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
  'Reopened',
] as const;

export const PRIORITY_VALUES = ['Low', 'Medium', 'High', 'Critical'] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const complaintCreateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, 'Title must be at least 5 characters.')
      .max(100, 'Title must be 100 characters or fewer.'),
    description: z
      .string()
      .trim()
      .min(15, 'Description must be at least 15 characters.')
      .max(2000, 'Description must be 2000 characters or fewer.'),
    category: z.enum(categories as [string, ...string[]]),
    priority: z.enum(PRIORITY_VALUES).default('Medium'),
    district: z.string().trim().refine((val) => districts.includes(val), {
      message: 'Please select a valid Karnataka district.',
    }),
    taluk: z.string().trim().min(2, 'Taluk is required.').max(80),
    area: z
      .string()
      .trim()
      .min(3, 'Locality or landmark must be at least 3 characters.')
      .max(180),
    latitude: z.coerce.number().min(-90).max(90),
    longitude: z.coerce.number().min(-180).max(180),
    is_public: z.boolean().optional().default(true),
  })
  .superRefine((data, ctx) => {
    const validTaluks = taluksByDistrict[data.district] || [];
    if (
      validTaluks.length > 0 &&
      !validTaluks.includes(data.taluk) &&
      data.taluk !== 'Other / not listed'
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['taluk'],
        message: `Taluk "${data.taluk}" does not belong to ${data.district} district.`,
      });
    }
    if (!isWithinKarnatakaBounds(data.latitude, data.longitude)) {
      ctx.addIssue({
        code: 'custom',
        path: ['latitude'],
        message: 'Selected coordinates must fall within Karnataka boundaries.',
      });
    }
  });

export const complaintAdminUpdateSchema = z
  .object({
    status: z.enum(STATUS_VALUES).optional(),
    priority: z.enum(PRIORITY_VALUES).optional(),
    department_id: z.string().uuid().nullable().optional(),
    assigned_officer_id: z.string().uuid().nullable().optional(),
    note: z.string().trim().max(500).optional(),
    rejection_reason: z.string().trim().max(500).nullable().optional(),
    resolution_note: z.string().trim().max(1000).nullable().optional(),
    verify_resolution: z.boolean().optional(),
    due_at: z.string().datetime().nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.status === 'Rejected' &&
      (!data.rejection_reason || data.rejection_reason.trim().length < 5)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['rejection_reason'],
        message: 'A rejection reason (at least 5 characters) is required when rejecting.',
      });
    }
  });

export const complaintReopenSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, 'Please explain why this issue needs to be reopened (min 10 chars).')
    .max(500),
});

export const commentCreateSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(1000, 'Comment cannot exceed 1000 characters.'),
  is_internal: z.boolean().optional().default(false),
});

export const feedbackCreateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(''),
  was_resolved_satisfactorily: z.boolean().optional().default(true),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name is required.').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid phone number.')
    .or(z.literal(''))
    .nullable()
    .optional(),
  district: z.string().trim().refine((v) => districts.includes(v), {
    message: 'Select a valid Karnataka district.',
  }),
  taluk: z.string().trim().max(80).nullable().optional(),
  locality: z.string().trim().max(180).nullable().optional(),
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20),
  description: z.string().trim().max(400).nullable().optional(),
  sla_hours: z.coerce.number().int().min(4).max(720).default(72),
  is_active: z.boolean().optional().default(true),
});

export const officerCreateSchema = z.object({
  email: z.string().trim().email('Enter a valid staff email address.'),
  department_id: z.string().uuid('Select a valid department.'),
  employee_code: z.string().trim().min(2).max(30),
  designation: z.string().trim().min(2).max(80),
  district: z.string().trim().refine((v) => districts.includes(v), {
    message: 'Select a valid Karnataka district.',
  }),
  taluk: z.string().trim().max(80).nullable().optional(),
  role: z.enum(['officer', 'department_admin']).default('officer'),
});

/**
 * Validates image MIME type, size, and binary magic bytes (JPEG/PNG/WEBP)
 * to prevent spoofed file extensions or oversized payloads.
 */
export function validateImageBuffer(
  buffer: Uint8Array,
  declaredMime: string
): { ok: true; ext: 'jpg' | 'png' | 'webp' } | { ok: false; error: string } {
  if (buffer.byteLength === 0) {
    return { ok: false, error: 'Uploaded file is empty.' };
  }
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'Image must be 5 MB or smaller.' };
  }
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      declaredMime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return { ok: false, error: 'Only JPG, PNG, and WEBP images are allowed.' };
  }

  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isWebp =
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50;

  if (declaredMime === 'image/jpeg' && isJpeg) return { ok: true, ext: 'jpg' };
  if (declaredMime === 'image/png' && isPng) return { ok: true, ext: 'png' };
  if (declaredMime === 'image/webp' && isWebp) return { ok: true, ext: 'webp' };

  return {
    ok: false,
    error: 'File contents do not match the declared image format.',
  };
}
