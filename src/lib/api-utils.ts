import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isStaffRole } from '@/lib/auth-helpers';
import type { Profile } from '@/lib/types';

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

export async function getAuthenticatedContext() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      configured: false as const,
      supabase: null,
      user: null,
      profile: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      configured: true as const,
      supabase,
      user: null,
      profile: null,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  return {
    configured: true as const,
    supabase,
    user,
    profile: (profile as Profile | null) ?? null,
  };
}

export function unauthorizedResponse(message = 'Authentication required.') {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbiddenResponse(message = 'Insufficient permissions.') {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function requireStaff(profile: Profile | null): boolean {
  return Boolean(profile && profile.is_active !== false && isStaffRole(profile.role));
}
