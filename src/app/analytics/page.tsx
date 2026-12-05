'use client';

import {
  Activity,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock3,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/components/AppShell';
import { useCivic } from '@/components/CivicProvider';
import { StatCard } from '@/components/ui';
import { computeAnalytics } from '@/lib/analytics';

export default function AnalyticsPage() {
  const { complaints } = useCivic();
  const data = computeAnalytics(complaints);
  const resolutionRate = data.total
    ? Math.round((data.resolved / data.total) * 100)
    : 0;

  return (
    <AppShell
      title="Civic insights & analytics"
      subtitle="Real-time metrics computed directly from complaint records across Karnataka."
    >
      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          title="Total complaints"
          value={data.total}
          detail="Across Karnataka"
          icon={<ClipboardList className="h-4 w-4" />}
          tone="blue"
        />
        <StatCard
          title="Pending review / assigned"
          value={data.pending}
          detail={`${data.overdue} overdue SLA`}
          icon={<Clock3 className="h-4 w-4" />}
          tone="amber"
        />
        <StatCard
          title="In progress"
          value={data.inProgress}
          detail="Active department work"
          icon={<Activity className="h-4 w-4" />}
          tone="violet"
        />
        <StatCard
          title="Resolved issues"
          value={data.resolved}
          detail={`${resolutionRate}% rate${
            data.avgResolutionHours !== null
              ? ` · avg ${data.avgResolutionHours}h`
              : ''
          }`}
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="green"
        />
      </div>

      {/* Trends & Category Charts */}
      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="mb-4">
            <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
              10-day submission vs resolution trend
            </h2>
            <p className="text-[11px] text-slate-500">
              Daily incoming issues vs closed resolutions
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="submitted"
                  name="Submitted"
                  stroke="#087e78"
                  fill="#087e78"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#16a34a"
                  fill="#16a34a"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="mb-4">
            <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
              Category distribution
            </h2>
            <p className="text-[11px] text-slate-500">
              Complaints grouped by civic issue category
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.byCategory.map((c) => ({
                  name: c.category.split(' ')[0],
                  fullName: c.category,
                  count: c.count,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#087e78" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Department Performance */}
      <section className="mb-6 rounded-xl border border-slate-200/80 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#087e78]" />
          <div>
            <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
              Department performance
            </h2>
            <p className="text-[11px] text-slate-500">
              Assigned workload, resolved cases, and overdue count by department
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-2.5">Department</th>
                <th className="px-4 py-2.5">Total Assigned</th>
                <th className="px-4 py-2.5">Resolved</th>
                <th className="px-4 py-2.5">Overdue</th>
                <th className="px-4 py-2.5">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.byDepartment.map((dept) => {
                const pct = dept.total
                  ? Math.round((dept.resolved / dept.total) * 100)
                  : 0;
                return (
                  <tr key={dept.department}>
                    <td className="px-4 py-3 font-bold text-[#172b3a]">
                      {dept.department}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{dept.total}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      {dept.resolved}
                    </td>
                    <td className="px-4 py-3 font-semibold text-rose-600">
                      {dept.overdue}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#087e78]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-semibold text-slate-700">
                          {pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* District Coverage */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5">
        <div className="mb-4">
          <h2 className="font-display text-sm font-extrabold text-[#172b3a]">
            Karnataka 31-district distribution
          </h2>
          <p className="text-[11px] text-slate-500">
            Complaint counts across every district in Karnataka
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {data.byDistrict.map((d) => (
            <div
              key={d.district}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                d.district === 'Raichur'
                  ? 'border-[#087e78]/40 bg-[#eaf5f3]/60'
                  : 'border-slate-200/80'
              }`}
            >
              <span className="truncate font-medium text-slate-700">
                {d.district}
              </span>
              <b className="text-[#087e78]">{d.count}</b>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
