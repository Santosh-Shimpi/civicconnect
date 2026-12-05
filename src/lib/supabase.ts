import { createClient } from '@supabase/supabase-js';
import { hasLiveSupabaseEnv } from './auth-helpers';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = hasLiveSupabaseEnv();
export const supabase =
  isSupabaseConfigured && url && key ? createClient(url, key) : null;
