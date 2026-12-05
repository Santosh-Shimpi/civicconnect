'use client';

import { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { useCivic } from '@/components/CivicProvider';

export default function AdminDepartmentsPage() {
  const { departments, complaints, saveDepartmentItem, showToast } = useCivic();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [slaHours, setSlaHours] = useState(72);
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    setSaving(true);
    const res = await saveDepartmentItem({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      sla_hours: Number(slaHours) || 72,
      is_active: true,
    });
    setSaving(false);
    if (res.ok) {
      setName('');
      setCode('');
      setDescription('');
      setSlaHours(72);
      showToast('Department saved.');
    } else {
      showToast(res.error || 'Could not save department.');
    }
  };

  return (
    <AdminGuard
      title="Department management"
      subtitle="Manage civic departments, SLA response hours, and assigned complaint loads."
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <section className="grid gap-3 sm:grid-cols-2">
          {departments.map((d) => {
            const count = complaints.filter((c) => c.department === d.name).length;
            return (
              <div
                key={d.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#eaf5f3] text-[#087e78]">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                      {d.code} · {d.sla_hours}h SLA
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-sm font-extrabold text-[#172b3a]">
                    {d.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {d.description || 'Municipal civic department'}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="font-semibold text-slate-600">
                    {count} complaints
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      d.is_active
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {d.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            );
          })}
        </section>

        <section className="h-fit rounded-xl border border-slate-200/80 bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-[#172b3a]">
            <Plus className="h-4 w-4 text-[#087e78]" /> Add department
          </h2>
          <form onSubmit={handleCreate} className="mt-4 space-y-3">
            <label className="block text-xs font-bold text-slate-600">
              Department name *
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Parks & Horticulture"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-slate-600">
                Code *
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="PARKS"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs uppercase outline-none focus:border-[#087e78]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-600">
                SLA (hours) *
                <input
                  type="number"
                  min={4}
                  max={720}
                  value={slaHours}
                  onChange={(e) => setSlaHours(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
                />
              </label>
            </div>
            <label className="block text-xs font-bold text-slate-600">
              Description
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Scope of civic responsibilities…"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-[#087e78] py-2.5 text-xs font-bold text-white hover:bg-[#066a65] disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Create department'}
            </button>
          </form>
        </section>
      </div>
    </AdminGuard>
  );
}
