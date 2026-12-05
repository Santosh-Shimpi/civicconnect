import { beforeEach, describe, expect, it } from 'vitest';
import { computeAnalytics, isComplaintOverdue } from '@/lib/analytics';
import { seedComplaints } from '@/lib/data';
import { KARNATAKA_DISTRICTS } from '@/lib/karnataka-data';
import { checkRateLimit, resetRateLimitsForTest } from '@/lib/rate-limit';

describe('analytics and SLA overdue computation', () => {
  it('computes accurate metrics across all 31 Karnataka districts', () => {
    const summary = computeAnalytics(seedComplaints);
    expect(summary.total).toBe(seedComplaints.length);
    expect(summary.resolved).toBe(2);
    expect(summary.inProgress).toBe(2);
    expect(summary.overdue).toBeGreaterThanOrEqual(2);
    expect(summary.byDistrict.length).toBe(31);
    expect(KARNATAKA_DISTRICTS.length).toBe(31);
    expect(summary.trends.length).toBe(10);
    expect(summary.byDepartment.length).toBeGreaterThan(0);
  });

  it('does not mark resolved or rejected complaints as overdue', () => {
    const past = new Date(Date.now() - 1000000).toISOString();
    expect(
      isComplaintOverdue({ ...seedComplaints[2], status: 'Resolved', due_at: past })
    ).toBe(false);
    expect(
      isComplaintOverdue({ ...seedComplaints[2], status: 'Rejected', due_at: past })
    ).toBe(false);
  });
});

describe('rate limiter', () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it('blocks requests exceeding window limit', () => {
    for (let i = 0; i < 3; i += 1) {
      expect(checkRateLimit('user-1', 3, 60_000).allowed).toBe(true);
    }
    const fourth = checkRateLimit('user-1', 3, 60_000);
    expect(fourth.allowed).toBe(false);
    expect(fourth.remaining).toBe(0);
  });
});
