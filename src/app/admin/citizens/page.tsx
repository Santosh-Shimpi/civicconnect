'use client';

import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { useCivic } from '@/components/CivicProvider';

interface CitizenRow {
  id: string;
  full_name: string;
  email: string;
  district: string;
  reports: number;
  resolved: number;
}

export default function AdminCitizensPage() {
  const { auth, complaints } = useCivic();
  const [liveCitizens, setLiveCitizens] = useState<CitizenRow[] | null>(null);

  useEffect(() => {
    if (!auth.isLiveMode) return;
    fetch('/api/admin/citizens', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.citizens) setLiveCitizens(json.citizens);
      })
      .catch(() => {});
  }, [auth.isLiveMode]);

  const demoRows: CitizenRow[] = Array.from(
    complaints.reduce((map, c) => {
      const key = c.citizenEmail || c.citizen_id || c.citizen || 'unknown';
      const cur = map.get(key) || {
        id: c.citizen_id || key,
        full_name: c.citizen || 'Citizen',
        email: c.citizenEmail || 'protected@civicconnect',
        district: c.district,
        reports: 0,
        resolved: 0,
      };
      cur.reports += 1;
      if (c.status === 'Resolved') cur.resolved += 1;
      map.set(key, cur);
      return map;
    }, new Map<string, CitizenRow>()).values()
  );

  const rows = liveCitizens ?? demoRows;

  return (
    <AdminGuard
      title="Citizen management"
      subtitle="Registered citizen accounts and grievance submission summary."
    >
      <section className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Citizen</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Primary District</th>
              <th className="px-4 py-3">Total Reports</th>
              <th className="px-4 py-3">Resolved</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#087e78]" />
                    <b className="text-[#172b3a]">{r.full_name}</b>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-600">{r.email}</td>
                <td className="px-4 py-3 text-slate-600">{r.district}</td>
                <td className="px-4 py-3 font-bold text-[#172b3a]">{r.reports}</td>
                <td className="px-4 py-3 font-semibold text-emerald-700">
                  {r.resolved}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </AdminGuard>
  );
}
