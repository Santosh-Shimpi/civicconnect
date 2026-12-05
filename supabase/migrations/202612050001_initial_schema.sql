-- CivicConnect initial schema. Apply with Supabase CLI or SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null default 'citizen' check (role in ('citizen','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.district_areas (
  id uuid primary key default gen_random_uuid(),
  state text not null default 'Karnataka',
  district text not null,
  taluk text,
  locality text,
  created_at timestamptz not null default now()
);
create index if not exists district_areas_lookup_idx on public.district_areas(district,taluk);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_number text not null unique,
  citizen_id uuid not null references public.profiles(id) on delete restrict,
  department_id uuid references public.departments(id),
  area_id uuid references public.district_areas(id),
  title text not null check (char_length(title) between 5 and 100),
  description text not null check (char_length(description) between 15 and 2000),
  category text not null check (category in ('Pothole / Road Damage','Garbage / Waste','Streetlight Failure','Drainage / Sewage','Water Leakage','Public Infrastructure','Other')),
  status text not null default 'Submitted' check (status in ('Submitted','Under Review','Assigned','In Progress','Resolved','Rejected')),
  priority text not null default 'Medium' check (priority in ('Low','Medium','High')),
  state text not null default 'Karnataka',
  district text not null default 'Raichur',
  taluk text not null,
  locality text not null,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  rejection_reason text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists complaints_status_idx on public.complaints(status);
create index if not exists complaints_district_idx on public.complaints(district,taluk);
create index if not exists complaints_created_idx on public.complaints(created_at desc);

create table if not exists public.complaint_images (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  storage_path text not null,
  image_type text not null check (image_type in ('before','after')),
  created_at timestamptz not null default now()
);
create table if not exists public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  changed_by uuid references public.profiles(id),
  old_status text,
  new_status text not null,
  note text,
  created_at timestamptz not null default now()
);
create table if not exists public.complaint_votes (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(complaint_id,user_id)
);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  complaint_id uuid references public.complaints(id) on delete cascade,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null unique references public.complaints(id) on delete cascade,
  citizen_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);
create table if not exists public.complaint_comments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  message text not null check (char_length(message) between 1 and 1000),
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'); $$;

create or replace function public.make_complaint_number()
returns trigger language plpgsql security definer set search_path=public
as $$
declare seq bigint;
begin
  perform pg_advisory_xact_lock(hashtext('civicconnect_complaint_number'));
  select coalesce(max(substring(complaint_number from '[0-9]+$')::bigint),0)+1 into seq from public.complaints where complaint_number like 'CC-'||to_char(now(),'YYYY')||'-%';
  new.complaint_number := 'CC-'||to_char(now(),'YYYY')||'-'||lpad(seq::text,5,'0');
  return new;
end; $$;
create trigger complaints_number_before_insert before insert on public.complaints for each row when (new.complaint_number is null or new.complaint_number='') execute function public.make_complaint_number();

create or replace function public.log_complaint_status()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 if tg_op='INSERT' then
  insert into public.complaint_status_history(complaint_id,changed_by,old_status,new_status,note) values(new.id,auth.uid(),null,new.status,'Complaint submitted');
 elsif new.status is distinct from old.status then
  insert into public.complaint_status_history(complaint_id,changed_by,old_status,new_status,note) values(new.id,auth.uid(),old.status,new.status,coalesce(new.rejection_reason,'Status updated'));
  insert into public.notifications(user_id,complaint_id,title,message) values(new.citizen_id,new.id,'Complaint status updated',new.complaint_number||' is now '||new.status||'.');
 end if;
 return new;
end; $$;
create trigger complaints_status_history after insert or update of status on public.complaints for each row execute function public.log_complaint_status();
create or replace function public.touch_complaint_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); if new.status='Resolved' and old.status is distinct from 'Resolved' then new.resolved_at=now(); end if; return new; end; $$;
create trigger complaints_touch_before_update before update on public.complaints for each row execute function public.touch_complaint_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
 insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')) on conflict(id) do nothing;
 return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.create_profile_for_new_user();

alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.district_areas enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_images enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.complaint_votes enable row level security;
alter table public.notifications enable row level security;
alter table public.feedback enable row level security;
alter table public.complaint_comments enable row level security;
alter table public.admin_audit_logs enable row level security;

