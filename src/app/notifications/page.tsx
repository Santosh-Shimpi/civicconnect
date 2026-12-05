'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Bell, CheckCheck, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useCivic } from '@/components/CivicProvider';
import { EmptyState } from '@/components/ui';

export default function NotificationsPage() {
  const { notifications, markNotificationRead } = useCivic();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible =
    filter === 'unread'
      ? notifications.filter((n) => !n.is_read)
      : notifications;
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AppShell
      title="Notifications"
      subtitle="Database-backed updates on complaint status changes, assignments, and resolutions."
      action={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => void markNotificationRead()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#087e78] hover:border-[#087e78]"
          >
            <CheckCheck className="h-4 w-4" /> Mark all as read ({unreadCount})
          </button>
        ) : undefined
      }
    >
      <section className="rounded-xl border border-slate-200/80 bg-white p-5">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                filter === 'all'
                  ? 'bg-[#eaf5f3] text-[#087e78]'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                filter === 'unread'
                  ? 'bg-[#eaf5f3] text-[#087e78]'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="No notifications"
            text="Updates will appear here when your submitted complaints change status or receive comments."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`flex items-start gap-3 py-3.5 ${
                  n.is_read ? 'opacity-75' : ''
                }`}
              >
                <div
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                    n.is_read
                      ? 'bg-slate-100 text-slate-400'
                      : 'bg-[#eaf5f3] text-[#087e78]'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <b className="text-xs font-bold text-[#172b3a]">{n.title}</b>
                    {!n.is_read && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        New
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                  <small className="mt-1 block text-[11px] text-slate-400">
                    {new Date(n.created_at).toLocaleString('en-IN')}
                  </small>
                </div>
                <div className="flex items-center gap-2">
                  {n.complaint_id && (
                    <Link
                      href="/citizen/complaints"
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-[#087e78] hover:text-[#087e78]"
                    >
                      View
                    </Link>
                  )}
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => void markNotificationRead(n.id)}
                      className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50"
                      title="Mark as read"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
