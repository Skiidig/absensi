import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function computeInitials(name: unknown): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'KR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode request harus POST.' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Sesi login tidak ditemukan.' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(
        { error: 'Konfigurasi server Supabase Edge Function belum lengkap.' },
        500
      );
    }

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const {
      data: { user },
      error: userError,
    } = await supabaseUser.auth.getUser();

    if (userError || !user) {
      return jsonResponse({ error: 'Sesi login tidak valid atau kedaluwarsa.' }, 401);
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: callerProfile, error: callerError } = await supabaseAdmin
      .from('user_profiles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (callerError) {
      return jsonResponse({ error: callerError.message }, 500);
    }

    if (callerProfile?.role !== 'manager') {
      return jsonResponse(
        { error: 'Hanya Manajer/HR yang dapat membuat akun karyawan.' },
        403
      );
    }

    const rawBody = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!rawBody || typeof rawBody !== 'object') {
      return jsonResponse({ error: 'Data permintaan tidak valid.' }, 400);
    }

    const body = rawBody;
    const name = String(body.name || '').trim();
    const role = String(body.role || '').trim() || 'Karyawan';
    const division = String(body.division || '').trim() || 'Umum';
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const workSchedule = String(body.workSchedule || '').trim() || '-';
    const offWeekdays = Array.isArray(body.offWeekdays)
      ? body.offWeekdays
          .map(Number)
          .filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6)
      : [];
    const leaveQuota = Math.max(0, Number(body.leaveQuota) || 0);
    const usedLeave = Math.max(0, Number(body.usedLeave) || 0);
    const officeId = body.officeId ? String(body.officeId).trim() : null;
    const password = String(body.password || '');
    const accountRole = body.accountRole === 'manager' ? 'manager' : 'employee';

    if (!name) {
      return jsonResponse({ error: 'Nama lengkap karyawan wajib diisi.' }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ error: 'Format email tidak valid.' }, 400);
    }
    if (password.length < 6) {
      return jsonResponse({ error: 'Password awal minimal 6 karakter.' }, 400);
    }

    const { data: authData, error: createAuthError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

    if (createAuthError || !authData?.user) {
      return jsonResponse(
        { error: createAuthError?.message || 'Gagal membuat akun login di Supabase Auth.' },
        400
      );
    }

    const createdUserId = authData.user.id;

    const { data: createdEmployee, error: empError } = await supabaseAdmin
      .from('employees')
      .insert({
        name,
        initials: String(body.initials || '').trim() || computeInitials(name),
        role,
        division,
        email,
        phone,
        work_schedule: workSchedule,
        off_weekdays: offWeekdays,
        leave_quota: leaveQuota,
        used_leave: usedLeave,
        office_id: officeId,
      })
      .select()
      .single();

    if (empError || !createdEmployee) {
      try {
        await supabaseAdmin.auth.admin.deleteUser(createdUserId);
      } catch {
        // abaikan error rollback
      }
      return jsonResponse(
        { error: empError?.message || 'Gagal menyimpan data karyawan ke database.' },
        400
      );
    }

    const { error: profileError } = await supabaseAdmin.from('user_profiles').insert({
      user_id: createdUserId,
      role: accountRole,
      employee_id: createdEmployee.id,
      display_name: createdEmployee.name,
    });

    if (profileError) {
      try {
        await supabaseAdmin.from('employees').delete().eq('id', createdEmployee.id);
      } catch {
        // abaikan error rollback
      }
      try {
        await supabaseAdmin.auth.admin.deleteUser(createdUserId);
      } catch {
        // abaikan error rollback
      }
      return jsonResponse(
        { error: profileError.message || 'Gagal menyimpan role akun karyawan.' },
        400
      );
    }

    return jsonResponse(
      {
        employee: createdEmployee,
        account: {
          userId: createdUserId,
          email,
          role: accountRole,
        },
      },
      200
    );
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Terjadi kesalahan pada server.' },
      500
    );
  }
});
