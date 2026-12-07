import { useState } from 'react';
import {
  formatFullDateId,
  formatIsoDate,
  getEmployeeDayStatus,
  getRecapPeriodStartIso,
  getTodayIso,
  parseIsoDate,
} from '../../services/attendanceService.js';
import {
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  EmployeesIcon,
  PlusIcon,
} from '../../components/common/Icons.jsx';
import AttendanceMatrix from './AttendanceMatrix.jsx';
import AttendanceRecordModal from './AttendanceRecordModal.jsx';
import FutureEvents from './FutureEvents.jsx';
import EmployeeActivity from './EmployeeActivity.jsx';

export default function DashboardPage({
  employees,
  attendanceRecords,
  requests,
  onSaveAttendance,
  onNavigate,
}) {
  const todayIso = getTodayIso();
  const [periodStartDate, setPeriodStartDate] = useState(() =>
    getRecapPeriodStartIso(todayIso)
  );
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);

  const handleShiftPeriod = (deltaMonths) => {
    const current = parseIsoDate(periodStartDate);
    setPeriodStartDate(
      formatIsoDate(new Date(current.getFullYear(), current.getMonth() + deltaMonths, 28))
    );
  };

  const handleResetPeriod = () => {
    setPeriodStartDate(getRecapPeriodStartIso(todayIso));
  };

  const stats = employees.reduce(
    (acc, emp) => {
      const status = getEmployeeDayStatus(
        emp,
        todayIso,
        requests,
        attendanceRecords,
        undefined,
        todayIso
      );
      if (status.code === 'present' || status.label === 'Terlambat') acc.present += 1;
      if (status.code === 'not-yet') acc.notYet += 1;
      if (status.code === 'leave' || status.code === 'sick') acc.onLeave += 1;
      return acc;
    },
    { present: 0, notYet: 0, onLeave: 0 }
  );

  const pendingRequestsCount = requests.filter((r) => r.status === 'Menunggu').length;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard Absensi</h1>
          <p>
            {formatFullDateId(todayIso)} · Ringkasan kehadiran tim &amp; penyimpanan lokal browser
          </p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setIsAttendanceModalOpen(true)}
          >
            <PlusIcon />
            <span>Catat Absensi</span>
          </button>
          <button type="button" className="btn" onClick={() => onNavigate('employees')}>
            Buka Direktori Karyawan
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('approvals')}>
            Tinjau Pengajuan ({pendingRequestsCount})
          </button>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Ringkasan hari ini">
        <article className="kpi-card">
          <div>
            <div className="kpi-label">Sudah Absen</div>
            <div className="kpi-value">
              {stats.present}{' '}
              <span style={{ fontSize: '15px', color: 'var(--text-muted)' }}>
                / {employees.length}
              </span>
            </div>
            <div className="kpi-note">Tercatat lokal di browser ini</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <CheckCircleIcon />
          </div>
        </article>

        <article className="kpi-card">
          <div>
            <div className="kpi-label">Belum Absen</div>
            <div className="kpi-value">
              {stats.notYet}{' '}
              <span style={{ fontSize: '15px', color: 'var(--text-muted)' }}>
                / {employees.length}
              </span>
            </div>
            <div className="kpi-note">Belum tercatat hari ini</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <ClockIcon />
          </div>
        </article>

        <article className="kpi-card">
          <div>
            <div className="kpi-label">Cuti / Sakit Hari Ini</div>
            <div className="kpi-value">{stats.onLeave}</div>
            <div className="kpi-note">Status disetujui atau dicatat</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <CalendarIcon />
          </div>
        </article>

        <article className="kpi-card">
          <div>
            <div className="kpi-label">Menunggu Persetujuan</div>
            <div className="kpi-value">{pendingRequestsCount}</div>
            <div className="kpi-note">Perlu tinjauan HR</div>
          </div>
          <div className="kpi-icon" aria-hidden="true">
            <EmployeesIcon />
          </div>
        </article>
      </section>

      <AttendanceMatrix
        employees={employees}
        attendanceRecords={attendanceRecords}
        requests={requests}
        todayIso={todayIso}
        periodStartDate={periodStartDate}
        onShiftPeriod={handleShiftPeriod}
        onResetPeriod={handleResetPeriod}
      />

      <div className="dashboard-columns">
        <FutureEvents requests={requests} onOpenApprovals={() => onNavigate('approvals')} />
        <EmployeeActivity attendanceRecords={attendanceRecords} />
      </div>

      {isAttendanceModalOpen && (
        <AttendanceRecordModal
          isOpen={isAttendanceModalOpen}
          onClose={() => setIsAttendanceModalOpen(false)}
          employees={employees}
          onSaveAttendance={(record) => {
            onSaveAttendance(record);
            setIsAttendanceModalOpen(false);
          }}
        />
      )}
    </>
  );
}
