
'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  ActivityLogRecord,
  Complaint,
  ComplaintComment,
  Department,
  FeedbackRecord,
  NotificationRecord,
  Officer,
  Priority,
  Profile,
  Status,
  UserRole,
} from '@/lib/types';
import {
  defaultDemoProfile,
  loadActivityLogs,
  loadComplaints,
  loadDemoProfile,
  loadDepartments,
  loadNotifications,
  loadOfficers,
  loadUserVotes,
  nextComplaintId,
  saveActivityLogs,
  saveComplaints,
  saveDemoProfile,
  saveDepartments,
  saveNotifications,
  saveOfficers,
  toggleUserVote,
} from '@/lib/store';
import {
  seedActivityLogs,
  seedComplaints,
  seedDepartments,
  seedNotifications,
  seedOfficers,
} from '@/lib/data';
import { departmentsByCategory } from '@/lib/karnataka-data';
import { maskPublicCoordinates } from '@/lib/geo-privacy';
import { isLocalPreviewModeEnabled, isStaffRole } from '@/lib/auth-helpers';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

export interface AuthState {
  loading: boolean;
  isLiveMode: boolean;
  isDemoMode: boolean;
  userId: string | null;
  role: UserRole | null;
  profile: Profile | null;
}

interface CivicContextValue {
  auth: AuthState;
  complaints: Complaint[];
  departments: Department[];
  officers: Officer[];
  notifications: NotificationRecord[];
  activityLogs: ActivityLogRecord[];
  userVotes: string[];
  selectedDistrict: string;
  setSelectedDistrict: (district: string) => void;
  toast: string;
  showToast: (msg: string) => void;
  refreshAll: () => Promise<void>;
  switchDemoWorkspace: (role: 'citizen' | 'super_admin' | 'department_admin' | 'officer') => void;
  signOut: () => Promise<void>;
  createComplaint: (input: {
    title: string;
    description: string;
    category: Complaint['category'];
    priority: Priority;
    district: string;
    taluk: string;
    area: string;
    latitude: number;
    longitude: number;
    imageDataUrl?: string;
    imageFile?: File | null;
  }) => Promise<{ ok: boolean; complaint?: Complaint; error?: string }>;
  updateComplaintAdmin: (
    id: string,
    payload: {
      status?: Status;
      priority?: Priority;
      department_id?: string | null;
      assigned_officer_id?: string | null;
      note?: string;
      rejection_reason?: string | null;
      resolution_note?: string | null;
      verify_resolution?: boolean;
      resolutionImageFile?: File | null;
      resolutionImageDataUrl?: string;
      due_at?: string | null;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  reopenComplaint: (id: string, reason: string) => Promise<{ ok: boolean; error?: string }>;
  toggleVote: (id: string) => Promise<void>;
  addComment: (
    complaintId: string,
    message: string,
    isInternal?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  submitFeedback: (
    complaintId: string,
    rating: number,
    comment: string,
    wasSatisfied: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  markNotificationRead: (id?: string) => Promise<void>;
  updateProfile: (data: {
    full_name: string;
    phone?: string | null;
    district: string;
    taluk?: string | null;
    locality?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  saveDepartmentItem: (
    dept: Omit<Department, 'id' | 'created_at'> & { id?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  saveOfficerItem: (
    officer: {
      email: string;
      department_id: string;
      employee_code: string;
      designation: string;
      district: string;
      taluk?: string | null;
      role: 'officer' | 'department_admin';
      full_name?: string;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
}

const CivicContext = createContext<CivicContextValue | null>(null);

export function CivicProvider({ children }: { children: React.ReactNode }) {
  const isDemoMode = isLocalPreviewModeEnabled();
  const isLiveMode = !isDemoMode;

  const [hydrated, setHydrated] = useState(false);
  const [complaints, setComplaints] = useState<Complaint[]>(seedComplaints);
  const [departments, setDepartments] = useState<Department[]>(seedDepartments);
  const [officers, setOfficers] = useState<Officer[]>(seedOfficers);
  const [notifications, setNotifications] =
    useState<NotificationRecord[]>(seedNotifications);
  const [activityLogs, setActivityLogs] =
    useState<ActivityLogRecord[]>(seedActivityLogs);
  const [userVotes, setUserVotes] = useState<string[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState('Raichur');
  const [toast, setToast] = useState('');

  const [auth, setAuth] = useState<AuthState>({
    loading: isLiveMode,
    isLiveMode,
    isDemoMode,
    userId: isDemoMode ? defaultDemoProfile.id : null,
    role: isDemoMode ? 'citizen' : null,
    profile: isDemoMode ? defaultDemoProfile : null,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3600);
  }, []);

  const refreshLive = useCallback(async () => {
    try {
      const [meRes, compRes, deptRes] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }),
        fetch('/api/complaints', { cache: 'no-store' }),
        fetch('/api/departments', { cache: 'no-store' }),
      ]);

      let currentProfile: Profile | null = null;
      if (meRes.ok) {
        const meJson = await meRes.json();
        currentProfile = meJson.profile ?? null;
        setAuth({
          loading: false,
          isLiveMode: true,
          isDemoMode: false,
          userId: currentProfile?.id ?? null,
          role: currentProfile?.role ?? null,
          profile: currentProfile,
        });
        if (currentProfile?.district) {
          setSelectedDistrict(currentProfile.district);
        }
      } else {
        setAuth({
          loading: false,
          isLiveMode: true,
          isDemoMode: false,
          userId: null,
          role: null,
          profile: null,
        });
      }

      if (compRes.ok) {
        const compJson = await compRes.json();
        setComplaints(compJson.complaints ?? []);
        setUserVotes(compJson.userVotes ?? []);
      }

      if (deptRes.ok) {
        const deptJson = await deptRes.json();
        setDepartments(deptJson.departments ?? []);
      }

      if (currentProfile) {
        const notifRes = await fetch('/api/notifications', { cache: 'no-store' });
        if (notifRes.ok) {
          const notifJson = await notifRes.json();
          setNotifications(notifJson.notifications ?? []);
        }

        if (isStaffRole(currentProfile.role)) {
          const [offRes, logRes] = await Promise.all([
            fetch('/api/admin/officers', { cache: 'no-store' }),
            fetch('/api/admin/logs', { cache: 'no-store' }),
          ]);
          if (offRes.ok) {
            const offJson = await offRes.json();
            setOfficers(offJson.officers ?? []);
          }
          if (logRes.ok) {
            const logJson = await logRes.json();
            setActivityLogs(logJson.logs ?? []);
          }
        }
      } else {
        setNotifications([]);
        setOfficers([]);
        setActivityLogs([]);
      }
    } catch {
      setAuth((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (!active) return;
      if (isDemoMode) {
        const prof = loadDemoProfile();
        setComplaints(loadComplaints());
        setDepartments(loadDepartments());
        setOfficers(loadOfficers());
        setNotifications(loadNotifications());
        setActivityLogs(loadActivityLogs());
        setUserVotes(loadUserVotes(prof.id));
        setAuth({
          loading: false,
          isLiveMode: false,
          isDemoMode: true,
          userId: prof.id,
          role: prof.role,
          profile: prof,
        });
        setHydrated(true);
      } else {
        await refreshLive();
        if (active) setHydrated(true);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [isDemoMode, refreshLive]);

  const refreshAll = useCallback(async () => {
    if (isDemoMode) {
      const prof = loadDemoProfile();
      setComplaints(loadComplaints());
      setDepartments(loadDepartments());
      setOfficers(loadOfficers());
      setNotifications(loadNotifications());
      setActivityLogs(loadActivityLogs());
      setUserVotes(loadUserVotes(prof.id));
      return;
    }
    await refreshLive();
  }, [isDemoMode, refreshLive]);

  const switchDemoWorkspace = useCallback(
    (role: 'citizen' | 'super_admin' | 'department_admin' | 'officer') => {
      if (!isDemoMode) {
        showToast('Demo switching is disabled in live Supabase mode.');
        return;
      }
      const profiles: Record<string, Profile> = {
        citizen: {
          ...defaultDemoProfile,
          id: 'demo-citizen-1',
          full_name: 'Demo Citizen',
          email: 'citizen@demo.com',
          role: 'citizen',
        },
        officer: {
          ...defaultDemoProfile,
          id: 'demo-officer-1',
          full_name: 'Ramesh Kulkarni',
          email: 'ramesh.roads@raichur.civic.demo',
          role: 'officer',
        },
        department_admin: {
          ...defaultDemoProfile,
          id: 'demo-dept-admin-1',
          full_name: 'Department Admin (Roads)',
          email: 'deptadmin@civicconnect.demo',
          role: 'department_admin',
        },
        super_admin: {
          ...defaultDemoProfile,
          id: 'demo-admin-1',
          full_name: 'Civic Super Administrator',
          email: 'admin@civicconnect.demo',
          role: 'super_admin',
        },
      };
      const nextProfile = profiles[role];
      saveDemoProfile(nextProfile);
      setAuth({
        loading: false,
        isLiveMode: false,
        isDemoMode: true,
        userId: nextProfile.id,
        role: nextProfile.role,
        profile: nextProfile,
      });
      setUserVotes(loadUserVotes(nextProfile.id));
      showToast(`Switched preview workspace to ${nextProfile.full_name}.`);
    },
    [isDemoMode, showToast]
  );

  const signOut = useCallback(async () => {
    if (isDemoMode) {
      switchDemoWorkspace('citizen');
      return;
    }
    const client = createBrowserSupabaseClient();
    await client?.auth.signOut();
    setAuth({
      loading: false,
      isLiveMode: true,
      isDemoMode: false,
      userId: null,
      role: null,
      profile: null,
    });
    await refreshLive();
    showToast('Signed out successfully.');
  }, [isDemoMode, refreshLive, showToast, switchDemoWorkspace]);

  const createComplaint: CivicContextValue['createComplaint'] = useCallback(
    async (input) => {
      if (isDemoMode) {
        const id = nextComplaintId();
        const deptName = departmentsByCategory[input.category];
        const dept = departments.find((d) => d.name === deptName);
        const slaHours = dept?.sla_hours ?? 72;
        const masked = maskPublicCoordinates(input.latitude, input.longitude, id);
        const nowIso = new Date().toISOString();
        const newItem: Complaint = {
          id,
          complaint_number: id,
          citizen_id: auth.userId || 'demo-citizen-1',
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category,
          status: 'Submitted',
          priority: input.priority,
          district: input.district,
          taluk: input.taluk,
          area: input.area.trim(),
          department: deptName,
          department_id: dept?.id ?? null,
          citizen: auth.profile?.full_name || 'Demo Citizen',
          citizenEmail: auth.profile?.email || 'citizen@demo.com',
          votes: 0,
          latitude: input.latitude,
          longitude: input.longitude,
          public_latitude: masked.publicLatitude,
          public_longitude: masked.publicLongitude,
          is_public: true,
          due_at: new Date(Date.now() + slaHours * 3600000).toISOString(),
          createdAt: nowIso,
          updatedAt: nowIso,
          reopen_count: 0,
          ...(input.imageDataUrl ? { image: input.imageDataUrl } : {}),
          updates: [`Complaint submitted (${nowIso.slice(0, 10)})`],
        };
        const updated = [newItem, ...complaints];
        setComplaints(updated);
        saveComplaints(updated);

        const nextNotif: NotificationRecord = {
          id: `notif-${Date.now()}`,
          user_id: auth.userId || 'demo-citizen-1',
          complaint_id: id,
          title: 'Complaint registered',
          message: `Your grievance ${id} has been submitted to ${deptName}.`,
          type: 'status',
          is_read: false,
          created_at: nowIso,
        };
        const nextNotifs = [nextNotif, ...notifications];
        setNotifications(nextNotifs);
        saveNotifications(nextNotifs);

        return { ok: true, complaint: newItem };
      }

      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: input.title,
          description: input.description,
          category: input.category,
          priority: input.priority,
          district: input.district,
          taluk: input.taluk,
          area: input.area,
          latitude: input.latitude,
          longitude: input.longitude,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || 'Failed to submit complaint.' };
      }

      const created: Complaint = json.complaint;
      if (input.imageFile && created?.id) {
        const fd = new FormData();
        fd.append('file', input.imageFile);
        fd.append('image_type', 'before');
        await fetch(`/api/complaints/${created.id}/images`, {
          method: 'POST',
          body: fd,
        });
      }

      await refreshLive();
      return { ok: true, complaint: created };
    },
    [auth.profile, auth.userId, complaints, departments, isDemoMode, notifications, refreshLive]
  );

  const updateComplaintAdmin: CivicContextValue['updateComplaintAdmin'] = useCallback(
    async (id, payload) => {
      if (isDemoMode) {
        if (!isStaffRole(auth.role)) {
          return { ok: false, error: 'Administrator or officer access required.' };
        }
        const target = complaints.find((c) => c.id === id);
        if (!target) return { ok: false, error: 'Complaint not found.' };

        const deptObj = payload.department_id
          ? departments.find((d) => d.id === payload.department_id)
          : undefined;
        const offObj = payload.assigned_officer_id
          ? officers.find((o) => o.id === payload.assigned_officer_id)
          : undefined;

        const nextStatus = payload.status ?? target.status;
        const nowIso = new Date().toISOString();
        const updates = [...target.updates];
        if (payload.status && payload.status !== target.status) {
          updates.push(
            `Status updated to ${payload.status}${payload.note ? ` — ${payload.note}` : ''}`
          );
        } else if (payload.note) {
          updates.push(payload.note);
        }
        if (offObj && offObj.id !== target.assigned_officer_id) {
          updates.push(`Assigned to ${offObj.full_name || offObj.employee_code}`);
        }

        const nextList = complaints.map((c) =>
          c.id === id
            ? {
                ...c,
                status: nextStatus,
                priority: payload.priority ?? c.priority,
                department_id:
                  payload.department_id !== undefined
                    ? payload.department_id
                    : c.department_id,
                department: deptObj?.name ?? c.department,
                assigned_officer_id:
                  payload.assigned_officer_id !== undefined
                    ? payload.assigned_officer_id
                    : c.assigned_officer_id,
                assigned_officer_name:
                  payload.assigned_officer_id === null
                    ? null
                    : offObj?.full_name ?? c.assigned_officer_name,
                rejection_reason:
                  payload.rejection_reason !== undefined
                    ? payload.rejection_reason
                    : c.rejection_reason,
                resolution_note:
                  payload.resolution_note !== undefined
                    ? payload.resolution_note
                    : c.resolution_note,
                resolution_verified_at: payload.verify_resolution
                  ? nowIso
                  : c.resolution_verified_at,
                resolution_verified_by: payload.verify_resolution
                  ? auth.userId
                  : c.resolution_verified_by,
                resolutionImage:
                  payload.resolutionImageDataUrl ?? c.resolutionImage,
                due_at: payload.due_at !== undefined ? payload.due_at : c.due_at,
                updatedAt: nowIso,
                resolvedAt:
                  nextStatus === 'Resolved' ? c.resolvedAt || nowIso : c.resolvedAt,
                updates,
              }
            : c
        );
        setComplaints(nextList);
        saveComplaints(nextList);

        const nextNotif: NotificationRecord = {
          id: `notif-${Date.now()}`,
          user_id: target.citizen_id || 'demo-citizen-1',
          complaint_id: id,
          title: `Complaint ${nextStatus}`,
          message: `${id} was updated to ${nextStatus}.`,
          type: 'status',
          is_read: false,
          created_at: nowIso,
        };
        const nextNotifs = [nextNotif, ...notifications];
        setNotifications(nextNotifs);
        saveNotifications(nextNotifs);

        const logEntry: ActivityLogRecord = {
          id: `log-${Date.now()}`,
          admin_id: auth.userId || 'demo-admin-1',
          admin_name: auth.profile?.full_name || 'Civic Administrator',
          action: payload.verify_resolution
            ? 'VERIFY_RESOLUTION'
            : payload.assigned_officer_id
              ? 'ASSIGN_COMPLAINT'
              : 'UPDATE_COMPLAINT',
          entity_type: 'complaint',
          entity_id: id,
          details: { status: nextStatus, priority: payload.priority, note: payload.note },
          created_at: nowIso,
        };
        const nextLogs = [logEntry, ...activityLogs];
        setActivityLogs(nextLogs);
        saveActivityLogs(nextLogs);

        return { ok: true };
      }

      const res = await fetch(`/api/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: payload.status,
          priority: payload.priority,
          department_id: payload.department_id,
          assigned_officer_id: payload.assigned_officer_id,
          note: payload.note,
          rejection_reason: payload.rejection_reason,
          resolution_note: payload.resolution_note,
          verify_resolution: payload.verify_resolution,
          due_at: payload.due_at,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || 'Update failed.' };
      }
      if (payload.resolutionImageFile) {
        const fd = new FormData();
        fd.append('file', payload.resolutionImageFile);
        fd.append('image_type', 'after');
        await fetch(`/api/complaints/${id}/images`, {
          method: 'POST',
          body: fd,
        });
      }
      await refreshLive();
      return { ok: true };
    },
    [
      activityLogs,
      auth.profile,
      auth.role,
      auth.userId,
      complaints,
      departments,
      isDemoMode,
      notifications,
      officers,
      refreshLive,
    ]
  );

  const reopenComplaint: CivicContextValue['reopenComplaint'] = useCallback(
    async (id, reason) => {
      if (isDemoMode) {
        const nowIso = new Date().toISOString();
        const nextList = complaints.map((c) =>
          c.id === id
            ? {
                ...c,
                status: 'Reopened' as Status,
                reopen_count: (c.reopen_count ?? 0) + 1,
                reopen_reason: reason,
                updatedAt: nowIso,
                updates: [...c.updates, `Reopened by citizen: ${reason}`],
              }
            : c
        );
        setComplaints(nextList);
        saveComplaints(nextList);
        return { ok: true };
      }

      const res = await fetch(`/api/complaints/${id}/reopen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json.error || 'Could not reopen complaint.' };
      await refreshLive();
      return { ok: true };
    },
    [complaints, isDemoMode, refreshLive]
  );

  const toggleVote = useCallback(
    async (id: string) => {
      if (isDemoMode) {
        const userKey = auth.userId || 'demo-citizen-1';
        const res = toggleUserVote(userKey, id);
        setComplaints(res.complaints);
        setUserVotes(loadUserVotes(userKey));
        showToast(res.voted ? 'Support vote recorded.' : 'Support vote removed.');
        return;
      }

      const res = await fetch(`/api/complaints/${id}/vote`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Please sign in to support issues.');
        return;
      }
      await refreshLive();
      showToast(json.voted ? 'Support vote recorded.' : 'Support vote removed.');
    },
    [auth.userId, isDemoMode, refreshLive, showToast]
  );

  const addComment: CivicContextValue['addComment'] = useCallback(
    async (complaintId, message, isInternal = false) => {
      if (isDemoMode) {
        const nowIso = new Date().toISOString();
        const cmt: ComplaintComment = {
          id: `cmt-${Date.now()}`,
          complaint_id: complaintId,
          author_id: auth.userId || 'demo-citizen-1',
          author_name: auth.profile?.full_name || 'Demo Citizen',
          author_role: auth.role || 'citizen',
          message,
          is_internal: isInternal && isStaffRole(auth.role),
          created_at: nowIso,
        };
        const nextList = complaints.map((c) =>
          c.id === complaintId
            ? { ...c, comments: [...(c.comments || []), cmt] }
            : c
        );
        setComplaints(nextList);
        saveComplaints(nextList);
        return { ok: true };
      }

      const res = await fetch(`/api/complaints/${complaintId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, is_internal: isInternal }),
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json.error || 'Failed to add comment.' };
      await refreshLive();
      return { ok: true };
    },
    [auth.profile, auth.role, auth.userId, complaints, isDemoMode, refreshLive]
  );

  const submitFeedback: CivicContextValue['submitFeedback'] = useCallback(
    async (complaintId, rating, comment, wasSatisfied) => {
      if (isDemoMode) {
        const fb: FeedbackRecord = {
          id: `fb-${Date.now()}`,
          complaint_id: complaintId,
          citizen_id: auth.userId || 'demo-citizen-1',
          rating,
          comment,
          was_resolved_satisfactorily: wasSatisfied,
          created_at: new Date().toISOString(),
        };
        const nextList = complaints.map((c) =>
          c.id === complaintId ? { ...c, feedback: fb } : c
        );
        setComplaints(nextList);
        saveComplaints(nextList);
        return { ok: true };
      }

      const res = await fetch(`/api/complaints/${complaintId}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          comment,
          was_resolved_satisfactorily: wasSatisfied,
        }),
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json.error || 'Failed to save feedback.' };
      await refreshLive();
      return { ok: true };
    },
    [auth.userId, complaints, isDemoMode, refreshLive]
  );

  const markNotificationRead = useCallback(
    async (id?: string) => {
      if (isDemoMode) {
        const next = notifications.map((n) =>
          !id || n.id === id ? { ...n, is_read: true } : n
        );
        setNotifications(next);
        saveNotifications(next);
        return;
      }
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(id ? { id } : { markAll: true }),
      });
      await refreshLive();
    },
    [isDemoMode, notifications, refreshLive]
  );

  const updateProfile: CivicContextValue['updateProfile'] = useCallback(
    async (data) => {
      if (isDemoMode) {
        const updated: Profile = {
          ...(auth.profile || defaultDemoProfile),
          full_name: data.full_name,
          phone: data.phone ?? null,
          district: data.district,
          taluk: data.taluk ?? null,
          locality: data.locality ?? null,
          updated_at: new Date().toISOString(),
        };
        saveDemoProfile(updated);
        setAuth((prev) => ({ ...prev, profile: updated }));
        return { ok: true };
      }

      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json.error || 'Profile update failed.' };
      await refreshLive();
      return { ok: true };
    },
    [auth.profile, isDemoMode, refreshLive]
  );

  const saveDepartmentItem: CivicContextValue['saveDepartmentItem'] = useCallback(
    async (dept) => {
      if (isDemoMode) {
        const next = dept.id
          ? departments.map((d) => (d.id === dept.id ? { ...d, ...dept } : d))
          : [
              ...departments,
              {
                ...dept,
                id: `dept-${Date.now()}`,
                created_at: new Date().toISOString(),
              },
            ];
        setDepartments(next);
        saveDepartments(next);
        return { ok: true };
      }

      const res = await fetch('/api/admin/departments', {
        method: dept.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dept),
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json.error || 'Department save failed.' };
      await refreshLive();
      return { ok: true };
    },
    [departments, isDemoMode, refreshLive]
  );

  const saveOfficerItem: CivicContextValue['saveOfficerItem'] = useCallback(
    async (officer) => {
      if (isDemoMode) {
        const dept = departments.find((d) => d.id === officer.department_id);
        const created: Officer = {
          id: `off-${Date.now()}`,
          profile_id: `demo-off-${Date.now()}`,
          department_id: officer.department_id,
          department_name: dept?.name,
          employee_code: officer.employee_code,
          designation: officer.designation,
          district: officer.district,
          taluk: officer.taluk ?? null,
          full_name: officer.full_name || officer.email.split('@')[0],
          email: officer.email,
          is_active: true,
          created_at: new Date().toISOString(),
        };
        const next = [created, ...officers];
        setOfficers(next);
        saveOfficers(next);
        return { ok: true };
      }

      const res = await fetch('/api/admin/officers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(officer),
      });
      const json = await res.json();
      if (!res.ok) return { ok: false, error: json.error || 'Officer creation failed.' };
      await refreshLive();
      return { ok: true };
    },
    [departments, isDemoMode, officers, refreshLive]
  );

  const value = useMemo<CivicContextValue>(
    () => ({
      auth: { ...auth, loading: !hydrated || auth.loading },
      complaints,
      departments,
      officers,
      notifications,
      activityLogs,
      userVotes,
      selectedDistrict,
      setSelectedDistrict,
      toast,
      showToast,
      refreshAll,
      switchDemoWorkspace,
      signOut,
      createComplaint,
      updateComplaintAdmin,
      reopenComplaint,
      toggleVote,
      addComment,
      submitFeedback,
      markNotificationRead,
      updateProfile,
      saveDepartmentItem,
      saveOfficerItem,
    }),
    [
      activityLogs,
      auth,
      complaints,
      createComplaint,
      departments,
      hydrated,
      markNotificationRead,
      notifications,
      officers,
      refreshAll,
      reopenComplaint,
      saveDepartmentItem,
      saveOfficerItem,
      selectedDistrict,
      showToast,
      signOut,
      submitFeedback,
      switchDemoWorkspace,
      toast,
      toggleVote,
      updateComplaintAdmin,
      updateProfile,
      userVotes,
      addComment,
    ]
  );

  return (
    <CivicContext.Provider value={value}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-300 flex items-center gap-2.5 rounded-xl bg-[#173d45] px-4 py-3 text-xs font-medium text-white shadow-xl"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          {toast}
        </div>
      )}
    </CivicContext.Provider>
  );
}

export function useCivic() {
  const ctx = useContext(CivicContext);
  if (!ctx) {
    throw new Error('useCivic must be used within CivicProvider');
  }
  return ctx;
}