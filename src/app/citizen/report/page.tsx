'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  MapPin,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useCivic } from '@/components/CivicProvider';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  categories,
  districtCenters,
  districts,
  RAICHUR_TALUK_CENTERS,
  taluksByDistrict,
} from '@/lib/karnataka-data';
import { findPotentialDuplicates } from '@/lib/geo-privacy';
import type { Category, Priority } from '@/lib/types';

const CivicMap = dynamic(() => import('@/components/CivicMap'), {
  ssr: false,
  loading: () => (
    <div className="grid h-64 place-items-center rounded-xl bg-slate-100 text-xs text-slate-500">
      Loading interactive location picker…
    </div>
  ),
});

export default function ReportIssuePage() {
  const router = useRouter();
  const { auth, complaints, createComplaint, showToast } = useCivic();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Pothole / Road Damage');
  const [priority, setPriority] = useState<Priority>('Medium');
  const [description, setDescription] = useState('');
  const [district, setDistrict] = useState('Raichur');
  const [taluk, setTaluk] = useState('Raichur');
  const [area, setArea] = useState('');
  const [latitude, setLatitude] = useState(16.2076);
  const [longitude, setLongitude] = useState(77.3463);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const duplicates = useMemo(() => {
    if (title.trim().length < 4 && area.trim().length < 3) return [];
    return findPotentialDuplicates(
      { title, category, district, taluk, area, latitude, longitude },
      complaints
    );
  }, [area, category, complaints, district, latitude, longitude, taluk, title]);

  const handleDistrictChange = (nextDistrict: string) => {
    setDistrict(nextDistrict);
    const nextTaluk = taluksByDistrict[nextDistrict]?.[0] || '';
    setTaluk(nextTaluk);
    const center = districtCenters[nextDistrict];
    if (center) {
      setLatitude(center.lat);
      setLongitude(center.lng);
    }
  };

  const handleTalukChange = (nextTaluk: string) => {
    setTaluk(nextTaluk);
    if (district === 'Raichur' && RAICHUR_TALUK_CENTERS[nextTaluk]) {
      setLatitude(RAICHUR_TALUK_CENTERS[nextTaluk].lat);
      setLongitude(RAICHUR_TALUK_CENTERS[nextTaluk].lng);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Only JPG, PNG, or WEBP photographs are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image must be 5 MB or smaller.');
      return;
    }
    setFormError('');
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleValidateBeforeConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (auth.isLiveMode && !auth.userId) {
      setFormError('Please sign in before submitting a civic complaint.');
      return;
    }
    if (title.trim().length < 5) {
      setFormError('Issue title must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 15) {
      setFormError('Description must be at least 15 characters.');
      return;
    }
    if (area.trim().length < 3) {
      setFormError('Please provide a locality, street, or nearby landmark.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmedSubmit = async () => {
    setSubmitting(true);
    const res = await createComplaint({
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      district,
      taluk,
      area: area.trim(),
      latitude,
      longitude,
      imageDataUrl: photoPreview || undefined,
      imageFile: photoFile,
    });
    setSubmitting(false);
    setConfirmOpen(false);

    if (!res.ok) {
      setFormError(res.error || 'Could not submit complaint.');
      return;
    }

    showToast(
      `Complaint ${res.complaint?.complaint_number || res.complaint?.id} submitted.`
    );
    router.push('/citizen/complaints');
  };

  const raichurLocalities =
    district === 'Raichur' ? RAICHUR_TALUK_CENTERS[taluk]?.localities || [] : [];

  return (
    <AppShell
      title="Report a civic issue"
      subtitle="Submit a geo-tagged grievance for Raichur or any Karnataka district."
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-extrabold text-[#172b3a]">
                Complaint details
              </h2>
              <p className="text-xs text-slate-500">
                Fields marked with * are required.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Validated submission
            </span>
          </div>

          {formError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          {/* Duplicate warning */}
          {duplicates.length > 0 && (
            <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Possible duplicate issues already reported nearby
              </div>
              <p className="mt-1 text-[11px] text-amber-800">
                Consider supporting an existing report instead of creating a duplicate:
              </p>
              <ul className="mt-2 space-y-1.5">
                {duplicates.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between rounded-lg bg-white/80 px-3 py-1.5 text-xs text-slate-700"
                  >
                    <span>
                      <b>{d.complaint_number || d.id}</b>: {d.title} ({d.area})
                    </span>
                    <span className="text-[11px] font-semibold text-[#087e78]">
                      {d.status} · {d.votes} votes
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleValidateBeforeConfirm} className="space-y-4">
            <label className="block text-xs font-bold text-slate-600">
              Issue title *
              <input
                type="text"
                required
                minLength={5}
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep pothole near Gandhi Chowk signal"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#087e78]"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-600">
                Category *
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Category)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#087e78]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-slate-600">
                Urgency / Priority *
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#087e78]"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical (Safety hazard)</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-bold text-slate-600">
              Description *
              <textarea
                required
                minLength={15}
                maxLength={2000}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the civic problem, duration, and public impact…"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#087e78]"
              />
              <small className="mt-1 block text-[11px] font-normal text-slate-400">
                Minimum 15 characters. Do not share sensitive personal info.
              </small>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-600">
                District *
                <select
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#087e78]"
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-slate-600">
                Taluk *
                <select
                  value={taluk}
                  onChange={(e) => handleTalukChange(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#087e78]"
                >
                  {(taluksByDistrict[district] || ['Other / not listed']).map(
                    (t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    )
                  )}
                </select>
              </label>
            </div>

            <label className="block text-xs font-bold text-slate-600">
              Locality / Ward / Landmark *
              <input
                type="text"
                required
                minLength={3}
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Station Road near Railway Crossing"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-[#087e78]"
              />
              {raichurLocalities.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {raichurLocalities.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setArea(loc)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600 hover:border-[#087e78] hover:text-[#087e78]"
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              )}
            </label>

            {/* Interactive Location Picker */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-bold text-slate-700">
                  <MapPin className="h-4 w-4 text-[#087e78]" />
                  Click map to pin issue location
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {latitude.toFixed(4)}, {longitude.toFixed(4)}
                </span>
              </div>
              <div className="h-64 overflow-hidden rounded-lg border border-slate-200">
                <CivicMap
                  complaints={complaints.filter((c) => c.district === district)}
                  district={district}
                  taluk={taluk}
                  showExactCoordinates
                  pickedLocation={{ lat: latitude, lng: longitude }}
                  onPick={(lat, lng) => {
                    setLatitude(lat);
                    setLongitude(lng);
                  }}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Privacy protection: exact coordinates are visible only to authorized civic staff; public maps show generalized area markers.
              </p>
            </div>

            {/* Photo Upload */}
            <div>
              <span className="block text-xs font-bold text-slate-600">
                Attach issue photograph <span className="font-normal text-slate-400">(optional)</span>
              </span>
              <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#087e78]/40 bg-[#f7fbfa] p-5 text-center transition hover:border-[#087e78]">
                <Upload className="h-5 w-5 text-[#087e78]" />
                <b className="text-xs font-bold text-slate-700">
                  Click to upload issue photo
                </b>
                <span className="text-[11px] text-slate-400">
                  JPG, PNG or WEBP · Max 5 MB
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {photoPreview && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-slate-200 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoPreview}
                    alt="Selected issue evidence"
                    className="h-14 w-16 rounded-md object-cover"
                  />
                  <div className="flex-1 text-xs text-slate-600">
                    {photoFile?.name || 'Attached photograph'}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview('');
                    }}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:border-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#087e78] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#066a65]"
              >
                Review & submit <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </section>

        <aside className="h-fit space-y-4 rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#e8f5f2] text-[#087e78]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="font-display text-sm font-extrabold text-[#172b3a]">
            Submission guidelines
          </h3>
          <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed text-slate-600">
            <li>Select the accurate district, taluk, and map pin.</li>
            <li>Upload a clear photo showing the civic issue.</li>
            <li>Avoid including private phone numbers or Aadhaar/personal IDs in descriptions.</li>
            <li>
              <b>Not for emergencies:</b> call 112 / 100 / 101 / 108 for urgent hazards.
            </li>
          </ul>
          <div className="rounded-xl bg-[#f4f8f7] p-3.5 text-xs text-slate-600">
            <b className="block text-[#172b3a]">What happens next?</b>
            <p className="mt-1 leading-relaxed text-slate-500">
              Your report receives a unique <code>CC-YYYY-NNNNN</code> tracking ID, routes to the relevant department, and sends live status notifications.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Complaint Submission"
        message={`Submit "${title}" under ${category} for ${area}, ${taluk} (${district} district)?`}
        confirmLabel="Submit complaint"
        loading={submitting}
        onConfirm={() => void handleConfirmedSubmit()}
        onCancel={() => setConfirmOpen(false)}
      />
    </AppShell>
  );
}
