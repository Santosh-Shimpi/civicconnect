
'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { AppShell } from './AppShell';
import { useCivic } from './CivicProvider';
import { isStaffRole } from '@/lib/auth-helpers';

export function AdminGuard({
  children,
  title,
  subtitle,
  action,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const { auth } = useCivic();

  if (auth.loading) {
    return (
      <AppShell title={title} subtitle={subtitle}>
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Verifying administrator authorization…
        </div>
      </AppShell>
    );
  }

  if (!isStaffRole(auth.role)) {
    return (
      <AppShell title="Restricted Portal" subtitle="Role-based access control">
        <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
          <h2 className="mt-3 font-display text-lg font-extrabold text-[#172b3a]">
            Administrator or Officer Access Required
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Your current account role does not have permission to access the CivicConnect Administration Portal. Sign in with a verified staff account.
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Return to overview
            </Link>
            <Link
              href="/auth/login"
              className="rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white"
            >
              Sign in
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={title} subtitle={subtitle} action={action}>
      {children}
    </AppShell>
  );
}






