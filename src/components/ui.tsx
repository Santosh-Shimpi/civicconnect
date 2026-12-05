'use client';

import React from 'react';
import { ArrowDownRight, ClipboardList } from 'lucide-react';
import type { Priority, Status } from '@/lib/types';

const STATUS_STYLES: Record<Status, string> = {
  Submitted: 'bg-[#edf3fa] text-[#45729e]',
  'Under Review': 'bg-[#fff5df] text-[#a87518]',
  Assigned: 'bg-[#edf1ff] text-[#4f64b5]',
  'In Progress': 'bg-[#f0edff] text-[#6d56b0]',
  Resolved: 'bg-[#e8f6ee] text-[#287850]',
  Rejected: 'bg-[#fff0f0] text-[#b35353]',
  Reopened: 'bg-[#fff1e6] text-[#c25e1a]',
};

const PRIORITY_STYLES: Record<Priority, string> = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-amber-50 text-amber-700',
  High: 'bg-orange-50 text-orange-700',
  Critical: 'bg-rose-50 text-rose-700',
};

export function StatusPill({ status }: { status: Status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[status] || STATUS_STYLES.Submitted}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium}`}
    >
      {priority}
    </span>
  );
}

export function StatCard({
  title,
  value,
  detail,
  icon,
  tone = 'blue',
}: {
  title: string;
  value: string | number;
  detail: string;
  icon: React.ReactNode;
  tone?: 'blue' | 'amber' | 'violet' | 'green' | 'rose';
}) {
  const toneStyles: Record<string, string> = {
    blue: 'bg-[#e9f2fb] text-[#4288bd]',
    amber: 'bg-[#fff4df] text-[#d89a35]',
    violet: 'bg-[#f0edfb] text-[#8b75c8]',
    green: 'bg-[#e6f5ef] text-[#36a17b]',
    rose: 'bg-rose-50 text-rose-600',
  };

  return (
    <div className="relative flex min-h-[126px] flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-start justify-between">
        <div
          className={`grid h-8 w-8 place-items-center rounded-lg ${toneStyles[tone] || toneStyles.blue}`}
        >
          {icon}
        </div>
        <ArrowDownRight className="h-4 w-4 text-slate-300" />
      </div>
      <div className="mt-2">
        <span className="block text-xs font-medium text-slate-500">{title}</span>
        <strong className="mt-0.5 block font-display text-2xl font-extrabold tracking-tight text-[#172b3a]">
          {value}
        </strong>
        <small className="mt-0.5 block text-[11px] text-slate-400">{detail}</small>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
      <ClipboardList className="h-7 w-7 text-slate-400" />
      <b className="text-sm font-semibold text-slate-700">{title}</b>
      <span className="max-w-md text-xs text-slate-500">{text}</span>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
