'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, Lock, Mail, User } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { useCivic } from '@/components/CivicProvider';
import { districts, taluksByDistrict } from '@/lib/karnataka-data';

export default function RegisterPage() {
  const { auth } = useCivic();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [district, setDistrict] = useState('Raichur');
  const [taluk, setTaluk] = useState('Raichur');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (auth.isDemoMode) {
      setError(
        'Configure Supabase credentials in .env.local to register live citizen accounts.'
      );
      return;
    }

    const client = createBrowserSupabaseClient();
    if (!client) {
      setError('Supabase client is unavailable.');
      return;
    }

    setBusy(true);
    const { error: signUpErr } = await client.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          full_name: fullName.trim(),
          district,
          taluk,
        },
      },
    });
    setBusy(false);

    if (signUpErr) {
      setError(signUpErr.message);
      return;
    }

    setDone(true);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f8fa] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <Link href="/" className="mb-5 flex items-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#087e78] text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <b className="font-display text-lg font-extrabold text-[#172b3a]">
              Civic<span className="text-[#087e78]">Connect</span>
            </b>
            <small className="block text-[9px] font-bold tracking-[1.3px] text-slate-400">
              CITIZEN REGISTRATION
            </small>
          </div>
        </Link>

        {done ? (
          <div className="space-y-3 py-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h1 className="font-display text-lg font-extrabold text-[#172b3a]">
              Verify your email
            </h1>
            <p className="text-xs leading-relaxed text-slate-600">
              We sent a verification link to <b>{email}</b>. Open the link in your inbox to activate your Citizen account and sign in.
            </p>
            <Link
              href="/auth/login"
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#087e78] px-4 py-2.5 text-xs font-bold text-white"
            >
              Go to sign in <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-xl font-extrabold text-[#172b3a]">
              Create a Citizen account
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Register to report civic issues, track resolutions, and vote on neighborhood priorities.
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
              <label className="block text-xs font-bold text-slate-600">
                Full name *
                <div className="relative mt-1">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rajeshwari Patil"
                    className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#087e78]"
                  />
                </div>
              </label>

              <label className="block text-xs font-bold text-slate-600">
                Email address *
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

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-slate-600">
                  District *
                  <select
                    value={district}
                    onChange={(e) => {
                      const d = e.target.value;
                      setDistrict(d);
                      setTaluk(taluksByDistrict[d]?.[0] || '');
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium outline-none focus:border-[#087e78]"
                  >
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-bold text-slate-600">
                  Taluk *
                  <select
                    value={taluk}
                    onChange={(e) => setTaluk(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium outline-none focus:border-[#087e78]"
                  >
                    {(taluksByDistrict[district] || ['Other']).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block text-xs font-bold text-slate-600">
                Password * (min 8 characters)
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs font-medium outline-none focus:border-[#087e78]"
                  />
                </div>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#087e78] py-2.5 text-xs font-bold text-white transition hover:bg-[#066a65] disabled:opacity-50"
              >
                {busy ? 'Creating account…' : 'Create citizen account'}{' '}
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-center text-xs text-slate-500">
                Already registered?{' '}
                <Link
                  href="/auth/login"
                  className="font-bold text-[#087e78] hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
