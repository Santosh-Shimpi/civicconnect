export type UserRole =
  | 'citizen'
  | 'officer'
  | 'department_admin'
  | 'super_admin'
  | 'admin';

export type Status =
  | 'Submitted'
  | 'Under Review'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected'
  | 'Reopened';

export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

export type Category =
  | 'Pothole / Road Damage'
  | 'Garbage / Waste'
  | 'Streetlight Failure'
  | 'Drainage / Sewage'
  | 'Water Leakage'
  | 'Public Infrastructure'
  | 'Other';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  district: string;
  taluk: string | null;
  locality: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  sla_hours: number;
  is_active: boolean;
  created_at: string;
}

export interface Officer {
  id: string;
  profile_id: string;
  department_id: string;
  employee_code: string;
  designation: string;
  district: string;
  taluk: string | null;
  is_active: boolean;
  full_name?: string;
  email?: string;
  department_name?: string;
  created_at: string;
}

export interface DistrictRecord {
  id?: string;
  name: string;
  code: string;
  state: 'Karnataka';
  center_lat: number;
  center_lng: number;
  taluks: string[];
}

export interface ComplaintImage {
  id: string;
  complaint_id: string;
  uploaded_by: string;
  storage_path: string;
  image_type: 'before' | 'after';
  signed_url?: string;
  created_at: string;
}

export interface StatusHistoryItem {
  id: string;
  complaint_id: string;
  changed_by: string | null;
  changed_by_name?: string;
  old_status: Status | null;
  new_status: Status;
  note: string | null;
  created_at: string;
}

export interface ComplaintComment {
  id: string;
  complaint_id: string;
  author_id: string;
  author_name?: string;
  author_role?: UserRole;
  message: string;
  is_internal: boolean;
  created_at: string;
}

export interface AssignmentRecord {
  id: string;
  complaint_id: string;
  department_id: string;
  department_name?: string;
  officer_id: string | null;
  officer_name?: string;
  assigned_by: string;
  status: 'Active' | 'Reassigned' | 'Completed';
  notes: string | null;
  due_at: string | null;
  created_at: string;
}

export interface FeedbackRecord {
  id: string;
  complaint_id: string;
  citizen_id: string;
  rating: number;
  comment: string | null;
  was_resolved_satisfactorily: boolean;
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  complaint_id: string | null;
  title: string;
  message: string;
  type: 'status' | 'assignment' | 'comment' | 'system';
  is_read: boolean;
  created_at: string;
}

export interface ActivityLogRecord {
  id: string;
  admin_id: string;
  admin_name?: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface Complaint {
  id: string;
  complaint_number: string;
  citizen_id?: string;
  title: string;
  description: string;
  category: Category;
  status: Status;
  priority: Priority;
  state?: string;
  district: string;
  taluk: string;
  area: string;
  department: string;
  department_id?: string | null;
  assigned_officer_id?: string | null;
  assigned_officer_name?: string | null;
  citizen?: string;
  citizenEmail?: string;
  votes: number;
  has_voted?: boolean;
  latitude: number;
  longitude: number;
  public_latitude: number;
  public_longitude: number;
  is_public?: boolean;
  rejection_reason?: string | null;
  resolution_note?: string | null;
  resolution_verified_by?: string | null;
  resolution_verified_at?: string | null;
  reopen_count?: number;
  reopen_reason?: string | null;
  due_at?: string | null;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string | null;
  image?: string;
  resolutionImage?: string;
  images?: ComplaintImage[];
  updates: string[];
  history?: StatusHistoryItem[];
  comments?: ComplaintComment[];
  feedback?: FeedbackRecord | null;
}

export interface AnalyticsSummary {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  reopened: number;
  overdue: number;
  avgResolutionHours: number | null;
  byStatus: { status: Status; count: number }[];
  byCategory: { category: Category; count: number }[];
  byDistrict: { district: string; count: number; resolved: number }[];
  byDepartment: { department: string; total: number; resolved: number; overdue: number }[];
  trends: { date: string; submitted: number; resolved: number }[];
}
