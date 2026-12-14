import { supabase } from '../utils/supabase.js';
import {
  calculateDistanceMeters,
  formatDistanceMeters,
  hasOfficeGeofence,
} from '../features/absen/geoUtils.js';

function isMissingGeoColumnsError(err) {
  const msg = String(err?.message || '').toLowerCase();
  return (
    err?.code === '42703' ||
    msg.includes('latitude') ||
    msg.includes('longitude') ||
    msg.includes('radius_meters')
  );
}

function isMissingDeviceSchemaError(err) {
  const msg = String(err?.message || '').toLowerCase();
  const code = String(err?.code || '');
  return (
    code === '42P01' ||
    code === '42703' ||
    code === '42883' ||
    code === 'PGRST202' ||
    code === 'PGRST205' ||
    msg.includes('trusted_device') ||
    msg.includes('device_change_requests') ||
    msg.includes('register_first_trusted_device')
  );
}

function mapOfficeFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    radiusMeters: row.radius_meters ?? null,
  };
}

function assertClient() {
  if (!supabase) {
    throw new Error('Konfigurasi Supabase belum tersedia di .env.local.');
  }
  return supabase;
}

function mapEmployeeFromDb(row) {
  return {
    id: row.id,
    name: row.name,
    initials: row.initials,
    role: row.role || 'Karyawan',
    division: row.division || 'Umum',
    email: row.email || '',
    phone: row.phone || '',
    workSchedule: row.work_schedule || '-',
    offWeekdays: Array.isArray(row.off_weekdays) ? row.off_weekdays : [],
    leaveQuota: Number(row.leave_quota) || 0,
    usedLeave: Number(row.used_leave) || 0,
    officeId: row.office_id || null,
    trustedDeviceId: row.trusted_device_id || null,
    trustedDeviceLabel: row.trusted_device_label || '',
    trustedDeviceBoundAt: row.trusted_device_bound_at || null,
  };
}

function mapDeviceChangeRequestFromDb(row) {
  return {
    id: row.id,
    kind: 'device',
    employeeId: row.employee_id,
    employeeName: row.employee_name,
    division: row.division || 'Umum',
    type: 'Izin Perangkat',
    currentDeviceLabel: row.current_device_label || '',
    requestedDeviceId: row.requested_device_id,
    requestedDeviceLabel: row.requested_device_label || '',
    conflictEmployeeId: row.conflict_employee_id || null,
    conflictEmployeeName: row.conflict_employee_name || '',
    reason: row.reason || '',
    status: row.status || 'Menunggu',
    decisionNote: row.decision_note || '',
    decidedAt: row.decided_at || null,
    submittedAt: row.created_at ? String(row.created_at).slice(0, 10) : '',
    createdAt: row.created_at || '',
  };
}

function mapUserProfileFromDb(row) {
  if (!row) return null;
  return {
    userId: row.user_id,
    role: row.role,
    employeeId: row.employee_id || null,
    displayName: row.display_name || '',
  };
}

function mapAttendanceFromDb(row) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    employeeName: row.employee_name,
    date: row.attendance_date,
    time: row.check_in_time || '',
    checkInTime: row.check_in_time || null,
    checkOutTime: row.check_out_time || null,
    officeId: row.office_id || null,
    office: row.office_name || '',
    shiftId: row.shift_code || null,
    shiftLabel: row.shift_label || '',
    status: row.status,
    source: row.source || 'manual',
    note: row.note || '',
  };
}

function mapLeaveRequestFromDb(row) {
  return {
    id: row.id,
    employeeId: row.employee_id,
    employeeName: row.employee_name,
    division: row.division || 'Umum',
    type: row.type,
    startDate: row.start_date,
    endDate: row.end_date,
    reason: row.reason,
    status: row.status,
    submittedAt: row.submitted_at,
    decisionNote: row.decision_note || '',
    decidedBy: row.decided_by || null,
    decidedAt: row.decided_at || null,
  };
}

export async function getSession() {
  const client = assertClient();
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  return data?.session || null;
}

export function onAuthStateChange(callback) {
  const client = assertClient();
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session || null);
  });
  return () => data.subscription.unsubscribe();
}

