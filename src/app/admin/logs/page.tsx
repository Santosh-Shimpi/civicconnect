'use client';

import { useState } from 'react';
import { Activity, AlertTriangle, Download } from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { useCivic } from '@/components/CivicProvider';
import { ComplaintDetailModal } from '@/components/ComplaintDetailModal';
import { PriorityBadge, StatusPill } from '@/components/ui';
import { isComplaintOverdue } from '@/lib/analytics';
import type { Complaint } from '@/lib/types';

export default function AdminLogsPage() {
  const { activityLogs, complaints } = useCivic();
  const [selected, setSelected] = useState<Complaint | null>(null);
  const overdue = complaints.filter((c) => isComplaintOverdue(c));

  const exportAuditCsv = () => {
    const header = ['Timestamp', 'Admin', 'Action', 'Entity Type', 'Entity ID', 'Details'];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...activityLogs.map((l) =>
        [
          l.created_at,
          l.admin_name || l.admin_id,
          l.action,
          l.entity_type,
          l.entity_id || '',
          JSON.stringify(l.details),
        ]
          .map(escape)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `civicconnect-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeSelected = selected
    ? complaints.find((c) => c.id === selected.id) || selected
    : null;

  return (
    <AdminGuard
      title="Activity logs & overdue SLA monitor"
      subtitle="Track audited administrative changes and inspect complaints past their department SLA deadline."
      action={
        <button
          type="button"
          onClick={exportAuditCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#087e78] hover:border-[#087e78]"
        >
          <Download className="h-3.5 w-3.5" /> Export audit CSV
        </button>
      }
    >
      <div className="space-y-6">
        <section className="rounded-xl border border-rose-200/80 bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600" />
            <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
              Overdue complaints ({overdue.length})
            </h2>
          </div>

          {overdue.length === 0 ? (
            <p className="text-xs text-emerald-700">
              All open complaints are currently within SLA deadlines.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-rose-50/70 text-[10px] font-extrabold uppercase tracking-wider text-rose-700">
                  <tr>
                    <th className="px-3 py-2.5">Complaint</th>
                    <th className="px-3 py-2.5">Department</th>
                    <th className="px-3 py-2.5">Due Date</th>
                    <th className="px-3 py-2.5">Priority</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overdue.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => setSelected(c)}
                      className="cursor-pointer hover:bg-slate-50"
                    >
                      <td className="px-3 py-2.5 font-bold text-[#172b3a]">
                        {c.complaint_number || c.id} · {c.title}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{c.department}</td>
                      <td className="px-3 py-2.5 text-rose-600">
                        {c.due_at
                          ? new Date(c.due_at).toLocaleString('en-IN')
                          : 'N/A'}
                      </td>
                      <td className="px-3 py-2.5">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusPill status={c.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#087e78]" />
            <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
              Administrative audit trail ({activityLogs.length})
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Timestamp</th>
                  <th className="px-3 py-2.5">Actor</th>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Entity</th>
                  <th className="px-3 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activityLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-500">
                      {new Date(l.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-700">
                      {l.admin_name || l.admin_id}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] font-bold text-[#087e78]">
                      {l.action}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {l.entity_type} {l.entity_id || ''}
                    </td>
                    <td className="max-w-xs truncate px-3 py-2.5 font-mono text-[10px] text-slate-500">
                      {JSON.stringify(l.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <ComplaintDetailModal
        complaint={activeSelected}
        onClose={() => setSelected(null)}
      />
    </AdminGuard>
  );
}
