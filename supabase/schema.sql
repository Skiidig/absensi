-- GSU Absensi — Skema Database Supabase (PostgreSQL + RLS + Realtime)
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- Schema private (tidak diekspos ke Data API) untuk fungsi helper RLS
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 1. Tabel Kantor
create table if not exists public.offices (
  id text primary key,
  name text not null,
  latitude double precision,
  longitude double precision,
  radius_meters integer check (radius_meters is null or (radius_meters >= 10 and radius_meters <= 5000)),
  created_at timestamptz not null default now()
);

alter table public.offices add column if not exists latitude double precision;
alter table public.offices add column if not exists longitude double precision;
alter table public.offices add column if not exists radius_meters integer;
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'offices_radius_meters_check'
      and conrelid = 'public.offices'::regclass
  ) then
    alter table public.offices
      add constraint offices_radius_meters_check
      check (radius_meters is null or (radius_meters >= 10 and radius_meters <= 5000));
  end if;
end $$;

-- 2. Tabel Shift per Kantor
create table if not exists public.office_shifts (
  id uuid primary key default gen_random_uuid(),
  office_id text not null references public.offices(id) on delete cascade,
  shift_code text not null check (shift_code in ('pagi', 'mid', 'sore', 'pagi-sore')),
  label text not null,
  start_time time not null,
  end_time time not null,
  sort_order smallint not null default 0,
  unique (office_id, shift_code)
);

-- 3. Tabel Karyawan
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  initials text not null,
  role text not null default 'Karyawan',
  division text not null default 'Umum',
  email text unique,
  phone text not null default '',
  work_schedule text not null default '-',
  off_weekdays smallint[] not null default '{}',
  leave_quota integer not null default 0 check (leave_quota >= 0),
  used_leave integer not null default 0 check (used_leave >= 0),
  office_id text references public.offices(id) on delete set null,
  trusted_device_id text,
  trusted_device_label text not null default '',
  trusted_device_bound_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employees add column if not exists trusted_device_id text;
alter table public.employees add column if not exists trusted_device_label text not null default '';
alter table public.employees add column if not exists trusted_device_bound_at timestamptz;

create unique index if not exists idx_employees_trusted_device_unique
  on public.employees (trusted_device_id)
  where trusted_device_id is not null;
);

-- 4. Tabel Profil Akun (menghubungkan auth.users ke peran dan karyawan)
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'employee' check (role in ('manager', 'employee')),
  employee_id uuid unique references public.employees(id) on delete set null,
  display_name text not null default '',
  created_at timestamptz not null default now()
);

-- 5. Tabel Catatan Absensi Harian
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  employee_name text not null,
  attendance_date date not null,
  status text not null check (status in ('Hadir', 'Terlambat', 'Izin', 'Sakit', 'Cuti', 'Tidak Hadir')),
  check_in_time text,
  check_out_time text,
  office_id text references public.offices(id) on delete set null,
  office_name text not null default '',
  shift_code text check (shift_code is null or shift_code in ('pagi', 'mid', 'sore', 'pagi-sore')),
  shift_label text not null default '',
  source text not null default 'manual' check (source in ('manual', 'qr-absen')),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, attendance_date)
);

-- 6. Tabel Pengajuan Cuti / Izin Sakit
create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  employee_name text not null,
  division text not null default 'Umum',
  type text not null check (type in ('Cuti', 'Izin Sakit')),
  start_date date not null,
  end_date date not null,
  check (end_date >= start_date),
  reason text not null,
  status text not null default 'Menunggu' check (status in ('Menunggu', 'Disetujui', 'Ditolak')),
  submitted_at date not null default current_date,
  decision_note text not null default '',
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index foreign key & query utama
create index if not exists idx_employees_office_id on public.employees (office_id);
create index if not exists idx_employees_name_lower on public.employees (lower(name));
create index if not exists idx_attendance_date on public.attendance_records (attendance_date desc);
create index if not exists idx_attendance_records_office_id on public.attendance_records (office_id);
create index if not exists idx_leave_requests_employee_id on public.leave_requests (employee_id);
create index if not exists idx_leave_requests_status on public.leave_requests (status);
create index if not exists idx_leave_requests_dates on public.leave_requests (start_date, end_date);
create index if not exists idx_leave_requests_decided_by on public.leave_requests (decided_by);

-- Trigger updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_employees_updated_at on public.employees;
create trigger trg_employees_updated_at
  before update on public.employees
  for each row execute function public.set_updated_at();

drop trigger if exists trg_attendance_updated_at on public.attendance_records;
create trigger trg_attendance_updated_at
  before update on public.attendance_records
  for each row execute function public.set_updated_at();

drop trigger if exists trg_leave_requests_updated_at on public.leave_requests;
create trigger trg_leave_requests_updated_at
  before update on public.leave_requests
  for each row execute function public.set_updated_at();

