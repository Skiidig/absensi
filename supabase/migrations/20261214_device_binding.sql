-- Migrasi: Device Binding + Permintaan Izin Perangkat Baru (Anti Titip Absen)
alter table public.employees add column if not exists trusted_device_id text;
alter table public.employees add column if not exists trusted_device_label text not null default '';
alter table public.employees add column if not exists trusted_device_bound_at timestamptz;

create unique index if not exists idx_employees_trusted_device_unique
  on public.employees (trusted_device_id)
  where trusted_device_id is not null;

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

grant select, insert, update, delete on public.device_change_requests to authenticated;
alter table public.device_change_requests enable row level security;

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

do $$
begin
  alter publication supabase_realtime add table public.device_change_requests;
exception
  when duplicate_object then null;
end $$;
