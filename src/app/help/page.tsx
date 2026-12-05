'use client';

import { AppShell } from '@/components/AppShell';

export default function HelpPage() {
  return (
    <AppShell
      title="Help & guidance"
      subtitle="How CivicConnect works and important academic disclaimers."
    >
      <section className="max-w-3xl space-y-5 rounded-xl border border-slate-200/80 bg-white p-6 text-xs leading-relaxed text-slate-600">
        <div>
          <h2 className="font-display text-base font-extrabold text-[#172b3a]">
            How CivicConnect works
          </h2>
          <p className="mt-1.5">
            Citizens submit civic grievances (potholes, waste, streetlights, drainage, water supply, or public infrastructure) with a category, district/taluk/locality, map location, and optional photograph. Each submission gets a unique reference number (<code>CC-YYYY-NNNNN</code>) and moves through transparent review, assignment, repair, and verified resolution stages.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-[#172b3a]">
            Privacy protection on public maps
          </h3>
          <p className="mt-1">
            To protect citizen privacy, public maps display generalized area coordinates rather than exact doorstep coordinates, and private reporter details are visible only to the submitting citizen and authorized civic personnel.
          </p>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold text-[#172b3a]">
            Is CivicConnect an official government portal?
          </h3>
          <p className="mt-1">
            No. CivicConnect is an academic software engineering demonstration platform. Complaints submitted here are stored within this application and are not automatically transmitted to government departments or municipal helplines.
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
          <b>Emergency notice:</b> Do not report life-threatening emergencies here. Contact 112 (Emergency), 100 (Police), 101 (Fire), or 108 (Ambulance).
        </div>
      </section>
    </AppShell>
  );
}