-- Helper RLS pada schema private (non-exposed)
create or replace function private.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.user_profiles
      where user_id = (select auth.uid())
        and role = 'manager'
    );
$$;

create or replace function private.current_employee_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select employee_id
  from public.user_profiles
  where user_id = (select auth.uid())
  limit 1;
$$;

revoke all on function private.is_manager() from public, anon;
revoke all on function private.current_employee_id() from public, anon;
grant execute on function private.is_manager(), private.current_employee_id() to authenticated;

-- Grant akses Data API yang sesuai + aktifkan RLS di semua tabel public
grant select on public.offices, public.office_shifts to anon, authenticated;
grant insert, update, delete on public.offices, public.office_shifts to authenticated;
grant select, insert, update, delete on public.employees, public.user_profiles, public.attendance_records, public.leave_requests, public.device_change_requests to authenticated;
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

alter table public.offices enable row level security;
alter table public.office_shifts enable row level security;
alter table public.employees enable row level security;
alter table public.user_profiles enable row level security;
alter table public.attendance_records enable row level security;
alter table public.leave_requests enable row level security;
alter table public.device_change_requests enable row level security;

-- Policies: offices
drop policy if exists "offices_select_public" on public.offices;
create policy "offices_select_public"
  on public.offices for select
  to anon, authenticated
  using (true);

drop policy if exists "offices_insert_manager" on public.offices;
create policy "offices_insert_manager"
  on public.offices for insert
  to authenticated
  with check (private.is_manager());

drop policy if exists "offices_update_manager" on public.offices;
create policy "offices_update_manager"
  on public.offices for update
  to authenticated
  using (private.is_manager())
  with check (private.is_manager());

drop policy if exists "offices_delete_manager" on public.offices;
create policy "offices_delete_manager"
  on public.offices for delete
  to authenticated
  using (private.is_manager());

-- Policies: office_shifts
drop policy if exists "office_shifts_select_public" on public.office_shifts;
create policy "office_shifts_select_public"
  on public.office_shifts for select
  to anon, authenticated
  using (true);

drop policy if exists "office_shifts_insert_manager" on public.office_shifts;
create policy "office_shifts_insert_manager"
  on public.office_shifts for insert
  to authenticated
  with check (private.is_manager());

drop policy if exists "office_shifts_update_manager" on public.office_shifts;
create policy "office_shifts_update_manager"
  on public.office_shifts for update
  to authenticated
  using (private.is_manager())
  with check (private.is_manager());

drop policy if exists "office_shifts_delete_manager" on public.office_shifts;
create policy "office_shifts_delete_manager"
  on public.office_shifts for delete
  to authenticated
  using (private.is_manager());

-- Policies: user_profiles
drop policy if exists "user_profiles_select_self_or_manager" on public.user_profiles;
create policy "user_profiles_select_self_or_manager"
  on public.user_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id or private.is_manager());

drop policy if exists "user_profiles_insert_manager" on public.user_profiles;
create policy "user_profiles_insert_manager"
  on public.user_profiles for insert
  to authenticated
  with check (private.is_manager());

drop policy if exists "user_profiles_update_manager" on public.user_profiles;
create policy "user_profiles_update_manager"
  on public.user_profiles for update
  to authenticated
  using (private.is_manager())
  with check (private.is_manager());

drop policy if exists "user_profiles_delete_manager" on public.user_profiles;
create policy "user_profiles_delete_manager"
  on public.user_profiles for delete
  to authenticated
  using (private.is_manager());

-- Policies: employees
drop policy if exists "employees_select_authenticated" on public.employees;
create policy "employees_select_authenticated"
  on public.employees for select
  to authenticated
  using (true);

drop policy if exists "employees_insert_manager" on public.employees;
create policy "employees_insert_manager"
  on public.employees for insert
  to authenticated
  with check (private.is_manager());

drop policy if exists "employees_update_manager" on public.employees;
create policy "employees_update_manager"
  on public.employees for update
  to authenticated
  using (private.is_manager())
  with check (private.is_manager());

drop policy if exists "employees_delete_manager" on public.employees;
create policy "employees_delete_manager"
  on public.employees for delete
  to authenticated
  using (private.is_manager());

-- Policies: attendance_records
drop policy if exists "attendance_select_authenticated" on public.attendance_records;
create policy "attendance_select_authenticated"
  on public.attendance_records for select
  to authenticated
  using (true);

drop policy if exists "attendance_insert_manager_or_own_qr" on public.attendance_records;
create policy "attendance_insert_manager_or_own_qr"
  on public.attendance_records for insert
  to authenticated
  with check (
    private.is_manager()
    or (employee_id = private.current_employee_id() and source = 'qr-absen')
  );

