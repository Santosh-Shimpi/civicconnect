import { createBrowserClient } from '@supabase/ssr';
import { hasLiveSupabaseEnv } from '@/lib/auth-helpers';

export function createBrowserSupabaseClient() {
  if (!hasLiveSupabaseEnv()) {
    return null;
  }
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
