
'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useCivic } from '@/components/CivicProvider';
import { ComplaintDetailModal } from '@/components/ComplaintDetailModal';
import {
  categories,
  districts,
  RAICHUR_TALUK_CENTERS,
  taluksByDistrict,
} from '@/lib/karnataka-data';
import type { Complaint, Status } from '@/lib/types';
import { STATUS_VALUES } from '@/lib/validation';
import { isStaffRole } from '@/lib/auth-helpers';

const CivicMap = dynamic(() => import('@/components/CivicMap'), {
  ssr: false,
  loading: () => (
    <div className="grid h-[540px] place-items-center rounded-xl bg-slate-100 text-xs text-slate-500">
      Loading Karnataka &amp; Raichur map…
    </div>
  ),
});

export default function KarnatakaMapPage() {
  const { auth, complaints } = useCivic();
  const [district, setDistrict] = useState('Raichur');
  const [taluk, setTaluk] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<Complaint | null>(null);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (district !== 'All' && c.district !== district) return false;
      if (taluk !== 'All' && c.taluk.toLowerCase() !== taluk.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, complaints, district, statusFilter, taluk]);

  const allFilteredNoDistrict = useMemo(() => {
    return complaints.filter((c) => {
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      return true;
    });
  }, [categoryFilter, complaints, statusFilter]);

  const districtStats = useMemo(() => {
    const inDist = allFilteredNoDistrict.filter(
      (c) => district === 'All' || c.district === district
    );
    return {
      total: inDist.length,
      open: inDist.filter((c) => !['Resolved', 'Rejected'].includes(c.status)).length,
      resolved: inDist.filter((c) => c.status === 'Resolved').length,
    };
  }, [allFilteredNoDistrict, district]);

  const availableTaluks =
    district === 'All' ? [] : taluksByDistrict[district] || [];

  const activeSelected = selected
    ? complaints.find((c) => c.id === selected.id) || selected
    : null;

  return (
    <AppShell
      title="Karnataka & Raichur civic map"
      subtitle="Explore all 31 districts of Karnataka with detailed Raichur taluk boundaries and category/status filters."
    >
      <section className="rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select district"
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setTaluk('All');
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="All">All 31 Karnataka districts</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            {availableTaluks.length > 0 && (
              <select
                aria-label="Select taluk"
                value={taluk}
                onChange={(e) => setTaluk(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="All">All taluks in {district}</option>
                {availableTaluks.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            )}

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
            >
              <option value="All">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
            >
              <option value="All">All statuses</option>
              {(STATUS_VALUES as readonly Status[]).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setDistrict('Raichur');
              setTaluk('All');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#087e78]/40 bg-[#eaf5f3] px-3 py-2 text-xs font-bold text-[#087e78] hover:bg-[#dcefeb]"
          >
            <MapPin className="h-3.5 w-3.5" /> Focus Raichur
          </button>
        </div>

        {/* Raichur Quick Taluk Chips */}
        {district === 'Raichur' && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-bold text-slate-500">
              Raichur Taluks:
            </span>
            <button
              type="button"
              onClick={() => setTaluk('All')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                taluk === 'All'
                  ? 'bg-[#087e78] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Taluks
            </button>
            {Object.keys(RAICHUR_TALUK_CENTERS).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTaluk(t)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  taluk === t
                    ? 'bg-[#087e78] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        <div className="mb-3 flex flex-wrap items-center gap-4 border-y border-slate-100 py-2.5 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-red-500" /> Open issues
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-green-600" /> Resolved
          </span>
          <span className="flex items-center gap-1.5">
            <i className="h-2.5 w-2.5 rounded-full bg-[#087e78]" /> Selected district / Raichur focus
          </span>
          <span className="ml-auto text-[10px] text-slate-400">
            Map tiles © OpenStreetMap contributors · Public markers use masked coordinates
          </span>
        </div>

        <div className="h-[540px] overflow-hidden rounded-xl border border-slate-200 bg-[#e9f0ed]">
          <CivicMap
            complaints={
              district === 'All' ? allFilteredNoDistrict : filtered
            }
            district={district}
            taluk={taluk === 'All' ? undefined : taluk}
            showExactCoordinates={isStaffRole(auth.role)}
            onSelect={setSelected}
            onDistrictSelect={(name) => {
              setDistrict(name);
              setTaluk('All');
            }}
            onTalukSelect={(tName) => setTaluk(tName)}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <b className="text-[#172b3a]">
              {district === 'All' ? 'All Karnataka' : `${district} district`}
              {taluk !== 'All' ? ` · ${taluk} taluk` : ''}
            </b>
            <span className="text-slate-500">
              {districtStats.total} matching reports ({districtStats.open} open ·{' '}
              {districtStats.resolved} resolved)
            </span>
          </div>
          <Link
            href="/citizen/complaints"
            className="inline-flex items-center gap-1 font-bold text-[#087e78] hover:underline"
          >
            View complaint table <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      <ComplaintDetailModal
        complaint={activeSelected}
        onClose={() => setSelected(null)}
      />
    </AppShell>
  );
}


