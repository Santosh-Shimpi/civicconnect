'use client';

import Link from 'next/link';
import { CheckCircle2, ClipboardList, Clock3, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useCivic } from '@/components/CivicProvider';
import { EmptyState, StatCard, StatusPill } from '@/components/ui';
import { computeAnalytics } from '@/lib/analytics';

export default function CitizenDashboardPage() {
  const { auth, complaints } = useCivic();
  const mine = auth.userId
    ? complaints.filter((c) => c.citizen_id === auth.userId)
    : complaints;
  const stats = computeAnalytics(mine);

  return (
    <AppShell
      title="Citizen dashboard"
      subtitle="Track your civic grievances, view updates, and report new issues."
      action={
        <Link
          href="/citizen/report"
          className="inline-flex items-center gap-2 rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white hover:bg-[#066a65]"
        >
          <Plus className="h-4 w-4" /> Report an issue
        </Link>
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-3">
        <StatCard
          title="My reports"
          value={stats.total}
          detail="Submitted issues"
          icon={<ClipboardList className="h-4 w-4" />}
          tone="blue"
        />
        <StatCard
          title="Pending / Active"
          value={stats.pending + stats.inProgress}
          detail="Under review or repair"
          icon={<Clock3 className="h-4 w-4" />}
          tone="amber"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          detail="Eligible for feedback"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
      </div>

      <section className="rounded-xl border border-slate-200/80 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
            Your recent submissions
          </h2>
          <Link
            href="/citizen/complaints"
            className="text-xs font-bold text-[#087e78] hover:underline"
          >
            View full list
          </Link>
        </div>

        {mine.length === 0 ? (
          <EmptyState
            title="No submitted complaints yet"
            text="Report a pothole, waste, drainage, water, or streetlight issue to get started."
            action={
              <Link
                href="/citizen/report"
                className="rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white"
              >
                Report an issue
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {mine.slice(0, 6).map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 py-3 text-xs"
              >
                <div>
                  <b className="block font-bold text-[#172b3a]">{c.title}</b>
                  <span className="text-[11px] text-slate-400">
                    {c.complaint_number || c.id} · {c.area}, {c.district}
                  </span>
                </div>
                <StatusPill status={c.status} />
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
