-- CivicConnect Phase 3 Production Schema & Security Migration
-- Builds on 202612050001_initial_schema.sql

-- 1. Extend profiles with multi-role RBAC and geographic preferences
alter table public.profiles
  add column if not exists email text,
  add column if not exists district text not null default 'Raichur',
  add column if not exists taluk text,
  add column if not exists locality text,
  add column if not exists is_active boolean not null default true;

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('citizen','officer','department_admin','super_admin','admin'));

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists(
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and p.role in ('officer','department_admin','super_admin','admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select exists(
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and p.role in ('super_admin','admin')
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$
  select public.is_staff();
$$;

-- Sync email on new user creation
create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, full_name, email, district, taluk)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email,
    coalesce(new.raw_user_meta_data->>'district', 'Raichur'),
    new.raw_user_meta_data->>'taluk'
  )
  on conflict (id) do update
    set email = coalesce(excluded.email, public.profiles.email);
  return new;
end;
$$;

-- Prevent self-elevation of role or is_active by non-super-admins
create or replace function public.prevent_role_self_elevation()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_super_admin() then
    if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
      raise exception 'Only a super administrator can change account roles or activation status.';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_prevent_role_elevation on public.profiles;
create trigger profiles_prevent_role_elevation
  before update on public.profiles
  for each row execute function public.prevent_role_self_elevation();

drop policy if exists "Users update own basic profile" on public.profiles;
create policy "Users update own basic profile"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

-- 2. Normalized districts & taluks tables (All 31 Karnataka districts)
create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  state text not null default 'Karnataka',
  center_lat double precision not null,
  center_lng double precision not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.taluks (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts(id) on delete cascade,
  name text not null,
  center_lat double precision,
  center_lng double precision,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(district_id, name)
);
create index if not exists taluks_district_idx on public.taluks(district_id);

alter table public.districts enable row level security;
alter table public.taluks enable row level security;

drop policy if exists "Districts readable by everyone" on public.districts;
create policy "Districts readable by everyone" on public.districts for select using (true);
drop policy if exists "Super admins manage districts" on public.districts;
create policy "Super admins manage districts" on public.districts for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists "Taluks readable by everyone" on public.taluks;
create policy "Taluks readable by everyone" on public.taluks for select using (true);
drop policy if exists "Super admins manage taluks" on public.taluks;
create policy "Super admins manage taluks" on public.taluks for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- 3. Extend departments & create officers + assignments tables
alter table public.departments
  add column if not exists code text,
  add column if not exists sla_hours integer not null default 72,
  add column if not exists updated_at timestamptz not null default now();

update public.departments set code = 'ROADS', sla_hours = 72 where name = 'Road Maintenance' and code is null;
update public.departments set code = 'SANIT', sla_hours = 24 where name = 'Sanitation' and code is null;
update public.departments set code = 'ELEC', sla_hours = 48 where name = 'Electrical Maintenance' and code is null;
update public.departments set code = 'DRAIN', sla_hours = 48 where name = 'Drainage & Sewage' and code is null;
update public.departments set code = 'WATER', sla_hours = 24 where name = 'Water Supply' and code is null;
update public.departments set code = 'WORKS', sla_hours = 96 where name = 'Public Works' and code is null;
update public.departments set code = 'GEN', sla_hours = 72 where name = 'General Civic Services' and code is null;

create table if not exists public.officers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete restrict,
  employee_code text not null unique,
  designation text not null,
  district text not null default 'Raichur',
  taluk text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists officers_dept_idx on public.officers(department_id);
create index if not exists officers_district_idx on public.officers(district);

alter table public.officers enable row level security;
drop policy if exists "Staff read officers" on public.officers;
create policy "Staff read officers" on public.officers for select to authenticated using (public.is_staff() or profile_id = auth.uid());
drop policy if exists "Admins manage officers" on public.officers;
create policy "Admins manage officers" on public.officers for all to authenticated
  using (exists(select 1 from public.profiles p where p.id = auth.uid() and p.role in ('department_admin','super_admin','admin')))
  with check (exists(select 1 from public.profiles p where p.id = auth.uid() and p.role in ('department_admin','super_admin','admin')));

-- 4. Extend complaints with masked public coordinates, SLA, reopening, verification
alter table public.complaints
  add column if not exists district_id uuid references public.districts(id),
  add column if not exists taluk_id uuid references public.taluks(id),
  add column if not exists assigned_officer_id uuid references public.officers(id),
  add column if not exists public_latitude double precision,
  add column if not exists public_longitude double precision,
  add column if not exists due_at timestamptz,
  add column if not exists reopen_count integer not null default 0,
  add column if not exists reopen_reason text,
  add column if not exists last_reopened_at timestamptz,
  add column if not exists resolution_note text,
  add column if not exists resolution_verified_by uuid references public.profiles(id),
  add column if not exists resolution_verified_at timestamptz;

