import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetRateLimitsForTest } from '@/lib/rate-limit';

const mockGetAuthenticatedContext = vi.fn();

vi.mock('@/lib/api-utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api-utils')>();
  return {
    ...actual,
    getAuthenticatedContext: () => mockGetAuthenticatedContext(),
  };
});

import { GET as healthGet } from '@/app/api/health/route';
import { GET as meGet } from '@/app/api/auth/me/route';
import { POST as createComplaintPost } from '@/app/api/complaints/route';
import { PATCH as updateComplaintPatch } from '@/app/api/complaints/[id]/route';
import { POST as createDepartmentPost } from '@/app/api/admin/departments/route';
import { GET as getAdminLogs } from '@/app/api/admin/logs/route';
import { GET as getAdminCitizens } from '@/app/api/admin/citizens/route';

function makeSupabaseStub(overrides?: Record<string, unknown>) {
  const chain: Record<string, unknown> = {
    select: () => chain,
    insert: () => chain,
    update: () => chain,
    eq: () => chain,
    order: () => chain,
    limit: () => chain,
    maybeSingle: async () => ({
      data: overrides?.maybeSingleData ?? null,
      error: null,
    }),
    single: async () => ({
      data: overrides?.singleData ?? {
        id: '11111111-1111-1111-1111-111111111111',
        complaint_number: 'CC-2026-00099',
        locality: 'Gandhi Chowk',
        created_at: new Date().toISOString(),
        name: 'Roads',
        code: 'ROADS',
      },
      error: null,
    }),
  };

  return {
    from: () => chain,
    ...overrides,
  };
}

describe('API route authorization, validation, and rate limiting', () => {
  beforeEach(() => {
    resetRateLimitsForTest();
    mockGetAuthenticatedContext.mockReset();
  });

  it('health endpoint returns ok', async () => {
    const res = healthGet();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.application).toBe('CivicConnect');
  });

  it('rejects unauthenticated requests with 401', async () => {
    mockGetAuthenticatedContext.mockResolvedValue({
      configured: true,
      supabase: makeSupabaseStub(),
      user: null,
      profile: null,
    });

    const meRes = await meGet();
    expect(meRes.status).toBe(401);

    const postRes = await createComplaintPost(
      new Request('http://localhost/api/complaints', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    );
    expect(postRes.status).toBe(401);

    const adminRes = await getAdminLogs();
    expect(adminRes.status).toBe(401);
  });

  it('blocks citizen role from administrator endpoints with 403', async () => {
    mockGetAuthenticatedContext.mockResolvedValue({
      configured: true,
      supabase: makeSupabaseStub(),
      user: { id: 'cit-1' },
      profile: { id: 'cit-1', role: 'citizen', is_active: true },
    });

    const patchRes = await updateComplaintPatch(
      new Request('http://localhost/api/complaints/123', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Resolved' }),
      }),
      { params: Promise.resolve({ id: '123' }) }
    );
    expect(patchRes.status).toBe(403);

    const deptRes = await createDepartmentPost(
      new Request('http://localhost/api/admin/departments', {
        method: 'POST',
        body: JSON.stringify({ name: 'Test', code: 'TST', sla_hours: 24 }),
      })
    );
    expect(deptRes.status).toBe(403);

    const logsRes = await getAdminLogs();
    expect(logsRes.status).toBe(403);

    const citizensRes = await getAdminCitizens();
    expect(citizensRes.status).toBe(403);
  });

  it('validates complaint payloads with Zod and returns 400 on invalid input', async () => {
    mockGetAuthenticatedContext.mockResolvedValue({
      configured: true,
      supabase: makeSupabaseStub(),
      user: { id: 'cit-1' },
      profile: { id: 'cit-1', role: 'citizen', is_active: true },
    });

    const badRes = await createComplaintPost(
      new Request('http://localhost/api/complaints', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Hi',
          description: 'Too short',
          category: 'Pothole / Road Damage',
          district: 'InvalidDistrict',
          taluk: 'Raichur',
          area: 'A',
          latitude: 16.2,
          longitude: 77.35,
        }),
      })
    );
    expect(badRes.status).toBe(400);
  });

  it('enforces rate limit (429) on excessive complaint submissions', async () => {
    mockGetAuthenticatedContext.mockResolvedValue({
      configured: true,
      supabase: makeSupabaseStub(),
      user: { id: 'cit-rate-test' },
      profile: { id: 'cit-rate-test', role: 'citizen', is_active: true },
    });

    const validPayload = {
      title: 'Broken road near Raichur circle',
      description: 'Large pothole causing traffic slowdown near the main junction.',
      category: 'Pothole / Road Damage',
      priority: 'High',
      district: 'Raichur',
      taluk: 'Raichur',
      area: 'Gandhi Chowk',
      latitude: 16.2076,
      longitude: 77.3463,
    };

    for (let i = 0; i < 10; i += 1) {
      const r = await createComplaintPost(
        new Request('http://localhost/api/complaints', {
          method: 'POST',
          body: JSON.stringify(validPayload),
        })
      );
      expect(r.status).toBe(201);
    }

    const blocked = await createComplaintPost(
      new Request('http://localhost/api/complaints', {
        method: 'POST',
        body: JSON.stringify(validPayload),
      })
    );
    expect(blocked.status).toBe(429);
  });
});