create policy "Profiles visible to self and admins" on public.profiles for select to authenticated using (id=auth.uid() or public.is_admin());
create policy "Users update own basic profile" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid() and role='citizen');
create policy "Departments readable by everyone" on public.departments for select using (is_active or public.is_admin());
create policy "Admins manage departments" on public.departments for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Areas readable by everyone" on public.district_areas for select using (true);
create policy "Admins manage areas" on public.district_areas for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Public complaints readable" on public.complaints for select using (is_public or citizen_id=auth.uid() or public.is_admin());
create policy "Citizens submit own complaints" on public.complaints for insert to authenticated with check (citizen_id=auth.uid() and status='Submitted');
create policy "Admins update complaints" on public.complaints for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Complaint images visible to complaint owner or admin" on public.complaint_images for select to authenticated using (exists(select 1 from public.complaints c where c.id=complaint_id and (c.citizen_id=auth.uid() or public.is_admin())));
create policy "Complaint owner uploads before images" on public.complaint_images for insert to authenticated with check (uploaded_by=auth.uid() and exists(select 1 from public.complaints c where c.id=complaint_id and c.citizen_id=auth.uid()));
create policy "Admins upload resolution images" on public.complaint_images for insert to authenticated with check (public.is_admin() and uploaded_by=auth.uid());
create policy "Status history visible to owner and admin" on public.complaint_status_history for select to authenticated using (exists(select 1 from public.complaints c where c.id=complaint_id and (c.citizen_id=auth.uid() or public.is_admin())));
create policy "Votes readable" on public.complaint_votes for select using (true);
create policy "Authenticated users vote once" on public.complaint_votes for insert to authenticated with check (user_id=auth.uid());
create policy "Users remove own votes" on public.complaint_votes for delete to authenticated using (user_id=auth.uid());
create policy "Users read own notifications" on public.notifications for select to authenticated using (user_id=auth.uid() or public.is_admin());
create policy "Users mark own notifications read" on public.notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "Feedback visible to owner and admins" on public.feedback for select to authenticated using (citizen_id=auth.uid() or public.is_admin());
create policy "Citizen feedback on own resolved complaints" on public.feedback for insert to authenticated with check (citizen_id=auth.uid() and exists(select 1 from public.complaints c where c.id=complaint_id and c.citizen_id=auth.uid() and c.status='Resolved'));
create policy "Public comments readable" on public.complaint_comments for select using (not is_internal or public.is_admin());
create policy "Users comment on complaints" on public.complaint_comments for insert to authenticated with check (author_id=auth.uid() and is_internal=false and exists(select 1 from public.complaints c where c.id=complaint_id and c.is_public));
create policy "Admins manage comments" on public.complaint_comments for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins read audit logs" on public.admin_audit_logs for select to authenticated using (public.is_admin());
create policy "Admins write audit logs" on public.admin_audit_logs for insert to authenticated with check (admin_id=auth.uid() and public.is_admin());

insert into public.departments(name,description) values
('Road Maintenance','Road repairs, potholes and public road conditions'),
('Sanitation','Garbage collection and public cleanliness'),
('Electrical Maintenance','Streetlights and public electrical infrastructure'),
('Drainage & Sewage','Stormwater drains and sewage concerns'),
('Water Supply','Public water supply and leakage'),
('Public Works','Other public infrastructure'),
('General Civic Services','Other civic matters') on conflict(name) do nothing;

insert into public.district_areas(state,district,taluk) values
('Karnataka','Raichur','Raichur'),('Karnataka','Raichur','Manvi'),('Karnataka','Raichur','Sindhanur'),('Karnataka','Raichur','Lingasugur'),('Karnataka','Raichur','Devadurga'),
('Karnataka','Kalaburagi','Kalaburagi'),('Karnataka','Yadgir','Yadgir'),('Karnataka','Koppal','Koppal'),('Karnataka','Ballari','Ballari') on conflict do nothing;

-- Private bucket: issue photos are accessed through authenticated, policy-checked storage.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('civic-complaint-media','civic-complaint-media',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
create policy "Citizen uploads own complaint media" on storage.objects for insert to authenticated with check (bucket_id='civic-complaint-media' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Citizen reads own media and admins read all" on storage.objects for select to authenticated using (bucket_id='civic-complaint-media' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
