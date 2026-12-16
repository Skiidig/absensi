-- Migrasi: Hapus index duplikat/redundan dan tambahkan index foreign key
drop index if exists public.idx_attendance_emp_date;
drop index if exists public.idx_user_profiles_employee_id;
drop index if exists public.idx_office_shifts_office_id;

create index if not exists idx_attendance_records_office_id
  on public.attendance_records (office_id);
create index if not exists idx_device_change_requests_conflict_employee_id
  on public.device_change_requests (conflict_employee_id);
create index if not exists idx_device_change_requests_decided_by
  on public.device_change_requests (decided_by);
create index if not exists idx_leave_requests_decided_by
  on public.leave_requests (decided_by);