drop policy if exists "attendance_update_manager_or_own_qr" on public.attendance_records;
create policy "attendance_update_manager_or_own_qr"
  on public.attendance_records for update
  to authenticated
  using (
    private.is_manager()
    or (employee_id = private.current_employee_id() and source = 'qr-absen')
  )
  with check (
    private.is_manager()
    or (employee_id = private.current_employee_id() and source = 'qr-absen')
  );

drop policy if exists "attendance_delete_manager" on public.attendance_records;
create policy "attendance_delete_manager"
  on public.attendance_records for delete
  to authenticated
  using (private.is_manager());

-- Policies: leave_requests
drop policy if exists "leave_requests_select_authenticated" on public.leave_requests;
create policy "leave_requests_select_authenticated"
  on public.leave_requests for select
  to authenticated
  using (true);

drop policy if exists "leave_requests_insert_manager_or_own_pending" on public.leave_requests;
create policy "leave_requests_insert_manager_or_own_pending"
  on public.leave_requests for insert
  to authenticated
  with check (
    private.is_manager()
    or (employee_id = private.current_employee_id() and status = 'Menunggu')
  );

drop policy if exists "leave_requests_update_manager" on public.leave_requests;
create policy "leave_requests_update_manager"
  on public.leave_requests for update
  to authenticated
  using (private.is_manager())
  with check (private.is_manager());

drop policy if exists "leave_requests_delete_manager" on public.leave_requests;
create policy "leave_requests_delete_manager"
  on public.leave_requests for delete
  to authenticated
  using (private.is_manager());

