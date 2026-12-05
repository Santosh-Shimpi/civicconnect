import { NextResponse } from 'next/server';
import { hasLiveSupabaseEnv } from '@/lib/auth-helpers';

export function GET() {
  const live = hasLiveSupabaseEnv();
  return NextResponse.json({
    ok: true,
    application: 'CivicConnect',
    mode: live ? 'supabase-production' : 'local-preview',
    supabaseConfigured: live,
    timestamp: new Date().toISOString(),
  });
}
