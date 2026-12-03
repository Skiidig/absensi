import {
  formatShortDateId,
  getDateRange,
  getEmployeeDayStatus,
} from '../../services/attendanceService.js';
import { ChevronLeftIcon, ChevronRightIcon, ClockIcon } from '../../components/common/Icons.jsx';

export default function AttendanceMatrix({
  employees,
  attendanceRecords,
  requests,
  todayIso,
  startDate,
  onShiftStartDate,
  onResetToday,
  checkTime,
  onCheckTimeChange,
}) {
  const days = getDateRange(startDate, 10);
  const periodLabel = `${formatShortDateId(days[0].iso)} – ${formatShortDateId(days[days.length - 1].iso)}`;

  const todaySummary = employees.reduce(
    (acc, emp) => {
      const st = getEmployeeDayStatus(
        emp,
        todayIso,
        requests,
        attendanceRecords,
        checkTime,
        todayIso
      );
      if (st.code === 'present' || st.label === 'Terlambat') acc.present += 1;
      else if (st.code === 'not-yet') acc.notYet += 1;
      else if (st.code === 'leave' || st.code === 'sick' || st.code === 'pending') acc.leave += 1;
      return acc;
    },
    { present: 0, notYet: 0, leave: 0 }
  );

  return (
    <section className="panel" aria-label="Planned Absences dan Matriks Kehadiran">
      <div className="panel-header">
        <div>
          <h2>Planned Absences</h2>
          <p>
            Matriks kehadiran, cuti, izin sakit, dan jadwal OFF karyawan · Periode{' '}
            <strong>{periodLabel}</strong>
          </p>
        </div>

        <div className="toolbar-controls">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onShiftStartDate(-7)}
            aria-label="Periode sebelumnya"
          >
            <ChevronLeftIcon />
            <span>Sebelumnya</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={onResetToday}>
            Hari ini
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onShiftStartDate(7)}
            aria-label="Periode berikutnya"
          >
            <span>Berikutnya</span>
            <ChevronRightIcon />
          </button>
        </div>
      </div>

      <div className="time-check-bar">
        <div className="time-check-info">
          <ClockIcon />
          <span>
            Pemeriksaan absensi hari ini (<strong>{formatShortDateId(todayIso)}</strong>) sampai
            pukul <strong>{checkTime}</strong>: <strong>{todaySummary.present} Hadir</strong> ·{' '}
            <strong>{todaySummary.notYet} Belum Absen</strong> ·{' '}
            <strong>{todaySummary.leave} Cuti/Izin</strong>
          </span>
        </div>

        <div className="time-check-controls">
          <label htmlFor="check-time-input" style={{ fontSize: '12px', fontWeight: 600 }}>
            Waktu pantau:
          </label>
          <input
            id="check-time-input"
            type="time"
            className="input-control"
            value={checkTime}
            onChange={(e) => onCheckTimeChange(e.target.value || '09:00')}
          />
          {['08:30', '09:00', '10:00'].map((preset) => (
            <button
              key={preset}
              type="button"
              className={`btn btn-sm ${checkTime === preset ? 'btn-primary' : ''}`}
              onClick={() => onCheckTimeChange(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {employees.length === 0 ? (
        <div className="empty-state">
          Belum ada karyawan. Tambahkan karyawan di menu Karyawan untuk mulai mencatat absensi.
        </div>
      ) : (
        <div className="matrix-wrapper">
          <table className="matrix-table">
            <thead>
              <tr>
                <th className="col-employee">Karyawan</th>
                {days.map((day) => {
                  const isToday = day.iso === todayIso;
                  return (
                    <th key={day.iso} className={isToday ? 'is-today' : ''}>
                      <div>{day.weekdayShort}</div>
                      <div>{day.dayNum}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td className="col-employee">
                    <div className="matrix-emp-cell">
                      <div className="avatar-circle" aria-hidden="true">
                        {emp.initials}
                      </div>
                      <div>
                        <span className="matrix-emp-name">{emp.name}</span>
                        <span className="matrix-emp-meta">{emp.division}</span>
                      </div>
                    </div>
                  </td>
                  {days.map((day) => {
                    const isToday = day.iso === todayIso;
                    const status = getEmployeeDayStatus(
                      emp,
                      day.iso,
                      requests,
                      attendanceRecords,
                      checkTime,
                      todayIso
                    );
                    return (
                      <td key={day.iso} className={isToday ? 'is-today' : ''}>
                        <div className={`matrix-cell-pill matrix-cell--${status.code}`}>
                          <span>{status.label}</span>
                          {status.detail && <small>{status.detail}</small>}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="matrix-legend" aria-label="Keterangan status">
        <span className="legend-item">
          <span className="legend-swatch matrix-cell--present" />
          Hadir
        </span>
        <span className="legend-item">
          <span className="legend-swatch matrix-cell--not-yet" />
          Belum Absen / Terjadwal
        </span>
        <span className="legend-item">
          <span className="legend-swatch matrix-cell--leave" />
          Cuti / Izin
        </span>
        <span className="legend-item">
          <span className="legend-swatch matrix-cell--sick" />
          Sakit / Tidak Hadir
        </span>
        <span className="legend-item">
          <span className="legend-swatch matrix-cell--pending" />
          Menunggu / Terlambat
        </span>
        <span className="legend-item">
          <span className="legend-swatch matrix-cell--off" />
          OFF / Libur
        </span>
      </div>
    </section>
  );
}
