'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Users,
} from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { useCivic } from '@/components/CivicProvider';
import { ComplaintDetailModal } from '@/components/ComplaintDetailModal';
import { PriorityBadge, StatCard, StatusPill } from '@/components/ui';
import { computeAnalytics, isComplaintOverdue } from '@/lib/analytics';
import { formatRoleLabel } from '@/lib/auth-helpers';
import type { Complaint } from '@/lib/types';

export default function AdminDashboardPage() {
  const { auth, complaints, departments, officers, activityLogs } = useCivic();
  const [selected, setSelected] = useState<Complaint | null>(null);

  const stats = computeAnalytics(complaints);
  const overdueList = complaints.filter((c) => isComplaintOverdue(c));

  const activeSelected = selected
    ? complaints.find((c) => c.id === selected.id) || selected
    : null;

  return (
    <AdminGuard
      title="Administrator dashboard"
      subtitle={`Signed in as ${formatRoleLabel(auth.role)} · Real-time governance and SLA overview`}
      action={
        <Link
          href="/admin/complaints"
          className="inline-flex items-center gap-2 rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white hover:bg-[#066a65]"
        >
          Manage complaints <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          title="Total grievances"
          value={stats.total}
          detail={`${stats.pending} awaiting action`}
          icon={<ClipboardList className="h-4 w-4" />}
          tone="blue"
        />
        <StatCard
          title="Overdue SLA"
          value={stats.overdue}
          detail="Past department SLA deadline"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="rose"
        />
        <StatCard
          title="In progress"
          value={stats.inProgress}
          detail={`${officers.length} active officers`}
          icon={<Activity className="h-4 w-4" />}
          tone="violet"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          detail={`${departments.length} departments`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
      </div>

      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        {/* Overdue Complaints Queue */}
        <section className="rounded-xl border border-rose-200/70 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-rose-600" />
              <div>
                <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
                  Overdue SLA monitor
                </h2>
                <p className="text-[11px] text-slate-500">
                  Open complaints exceeding target resolution time
                </p>
              </div>
            </div>
            <Link
              href="/admin/logs"
              className="text-xs font-bold text-[#087e78] hover:underline"
            >
              View SLA queue
            </Link>
          </div>

          {overdueList.length === 0 ? (
            <p className="rounded-lg bg-emerald-50 p-4 text-xs font-medium text-emerald-700">
              No overdue complaints at the moment.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {overdueList.slice(0, 5).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelected(c)}
                  className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-slate-50"
                >
                  <div className="min-w-0 flex-1">
                    <b className="block truncate text-xs font-bold text-[#172b3a]">
                      {c.complaint_number || c.id} · {c.title}
                    </b>
                    <span className="text-[11px] text-slate-500">
                      {c.department} · {c.district}
                    </span>
                  </div>
                  <PriorityBadge priority={c.priority} />
                  <StatusPill status={c.status} />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Recent Activity Logs */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
                Recent activity logs
              </h2>
              <p className="text-[11px] text-slate-500">
                Audited staff and administrative actions
              </p>
            </div>
            <Link
              href="/admin/logs"
              className="text-xs font-bold text-[#087e78] hover:underline"
            >
              Full audit log
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {activityLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <b className="text-[#172b3a]">{log.action}</b>
                  <small className="text-[10px] text-slate-400">
                    {new Date(log.created_at).toLocaleString('en-IN')}
                  </small>
                </div>
                <span className="text-[11px] text-slate-500">
                  {log.admin_name || 'Administrator'} · {log.entity_type}{' '}
                  {log.entity_id || ''}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Quick Admin Modules */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            href: '/admin/departments',
            icon: Building2,
            title: 'Department management',
            desc: `${departments.length} municipal departments & SLA targets`,
          },
          {
            href: '/admin/officers',
            icon: Users,
            title: 'Officer management',
            desc: `${officers.length} field officers & department admins`,
          },
          {
            href: '/admin/citizens',
            icon: ClipboardList,
            title: 'Citizen directory',
            desc: 'Review registered citizen accounts & reports',
          },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-xl border border-slate-200/80 bg-white p-4 transition hover:border-[#087e78]/50"
          >
            <card.icon className="mb-2 h-5 w-5 text-[#087e78]" />
            <b className="block text-xs font-bold text-[#172b3a]">{card.title}</b>
            <span className="mt-0.5 block text-[11px] text-slate-500">
              {card.desc}
            </span>
          </Link>
        ))}
      </div>

      <ComplaintDetailModal
        complaint={activeSelected}
        onClose={() => setSelected(null)}
      />
    </AdminGuard>
  );
}
