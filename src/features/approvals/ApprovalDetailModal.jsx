import { useState } from 'react';
import Modal from '../../components/common/Modal.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { countDurationDays, formatFullDateId, formatShortDateId } from '../../services/attendanceService.js';

export default function ApprovalDetailModal({ request, isOpen, onClose, onDecision }) {
  const [note, setNote] = useState(request?.decisionNote || '');
  const [error, setError] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(null);

  if (!request) return null;

  const isSubmitting = Boolean(submittingDecision);
  const isDeviceRequest = request.kind === 'device';
  const duration = isDeviceRequest ? 0 : countDurationDays(request.startDate, request.endDate);
  const dateRangeText = isDeviceRequest
    ? formatFullDateId(request.submittedAt)
    : request.startDate === request.endDate
      ? formatFullDateId(request.startDate)
      : `${formatShortDateId(request.startDate)} – ${formatShortDateId(request.endDate)}`;

  const handleApprove = async () => {
    if (isSubmitting) return;
    setError('');
    setSubmittingDecision('approve');
    try {
      const defaultApproveNote = isDeviceRequest
        ? 'Perangkat baru disetujui oleh HR.'
        : 'Disetujui oleh HR.';
      await onDecision(request.id, 'Disetujui', note.trim() || defaultApproveNote);
    } finally {
      setSubmittingDecision(null);
    }
  };

  const handleReject = async () => {
    if (isSubmitting) return;
    if (!note.trim()) {
      setError('Alasan penolakan wajib diisi agar karyawan mengetahui pertimbangannya.');
      return;
    }
    setError('');
    setSubmittingDecision('reject');
    try {
      await onDecision(request.id, 'Ditolak', note.trim());
    } finally {
      setSubmittingDecision(null);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSubmitting ? () => {} : onClose}
      title={isDeviceRequest ? 'Tinjau Izin Perangkat Baru' : 'Tinjau Pengajuan'}
      subtitle={`Diajukan oleh ${request.employeeName} · ${request.division}`}
      footer={
        request.status === 'Menunggu' ? (
          <>
            <button type="button" className="btn" onClick={onClose} disabled={isSubmitting}>
              Tutup
            </button>
            <button
              type="button"
              className={`btn btn-danger${submittingDecision === 'reject' ? ' btn--loading' : ''}`}
              onClick={handleReject}
              disabled={isSubmitting}
            >
              {submittingDecision === 'reject' ? 'Menyimpan...' : 'Tolak'}
            </button>
            <button
              type="button"
              className={`btn btn-success${submittingDecision === 'approve' ? ' btn--loading' : ''}`}
              onClick={handleApprove}
              disabled={isSubmitting}
            >
              {submittingDecision === 'approve' ? 'Menyimpan...' : 'Setujui'}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Tutup
          </button>
        )
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 14px',
            borderRadius: '12px',
            background: 'var(--bg-shell)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
              Jenis Pengajuan
            </span>
            <strong style={{ fontSize: '15px' }}>{request.type}</strong>
          </div>
          <StatusBadge status={request.status} />
        </div>

        {isDeviceRequest ? (
          <>
            {request.conflictEmployeeName && (
              <div className="device-conflict-alert" role="alert">
                <strong>Peringatan Indikasi Titip Absen</strong>
                <p>
                  Perangkat baru ini sebelumnya terdaftar milik{' '}
                  <strong>{request.conflictEmployeeName}</strong>. Setujui hanya jika benar-benar
                  pengalihan/pergantian HP resmi; bila disetujui, perangkat lama{' '}
                  {request.conflictEmployeeName} akan dilepas otomatis.
                </p>
              </div>
            )}

            <div className="form-row-2">
              <div
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
                  Perangkat Terdaftar Sebelumnya
                </span>
                <strong style={{ fontSize: '13.5px' }}>
                  {request.currentDeviceLabel || 'Belum terdaftar'}
                </strong>
              </div>

              <div
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
                  Perangkat Baru yang Mengajukan
                </span>
                <strong style={{ fontSize: '13.5px' }}>
                  {request.requestedDeviceLabel || '-'}
                </strong>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Diajukan: {formatShortDateId(request.submittedAt)}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="form-row-2">
            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
                Tanggal / Durasi
              </span>
              <strong style={{ fontSize: '13.5px' }}>{dateRangeText}</strong>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Durasi: {duration} hari
              </div>
            </div>

            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
                Tanggal Pengajuan
              </span>
              <strong style={{ fontSize: '13.5px' }}>{formatShortDateId(request.submittedAt)}</strong>
            </div>
          </div>
        )}

        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-shell)',
          }}
        >
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
            Keterangan Karyawan
          </span>
          <p style={{ marginTop: '4px', fontSize: '13.5px' }}>{request.reason}</p>
        </div>

        {request.status === 'Menunggu' ? (
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label htmlFor="approval-note">
              Catatan / Alasan Keputusan{' '}
              <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>
                (wajib diisi jika menolak)
              </span>
            </label>
            <textarea
              id="approval-note"
              placeholder="Tuliskan catatan persetujuan atau alasan penolakan..."
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setError('');
              }}
            />
            {error && <div className="field-error">{error}</div>}
          </div>
        ) : (
          request.decisionNote && (
            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>
                Catatan HR
              </span>
              <p style={{ marginTop: '4px', fontSize: '13.5px' }}>{request.decisionNote}</p>
            </div>
          )
        )}
      </div>
    </Modal>
  );
}
