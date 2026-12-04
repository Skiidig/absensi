import { useEffect, useRef } from 'react';
import {
  formatShortDateId,
  getEmployeeDayStatus,
  getRecapPeriodDays,
} from '../../services/attendanceService.js';
import { ChevronLeftIcon, ChevronRightIcon } from '../../components/common/Icons.jsx';

const EMPLOYEE_COLUMN_WIDTH = 220;
const DAY_COLUMN_WIDTH = 104;

export default function AttendanceMatrix({
  employees,
  attendanceRecords,
  requests,
  todayIso,
  periodStartDate,
  onShiftPeriod,
  onResetPeriod,
  checkTime,
}) {
  const days = getRecapPeriodDays(periodStartDate);
  const periodLabel = `${formatShortDateId(days[0].iso)} – ${formatShortDateId(days[days.length - 1].iso)}`;
  const wrapperRef = useRef(null);

  // Setiap kali periode berganti, kembali tampilkan 10 hari pertama dari periode tersebut.
  useEffect(() => {
    if (wrapperRef.current) wrapperRef.current.scrollLeft = 0;
  }, [periodStartDate]);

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
            onClick={() => onShiftPeriod(-1)}
            aria-label="Periode rekap sebelumnya"
          >
            <ChevronLeftIcon />
            <span>Sebelumnya</span>
          </button>
          <button type="button" className="btn btn-sm" onClick={onResetPeriod}>
            Hari ini
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onShiftPeriod(1)}
            aria-label="Periode rekap berikutnya"
          >
            <span>Berikutnya</span>
            <ChevronRightIcon />
          </button>
        </div>
      </div>

      {employees.length === 0 ? (
        <div className="empty-state">
          Belum ada karyawan. Tambahkan karyawan di menu Karyawan untuk mulai mencatat absensi.
        </div>
      ) : (
        <div
          ref={wrapperRef}
          className="matrix-wrapper"
          role="region"
          aria-label={`Matriks kehadiran periode ${periodLabel}, geser horizontal untuk melihat tanggal lainnya`}
          tabIndex={0}
        >
          <table
            className="matrix-table"
            style={{
              width: `${EMPLOYEE_COLUMN_WIDTH + days.length * DAY_COLUMN_WIDTH}px`,
            }}
          >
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
