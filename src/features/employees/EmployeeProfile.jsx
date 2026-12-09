import { useMemo, useState } from 'react';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { ChevronLeftIcon, PlusIcon } from '../../components/common/Icons.jsx';
import { formatShortDateId, getMonthlySummary } from '../../services/attendanceService.js';

const WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function buildMonthOptions() {
  const now = new Date();
  const options = [];
  for (let offset = -1; offset <= 1; offset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const year = d.getFullYear();
    const monthIndex = d.getMonth();
    const value = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    options.push({ value, label, year, monthIndex });
  }
  return options;
}

export default function EmployeeProfile({
  employee,
  attendanceRecords,
  requests,
  onBack,
  onEditProfile,
  onOpenAttendanceModal,
  onOpenRequestModal,
}) {
  const monthOptions = useMemo(() => buildMonthOptions(), []);
  const [selectedMonth, setSelectedMonth] = useState(monthOptions[1].value);
  const monthCfg = monthOptions.find((m) => m.value === selectedMonth) || monthOptions[1];

  const summary = getMonthlySummary(
    employee,
    monthCfg.year,
    monthCfg.monthIndex,
    requests,
    attendanceRecords
  );
  const firstWeekday = new Date(monthCfg.year, monthCfg.monthIndex, 1).getDay();
  const employeeRequests = requests.filter((r) => r.employeeId === employee.id);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="page-header">
        <div>
          {onBack && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={onBack}
              style={{ marginBottom: '10px' }}
            >
              <ChevronLeftIcon />
              <span>Kembali ke Daftar Karyawan</span>
            </button>
          )}
          <h1>{employee.name}</h1>
          <p>
            {employee.role} · {employee.division} · Jadwal {employee.workSchedule}
          </p>
        </div>

        <div className="page-header-actions">
          <select
            aria-label="Pilih bulan ringkasan"
            className="select-control"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            {monthOptions.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          {onEditProfile && (
            <button type="button" className="btn" onClick={onEditProfile}>
              <span>Edit Profil</span>
            </button>
          )}
          {onOpenAttendanceModal && (
            <button
              type="button"
              className="btn"
              onClick={() => onOpenAttendanceModal(employee.id)}
            >
              <PlusIcon />
              <span>Catat Absensi</span>
            </button>
          )}
          {onOpenRequestModal && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenRequestModal(employee.id)}
            >
              <PlusIcon />
              <span>Ajukan Cuti</span>
            </button>
          )}
        </div>
      </div>

      <div className="profile-grid">
        <aside className="panel" aria-label="Informasi karyawan dan riwayat pengajuan">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div
              className="avatar-circle"
              style={{ width: '48px', height: '48px', fontSize: '15px' }}
              aria-hidden="true"
            >
              {employee.initials}
            </div>
            <div>
              <strong style={{ fontSize: '16px', display: 'block' }}>{employee.name}</strong>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{employee.role}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '12px' }}>
                Email
              </span>
              <strong>{employee.email || '-'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '12px' }}>
                Telepon
              </span>
              <strong>{employee.phone || '-'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '12px' }}>
                Jadwal Kerja Mingguan
              </span>
              <strong>{employee.workSchedule}</strong>
            </div>
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--border-subtle)', margin: '18px 0' }} />

          <h3 style={{ fontSize: '15px', marginBottom: '10px' }}>Riwayat Pengajuan</h3>
          {employeeRequests.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Belum ada pengajuan cuti atau izin sakit.
            </p>
          ) : (
            <div className="event-list">
              {employeeRequests.map((req) => (
                <div
                  key={req.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-shell)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <strong style={{ fontSize: '13px' }}>{req.type}</strong>
                    <StatusBadge status={req.status} />
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {req.startDate === req.endDate
                      ? formatShortDateId(req.startDate)
                      : `${formatShortDateId(req.startDate)} – ${formatShortDateId(req.endDate)}`}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {req.reason}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        <section className="panel" aria-label="Ringkasan dan kalender absensi bulanan">
          <div className="profile-summary-stats">
            <div className="mini-stat">
              <span>Hari Hadir ({monthCfg.label})</span>
              <strong>{summary.presentDays} hari</strong>
            </div>
            <div className="mini-stat">
              <span>Hari OFF ({monthCfg.label})</span>
              <strong>{summary.offDays} hari</strong>
            </div>
            <div className="mini-stat">
              <span>Sisa Cuti Tahunan</span>
              <strong>{summary.remainingLeave} hari</strong>
            </div>
          </div>

          <div className="panel-header" style={{ marginBottom: '12px' }}>
            <div>
              <h2>Kalender Rincian Status Harian</h2>
              <p>Menampilkan status harian tercatat untuk {monthCfg.label}</p>
            </div>
          </div>

          <div className="calendar-grid">
            {WEEKDAYS.map((dayName) => (
              <div key={dayName} className="calendar-weekday">
                {dayName}
              </div>
            ))}
            {Array.from({ length: firstWeekday }).map((_, idx) => (
              <div key={`empty-${idx}`} className="calendar-day calendar-day--empty" />
            ))}
            {summary.calendarDays.map((item) => (
              <div key={item.iso} className="calendar-day">
                <span className="calendar-day-num">{item.day}</span>
                <span className={`calendar-day-status matrix-cell--${item.status.code}`}>
                  {item.status.label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
