import { afterEach, describe, expect, it } from 'vitest';
import {
  canReopenComplaint,
  hasLiveSupabaseEnv,
  isDepartmentAdminRole,
  isLocalPreviewModeEnabled,
  isStaffRole,
  isSuperAdminRole,
} from '@/lib/auth-helpers';

describe('RBAC and reopening rules', () => {
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
  });

  it('identifies staff, department_admin, and super_admin roles accurately', () => {
    expect(isStaffRole('citizen')).toBe(false);
    expect(isStaffRole('officer')).toBe(true);
    expect(isStaffRole('department_admin')).toBe(true);
    expect(isStaffRole('super_admin')).toBe(true);

    expect(isDepartmentAdminRole('officer')).toBe(false);
    expect(isDepartmentAdminRole('department_admin')).toBe(true);
    expect(isSuperAdminRole('department_admin')).toBe(false);
    expect(isSuperAdminRole('super_admin')).toBe(true);
  });

  it('disables demo mode automatically when real Supabase env vars are set', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY';
    expect(hasLiveSupabaseEnv()).toBe(false);
    expect(isLocalPreviewModeEnabled()).toBe(true);

    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://abcdefghij.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';
    expect(hasLiveSupabaseEnv()).toBe(true);
    expect(isLocalPreviewModeEnabled()).toBe(false);
  });

  it('enforces reopening eligibility rules', () => {
    const recent = new Date(Date.now() - 2 * 86400000).toISOString();
    const expired = new Date(Date.now() - 20 * 86400000).toISOString();

    expect(
      canReopenComplaint({
        status: 'Resolved',
        resolvedAt: recent,
        reopenCount: 0,
        isOwner: true,
      }).eligible
    ).toBe(true);

    expect(
      canReopenComplaint({
        status: 'Resolved',
        resolvedAt: recent,
        reopenCount: 0,
        isOwner: false,
      }).eligible
    ).toBe(false);

    expect(
      canReopenComplaint({
        status: 'In Progress',
        resolvedAt: null,
        reopenCount: 0,
        isOwner: true,
      }).eligible
    ).toBe(false);

    expect(
      canReopenComplaint({
        status: 'Resolved',
        resolvedAt: recent,
        reopenCount: 2,
        isOwner: true,
      }).eligible
    ).toBe(false);

    expect(
      canReopenComplaint({
        status: 'Resolved',
        resolvedAt: expired,
        reopenCount: 0,
        isOwner: true,
      }).eligible
    ).toBe(false);
  });
});
