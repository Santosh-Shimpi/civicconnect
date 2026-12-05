'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, Save, ShieldCheck, UserCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useCivic } from '@/components/CivicProvider';
import { formatRoleLabel } from '@/lib/auth-helpers';
import { districts, taluksByDistrict } from '@/lib/karnataka-data';
import type { Profile } from '@/lib/types';

function ProfileForm({
  profile,
  onSave,
}: {
  profile: Profile | null;
  onSave: (data: {
    full_name: string;
    phone?: string | null;
    district: string;
    taluk?: string | null;
    locality?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const { showToast } = useCivic();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [district, setDistrict] = useState(profile?.district || 'Raichur');
  const [taluk, setTaluk] = useState(profile?.taluk || 'Raichur');
  const [locality, setLocality] = useState(profile?.locality || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await onSave({
      full_name: fullName.trim(),
      phone: phone.trim() || null,
      district,
      taluk: taluk || null,
      locality: locality.trim() || null,
    });
    setSaving(false);
    if (res.ok) {
      showToast('Profile saved successfully.');
    } else {
      showToast(res.error || 'Could not update profile.');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-bold text-slate-600">
          Full name *
          <input
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
          />
        </label>

        <label className="block text-xs font-bold text-slate-600">
          Email address (read-only)
          <input
            type="email"
            disabled
            value={profile?.email || ''}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500"
          />
        </label>

        <label className="block text-xs font-bold text-slate-600">
          Phone number
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98450 00000"
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
          />
        </label>

        <label className="block text-xs font-bold text-slate-600">
          Locality / Ward
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="e.g. Gandhi Chowk"
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
          />
        </label>

        <label className="block text-xs font-bold text-slate-600">
          Home District *
          <select
            value={district}
            onChange={(e) => {
              const d = e.target.value;
              setDistrict(d);
              setTaluk(taluksByDistrict[d]?.[0] || '');
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#087e78]"
          >
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-bold text-slate-600">
          Taluk
          <select
            value={taluk}
            onChange={(e) => setTaluk(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#087e78]"
          >
            {(taluksByDistrict[district] || ['Other']).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex justify-end border-t border-slate-100 pt-4">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white hover:bg-[#066a65] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </form>
  );
}

export default function CitizenProfilePage() {
  const { auth, updateProfile } = useCivic();

  if (auth.isLiveMode && !auth.profile && !auth.loading) {
    return (
      <AppShell title="Citizen profile" subtitle="Manage your account details">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <UserCircle className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-2 font-display text-base font-bold">
            Sign in to view your profile
          </h2>
          <Link
            href="/auth/login"
            className="mt-4 inline-block rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white"
          >
            Sign in
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="My profile"
      subtitle="Update your contact preferences and primary Karnataka district/taluk."
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="rounded-xl border border-slate-200/80 bg-white p-6">
          <ProfileForm
            key={`${auth.profile?.id || 'guest'}-${auth.profile?.updated_at || '0'}`}
            profile={auth.profile}
            onSave={updateProfile}
          />
        </section>

        <aside className="h-fit space-y-3 rounded-xl border border-slate-200/80 bg-white p-5 text-xs">
          <div className="flex items-center gap-2 font-bold text-[#087e78]">
            <ShieldCheck className="h-4 w-4" /> Account Status
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <small className="block text-[10px] text-slate-400">Assigned Role</small>
            <b className="text-xs font-bold text-[#172b3a]">
              {formatRoleLabel(auth.role)}
            </b>
          </div>
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <span>Role elevation is protected by database RLS.</span>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
