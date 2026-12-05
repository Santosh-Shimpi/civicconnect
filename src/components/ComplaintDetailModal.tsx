import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
  Star,
  ThumbsUp,
  Upload,
  X,
} from 'lucide-react';
import type { Complaint, Priority, Status } from '@/lib/types';
import { useCivic } from './CivicProvider';
import { PriorityBadge, StatusPill } from './ui';
import { ConfirmDialog } from './ConfirmDialog';
import { canReopenComplaint, isStaffRole } from '@/lib/auth-helpers';
import { isComplaintOverdue } from '@/lib/analytics';
import { PRIORITY_VALUES, STATUS_VALUES } from '@/lib/validation';

export function ComplaintDetailModal({
  complaint,
  onClose,
}: {
  complaint: Complaint | null;
  onClose: () => void;
}) {
  if (!complaint) return null;
  return (
    <ComplaintDetailModalContent
      key={complaint.id}
      complaint={complaint}
      onClose={onClose}
    />
  );
}

function ComplaintDetailModalContent({
  complaint,
  onClose,
}: {
  complaint: Complaint;
  onClose: () => void;
}) {
  const {
    auth,
    departments,
    officers,
    userVotes,
    toggleVote,
    addComment,
    submitFeedback,
    reopenComplaint,
    updateComplaintAdmin,
    showToast,
  } = useCivic();

  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [commentBusy, setCommentBusy] = useState(false);

  const [rating, setRating] = useState(5);
  const [fbComment, setFbComment] = useState('');
  const [fbSatisfied, setFbSatisfied] = useState(true);
  const [fbBusy, setFbBusy] = useState(false);

  const [reopenReason, setReopenReason] = useState('');
  const [reopenConfirmOpen, setReopenConfirmOpen] = useState(false);
  const [reopenBusy, setReopenBusy] = useState(false);

  const [adminStatus, setAdminStatus] = useState<Status>(complaint.status);
  const [adminPriority, setAdminPriority] = useState<Priority>(complaint.priority);
  const [adminDeptId, setAdminDeptId] = useState<string>(
    complaint.department_id || ''
  );
  const [adminOfficerId, setAdminOfficerId] = useState<string>(
    complaint.assigned_officer_id || ''
  );
  const [adminNote, setAdminNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState(
    complaint.rejection_reason || ''
  );
  const [resolutionNote, setResolutionNote] = useState(
    complaint.resolution_note || ''
  );
  const [verifyResolution, setVerifyResolution] = useState(
    Boolean(complaint.resolution_verified_at)
  );
  const [resFile, setResFile] = useState<File | null>(null);
  const [resPreview, setResPreview] = useState<string>('');
  const [adminBusy, setAdminBusy] = useState(false);

  const staff = isStaffRole(auth.role);
  const isOwner = Boolean(
    auth.userId &&
      (complaint.citizen_id === auth.userId ||
        (auth.profile?.email && complaint.citizenEmail === auth.profile.email))
  );
  const hasVoted = userVotes.includes(complaint.id);
  const overdue = isComplaintOverdue(complaint);
  const reopenEligibility = canReopenComplaint({
    status: complaint.status,
    resolvedAt: complaint.resolvedAt,
    reopenCount: complaint.reopen_count,
    isOwner,
  });

  const visibleComments = (complaint.comments || []).filter(
    (c) => !c.is_internal || staff
  );

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setCommentBusy(true);
    const res = await addComment(complaint.id, commentText.trim(), isInternal);
    setCommentBusy(false);
    if (res.ok) {
      setCommentText('');
      setIsInternal(false);
      showToast('Comment posted.');
    } else {
      showToast(res.error || 'Could not post comment.');
    }
  };

  const handleFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setFbBusy(true);
    const res = await submitFeedback(
      complaint.id,
      rating,
      fbComment.trim(),
      fbSatisfied
    );
    setFbBusy(false);
    if (res.ok) {
      showToast('Thank you for your resolution feedback.');
    } else {
      showToast(res.error || 'Could not submit feedback.');
    }
  };

  const handleReopen = async () => {
    if (reopenReason.trim().length < 10) {
      showToast('Please provide at least 10 characters explaining why to reopen.');
      return;
    }
    setReopenBusy(true);
    const res = await reopenComplaint(complaint.id, reopenReason.trim());
    setReopenBusy(false);
    setReopenConfirmOpen(false);
    if (res.ok) {
      setReopenReason('');
      showToast(`${complaint.complaint_number} reopened for review.`);
    } else {
      showToast(res.error || 'Could not reopen complaint.');
    }
  };

  const handleAdminSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminBusy(true);
    const res = await updateComplaintAdmin(complaint.id, {
      status: adminStatus,
      priority: adminPriority,
      department_id: adminDeptId || null,
      assigned_officer_id: adminOfficerId || null,
      note: adminNote.trim() || undefined,
      rejection_reason:
        adminStatus === 'Rejected' ? rejectionReason.trim() : null,
      resolution_note: resolutionNote.trim() || null,
      verify_resolution: verifyResolution,
      resolutionImageFile: resFile,
      resolutionImageDataUrl: resPreview || undefined,
    });
    setAdminBusy(false);
    if (res.ok) {
      setAdminNote('');
      showToast(`${complaint.complaint_number} updated successfully.`);
      onClose();
    } else {
      showToast(res.error || 'Update failed.');
    }
  };

  const beforeImage =
    complaint.image ||
    complaint.images?.find((i) => i.image_type === 'before')?.signed_url;
  const afterImage =
    complaint.resolutionImage ||
    complaint.images?.find((i) => i.image_type === 'after')?.signed_url;

  return (
    <div
      className="fixed inset-0 z-200 flex items-center justify-center bg-[#142d3c]/50 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-detail-title"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold tracking-wider text-[#087e78]">
                {complaint.complaint_number || complaint.id}
              </span>
              <StatusPill status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
              {overdue && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                  <Clock className="h-3 w-3" /> Overdue SLA
                </span>
              )}
            </div>
            <h2
              id="complaint-detail-title"
              className="mt-2 font-display text-lg font-extrabold text-[#172b3a] sm:text-xl"
            >
              {complaint.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-slate-700"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          {complaint.description}
        </p>

        {/* Evidence Photos */}
        {(beforeImage || afterImage) && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {beforeImage && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="bg-slate-50 px-3 py-1.5 text-[10px] font-bold text-slate-500">
                  Reported Issue Photo
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={beforeImage}
                  alt="Reported civic issue evidence"
                  className="h-44 w-full object-cover"
                />
              </div>
            )}
            {afterImage && (
              <div className="overflow-hidden rounded-xl border border-emerald-200">
                <div className="bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">
                  Resolution Verification Photo
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={afterImage}
                  alt="Resolved civic issue verification"
                  className="h-44 w-full object-cover"
                />
              </div>
            )}
          </div>
        )}

        {/* Metadata Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 sm:grid-cols-3">
          <div>
            <small className="block text-[10px] text-slate-400">Category</small>
            <b className="text-xs font-semibold text-slate-700">{complaint.category}</b>
          </div>
          <div>
            <small className="block text-[10px] text-slate-400">Location</small>
            <b className="text-xs font-semibold text-slate-700">
              {complaint.area}, {complaint.taluk}, {complaint.district}
            </b>
          </div>
          <div>
            <small className="block text-[10px] text-slate-400">Department</small>
            <b className="text-xs font-semibold text-slate-700">
              {complaint.department}
            </b>
          </div>
          <div>
            <small className="block text-[10px] text-slate-400">Assigned Officer</small>
            <b className="text-xs font-semibold text-slate-700">
              {complaint.assigned_officer_name || 'Pending assignment'}
            </b>
          </div>
          <div>
            <small className="block text-[10px] text-slate-400">Submitted</small>
            <b className="text-xs font-semibold text-slate-700">
              {new Date(complaint.createdAt).toLocaleDateString('en-IN')}
            </b>
          </div>
          <div>
            <small className="block text-[10px] text-slate-400">
              {staff || isOwner ? 'Coordinates (Authorized)' : 'Public Map Area'}
            </small>
            <b className="text-xs font-semibold text-slate-700">
              {staff || isOwner
                ? `${complaint.latitude.toFixed(4)}, ${complaint.longitude.toFixed(4)}`
                : `${complaint.public_latitude.toFixed(2)}, ${complaint.public_longitude.toFixed(2)} (approx.)`}
            </b>
          </div>
        </div>

        {complaint.rejection_reason && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <b className="block">Rejection reason</b>
              <span>{complaint.rejection_reason}</span>
            </div>
          </div>
        )}

        {complaint.resolution_note && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <b className="block">
                Resolution notes{' '}
                {complaint.resolution_verified_at && '· Verified'}
              </b>
              <span>{complaint.resolution_note}</span>
            </div>
          </div>
        )}

        {/* Community Voting */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-slate-100 py-3">
          <div className="text-xs text-slate-500">
            Community support helps prioritize civic repairs.
          </div>
          <button
            type="button"
            onClick={() => void toggleVote(complaint.id)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
              hasVoted
                ? 'border-[#087e78] bg-[#eaf5f3] text-[#087e78]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-[#087e78]'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            {hasVoted ? 'Supported' : 'Support this issue'} · {complaint.votes}
          </button>
        </div>

        {/* Status Timeline */}
        <div className="mt-4">
          <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Complaint Timeline
          </h3>
          <div className="mt-2.5 space-y-2 border-l-2 border-emerald-100 pl-3.5">
            {complaint.updates.map((u, idx) => (
              <div key={idx} className="relative text-xs text-slate-600">
                <span className="absolute -left-[19px] top-1.5 h-2 w-2 rounded-full bg-[#087e78] ring-4 ring-white" />
                {u}
              </div>
            ))}
          </div>
        </div>

        {/* Eligible Complaint Reopening */}
        {reopenEligibility.eligible && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
              <RotateCcw className="h-4 w-4" />
              Issue not actually fixed? Reopen this complaint
            </div>
            <p className="mt-1 text-[11px] text-amber-800">
              Eligible within 14 days of resolution (up to 2 times).
            </p>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={reopenReason}
                onChange={(e) => setReopenReason(e.target.value)}
                placeholder="Explain why the issue persists…"
                className="flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#087e78]"
              />
              <button
                type="button"
                onClick={() => setReopenConfirmOpen(true)}
                className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
              >
                Reopen complaint
              </button>
            </div>
          </div>
        )}

        {/* Resolution Feedback */}
        {complaint.status === 'Resolved' && (isOwner || complaint.feedback) && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Resolution Feedback
            </h3>
            {complaint.feedback ? (
              <div className="mt-2 text-xs text-slate-700">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < complaint.feedback!.rating ? 'fill-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                  <span className="ml-2 font-bold text-slate-700">
                    {complaint.feedback.rating}/5
                  </span>
                </div>
                {complaint.feedback.comment && (
                  <p className="mt-1.5 text-slate-600">{complaint.feedback.comment}</p>
                )}
              </div>
            ) : (
              <form onSubmit={handleFeedback} className="mt-3 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">Rating:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-0.5"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          n <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={fbSatisfied}
                    onChange={(e) => setFbSatisfied(e.target.checked)}
                  />
                  The civic issue was resolved satisfactorily
                </label>
                <textarea
                  rows={2}
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder="Share optional feedback on response quality…"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#087e78]"
                />
                <button
                  type="submit"
                  disabled={fbBusy}
                  className="rounded-lg bg-[#087e78] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#066a65] disabled:opacity-50"
                >
                  {fbBusy ? 'Submitting…' : 'Submit feedback'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Comments */}
        <div className="mt-5">
          <h3 className="flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-slate-500">
            <MessageSquare className="h-3.5 w-3.5" /> Comments ({visibleComments.length})
          </h3>
          <div className="mt-2.5 space-y-2">
            {visibleComments.length === 0 ? (
              <p className="text-xs text-slate-400">No comments yet.</p>
            ) : (
              visibleComments.map((c) => (
                <div
                  key={c.id}
                  className={`rounded-xl border p-3 text-xs ${
                    c.is_internal
                      ? 'border-amber-200 bg-amber-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-slate-700">
                      {c.author_name || 'Civic User'}
                      {c.is_internal && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          <Lock className="h-2.5 w-2.5" /> Internal note
                        </span>
                      )}
                    </b>
                    <small className="text-[10px] text-slate-400">
                      {new Date(c.created_at).toLocaleString('en-IN')}
                    </small>
                  </div>
                  <p className="mt-1 text-slate-600">{c.message}</p>
                </div>
              ))
            )}
          </div>

          {(auth.profile || auth.isDemoMode) && (
            <form onSubmit={handleComment} className="mt-3 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a public update or question…"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#087e78]"
                />
                <button
                  type="submit"
                  disabled={commentBusy || !commentText.trim()}
                  className="rounded-lg bg-[#173b4c] px-4 py-2 text-xs font-bold text-white hover:bg-[#102935] disabled:opacity-50"
                >
                  {commentBusy ? 'Posting…' : 'Post'}
                </button>
              </div>
              {staff && (
                <label className="flex items-center gap-2 text-[11px] text-slate-500">
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                  />
                  Mark as internal staff note (hidden from citizens)
                </label>
              )}
            </form>
          )}
        </div>

        {/* Staff / Admin Action Panel */}
        {staff && (
          <form
            onSubmit={handleAdminSave}
            className="mt-6 space-y-3 rounded-xl border border-[#087e78]/25 bg-[#f4faf9] p-4"
          >
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#087e78]">
              <ShieldCheck className="h-4 w-4" />
              Administrator &amp; Officer Actions
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-600">
                Status
                <select
                  value={adminStatus}
                  onChange={(e) => setAdminStatus(e.target.value as Status)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  {STATUS_VALUES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-600">
                Priority
                <select
                  value={adminPriority}
                  onChange={(e) => setAdminPriority(e.target.value as Priority)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  {PRIORITY_VALUES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-600">
                Department
                <select
                  value={adminDeptId}
                  onChange={(e) => setAdminDeptId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <option value="">Unchanged ({complaint.department})</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-slate-600">
                Assign Officer
                <select
                  value={adminOfficerId}
                  onChange={(e) => setAdminOfficerId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                >
                  <option value="">Unassigned</option>
                  {officers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.full_name || o.employee_code} ({o.department_name || 'Dept'})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {adminStatus === 'Rejected' && (
              <label className="block text-xs font-semibold text-slate-600">
                Rejection Reason *
                <input
                  type="text"
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Provide official reason for rejection…"
                  className="mt-1 w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs"
                />
              </label>
            )}

            {adminStatus === 'Resolved' && (
              <div className="space-y-2 rounded-lg border border-emerald-200 bg-white p-3">
                <label className="block text-xs font-semibold text-slate-600">
                  Resolution Summary
                  <textarea
                    rows={2}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder="Describe repair work completed…"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                  <input
                    type="checkbox"
                    checked={verifyResolution}
                    onChange={(e) => setVerifyResolution(e.target.checked)}
                  />
                  Mark resolution as inspected &amp; verified
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-[#087e78]">
                  <Upload className="h-3.5 w-3.5 text-[#087e78]" />
                  <span>{resFile ? resFile.name : 'Attach after-repair photo (optional)'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setResFile(f);
                      const reader = new FileReader();
                      reader.onload = () => setResPreview(String(reader.result));
                      reader.readAsDataURL(f);
                    }}
                  />
                </label>
              </div>
            )}

            <label className="block text-xs font-semibold text-slate-600">
              Timeline / Status Note
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Optional note added to complaint history…"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={adminBusy}
                className="rounded-lg bg-[#087e78] px-4 py-2 text-xs font-bold text-white hover:bg-[#066a65] disabled:opacity-50"
              >
                {adminBusy ? 'Saving…' : 'Save administrative update'}
              </button>
            </div>
          </form>
        )}
      </div>

      <ConfirmDialog
        open={reopenConfirmOpen}
        title="Confirm Complaint Reopening"
        message={`Are you sure you want to reopen ${complaint.complaint_number}? It will return to active review and notify the assigned department.`}
        confirmLabel="Yes, reopen issue"
        loading={reopenBusy}
        onConfirm={() => void handleReopen()}
        onCancel={() => setReopenConfirmOpen(false)}
      />
    </div>
  );
}