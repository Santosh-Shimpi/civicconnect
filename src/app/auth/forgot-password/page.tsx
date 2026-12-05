'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { useCivic } from '@/components/CivicProvider';

export default function ForgotPasswordPage() {
  const { auth } = useCivic();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (auth.isDemoMode) {
      setError('Password recovery requires live Supabase credentials in .env.local.');
      return;
    }

    const client = createBrowserSupabaseClient();
    if (!client) {
      setError('Supabase client unavailable.');
      return;
    }

    setBusy(true);
    const { error: resetErr } = await client.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      }
    );
    setBusy(false);

    if (resetErr) {
      setError(resetErr.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f8fa] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <Link
          href="/auth/login"
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#087e78]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
        </Link>

        {sent ? (
          <div className="space-y-2 py-4 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <h1 className="font-display text-lg font-extrabold text-[#172b3a]">
              Reset link sent
            </h1>
            <p className="text-xs text-slate-600">
              If an account exists for <b>{email}</b>, check your email for the password recovery link.
            </p>
          </div>
        ) : (
          <>
            <h1 className="font-display text-xl font-extrabold text-[#172b3a]">
              Recover your password
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Enter your registered email address and we will send a secure password reset link.
            </p>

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

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#087e78] py-2.5 text-xs font-bold text-white hover:bg-[#066a65] disabled:opacity-50"
              >
                {busy ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
