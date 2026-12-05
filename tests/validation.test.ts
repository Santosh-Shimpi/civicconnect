import { describe, expect, it } from 'vitest';
import {
  complaintAdminUpdateSchema,
  complaintCreateSchema,
  complaintReopenSchema,
  feedbackCreateSchema,
  validateImageBuffer,
} from '@/lib/validation';

describe('validation schemas', () => {
  it('accepts a valid Raichur complaint', () => {
    const parsed = complaintCreateSchema.safeParse({
      title: 'Broken streetlight near Station Road',
      description:
        'Three streetlights have been out for 5 days near Raichur station approach road.',
      category: 'Streetlight Failure',
      priority: 'High',
      district: 'Raichur',
      taluk: 'Raichur',
      area: 'Station Road',
      latitude: 16.2076,
      longitude: 77.3463,
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects coordinates outside Karnataka bounds', () => {
    const parsed = complaintCreateSchema.safeParse({
      title: 'Invalid outside-state coordinates',
      description: 'Testing boundary validation for coordinates outside Karnataka.',
      category: 'Pothole / Road Damage',
      priority: 'Medium',
      district: 'Raichur',
      taluk: 'Raichur',
      area: 'Gandhi Chowk',
      latitude: 28.6139,
      longitude: 77.209,
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects mismatched taluk for district', () => {
    const parsed = complaintCreateSchema.safeParse({
      title: 'Mismatched district and taluk',
      description: 'Testing that Sindhanur taluk cannot be filed under Mysuru district.',
      category: 'Water Leakage',
      priority: 'Medium',
      district: 'Mysuru',
      taluk: 'Sindhanur',
      area: 'Main Road',
      latitude: 12.296,
      longitude: 76.639,
    });
    expect(parsed.success).toBe(false);
  });

  it('requires rejection reason when rejecting a complaint', () => {
    const bad = complaintAdminUpdateSchema.safeParse({
      status: 'Rejected',
      rejection_reason: 'no',
    });
    expect(bad.success).toBe(false);

    const good = complaintAdminUpdateSchema.safeParse({
      status: 'Rejected',
      rejection_reason: 'Duplicate of existing active complaint CC-2026-00001.',
    });
    expect(good.success).toBe(true);
  });

  it('validates reopen reason and feedback ratings', () => {
    expect(complaintReopenSchema.safeParse({ reason: 'short' }).success).toBe(false);
    expect(
      complaintReopenSchema.safeParse({
        reason: 'Pothole reopened after rain, repair washed away.',
      }).success
    ).toBe(true);

    expect(feedbackCreateSchema.safeParse({ rating: 6 }).success).toBe(false);
    expect(feedbackCreateSchema.safeParse({ rating: 5, comment: 'Quick fix' }).success).toBe(true);
  });
});

describe('validateImageBuffer magic-byte security check', () => {
  it('accepts valid PNG, JPEG, and WEBP magic bytes', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(validateImageBuffer(png, 'image/png')).toEqual({ ok: true, ext: 'png' });

    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(validateImageBuffer(jpg, 'image/jpeg')).toEqual({ ok: true, ext: 'jpg' });

    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(validateImageBuffer(webp, 'image/webp')).toEqual({ ok: true, ext: 'webp' });
  });

  it('rejects spoofed MIME type (HTML script disguised as JPEG)', () => {
    const html = new TextEncoder().encode('<script>alert(1)</script>');
    const res = validateImageBuffer(html, 'image/jpeg');
    expect(res.ok).toBe(false);
  });

  it('rejects oversized files (> 5 MB)', () => {
    const big = new Uint8Array(5 * 1024 * 1024 + 10);
    big[0] = 0xff;
    big[1] = 0xd8;
    big[2] = 0xff;
    const res = validateImageBuffer(big, 'image/jpeg');
    expect(res.ok).toBe(false);
  });
});
