-- Migrasi P1: Persetujuan cuti & izin perangkat dalam transaksi atomik
-- 1. public.decide_leave_request: cek manager, lock request & employee, tolak
--    double-approve, cek kuota cuti, tambah used_leave + update status satu transaksi.
-- 2. public.decide_device_change_request: cek manager, lock request, tolak
--    double-approve, lepas perangkat bentrok, pindahkan device + update status satu transaksi.
--
-- Jalankan file ini di Supabase SQL Editor setelah migrasi 20261217_security_hardening_p0.sql.

create or replace function public.decide_leave_request(
  p_request_id uuid,
  p_decision text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_decision text;
  v_request public.leave_requests%rowtype;
  v_employee public.employees%rowtype;
  v_updated public.leave_requests%rowtype;
  v_note text;
  v_days integer := 0;
  v_quota_days integer := 0;
  v_remaining integer;
begin
  if not private.is_manager() then
    raise exception 'FORBIDDEN: Hanya Manajer/HR yang dapat memproses persetujuan.';
  end if;

  v_decision := btrim(coalesce(p_decision, ''));
  if v_decision not in ('Disetujui', 'Ditolak') then
    raise exception 'DECISION_INVALID: Keputusan harus Disetujui atau Ditolak.';
  end if;

  select * into v_request
  from public.leave_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'REQUEST_NOT_FOUND: Pengajuan tidak ditemukan.';
  end if;

  if v_request.status <> 'Menunggu' then
    raise exception 'REQUEST_ALREADY_DECIDED: Pengajuan ini sudah diputuskan sebelumnya.';
  end if;

  select * into v_employee
  from public.employees
  where id = v_request.employee_id
  for update;

  if not found then
    raise exception 'EMPLOYEE_NOT_FOUND: Data karyawan pengaju tidak ditemukan.';
  end if;

  if v_decision = 'Disetujui' and v_request.type = 'Cuti' then
    v_days := greatest(1, (v_request.end_date - v_request.start_date) + 1);
    v_remaining := greatest(0, v_employee.leave_quota - v_employee.used_leave);

    if v_employee.used_leave + v_days > v_employee.leave_quota then
      raise exception 'LEAVE_QUOTA_INSUFFICIENT: Kuota cuti tidak mencukupi. Sisa kuota % hari, pengajuan % hari.',
        v_remaining, v_days;
    end if;

    update public.employees
    set used_leave = used_leave + v_days
    where id = v_employee.id
    returning * into v_employee;

    v_quota_days := v_days;
  end if;

  v_note := nullif(btrim(coalesce(p_note, '')), '');
  if v_note is null then
    v_note := case when v_decision = 'Disetujui' then 'Disetujui oleh HR.' else '' end;
  end if;

  update public.leave_requests
  set status = v_decision,
      decision_note = v_note,
      decided_by = auth.uid(),
      decided_at = now()
  where id = p_request_id
  returning * into v_updated;

  return jsonb_build_object(
    'request', to_jsonb(v_updated),
    'quota_deducted_days', v_quota_days
  );
end;
$$;

revoke all on function public.decide_leave_request(uuid, text, text) from public, anon;
grant execute on function public.decide_leave_request(uuid, text, text) to authenticated;

create or replace function public.decide_device_change_request(
  p_request_id uuid,
  p_decision text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_decision text;
  v_request public.device_change_requests%rowtype;
  v_employee public.employees%rowtype;
  v_conflict public.employees%rowtype;
  v_updated_request public.device_change_requests%rowtype;
  v_updated_employee public.employees%rowtype;
  v_cleared_employee_id uuid;
  v_note text;
  v_now timestamptz := now();
begin
  if not private.is_manager() then
    raise exception 'FORBIDDEN: Hanya Manajer/HR yang dapat memproses persetujuan.';
  end if;

  v_decision := btrim(coalesce(p_decision, ''));
  if v_decision not in ('Disetujui', 'Ditolak') then
    raise exception 'DECISION_INVALID: Keputusan harus Disetujui atau Ditolak.';
  end if;

  select * into v_request
  from public.device_change_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'REQUEST_NOT_FOUND: Permintaan izin perangkat tidak ditemukan.';
  end if;

  if v_request.status <> 'Menunggu' then
    raise exception 'REQUEST_ALREADY_DECIDED: Permintaan ini sudah diproses sebelumnya.';
  end if;

  select * into v_employee
  from public.employees
  where id = v_request.employee_id
  for update;

  if not found then
    raise exception 'EMPLOYEE_NOT_FOUND: Data karyawan pemohon tidak ditemukan.';
  end if;

  if v_decision = 'Disetujui' then
    select * into v_conflict
    from public.employees
    where trusted_device_id = v_request.requested_device_id
      and id <> v_request.employee_id
    for update;

    if found then
      update public.employees
      set trusted_device_id = null,
          trusted_device_label = '',
          trusted_device_bound_at = null
      where id = v_conflict.id;
      v_cleared_employee_id := v_conflict.id;
    end if;

    update public.employees
    set trusted_device_id = v_request.requested_device_id,
        trusted_device_label = coalesce(nullif(v_request.requested_device_label, ''), 'Perangkat Baru'),
        trusted_device_bound_at = v_now
    where id = v_request.employee_id
    returning * into v_updated_employee;
  end if;

  v_note := nullif(btrim(coalesce(p_note, '')), '');
  if v_note is null then
    v_note := case
      when v_decision = 'Disetujui' then 'Perangkat baru disetujui oleh HR.'
      else ''
    end;
  end if;

  update public.device_change_requests
  set status = v_decision,
      decision_note = v_note,
      decided_by = auth.uid(),
      decided_at = v_now
  where id = p_request_id
  returning * into v_updated_request;

  return jsonb_build_object(
    'request', to_jsonb(v_updated_request),
    'updated_employee', case
      when v_updated_employee.id is not null then to_jsonb(v_updated_employee)
      else null
    end,
    'cleared_employee_id', v_cleared_employee_id
  );
end;
$$;

revoke all on function public.decide_device_change_request(uuid, text, text) from public, anon;
grant execute on function public.decide_device_change_request(uuid, text, text) to authenticated;
