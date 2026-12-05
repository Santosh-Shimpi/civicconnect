import type { AnalyticsSummary, Category, Complaint, Status } from './types';
import { categories, districts } from './karnataka-data';

const ALL_STATUSES: Status[] = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
  'Reopened',
];

export function isComplaintOverdue(c: Complaint, nowMs = Date.now()): boolean {
  if (c.status === 'Resolved' || c.status === 'Rejected') return false;
  if (!c.due_at) return false;
  return new Date(c.due_at).getTime() < nowMs;
}

export function computeAnalytics(
  complaints: Complaint[],
  nowMs = Date.now()
): AnalyticsSummary {
  const pendingStatuses: Status[] = ['Submitted', 'Under Review', 'Assigned', 'Reopened'];
  const pending = complaints.filter((c) => pendingStatuses.includes(c.status)).length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedList = complaints.filter((c) => c.status === 'Resolved');
  const resolved = resolvedList.length;
  const rejected = complaints.filter((c) => c.status === 'Rejected').length;
  const reopened = complaints.filter(
    (c) => c.status === 'Reopened' || (c.reopen_count ?? 0) > 0
  ).length;
  const overdue = complaints.filter((c) => isComplaintOverdue(c, nowMs)).length;

  const resolutionDurations = resolvedList
    .filter((c) => c.resolvedAt)
    .map(
      (c) =>
        (new Date(c.resolvedAt as string).getTime() -
          new Date(c.createdAt).getTime()) /
        3600000
    )
    .filter((h) => Number.isFinite(h) && h >= 0);

  const avgResolutionHours =
    resolutionDurations.length > 0
      ? Number(
          (
            resolutionDurations.reduce((a, b) => a + b, 0) /
            resolutionDurations.length
          ).toFixed(1)
        )
      : null;

  const byStatus = ALL_STATUSES.map((status) => ({
    status,
    count: complaints.filter((c) => c.status === status).length,
  }));

  const byCategory = categories.map((category: Category) => ({
    category,
    count: complaints.filter((c) => c.category === category).length,
  }));

  const byDistrict = districts.map((district) => {
    const inDist = complaints.filter((c) => c.district === district);
    return {
      district,
      count: inDist.length,
      resolved: inDist.filter((c) => c.status === 'Resolved').length,
    };
  });

  const deptMap = new Map<
    string,
    { department: string; total: number; resolved: number; overdue: number }
  >();
  for (const c of complaints) {
    const key = c.department || 'General Civic Services';
    const current = deptMap.get(key) || {
      department: key,
      total: 0,
      resolved: 0,
      overdue: 0,
    };
    current.total += 1;
    if (c.status === 'Resolved') current.resolved += 1;
    if (isComplaintOverdue(c, nowMs)) current.overdue += 1;
    deptMap.set(key, current);
  }
  const byDepartment = Array.from(deptMap.values()).sort(
    (a, b) => b.total - a.total
  );

  // 10-day trend window
  const trends: { date: string; submitted: number; resolved: number }[] = [];
  for (let offset = 9; offset >= 0; offset -= 1) {
    const day = new Date(nowMs - offset * 86400000);
    const isoDay = day.toISOString().slice(0, 10);
    const label = day.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    const submitted = complaints.filter(
      (c) => c.createdAt.slice(0, 10) === isoDay
    ).length;
    const dayResolved = complaints.filter(
      (c) => c.resolvedAt && c.resolvedAt.slice(0, 10) === isoDay
    ).length;
    trends.push({ date: label, submitted, resolved: dayResolved });
  }

  return {
    total: complaints.length,
    pending,
    inProgress,
    resolved,
    rejected,
    reopened,
    overdue,
    avgResolutionHours,
    byStatus,
    byCategory,
    byDistrict,
    byDepartment,
    trends,
  };
}
