import { useEffect, useState } from 'react';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
} from '../../components/common/Icons.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import {
  formatFullDateId,
  getTodayIso,
  loadRememberedEmployeeName,
  saveRememberedEmployeeName,
} from '../../services/attendanceService.js';
import {
  SHIFT_OPTIONS,
  formatTimeHHMM,
  getCheckoutAvailability,
  getShiftById,
  resolveOfficeFromLocation,
} from './shiftConfig.js';

function formatDisplayTime(hhmm) {
  if (!hhmm) return '-';
  return hhmm.replace(':', '.');
}

export default function AbsenPage({
  employees,
  attendanceRecords,
  onCheckIn,
  onCheckOut,
  onOpenDashboard,
}) {
  const officeName = resolveOfficeFromLocation();
  const todayIso = getTodayIso();

  const [now, setNow] = useState(() => new Date());
  const [employeeName, setEmployeeName] = useState(() => loadRememberedEmployeeName());
  const [shiftId, setShiftId] = useState('');
  const [errors, setErrors] = useState({});
  const [isSwitchingEmployee, setIsSwitchingEmployee] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const normalizedName = employeeName.trim().toLowerCase();
  const matchedEmployee = employees.find(
    (emp) => String(emp.name || '').trim().toLowerCase() === normalizedName
  );

  const todayRecord = normalizedName
    ? attendanceRecords.find(
        (item) =>
          item.date === todayIso &&
          item.status === 'Hadir' &&
          Boolean(item.checkInTime) &&
          (String(item.employeeName || '').trim().toLowerCase() === normalizedName ||
            (matchedEmployee && item.employeeId === matchedEmployee.id))
      )
    : null;

  const handleSubmitCheckIn = (event) => {
    event.preventDefault();
    const nextErrors = {};
    const trimmedName = employeeName.trim();

    if (!trimmedName) {
      nextErrors.employeeName = 'Nama karyawan wajib diisi.';
    }
    if (!shiftId) {
      nextErrors.shiftId = 'Pilih shift terlebih dahulu.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    saveRememberedEmployeeName(trimmedName);
    setIsSwitchingEmployee(false);
    onCheckIn({
      employeeName: trimmedName,
      shiftId,
      office: officeName,
    });
  };

  const handleSwitchEmployee = () => {
    setIsSwitchingEmployee(true);
    setShiftId('');
    setErrors({});
  };

  const renderCheckInForm = () => (
    <form className="absen-form" onSubmit={handleSubmitCheckIn} noValidate>
      <div className="form-field">
        <label htmlFor="absen-employee-name">Nama Karyawan *</label>
        <input
          id="absen-employee-name"
          type="text"
          list="absen-employee-list"
          placeholder="Masukkan nama lengkap Anda"
          value={employeeName}
          onChange={(e) => {
            setEmployeeName(e.target.value);
            setIsSwitchingEmployee(false);
            setErrors((prev) => ({ ...prev, employeeName: undefined }));
          }}
        />
        <datalist id="absen-employee-list">
          {employees.map((emp) => (
            <option key={emp.id} value={emp.name} />
          ))}
        </datalist>
        {errors.employeeName && <div className="field-error">{errors.employeeName}</div>}
        <p className="absen-helper-note">
          Nama akan diingat otomatis pada perangkat ini untuk absensi berikutnya.
        </p>
      </div>

      <div className="form-field">
        <label htmlFor="absen-shift-select">Shift *</label>
        <select
          id="absen-shift-select"
          value={shiftId}
          onChange={(e) => {
            setShiftId(e.target.value);
            setErrors((prev) => ({ ...prev, shiftId: undefined }));
          }}
        >
          <option value="">Pilih shift...</option>
          {SHIFT_OPTIONS.map((shift) => (
            <option key={shift.id} value={shift.id}>
              {shift.label}
            </option>
          ))}
        </select>
        {errors.shiftId && <div className="field-error">{errors.shiftId}</div>}
      </div>

      <button type="submit" className="btn btn-primary absen-submit-btn">
        Check-in
      </button>
    </form>
  );

  const renderCheckoutStage = () => {
    const activeShift = getShiftById(todayRecord.shiftId);
    const shiftDisplay = todayRecord.shiftLabel || activeShift?.label || todayRecord.shiftId;
    const availability = getCheckoutAvailability(todayRecord.shiftId, now);

    return (
      <div className="absen-stage">
        <div className="absen-stage-header">
          <div>
            <span className="absen-stage-eyebrow">Tahap Check-out</span>
            <h2 className="absen-stage-title">Anda Sudah Check-in</h2>
          </div>
          <StatusBadge status="Hadir" text="Sudah Check-in" />
        </div>

        <div className="absen-summary-box">
          <div className="absen-summary-row">
            <span>Nama Karyawan</span>
            <strong>{todayRecord.employeeName}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Lokasi Kantor</span>
            <strong>{todayRecord.office || officeName}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Tanggal</span>
            <strong>{formatFullDateId(todayRecord.date)}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Shift</span>
            <strong>{shiftDisplay}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Jam Check-in</span>
            <strong>{formatDisplayTime(todayRecord.checkInTime)}</strong>
          </div>
        </div>

        <div className="absen-checkout-actions">
          <button
            type="button"
            disabled={!availability.canCheckout}
            className={`btn absen-checkout-btn ${
              availability.canCheckout
                ? 'absen-checkout-btn--ready'
                : 'absen-checkout-btn--locked'
            }`}
            onClick={() =>
              onCheckOut({
                recordId: todayRecord.id,
                employeeId: todayRecord.employeeId,
                date: todayRecord.date,
              })
            }
          >
            {availability.canCheckout ? 'Check-out Sekarang' : 'Check-out (Terkunci)'}
          </button>

          <p className="absen-checkout-status" role="status" aria-live="polite">
            {availability.message}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm absen-switch-btn"
          onClick={handleSwitchEmployee}
        >
          Ganti Nama Karyawan
        </button>
      </div>
    );
  };

  const renderCompletedStage = () => {
    const activeShift = getShiftById(todayRecord.shiftId);
    const shiftDisplay = todayRecord.shiftLabel || activeShift?.label || todayRecord.shiftId;

    return (
      <div className="absen-stage">
        <div className="absen-success-banner" role="status" aria-live="polite">
          <CheckCircleIcon />
          <div>
            <h2>Check-out Berhasil Dicatat</h2>
            <p>Terima kasih, absensi hari ini telah lengkap.</p>
          </div>
        </div>

        <div className="absen-summary-box">
          <div className="absen-summary-row">
            <span>Nama Karyawan</span>
            <strong>{todayRecord.employeeName}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Kantor</span>
            <strong>{todayRecord.office || officeName}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Shift</span>
            <strong>{shiftDisplay}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Tanggal</span>
            <strong>{formatFullDateId(todayRecord.date)}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Waktu Check-in</span>
            <strong>{formatDisplayTime(todayRecord.checkInTime)}</strong>
          </div>
          <div className="absen-summary-row">
            <span>Waktu Check-out</span>
            <strong>{formatDisplayTime(todayRecord.checkOutTime)}</strong>
          </div>
        </div>

        <button
          type="button"
          className="btn absen-switch-btn"
          onClick={handleSwitchEmployee}
        >
          Absen Karyawan Lain
        </button>
      </div>
    );
  };

  return (
    <main className="absen-shell">
      <section className="absen-card" aria-label="Halaman absensi karyawan">
        <div className="absen-office-banner">
          <div className="absen-office-kicker">
            <span className="absen-office-dot" aria-hidden="true" />
            <span>Lokasi Terdeteksi dari QR</span>
          </div>
          <h1>{officeName}</h1>
        </div>

        <div className="absen-meta-row">
          <span className="absen-meta-item">
            <CalendarIcon />
            <span>{formatFullDateId(todayIso)}</span>
          </span>
          <span className="absen-meta-item">
            <ClockIcon />
            <strong>{formatDisplayTime(formatTimeHHMM(now))}</strong>
          </span>
        </div>

        {!isSwitchingEmployee && todayRecord && todayRecord.checkOutTime
          ? renderCompletedStage()
          : !isSwitchingEmployee && todayRecord
            ? renderCheckoutStage()
            : renderCheckInForm()}

        <footer className="absen-footer">
          <p className="absen-footer-note">
            Nama yang diingat hanya untuk kemudahan demo di browser ini (bukan verifikasi
            identitas). Data absensi tersimpan lokal pada browser/perangkat ini dan belum
            tersinkron lintas perangkat.
          </p>
          <button type="button" className="btn btn-sm" onClick={onOpenDashboard}>
            Buka Dashboard
          </button>
        </footer>
      </section>
    </main>
  );
}
