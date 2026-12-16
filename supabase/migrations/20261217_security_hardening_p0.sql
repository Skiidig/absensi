-- Migrasi P0: Security Hardening Absensi QR
-- 1. Menutup bypass INSERT/UPDATE langsung pada attendance_records oleh karyawan.
-- 2. Mengetatkan RLS SELECT agar karyawan hanya membaca data miliknya sendiri.
-- 3. Membatasi kolom yang dapat dibaca anon pada offices & office_shifts.
-- 4. Menambahkan RPC submit_qr_attendance (SECURITY DEFINER) yang memvalidasi
--    geofence fail-closed, akurasi GPS, device binding, shift, dan waktu WITA di server.
--
-- Jalankan file ini di Supabase SQL Editor pada database yang sudah ada.
-- Setelah migrasi, HR WAJIB mengisi latitude, longitude, dan radius_meters untuk
-- keenam kantor melalui menu Persetujuan HR -> Lokasi Kantor (geofence fail-closed).

-- ============================================================================
-- 1. RLS SELECT: karyawan hanya membaca data miliknya sendiri
-- ============================================================================

drop policy if exists "employees_select_authenticated" on public.employees;
create policy "employees_select_authenticated"
  on public.employees for select
  to authenticated
  using (private.is_manager() or id = private.current_employee_id());

drop policy if exists "attendance_select_authenticated" on public.attendance_records;
create policy "attendance_select_authenticated"
  on public.attendance_records for select
  to authenticated
  using (private.is_manager() or employee_id = private.current_employee_id());

drop policy if exists "leave_requests_select_authenticated" on public.leave_requests;
create policy "leave_requests_select_authenticated"
  on public.leave_requests for select
  to authenticated
  using (private.is_manager() or employee_id = private.current_employee_id());

-- ============================================================================
-- 2. Cabut INSERT/UPDATE langsung attendance_records untuk karyawan biasa
-- ============================================================================

drop policy if exists "attendance_insert_manager_or_own_qr" on public.attendance_records;
drop policy if exists "attendance_update_manager_or_own_qr" on public.attendance_records;

drop policy if exists "attendance_insert_manager" on public.attendance_records;
create policy "attendance_insert_manager"
  on public.attendance_records for insert
  to authenticated
  with check (private.is_manager());

drop policy if exists "attendance_update_manager" on public.attendance_records;
create policy "attendance_update_manager"
  on public.attendance_records for update
  to authenticated
  using (private.is_manager())
  with check (private.is_manager());

-- ============================================================================
-- 3. Batasi akses anon pada katalog kantor & shift (hanya info minimum)
-- ============================================================================

grant select on public.offices, public.office_shifts to authenticated;
revoke select on public.offices, public.office_shifts from anon;
grant select (id, name) on public.offices to anon;
grant select (id, office_id, shift_code, label, start_time, end_time, sort_order)
  on public.office_shifts to anon;

-- ============================================================================
-- 4. RPC absensi QR dengan validasi penuh di server
-- ============================================================================