alter table public.complaints drop constraint if exists complaints_status_check;
alter table public.complaints
  add constraint complaints_status_check
  check (status in ('Submitted','Under Review','Assigned','In Progress','Resolved','Rejected','Reopened'));

alter table public.complaints drop constraint if exists complaints_priority_check;
alter table public.complaints
  add constraint complaints_priority_check
  check (priority in ('Low','Medium','High','Critical'));

create index if not exists complaints_citizen_idx on public.complaints(citizen_id);
create index if not exists complaints_officer_idx on public.complaints(assigned_officer_id);
create index if not exists complaints_due_idx on public.complaints(due_at);

-- Automatically mask exact residential coordinates into public_latitude / public_longitude
create or replace function public.mask_complaint_public_coords()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  h integer;
  lat_off double precision;
  lng_off double precision;
begin
  if new.latitude is not null and new.longitude is not null then
    h := abs(hashtext(coalesce(new.complaint_number, new.id::text)));
    lat_off := (((h % 255) / 255.0) - 0.5) * 0.008;
    lng_off := ((((h / 256) % 255) / 255.0) - 0.5) * 0.008;
    new.public_latitude := round((round(new.latitude::numeric, 2) + lat_off)::numeric, 4)::double precision;
    new.public_longitude := round((round(new.longitude::numeric, 2) + lng_off)::numeric, 4)::double precision;
  end if;
  if new.due_at is null and tg_op = 'INSERT' then
    new.due_at := now() + interval '72 hours';
  end if;
  return new;
end;
$$;

drop trigger if exists complaints_mask_public_coords on public.complaints;
create trigger complaints_mask_public_coords
  before insert or update of latitude, longitude on public.complaints
  for each row execute function public.mask_complaint_public_coords();

create or replace function public.touch_complaint_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.updated_at = now();
  if new.status = 'Resolved' and old.status is distinct from 'Resolved' then
    new.resolved_at = now();
  end if;
  return new;
end;
$$;

-- Tighten complaints RLS: exact table rows (containing exact coords & citizen_id) only for owner or staff
drop policy if exists "Public complaints readable" on public.complaints;
create policy "Complaints readable by owner or staff"
  on public.complaints for select to authenticated
  using (citizen_id = auth.uid() or public.is_staff());

-- Safe public feed view that NEVER exposes citizen_id or exact residential coordinates
create or replace view public.public_complaints_feed as
select
  c.id,
  c.complaint_number,
  c.title,
  c.description,
  c.category,
  c.status,
  c.priority,
  c.state,
  c.district,
  c.taluk,
  c.locality,
  c.public_latitude,
  c.public_longitude,
  c.department_id,
  d.name as department_name,
  c.rejection_reason,
  c.resolution_note,
  c.resolution_verified_at,
  c.reopen_count,
  c.due_at,
  c.created_at,
  c.updated_at,
  c.resolved_at,
  (select count(*)::int from public.complaint_votes v where v.complaint_id = c.id) as votes_count
from public.complaints c
left join public.departments d on d.id = c.department_id
where c.is_public = true;

grant select on public.public_complaints_feed to anon, authenticated;

-- 5. Assignments table
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete restrict,
  officer_id uuid references public.officers(id) on delete set null,
  assigned_by uuid not null references public.profiles(id),
  status text not null default 'Active' check (status in ('Active','Reassigned','Completed')),
  notes text,
  due_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists assignments_complaint_idx on public.assignments(complaint_id);
create index if not exists assignments_officer_idx on public.assignments(officer_id);

alter table public.assignments enable row level security;
drop policy if exists "Assignments visible to staff and owner" on public.assignments;
create policy "Assignments visible to staff and owner"
  on public.assignments for select to authenticated
  using (
    public.is_staff()
    or exists(select 1 from public.complaints c where c.id = complaint_id and c.citizen_id = auth.uid())
  );
drop policy if exists "Staff manage assignments" on public.assignments;
create policy "Staff manage assignments"
  on public.assignments for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- 6. Extend images, notifications, feedback & tighten RLS
alter table public.complaint_images
  add column if not exists mime_type text,
  add column if not exists file_size integer;

alter table public.notifications
  add column if not exists type text not null default 'status' check (type in ('status','assignment','comment','system'));

drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
  on public.notifications for select to authenticated
  using (user_id = auth.uid());

alter table public.feedback
  add column if not exists was_resolved_satisfactorily boolean not null default true;

