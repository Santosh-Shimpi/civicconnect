'use client';

import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { useCivic } from '@/components/CivicProvider';
import { ComplaintDetailModal } from '@/components/ComplaintDetailModal';
import { EmptyState, PriorityBadge, StatusPill } from '@/components/ui';
import { isComplaintOverdue } from '@/lib/analytics';
import { districts } from '@/lib/karnataka-data';
import type { Complaint, Status } from '@/lib/types';
import { STATUS_VALUES } from '@/lib/validation';

function exportComplaintsCsv(rows: Complaint[]) {
  const header = [
    'Complaint ID',
    'Title',
    'Category',
    'Status',
    'Priority',
    'District',
    'Taluk',
    'Locality',
    'Department',
    'Assigned Officer',
    'Votes',
    'Created At',
    'Resolved At',
  ];
  const escape = (v: unknown) =>
    `"${String(v ?? '').replace(/"/g, '""')}"`;

  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.complaint_number || r.id,
        r.title,
        r.category,
        r.status,
        r.priority,
        r.district,
        r.taluk,
        r.area,
        r.department,
        r.assigned_officer_name || '',
        r.votes,
        r.createdAt,
        r.resolvedAt || '',
      ]
        .map(escape)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `civicconnect-complaints-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminComplaintsPage() {
  const { complaints } = useCivic();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [selected, setSelected] = useState<Complaint | null>(null);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (districtFilter !== 'All' && c.district !== districtFilter) return false;
      if (overdueOnly && !isComplaintOverdue(c)) return false;
      const q = query.toLowerCase();
      return (
        `${c.complaint_number || c.id} ${c.title} ${c.area} ${c.department} ${c.assigned_officer_name || ''}`
          .toLowerCase()
          .includes(q)
      );
    });
  }, [complaints, districtFilter, overdueOnly, query, statusFilter]);

  const activeSelected = selected
    ? complaints.find((c) => c.id === selected.id) || selected
    : null;

  return (
    <AdminGuard
      title="Complaint management"
      subtitle="Assign departments and officers, update priorities, verify resolutions, and export reports."
      action={
        <button
          type="button"
          onClick={() => exportComplaintsCsv(filtered)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#087e78] hover:border-[#087e78]"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV ({filtered.length})
        </button>
      }
    >
      <section className="rounded-xl border border-slate-200/80 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ID, title, officer…"
                className="w-44 text-xs outline-none"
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
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="All">All statuses</option>
              {(STATUS_VALUES as readonly Status[]).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
              />
              Overdue only
            </label>
          </div>
          <span className="text-xs text-slate-500">
            Showing {filtered.length} of {complaints.length} complaints
          </span>
        </div>

        <div className="overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No matching complaints"
                text="Adjust filters to view complaints."
              />
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">ID & Title</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Department / Officer</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  const overdue = isComplaintOverdue(c);
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className="cursor-pointer hover:bg-slate-50"
                    >
                      <td className="px-4 py-3">
                        <b className="block font-bold text-[#172b3a]">{c.title}</b>
                        <small className="text-[11px] text-slate-400">
                          {c.complaint_number || c.id}
                          {overdue && (
                            <span className="ml-2 font-bold text-rose-600">
                              · OVERDUE
                            </span>
                          )}
                        </small>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.taluk}, {c.district}
                        <small className="block text-[11px] text-slate-400">
                          {c.area}
                        </small>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.department}
                        <small className="block text-[11px] text-slate-400">
                          {c.assigned_officer_name || 'Unassigned'}
                        </small>
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={c.status} />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelected(c);
                          }}
                          className="rounded-md bg-[#eaf5f3] px-2.5 py-1 text-[11px] font-bold text-[#087e78] hover:bg-[#dcefeb]"
                        >
                          Manage
                        </button>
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
    </AdminGuard>
  );
}