create or replace function public.submit_qr_attendance(
  p_office_id text,
  p_shift_code text,
  p_action text,
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_meters double precision,
  p_device_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_emp_id uuid;
  v_employee public.employees%rowtype;
  v_office public.offices%rowtype;
  v_shift public.office_shifts%rowtype;
  v_existing public.attendance_records%rowtype;
  v_record public.attendance_records%rowtype;
  v_action text;
  v_office_id text;
  v_shift_code text;
  v_device_id text;
  v_conflict_name text;
  v_now timestamp;
  v_today date;
  v_hhmm text;
  v_minutes integer;
  v_start_min integer;
  v_open_min integer;
  v_close_min integer;
  v_end_min integer;
  v_unlock_min integer;
  v_open_time text;
  v_close_time text;
  v_status text;
  v_dlat double precision;
  v_dlon double precision;
  v_a double precision;
  v_distance double precision;
begin
  v_emp_id := private.current_employee_id();
  if v_emp_id is null then
    raise exception 'NO_EMPLOYEE: Akun ini belum terhubung ke profil karyawan.';
  end if;

  v_action := lower(btrim(coalesce(p_action, '')));
  if v_action not in ('check_in', 'check_out') then
    raise exception 'ACTION_INVALID: Aksi absensi tidak valid.';
  end if;

  v_office_id := nullif(btrim(coalesce(p_office_id, '')), '');
  if v_office_id is null then
    raise exception 'OFFICE_INVALID: Kantor tidak valid.';
  end if;

  v_shift_code := nullif(btrim(coalesce(p_shift_code, '')), '');
  v_device_id := nullif(btrim(coalesce(p_device_id, '')), '');
  if v_device_id is null then
    raise exception 'DEVICE_REQUIRED: Perangkat tidak dikenali. Buka ulang halaman absensi.';
  end if;

  -- Kunci baris karyawan agar check-in/check-out dan binding device berurutan atomik.
  select * into v_employee
  from public.employees
  where id = v_emp_id
  for update;

  if not found then
    raise exception 'NO_EMPLOYEE: Profil karyawan tidak ditemukan.';
  end if;

  -- Serialisasi binding device lintas karyawan (satu device hanya untuk satu akun).
  perform pg_advisory_xact_lock(hashtext(v_device_id)::bigint);

  if v_employee.trusted_device_id is not null
     and v_employee.trusted_device_id <> v_device_id then
    raise exception 'DEVICE_MISMATCH: Perangkat ini belum disetujui untuk akun Anda. Ajukan izin ganti perangkat ke Manajer/HR.';
  end if;

  if v_employee.trusted_device_id is null then
    select name into v_conflict_name
    from public.employees
    where trusted_device_id = v_device_id
      and id <> v_emp_id
    limit 1;
    if v_conflict_name is not null then
      raise exception 'DEVICE_CONFLICT: Perangkat ini sudah terdaftar untuk akun %.', v_conflict_name;
    end if;
  end if;

  select * into v_office
  from public.offices
  where id = v_office_id;
  if not found then
    raise exception 'OFFICE_INVALID: Kantor tidak ditemukan.';
  end if;

  -- Geofence fail-closed: kantor wajib memiliki koordinat dan radius aktif.
  if v_office.latitude is null
     or v_office.longitude is null
     or v_office.radius_meters is null
     or v_office.radius_meters <= 0 then
    raise exception 'GEOFENCE_NOT_CONFIGURED: Lokasi geofence kantor belum dikonfigurasi HR. Hubungi Manajer/HR terlebih dahulu.';
  end if;

  if p_accuracy_meters is null
     or p_accuracy_meters <= 0
     or p_accuracy_meters > 150 then
    raise exception 'GPS_ACCURACY_TOO_LOW: Akurasi GPS terlalu rendah atau tidak tersedia. Aktifkan lokasi GPS yang akurat lalu coba lagi.';
  end if;

  if p_latitude is null
     or p_longitude is null
     or p_latitude < -90
     or p_latitude > 90
     or p_longitude < -180
     or p_longitude > 180 then
    raise exception 'GPS_INVALID: Koordinat lokasi GPS tidak valid.';
  end if;

  v_dlat := radians(p_latitude - v_office.latitude);
  v_dlon := radians(p_longitude - v_office.longitude);
  v_a := power(sin(v_dlat / 2), 2)
    + cos(radians(v_office.latitude)) * cos(radians(p_latitude))
    * power(sin(v_dlon / 2), 2);
  v_a := greatest(0, least(1, v_a));
  v_distance := 6371000 * 2 * atan2(sqrt(v_a), sqrt(1 - v_a));

  if v_distance > v_office.radius_meters then
    raise exception 'OUTSIDE_GEOFENCE: Lokasi Anda berada di luar radius % (jarak terdeteksi % m, batas maksimal % m).',
      v_office.name, round(v_distance::numeric), v_office.radius_meters;
  end if;

  -- Waktu resmi server dalam WITA (Asia/Makassar).
  v_now := now() at time zone 'Asia/Makassar';
  v_today := v_now::date;
  v_hhmm := to_char(v_now, 'HH24:MI');
  v_minutes := extract(hour from v_now)::integer * 60 + extract(minute from v_now)::integer;

  if v_action = 'check_in' then
    if v_shift_code is null then
      raise exception 'SHIFT_INVALID: Pilih shift terlebih dahulu.';
    end if;

    select * into v_shift
    from public.office_shifts
    where office_id = v_office_id
      and shift_code = v_shift_code;
    if not found then
      raise exception 'SHIFT_INVALID: Shift tidak tersedia untuk kantor ini.';
    end if;

    v_start_min := extract(hour from v_shift.start_time)::integer * 60
      + extract(minute from v_shift.start_time)::integer;
    v_open_min := greatest(0, v_start_min - 60);
    v_close_min := least(1439, v_start_min + 60);
    v_open_time := to_char(make_time(v_open_min / 60, v_open_min % 60, 0), 'HH24:MI');
    v_close_time := to_char(make_time(v_close_min / 60, v_close_min % 60, 0), 'HH24:MI');

    if v_minutes < v_open_min then
      raise exception 'CHECKIN_NOT_OPEN: Waktu check-in shift ini belum dibuka (dibuka pukul %).',
        v_open_time;
    end if;
    if v_minutes > v_close_min then
      raise exception 'CHECKIN_CLOSED: Batas waktu check-in shift ini sudah tutup pukul %.',
        v_close_time;
    end if;

    select * into v_existing
    from public.attendance_records
    where employee_id = v_emp_id
      and attendance_date = v_today
    for update;

    if found and v_existing.check_in_time is not null then
      raise exception 'ALREADY_CHECKED_IN: Anda sudah melakukan check-in hari ini di %.',
        coalesce(nullif(v_existing.office_name, ''), nullif(v_existing.office_id, ''), 'kantor');
    end if;

    if v_employee.trusted_device_id is null then
      update public.employees
      set trusted_device_id = v_device_id,
          trusted_device_bound_at = now()
      where id = v_emp_id;
    end if;

    v_status := case when v_minutes > v_start_min then 'Terlambat' else 'Hadir' end;

    insert into public.attendance_records (
      employee_id,
      employee_name,
      attendance_date,
      status,
      check_in_time,
      check_out_time,
      office_id,
      office_name,
      shift_code,
      shift_label,
      source,
      note
    ) values (
      v_emp_id,
      v_employee.name,
      v_today,
      v_status,
      v_hhmm,
      null,
      v_office_id,
      v_office.name,
      v_shift.shift_code,
      v_shift.label,
      'qr-absen',
      ''
    )
    on conflict (employee_id, attendance_date) do update
    set
      employee_name = excluded.employee_name,
      status = excluded.status,
      check_in_time = excluded.check_in_time,
      check_out_time = null,
      office_id = excluded.office_id,
      office_name = excluded.office_name,
      shift_code = excluded.shift_code,
      shift_label = excluded.shift_label,
      source = 'qr-absen',
      note = '',
      updated_at = now()
    returning * into v_record;

  else
    select * into v_existing
    from public.attendance_records
    where employee_id = v_emp_id
      and attendance_date = v_today
    for update;

    if not found or v_existing.check_in_time is null then
      raise exception 'CHECKIN_NOT_FOUND: Data check-in hari ini tidak ditemukan.';
    end if;

    if v_existing.check_out_time is not null then
      raise exception 'ALREADY_CHECKED_OUT: Check-out hari ini sudah tercatat sebelumnya.';
    end if;

    if v_existing.office_id is distinct from v_office_id then
      raise exception 'OFFICE_MISMATCH: Anda sudah check-in hari ini di %. Check-out tidak dapat dilakukan dari kantor %.',
        coalesce(nullif(v_existing.office_name, ''), nullif(v_existing.office_id, ''), 'kantor lain'),
        v_office.name;
    end if;

    v_shift_code := nullif(btrim(coalesce(v_existing.shift_code, '')), '');
    if v_shift_code is null then
      raise exception 'SHIFT_INVALID: Jadwal shift untuk data check-in ini tidak ditemukan.';
    end if;

    select * into v_shift
    from public.office_shifts
    where office_id = v_existing.office_id
      and shift_code = v_shift_code;
    if not found then
      raise exception 'SHIFT_INVALID: Jadwal shift untuk data check-in ini tidak ditemukan.';
    end if;

    v_end_min := extract(hour from v_shift.end_time)::integer * 60
      + extract(minute from v_shift.end_time)::integer;
    v_unlock_min := greatest(0, v_end_min - 20);

    if v_minutes < v_unlock_min then
      raise exception 'CHECKOUT_LOCKED: Check-out baru tersedia pukul %.',
        to_char(make_time(v_unlock_min / 60, v_unlock_min % 60, 0), 'HH24:MI');
    end if;

    if v_employee.trusted_device_id is null then
      update public.employees
      set trusted_device_id = v_device_id,
          trusted_device_bound_at = now()
      where id = v_emp_id;
    end if;

    update public.attendance_records
    set check_out_time = v_hhmm,
        updated_at = now()
    where id = v_existing.id
    returning * into v_record;
  end if;

  return to_jsonb(v_record);
end;
$$;

revoke all on function public.submit_qr_attendance(text, text, text, double precision, double precision, double precision, text) from public, anon;
grant execute on function public.submit_qr_attendance(text, text, text, double precision, double precision, double precision, text) to authenticated;