export async function signInWithPassword(email, password) {
  const client = assertClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const client = assertClient();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function fetchUserProfile(userId) {
  const client = assertClient();
  const { data, error } = await client
    .from('user_profiles')
    .select('user_id, role, employee_id, display_name')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return mapUserProfileFromDb(data);
}

export async function fetchOfficesAndShifts() {
  const client = assertClient();
  let officesRes = await client
    .from('offices')
    .select('id, name, latitude, longitude, radius_meters')
    .order('name', { ascending: true });

  if (officesRes.error && isMissingGeoColumnsError(officesRes.error)) {
    officesRes = await client
      .from('offices')
      .select('id, name')
      .order('name', { ascending: true });
  }

  const shiftsRes = await client
    .from('office_shifts')
    .select('id, office_id, shift_code, label, start_time, end_time, sort_order')
    .order('sort_order', { ascending: true });

  if (officesRes.error) throw officesRes.error;
  if (shiftsRes.error) throw shiftsRes.error;

  const offices = (officesRes.data || []).map(mapOfficeFromDb);

  const shifts = (shiftsRes.data || []).map((row) => ({
    id: row.id,
    officeId: row.office_id,
    shiftCode: row.shift_code,
    label: row.label,
    startTime: row.start_time,
    endTime: row.end_time,
    sortOrder: row.sort_order,
  }));

  return { offices, shifts };
}

export async function updateOfficeLocationInDb({
  officeId,
  latitude,
  longitude,
  radiusMeters,
}) {
  const client = assertClient();
  const { data, error } = await client
    .from('offices')
    .update({
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      radius_meters: radiusMeters ?? null,
    })
    .eq('id', officeId)
    .select('id, name, latitude, longitude, radius_meters')
    .single();

  if (error) {
    if (isMissingGeoColumnsError(error)) {
      throw new Error(
        'Kolom koordinat & radius belum ada di tabel public.offices. Jalankan SQL migrasi supabase/migrations/20261213_office_geofence.sql di Supabase SQL Editor terlebih dahulu.'
      );
    }
    throw error;
  }

  return mapOfficeFromDb(data);
}

export async function fetchEmployees() {
  const client = assertClient();
  const { data, error } = await client
    .from('employees')
    .select('*')
    .order('name', { ascending: true });

  if (error) throw error;
  return (data || []).map(mapEmployeeFromDb);
}

export async function saveEmployeeToDb(employeeData) {
  const client = assertClient();
  const payload = {
    name: employeeData.name,
    initials: employeeData.initials,
    role: employeeData.role || 'Karyawan',
    division: employeeData.division || 'Umum',
    email: employeeData.email?.trim() ? employeeData.email.trim() : null,
    phone: employeeData.phone || '',
    work_schedule: employeeData.workSchedule || '-',
    off_weekdays: Array.isArray(employeeData.offWeekdays) ? employeeData.offWeekdays : [],
    leave_quota: Math.max(0, Number(employeeData.leaveQuota) || 0),
    used_leave: Math.max(0, Number(employeeData.usedLeave) || 0),
    office_id: employeeData.officeId || null,
  };

  if (employeeData.id) {
    const { data, error } = await client
      .from('employees')
      .update(payload)
      .eq('id', employeeData.id)
      .select()
      .single();
    if (error) throw error;
    return mapEmployeeFromDb(data);
  }

  const { data, error } = await client
    .from('employees')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return mapEmployeeFromDb(data);
}

export async function createEmployeeWithAccountInDb(employeeData) {
  const client = assertClient();
  const { data, error } = await client.functions.invoke('create-employee-account', {
    body: {
      name: employeeData.name,
      initials: employeeData.initials,
      role: employeeData.role || 'Karyawan',
      division: employeeData.division || 'Umum',
      email: employeeData.email?.trim() || '',
      phone: employeeData.phone || '',
      workSchedule: employeeData.workSchedule || '-',
      offWeekdays: Array.isArray(employeeData.offWeekdays) ? employeeData.offWeekdays : [],
      leaveQuota: Math.max(0, Number(employeeData.leaveQuota) || 0),
      usedLeave: Math.max(0, Number(employeeData.usedLeave) || 0),
      officeId: employeeData.officeId || null,
      password: employeeData.accountPassword || '',
      accountRole: employeeData.accountRole || 'employee',
    },
  });

  if (error) {
    let serverMessage = '';
    try {
      const errorBody = await error.context?.json?.();
      serverMessage = errorBody?.error || '';
    } catch {
      serverMessage = '';
    }

    if (serverMessage) {
      throw new Error(serverMessage);
    }

    throw new Error(
      error.message?.includes('Failed to send a request to the Edge Function')
        ? 'Edge Function create-employee-account belum di-deploy di Supabase Dashboard.'
        : error.message || 'Gagal membuat akun karyawan.'
    );
  }

  if (!data?.employee) {
    throw new Error('Respons pembuatan akun karyawan dari server tidak lengkap.');
  }

  return {
    employee: mapEmployeeFromDb(data.employee),
    account: data.account,
  };
}

export async function fetchAttendanceRecords() {
  const client = assertClient();
  const { data, error } = await client
    .from('attendance_records')
    .select('*')
    .order('attendance_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapAttendanceFromDb);
}

export async function upsertAttendanceRecordToDb(record) {
  const client = assertClient();
  const row = {
    employee_id: record.employeeId,
    employee_name: record.employeeName,
    attendance_date: record.date,
    status: record.status,
    check_in_time: record.checkInTime ?? (record.time || null),
    check_out_time: record.checkOutTime ?? null,
    office_id: record.officeId || null,
    office_name: record.office || '',
    shift_code: record.shiftId || null,
    shift_label: record.shiftLabel || '',
    source: record.source || 'manual',
    note: record.note || '',
  };

  const { data, error } = await client
    .from('attendance_records')
    .upsert(row, { onConflict: 'employee_id,attendance_date' })
    .select()
    .single();

  if (error) throw error;
  return mapAttendanceFromDb(data);
}

async function verifyOfficeGeofenceInDb(client, officeId, officeName, coords) {
  if (!officeId) return;

  const { data, error } = await client
    .from('offices')
    .select('id, name, latitude, longitude, radius_meters')
    .eq('id', officeId)
    .maybeSingle();

  if (error) {
    if (isMissingGeoColumnsError(error)) return;
    throw error;
  }

  if (!data) return;
  const office = mapOfficeFromDb(data);
  if (!hasOfficeGeofence(office)) return;

  if (
    !coords ||
    !Number.isFinite(Number(coords.latitude)) ||
    !Number.isFinite(Number(coords.longitude))
  ) {
    throw new Error(
      `Lokasi GPS diperlukan untuk absen di ${office.name || officeName || officeId}.`
    );
  }

  const distance = calculateDistanceMeters(
    Number(coords.latitude),
    Number(coords.longitude),
    Number(office.latitude),
    Number(office.longitude)
  );
  const maxRadius = Number(office.radiusMeters);

  if (distance > maxRadius) {
    throw new Error(
      `Lokasi Anda berada di luar radius ${office.name || officeName || officeId} (jarak terdeteksi ${formatDistanceMeters(distance)}, batas maksimal ${maxRadius} m).`
    );
  }
}

async function verifyEmployeeDeviceInDb(client, employeeId, deviceId) {
  if (!employeeId) return;

  const { data, error } = await client
    .from('employees')
    .select('trusted_device_id')
    .eq('id', employeeId)
    .maybeSingle();

  if (error) {
    if (isMissingDeviceSchemaError(error)) return;
    throw error;
  }

  if (!data || !data.trusted_device_id) return;

  if (!deviceId || data.trusted_device_id !== deviceId) {
    throw new Error(
      'Perangkat ini tidak terdaftar untuk akun Anda. Ajukan izin perangkat baru ke Manajer/HR terlebih dahulu.'
    );
  }
}

export async function recordQrCheckInToDb(record) {
  const client = assertClient();
  await verifyEmployeeDeviceInDb(client, record.employeeId, record.deviceId);
  await verifyOfficeGeofenceInDb(client, record.officeId, record.office, record.coords);

  const { data: existing, error: fetchError } = await client
    .from('attendance_records')
    .select('id, office_id, office_name, check_in_time')
    .eq('employee_id', record.employeeId)
    .eq('attendance_date', record.date)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (existing && existing.check_in_time) {
    if (existing.office_id && record.officeId && existing.office_id !== record.officeId) {
      throw new Error(
        `Anda sudah check-in hari ini di ${existing.office_name || existing.office_id}. Tidak dapat melakukan check-in di ${record.office || record.officeId}.`
      );
    }
    throw new Error(
      `Anda sudah melakukan check-in hari ini di ${existing.office_name || record.office || 'kantor tersebut'}.`
    );
  }

  return upsertAttendanceRecordToDb({
    ...record,
    source: 'qr-absen',
  });
}

export async function recordQrCheckOutToDb({
  employeeId,
  date,
  officeId,
  officeName,
  checkOutTime,
  coords,
  deviceId,
}) {
  const client = assertClient();
  await verifyEmployeeDeviceInDb(client, employeeId, deviceId);
  await verifyOfficeGeofenceInDb(client, officeId, officeName, coords);

  const { data: existing, error: fetchError } = await client
    .from('attendance_records')
    .select('id, office_id, office_name, check_in_time, check_out_time')
    .eq('employee_id', employeeId)
    .eq('attendance_date', date)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (!existing || !existing.check_in_time) {
    throw new Error('Data check-in hari ini tidak ditemukan.');
  }

  if (existing.office_id && officeId && existing.office_id !== officeId) {
    throw new Error(
      `Anda sudah check-in hari ini di ${existing.office_name || existing.office_id}. Check-out tidak dapat dilakukan dari ${officeName || officeId}.`
    );
  }

  if (existing.check_out_time) {
    throw new Error('Check-out hari ini sudah tercatat sebelumnya.');
  }

  const { data, error } = await client
    .from('attendance_records')
    .update({ check_out_time: checkOutTime })
    .eq('id', existing.id)
    .eq('employee_id', employeeId)
    .select()
    .single();

  if (error) throw error;
  return mapAttendanceFromDb(data);
}

export async function fetchLeaveRequests() {
  const client = assertClient();
  const { data, error } = await client
    .from('leave_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map(mapLeaveRequestFromDb);
}

export async function createLeaveRequestInDb(payload) {
  const client = assertClient();
  const row = {
    employee_id: payload.employeeId,
    employee_name: payload.employeeName,
    division: payload.division || 'Umum',
    type: payload.type,
    start_date: payload.startDate,
    end_date: payload.endDate,
    reason: payload.reason,
    status: 'Menunggu',
  };

  const { data, error } = await client
    .from('leave_requests')
    .insert(row)
    .select()
    .single();

  if (error) throw error;
  return mapLeaveRequestFromDb(data);
}

export async function decideLeaveRequestInDb({
  requestId,
  nextStatus,
  decisionNote,
  decidedBy,
  approveLeaveDays = 0,
  employeeId = null,
  currentUsedLeave = 0,
}) {
  const client = assertClient();
  const { data, error } = await client
    .from('leave_requests')
    .update({
      status: nextStatus,
      decision_note: decisionNote,
      decided_by: decidedBy || null,
      decided_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .select()
    .single();

  if (error) throw error;

  if (nextStatus === 'Disetujui' && approveLeaveDays > 0 && employeeId) {
    const { error: empError } = await client
      .from('employees')
      .update({ used_leave: Math.max(0, Number(currentUsedLeave) || 0) + approveLeaveDays })
      .eq('id', employeeId);
    if (empError) throw empError;
  }

  return mapLeaveRequestFromDb(data);
}

export async function fetchDeviceChangeRequests() {
  const client = assertClient();
  const { data, error } = await client
    .from('device_change_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingDeviceSchemaError(error)) return [];
    throw error;
  }

  return (data || []).map(mapDeviceChangeRequestFromDb);
}

export async function verifyOrRegisterTrustedDeviceInDb({ deviceId, deviceLabel }) {
  const client = assertClient();
  const { data, error } = await client.rpc('register_first_trusted_device', {
    p_device_id: deviceId,
    p_device_label: deviceLabel || 'Browser',
  });

  if (error) {
    if (isMissingDeviceSchemaError(error)) {
      return { status: 'unconfigured' };
    }
    throw error;
  }

  return {
    status: data?.status || 'trusted',
    trustedDeviceId: data?.trusted_device_id || null,
    trustedDeviceLabel: data?.trusted_device_label || '',
    conflictEmployeeId: data?.conflict_employee_id || null,
    conflictEmployeeName: data?.conflict_employee_name || '',
  };
}

export async function createDeviceChangeRequestInDb(payload) {
  const client = assertClient();
  const { data: existingPending, error: checkError } = await client
    .from('device_change_requests')
    .select('*')
    .eq('employee_id', payload.employeeId)
    .eq('requested_device_id', payload.requestedDeviceId)
    .eq('status', 'Menunggu')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (checkError) {
    if (isMissingDeviceSchemaError(checkError)) {
      throw new Error(
        'Fitur kunci perangkat belum diaktifkan di database. Jalankan SQL supabase/migrations/20261214_device_binding.sql di Supabase SQL Editor.'
      );
    }
    throw checkError;
  }

  if (existingPending) {
    return mapDeviceChangeRequestFromDb(existingPending);
  }

  const row = {
    employee_id: payload.employeeId,
    employee_name: payload.employeeName,
    division: payload.division || 'Umum',
    current_device_label: payload.currentDeviceLabel || '',
    requested_device_id: payload.requestedDeviceId,
    requested_device_label: payload.requestedDeviceLabel || 'Perangkat Baru',
    conflict_employee_id: payload.conflictEmployeeId || null,
    conflict_employee_name: payload.conflictEmployeeName || '',
    reason: payload.reason,
    status: 'Menunggu',
  };

  const { data, error } = await client
    .from('device_change_requests')
    .insert(row)
    .select()
    .single();

  if (error) {
    if (isMissingDeviceSchemaError(error)) {
      throw new Error(
        'Fitur kunci perangkat belum diaktifkan di database. Jalankan SQL supabase/migrations/20261214_device_binding.sql di Supabase SQL Editor.'
      );
    }
    throw error;
  }

  return mapDeviceChangeRequestFromDb(data);
}

export async function decideDeviceChangeRequestInDb({
  requestId,
  nextStatus,
  decisionNote,
  decidedBy,
}) {
  const client = assertClient();
  const { data: targetRow, error: targetError } = await client
    .from('device_change_requests')
    .select('*')
    .eq('id', requestId)
    .single();

  if (targetError) throw targetError;

  let updatedEmployee = null;
  let clearedEmployeeId = null;
  const nowIso = new Date().toISOString();

  if (nextStatus === 'Disetujui') {
    const { data: conflictEmp, error: conflictLookupErr } = await client
      .from('employees')
      .select('id')
      .eq('trusted_device_id', targetRow.requested_device_id)
      .neq('id', targetRow.employee_id)
      .maybeSingle();

    if (conflictLookupErr) throw conflictLookupErr;

    if (conflictEmp?.id) {
      const { error: clearErr } = await client
        .from('employees')
        .update({
          trusted_device_id: null,
          trusted_device_label: '',
          trusted_device_bound_at: null,
        })
        .eq('id', conflictEmp.id);
      if (clearErr) throw clearErr;
      clearedEmployeeId = conflictEmp.id;
    }

    const { data: empData, error: empUpdateErr } = await client
      .from('employees')
      .update({
        trusted_device_id: targetRow.requested_device_id,
        trusted_device_label: targetRow.requested_device_label || 'Perangkat Baru',
        trusted_device_bound_at: nowIso,
      })
      .eq('id', targetRow.employee_id)
      .select('*')
      .single();

    if (empUpdateErr) throw empUpdateErr;
    updatedEmployee = mapEmployeeFromDb(empData);
  }

  const { data: updatedReq, error: reqUpdateErr } = await client
    .from('device_change_requests')
    .update({
      status: nextStatus,
      decision_note: decisionNote,
      decided_by: decidedBy || null,
      decided_at: nowIso,
    })
    .eq('id', requestId)
    .select('*')
    .single();

  if (reqUpdateErr) throw reqUpdateErr;

  return {
    request: mapDeviceChangeRequestFromDb(updatedReq),
    updatedEmployee,
    clearedEmployeeId,
  };
}

export function subscribeToWorkspaceChanges({
  onEmployeesChange,
  onAttendanceChange,
  onRequestsChange,
  onDeviceRequestsChange,
}) {
  const client = assertClient();
  const channel = client
    .channel('gsu-absensi-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'employees' },
      () => onEmployeesChange?.()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'attendance_records' },
      () => onAttendanceChange?.()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'leave_requests' },
      () => onRequestsChange?.()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'device_change_requests' },
      () => onDeviceRequestsChange?.()
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}
