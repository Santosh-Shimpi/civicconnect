import type { UserRole } from './types';

export const STAFF_ROLES: UserRole[] = [
  'officer',
  'department_admin',
  'super_admin',
  'admin',
];

export function isStaffRole(role?: string | null): boolean {
  return Boolean(role && STAFF_ROLES.includes(role as UserRole));
}

export function isSuperAdminRole(role?: string | null): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function isDepartmentAdminRole(role?: string | null): boolean {
  return role === 'department_admin' || isSuperAdminRole(role);
}

export function formatRoleLabel(role?: string | null): string {
  switch (role) {
    case 'super_admin':
    case 'admin':
      return 'Super Administrator';
    case 'department_admin':
      return 'Department Administrator';
    case 'officer':
      return 'Field Officer';
    default:
      return 'Citizen';
  }
}

/**
 * Returns true only when real Supabase URL + anon key are configured and not placeholder values.
 */
export function hasLiveSupabaseEnv(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';
  if (!url || !key) return false;
  if (url.includes('YOUR_PROJECT') || key.includes('YOUR_SUPABASE')) return false;
  return url.startsWith('https://') || url.startsWith('http://');
}

/**
 * Local demo mode is strictly disabled whenever live Supabase credentials are configured.
 * It only runs as an offline academic preview when Supabase is not yet connected.
 */
export function isLocalPreviewModeEnabled(): boolean {
  return !hasLiveSupabaseEnv();
}

export function canReopenComplaint(params: {
  status: string;
  resolvedAt?: string | null;
  reopenCount?: number;
  isOwner: boolean;
}): { eligible: boolean; reason?: string } {
  if (!params.isOwner) {
    return { eligible: false, reason: 'Only the reporting citizen can reopen a complaint.' };
  }
  if (params.status !== 'Resolved') {
    return { eligible: false, reason: 'Only resolved complaints can be reopened.' };
  }
  if ((params.reopenCount ?? 0) >= 2) {
    return { eligible: false, reason: 'Maximum reopen limit (2) reached for this complaint.' };
  }
  if (params.resolvedAt) {
    const resolvedTime = new Date(params.resolvedAt).getTime();
    const daysSince = (Date.now() - resolvedTime) / (1000 * 60 * 60 * 24);
    if (daysSince > 14) {
      return {
        eligible: false,
        reason: 'Reopening window (14 days after resolution) has expired.',
      };
    }
  }
  return { eligible: true };
}
