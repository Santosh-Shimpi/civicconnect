'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Lock } from 'lucide-react';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { useCivic } from '@/components/CivicProvider';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useCivic();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    const client = createBrowserSupabaseClient();
    if (!client) {
      setError('Supabase is not configured.');
      return;
    }

    setBusy(true);
    const { error: updateErr } = await client.auth.updateUser({ password });
    setBusy(false);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    showToast('Password updated successfully.');
    router.push('/auth/login');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f8fa] p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <h1 className="font-display text-xl font-extrabold text-[#172b3a]">
          Set a new password
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Choose a strong password for your CivicConnect account.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleUpdate} className="mt-5 space-y-4">
          <label className="block text-xs font-bold text-slate-600">
            New password
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#087e78]"
              />
            </div>
          </label>

          <label className="block text-xs font-bold text-slate-600">
            Confirm new password
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#087e78]"
              />
            </div>
          </label>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#087e78] py-2.5 text-xs font-bold text-white hover:bg-[#066a65] disabled:opacity-50"
          >
            {busy ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  );
}
