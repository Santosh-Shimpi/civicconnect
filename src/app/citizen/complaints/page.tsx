'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, Plus, Search, ThumbsUp } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useCivic } from '@/components/CivicProvider';
import { ComplaintDetailModal } from '@/components/ComplaintDetailModal';
import { EmptyState, PriorityBadge, StatusPill } from '@/components/ui';
import { categories, districts } from '@/lib/karnataka-data';
import type { Complaint, Status } from '@/lib/types';

export default function CitizenComplaintsPage() {
  const { auth, complaints, userVotes, toggleVote } = useCivic();
  const [scope, setScope] = useState<'all' | 'mine'>('all');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [selected, setSelected] = useState<Complaint | null>(null);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (scope === 'mine' && auth.userId && c.citizen_id !== auth.userId) {
        return false;
      }
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (districtFilter !== 'All' && c.district !== districtFilter) return false;
      const haystack =
        `${c.complaint_number || c.id} ${c.title} ${c.area} ${c.taluk} ${c.district} ${c.category}`.toLowerCase();
      return haystack.includes(query.toLowerCase());
    });
  }, [
    auth.userId,
    categoryFilter,
    complaints,
    districtFilter,
    query,
    scope,
    statusFilter,
  ]);

  const activeSelected = selected
    ? complaints.find((c) => c.id === selected.id) || selected
    : null;

  return (
    <AppShell
      title="Track civic complaints"
      subtitle="Search your submitted reports or support open community issues across Karnataka."
      action={
        <Link
          href="/citizen/report"
          className="inline-flex items-center gap-2 rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white hover:bg-[#066a65]"
        >
          <Plus className="h-4 w-4" /> Report an issue
        </Link>
      }
    >
      <section className="rounded-xl border border-slate-200/80 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-md px-3 py-1.5 transition ${
                scope === 'all'
                  ? 'bg-white text-[#087e78] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              Community Feed ({complaints.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`rounded-md px-3 py-1.5 transition ${
                scope === 'mine'
                  ? 'bg-white text-[#087e78] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              My Complaints
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, title, area…"
                className="w-40 text-xs outline-none"
              />
            </div>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All statuses</option>
              {(
                [
                  'Submitted',
                  'Under Review',
                  'Assigned',
                  'In Progress',
                  'Resolved',
                  'Rejected',
                  'Reopened',
                ] as Status[]
              ).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching complaints"
                text="Try clearing filters or submit a new civic issue."
              />
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Complaint</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Support</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((c) => {
                  const voted = userVotes.includes(c.id);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className="cursor-pointer transition hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3">
                        <b className="block font-bold text-[#172b3a]">{c.title}</b>
                        <small className="text-[11px] text-slate-400">
                          {c.complaint_number || c.id} ·{' '}
                          {new Date(c.createdAt).toLocaleDateString('en-IN')}
                        </small>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.category}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.area}
                        <small className="block text-[11px] text-slate-400">
                          {c.taluk}, {c.district}
                        </small>
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={c.status} />
                      </td>
                      <td
                        className="px-4 py-3"
                        onClick={(e) => {
                          e.stopPropagation();
                          void toggleVote(c.id);
                        }}
                      >
                        <button
                          type="button"
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold ${
                            voted
                              ? 'border-[#087e78] bg-[#eaf5f3] text-[#087e78]'
                              : 'border-slate-200 text-slate-600 hover:border-[#087e78]'
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" /> {c.votes}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-400">
                        <ArrowRight className="h-4 w-4" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <ComplaintDetailModal
        complaint={activeSelected}
        onClose={() => setSelected(null)}
      />
    </AppShell>
  );
}