-- Canonical alias views matching Section 7 table names with security_invoker
create or replace view public.status_history with (security_invoker = true) as
  select * from public.complaint_status_history;
create or replace view public.comments with (security_invoker = true) as
  select * from public.complaint_comments;
create or replace view public.votes with (security_invoker = true) as
  select * from public.complaint_votes;
create or replace view public.activity_logs with (security_invoker = true) as
  select * from public.admin_audit_logs;

-- 7. Eligible complaint reopening RPC for owning citizen
create or replace function public.reopen_own_complaint(p_complaint_id uuid, p_reason text)
returns public.complaints language plpgsql security definer set search_path = public
as $$
declare
  rec public.complaints;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if char_length(trim(coalesce(p_reason, ''))) < 10 then
    raise exception 'Reopen reason must be at least 10 characters';
  end if;

  select * into rec from public.complaints where id = p_complaint_id for update;
  if not found then
    raise exception 'Complaint not found';
  end if;
  if rec.citizen_id <> auth.uid() then
    raise exception 'Only the reporting citizen can reopen this complaint';
  end if;
  if rec.status <> 'Resolved' then
    raise exception 'Only resolved complaints can be reopened';
  end if;
  if rec.reopen_count >= 2 then
    raise exception 'Maximum reopen limit reached';
  end if;
  if rec.resolved_at is not null and now() - rec.resolved_at > interval '14 days' then
    raise exception 'Reopening window (14 days) has expired';
  end if;

  update public.complaints
     set status = 'Reopened',
         reopen_count = reopen_count + 1,
         reopen_reason = trim(p_reason),
         last_reopened_at = now(),
         updated_at = now()
   where id = p_complaint_id
   returning * into rec;

  insert into public.complaint_status_history(complaint_id, changed_by, old_status, new_status, note)
  values (p_complaint_id, auth.uid(), 'Resolved', 'Reopened', 'Reopened by citizen: ' || trim(p_reason));

  return rec;
end;
$$;

-- 8. Seed all 31 Karnataka districts and Raichur taluks
insert into public.districts(name, code, center_lat, center_lng) values
('Bagalkot','KA-BGK',16.185,75.696),
('Ballari','KA-BLR',15.139,76.921),
('Belagavi','KA-BGM',15.849,74.497),
('Bengaluru Rural','KA-BRU',13.284,77.551),
('Bengaluru Urban','KA-BLR-U',12.972,77.594),
('Bidar','KA-BDR',17.913,77.519),
('Chamarajanagar','KA-CMR',11.926,76.943),
('Chikkaballapura','KA-CKB',13.435,77.731),
('Chikkamagaluru','KA-CKM',13.316,75.772),
('Chitradurga','KA-CTA',14.225,76.398),
('Dakshina Kannada','KA-DKD',12.870,74.880),
('Davanagere','KA-DVG',14.466,75.921),
('Dharwad','KA-DWR',15.458,75.007),
('Gadag','KA-GDG',15.429,75.629),
('Hassan','KA-HSN',13.007,76.096),
('Haveri','KA-HVR',14.795,75.399),
('Kalaburagi','KA-KLB',17.329,76.834),
('Kodagu','KA-KDG',12.424,75.738),
('Kolar','KA-KLR',13.136,78.129),
('Koppal','KA-KPL',15.354,76.154),
('Mandya','KA-MDY',12.522,76.895),
('Mysuru','KA-MYS',12.296,76.639),
('Raichur','KA-RCR',16.2076,77.3463),
('Ramanagara','KA-RMG',12.715,77.281),
('Shivamogga','KA-SMG',13.929,75.568),
('Tumakuru','KA-TMK',13.341,77.101),
('Udupi','KA-UDP',13.341,74.742),
('Uttara Kannada','KA-UTK',14.818,74.135),
('Vijayapura','KA-VJP',16.830,75.710),
('Vijayanagara','KA-VJN',15.335,76.460),
('Yadgir','KA-YDG',16.770,77.137)
on conflict (name) do nothing;

insert into public.taluks(district_id, name, center_lat, center_lng)
select d.id, t.name, t.lat, t.lng
from public.districts d
cross join (values
  ('Raichur',16.2076,77.3463),
  ('Manvi',15.9910,77.0500),
  ('Sindhanur',15.7720,76.7560),
  ('Lingasugur',16.1580,76.5210),
  ('Devadurga',16.4220,76.9350),
  ('Maski',15.9630,76.6540),
  ('Sirwar',16.1690,77.0220)
) as t(name, lat, lng)
where d.name = 'Raichur'
on conflict (district_id, name) do nothing;
