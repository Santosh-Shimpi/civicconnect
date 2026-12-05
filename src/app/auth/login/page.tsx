'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AlertCircle, ArrowRight, Layers, Lock, Mail, ShieldCheck } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { useCivic } from '@/components/CivicProvider';

export default function LoginPage() {
  const router = useRouter();
  const { auth, refreshAll, showToast } = useCivic();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (auth.isDemoMode) {
      setError(
        'Supabase credentials are not configured yet. Configure .env.local to use real sign-in, or use the Local Preview role switcher in the sidebar.'
      );
      return;
    }

    const client = createBrowserSupabaseClient();
    if (!client) {
      setError('Supabase client is unavailable.');
      return;
    }

    setBusy(true);
    const { error: signInErr } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);

    if (signInErr) {
      setError(signInErr.message);
      return;
    }

    await refreshAll();
    showToast('Signed in successfully.');
    router.push('/');
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f8fa] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <Link href="/" className="mb-6 flex items-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#087e78] text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <b className="font-display text-lg font-extrabold text-[#172b3a]">
              Civic<span className="text-[#087e78]">Connect</span>
            </b>
            <small className="block text-[9px] font-bold tracking-[1.3px] text-slate-400">
              KARNATAKA GRIEVANCE PORTAL
            </small>
          </div>
        </Link>

        <h1 className="font-display text-xl font-extrabold text-[#172b3a]">
          Sign in to your account
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Citizens, field officers, and authorized administrators sign in here. Administrator accounts are provisioned strictly by trusted system administrators.
        </p>

        {auth.isDemoMode && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <b>Local Preview Mode:</b> Real authentication activates automatically once Supabase environment variables are added to <code>.env.local</code>.
            </span>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-xs font-bold text-slate-600">
            Email address
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#087e78]"
              />
            </div>
          </label>

          <label className="block text-xs font-bold text-slate-600">
            Password
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#087e78]"
              />
            </div>
          </label>

          <div className="flex items-center justify-between text-xs">
            <Link
              href="/auth/forgot-password"
              className="font-semibold text-[#087e78] hover:underline"
            >
              Forgot password?
            </Link>
            <Link
              href="/auth/register"
              className="font-semibold text-slate-600 hover:text-[#087e78]"
            >
              New citizen? Register
            </Link>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#087e78] py-2.5 text-xs font-bold text-white transition hover:bg-[#066a65] disabled:opacity-50"
          >
            {busy ? 'Signing in…' : 'Sign in'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#087e78]" />
          <span>Public administrator registration is disabled for security.</span>
        </div>
      </div>
    </div>
  );
}
