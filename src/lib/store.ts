
import type {
  ActivityLogRecord,
  Complaint,
  Department,
  NotificationRecord,
  Officer,
  Profile,
  Status,
} from './types';
import {
  seedActivityLogs,
  seedComplaints,
  seedDepartments,
  seedNotifications,
  seedOfficers,
} from './data';

const KEYS = {
  complaints: 'civicconnect_complaints_v2',
  departments: 'civicconnect_departments_v2',
  officers: 'civicconnect_officers_v2',
  notifications: 'civicconnect_notifications_v2',
  activityLogs: 'civicconnect_logs_v2',
  votes: 'civicconnect_votes_v2',
  profile: 'civicconnect_demo_profile_v2',
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in local preview mode
  }
}

export function loadComplaints(): Complaint[] {
  return readStorage<Complaint[]>(KEYS.complaints, seedComplaints);
}

export function saveComplaints(items: Complaint[]) {
  writeStorage(KEYS.complaints, items);
}

export function addComplaint(item: Complaint): Complaint {
  const all = loadComplaints();
  all.unshift(item);
  saveComplaints(all);
  return item;
}

export function updateComplaint(
  id: string,
  status: Status,
  extra?: Partial<Complaint>
): Complaint[] {
  const all = loadComplaints().map((c) =>
    c.id === id
      ? {
          ...c,
          ...extra,
          status,
          updatedAt: new Date().toISOString(),
          resolvedAt:
            status === 'Resolved'
              ? extra?.resolvedAt || new Date().toISOString()
              : c.resolvedAt,
          updates: [
            ...c.updates,
            `Status changed to ${status} · ${new Date().toLocaleString('en-IN')}`,
          ],
        }
      : c
  );
  saveComplaints(all);
  return all;
}

export function nextComplaintId(): string {
  const all = loadComplaints();
  const max = all.reduce(
    (m, c) => Math.max(m, Number(c.id.split('-').at(-1)) || 0),
    0
  );
  return `CC-${new Date().getFullYear()}-${String(max + 1).padStart(5, '0')}`;
}

export function loadDepartments(): Department[] {
  return readStorage<Department[]>(KEYS.departments, seedDepartments);
}

export function saveDepartments(items: Department[]) {
  writeStorage(KEYS.departments, items);
}

export function loadOfficers(): Officer[] {
  return readStorage<Officer[]>(KEYS.officers, seedOfficers);
}

export function saveOfficers(items: Officer[]) {
  writeStorage(KEYS.officers, items);
}

export function loadNotifications(): NotificationRecord[] {
  return readStorage<NotificationRecord[]>(KEYS.notifications, seedNotifications);
}

export function saveNotifications(items: NotificationRecord[]) {
  writeStorage(KEYS.notifications, items);
}

export function loadActivityLogs(): ActivityLogRecord[] {
  return readStorage<ActivityLogRecord[]>(KEYS.activityLogs, seedActivityLogs);
}

export function appendActivityLog(entry: ActivityLogRecord) {
  const all = loadActivityLogs();
  all.unshift(entry);
  saveActivityLogs(all.slice(0, 200));
}

export function saveActivityLogs(items: ActivityLogRecord[]) {
  writeStorage(KEYS.activityLogs, items);
}

export function loadUserVotes(userKey: string): string[] {
  const map = readStorage<Record<string, string[]>>(KEYS.votes, {});
  return map[userKey] || [];
}

export function toggleUserVote(userKey: string, complaintId: string): {
  voted: boolean;
  complaints: Complaint[];
} {
  const map = readStorage<Record<string, string[]>>(KEYS.votes, {});
  const userVotes = new Set(map[userKey] || []);
  const alreadyVoted = userVotes.has(complaintId);

  if (alreadyVoted) {
    userVotes.delete(complaintId);
  } else {
    userVotes.add(complaintId);
  }
  map[userKey] = Array.from(userVotes);
  writeStorage(KEYS.votes, map);

  const complaints = loadComplaints().map((c) =>
    c.id === complaintId
      ? { ...c, votes: Math.max(0, c.votes + (alreadyVoted ? -1 : 1)) }
      : c
  );
  saveComplaints(complaints);

  return { voted: !alreadyVoted, complaints };
}

export const defaultDemoProfile: Profile = {
  id: 'demo-citizen-1',
  full_name: 'Demo Citizen',
  email: 'citizen@demo.com',
  phone: '+91 98450 00001',
  role: 'citizen',
  district: 'Raichur',
  taluk: 'Raichur',
  locality: 'Gandhi Chowk',
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export function loadDemoProfile(): Profile {
  return readStorage<Profile>(KEYS.profile, defaultDemoProfile);
}

export function saveDemoProfile(profile: Profile) {
  writeStorage(KEYS.profile, profile);
}