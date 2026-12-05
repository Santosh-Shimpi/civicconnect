'use client';

import { useState } from 'react';
import { UserCheck, UserPlus } from 'lucide-react';
import { AdminGuard } from '@/components/AdminGuard';
import { useCivic } from '@/components/CivicProvider';
import { districts, taluksByDistrict } from '@/lib/karnataka-data';

export default function AdminOfficersPage() {
  const { officers, departments, saveOfficerItem, showToast } = useCivic();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [departmentId, setDepartmentId] = useState(departments[0]?.id || '');
  const [employeeCode, setEmployeeCode] = useState('');
  const [designation, setDesignation] = useState('');
  const [district, setDistrict] = useState('Raichur');
  const [taluk, setTaluk] = useState('Raichur');
  const [role, setRole] = useState<'officer' | 'department_admin'>('officer');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveOfficerItem({
      email: email.trim(),
      full_name: fullName.trim() || undefined,
      department_id: departmentId || departments[0]?.id,
      employee_code: employeeCode.trim(),
      designation: designation.trim(),
      district,
      taluk,
      role,
    });
    setSaving(false);
    if (res.ok) {
      setEmail('');
      setFullName('');
      setEmployeeCode('');
      setDesignation('');
      showToast('Officer assigned successfully.');
    } else {
      showToast(res.error || 'Could not assign officer.');
    }
  };

  return (
    <AdminGuard
      title="Officer management"
      subtitle="Assign field officers and department administrators to Karnataka districts and departments."
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <section className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Officer</th>
                <th className="px-4 py-3">Employee Code</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Jurisdiction</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {officers.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-[#087e78]" />
                      <div>
                        <b className="block text-[#172b3a]">
                          {o.full_name || o.email}
                        </b>
                        <small className="text-[11px] text-slate-400">
                          {o.designation} · {o.email}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                    {o.employee_code}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {o.department_name || 'Assigned'}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {o.taluk ? `${o.taluk}, ` : ''}
                    {o.district}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      {o.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="h-fit rounded-xl border border-slate-200/80 bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-extrabold text-[#172b3a]">
            <UserPlus className="h-4 w-4 text-[#087e78]" /> Register / assign officer
          </h2>
          <p className="mt-1 text-[11px] text-slate-500">
            In live mode, enter the email of an existing registered user to promote them to Officer or Department Admin.
          </p>
          <form onSubmit={handleAdd} className="mt-4 space-y-3">
            <label className="block text-xs font-bold text-slate-600">
              Staff email *
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="officer@raichur.gov.in"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Full name (preview)
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Suresh Babu"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs font-bold text-slate-600">
                Employee code *
                <input
                  type="text"
                  required
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  placeholder="RCR-PW-202"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-600">
                Role *
                <select
                  value={role}
                  onChange={(e) =>
                    setRole(e.target.value as 'officer' | 'department_admin')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                >
                  <option value="officer">Field Officer</option>
                  <option value="department_admin">Department Admin</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-bold text-slate-600">
              Department *
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Designation *
              <input
                type="text"
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Assistant Municipal Engineer"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block text-xs font-bold text-slate-600">
                District *
                <select
                  value={district}
                  onChange={(e) => {
                    const d = e.target.value;
                    setDistrict(d);
                    setTaluk(taluksByDistrict[d]?.[0] || '');
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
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
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                >
                  {(taluksByDistrict[district] || ['Other']).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-[#087e78] py-2.5 text-xs font-bold text-white hover:bg-[#066a65] disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Assign officer'}
            </button>
          </form>
        </section>
      </div>
    </AdminGuard>
  );
}