-- Tabel & Policies: device_change_requests (Permintaan Izin Perangkat Baru)
create table if not exists public.device_change_requests (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  employee_name text not null,
  division text not null default 'Umum',
  current_device_label text not null default '',
  requested_device_id text not null,
  requested_device_label text not null,
  conflict_employee_id uuid references public.employees(id) on delete set null,
  conflict_employee_name text not null default '',
  reason text not null,
  status text not null default 'Menunggu' check (status in ('Menunggu', 'Disetujui', 'Ditolak')),
  decision_note text not null default '',
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_device_requests_employee
  on public.device_change_requests (employee_id, created_at desc);

create index if not exists idx_device_requests_status
  on public.device_change_requests (status, created_at desc);

create index if not exists idx_device_change_requests_conflict_employee_id
  on public.device_change_requests (conflict_employee_id);

create index if not exists idx_device_change_requests_decided_by
  on public.device_change_requests (decided_by);

drop policy if exists "device_requests_select_own_or_manager" on public.device_change_requests;
create policy "device_requests_select_own_or_manager"
  on public.device_change_requests for select
  to authenticated
  using (private.is_manager() or employee_id = private.current_employee_id());

drop policy if exists "device_requests_insert_manager_or_own_pending" on public.device_change_requests;
create policy "device_requests_insert_manager_or_own_pending"
  on public.device_change_requests for insert
  to authenticated
  with check (
    private.is_manager()
    or (employee_id = private.current_employee_id() and status = 'Menunggu')
  );

drop policy if exists "device_requests_update_manager" on public.device_change_requests;
create policy "device_requests_update_manager"
  on public.device_change_requests for update
  to authenticated
  using (private.is_manager())
  with check (private.is_manager());

drop policy if exists "device_requests_delete_manager" on public.device_change_requests;
create policy "device_requests_delete_manager"
  on public.device_change_requests for delete
  to authenticated
  using (private.is_manager());

create or replace function public.register_first_trusted_device(
  p_device_id text,
  p_device_label text default 'Browser'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_emp_id uuid;
  v_device_id text;
  v_device_label text;
  v_current_device_id text;
  v_current_device_label text;
  v_conflict_id uuid;
  v_conflict_name text;
begin
  v_emp_id := private.current_employee_id();
  if v_emp_id is null then
    return jsonb_build_object('status', 'no_employee');
  end if;

  v_device_id := nullif(btrim(coalesce(p_device_id, '')), '');
  v_device_label := coalesce(nullif(btrim(coalesce(p_device_label, '')), ''), 'Browser');
  if v_device_id is null then
    raise exception 'Device ID tidak valid.';
  end if;

  select trusted_device_id, trusted_device_label
    into v_current_device_id, v_current_device_label
  from public.employees
  where id = v_emp_id
  for update;

  select id, name
    into v_conflict_id, v_conflict_name
  from public.employees
  where trusted_device_id = v_device_id
    and id <> v_emp_id
  limit 1;

  if v_current_device_id = v_device_id then
    return jsonb_build_object(
      'status', 'trusted',
      'trusted_device_id', v_current_device_id,
      'trusted_device_label', coalesce(v_current_device_label, '')
    );
  end if;

  if v_current_device_id is not null then
    return jsonb_build_object(
      'status', 'mismatch',
      'trusted_device_id', v_current_device_id,
      'trusted_device_label', coalesce(v_current_device_label, ''),
      'conflict_employee_id', v_conflict_id,
      'conflict_employee_name', coalesce(v_conflict_name, '')
    );
  end if;

  if v_conflict_id is not null then
    return jsonb_build_object(
      'status', 'device_conflict',
      'conflict_employee_id', v_conflict_id,
      'conflict_employee_name', coalesce(v_conflict_name, '')
    );
  end if;

  update public.employees
  set
    trusted_device_id = v_device_id,
    trusted_device_label = v_device_label,
    trusted_device_bound_at = now()
  where id = v_emp_id;

  return jsonb_build_object(
    'status', 'registered',
    'trusted_device_id', v_device_id,
    'trusted_device_label', v_device_label
  );
end;
$$;

revoke all on function public.register_first_trusted_device(text, text) from public, anon;
grant execute on function public.register_first_trusted_device(text, text) to authenticated;

-- Seed 6 kantor resmi sesuai docs/ABSENSI_CHECKIN_CHECKOUT.md
insert into public.offices (id, name) values
  ('tanah-lot-1', 'Tanah Lot 1'),
  ('tanah-lot-2', 'Tanah Lot 2'),
  ('sanur', 'Sanur'),
  ('tanjung-benoa', 'Tanjung Benoa'),
  ('ks-square', 'KS Square'),
  ('semat', 'Semat')
on conflict (id) do update set name = excluded.name;

-- Seed jadwal shift resmi per kantor
insert into public.office_shifts (office_id, shift_code, label, start_time, end_time, sort_order) values
  ('tanah-lot-1', 'pagi', 'Pagi (08.00–16.00)', '08:00', '16:00', 1),
  ('tanah-lot-1', 'sore', 'Sore (11.00–19.00)', '11:00', '19:00', 3),
  ('tanah-lot-1', 'pagi-sore', 'Pagi dan Sore (08.00–19.00)', '08:00', '19:00', 4),
  ('tanah-lot-2', 'sore', 'Sore (11.00–16.00)', '11:00', '16:00', 3),
  ('sanur', 'pagi', 'Pagi (07.00–15.00)', '07:00', '15:00', 1),
  ('tanjung-benoa', 'pagi', 'Pagi (08.00–16.00)', '08:00', '16:00', 1),
  ('tanjung-benoa', 'sore', 'Sore (15.00–23.00)', '15:00', '23:00', 3),
  ('tanjung-benoa', 'pagi-sore', 'Pagi dan Sore (08.00–23.00)', '08:00', '23:00', 4),
  ('ks-square', 'pagi', 'Pagi (08.00–16.00)', '08:00', '16:00', 1),
  ('ks-square', 'sore', 'Sore (15.00–22.00)', '15:00', '22:00', 3),
  ('ks-square', 'pagi-sore', 'Pagi dan Sore (08.00–22.00)', '08:00', '22:00', 4),
  ('semat', 'pagi', 'Pagi (08.00–16.00)', '08:00', '16:00', 1),
  ('semat', 'mid', 'Mid (10.00–18.00)', '10:00', '18:00', 2),
  ('semat', 'sore', 'Sore (15.00–22.00)', '15:00', '22:00', 3),
  ('semat', 'pagi-sore', 'Pagi dan Sore (08.00–22.00)', '08:00', '22:00', 4)
on conflict (office_id, shift_code) do update
set
  label = excluded.label,
  start_time = excluded.start_time,
  end_time = excluded.end_time,
  sort_order = excluded.sort_order;

-- Aktifkan Realtime untuk sinkronisasi otomatis lintas perangkat
do $$
begin
  alter publication supabase_realtime add table public.employees, public.attendance_records, public.leave_requests, public.device_change_requests;
exception
  when duplicate_object then null;
end $$;

-- ============================================================================
-- CONTOH MENGHUBUNGKAN AKUN PERTAMA SETELAH MEMBUAT USER DI SUPABASE AUTH
-- (Jalankan secara manual setelah membuat user di Authentication -> Users)
-- ============================================================================
-- 1) Menjadikan akun sebagai Manajer/HR:
-- insert into public.user_profiles (user_id, role, display_name)
-- values ('UUID_USER_AUTH_HR', 'manager', 'Admin HR')
-- on conflict (user_id) do update set role = 'manager', display_name = excluded.display_name;
--
-- 2) Menghubungkan akun Karyawan ke baris public.employees:
-- insert into public.user_profiles (user_id, role, employee_id, display_name)
-- values ('UUID_USER_AUTH_KARYAWAN', 'employee', 'UUID_BARIS_EMPLOYEES', 'Nama Karyawan')
-- on conflict (user_id) do update set
--   role = 'employee',
--   employee_id = excluded.employee_id,
--   display_name = excluded.display_name;
