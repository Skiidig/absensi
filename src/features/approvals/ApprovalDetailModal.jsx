import { useState } from 'react';
import Modal from '../../components/common/Modal.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { countDurationDays, formatFullDateId, formatShortDateId } from '../../services/attendanceService.js';

export default function ApprovalDetailModal({ request, isOpen, onClose, onDecision }) {
  const [note, setNote] = useState(request?.decisionNote || '');
  const [error, setError] = useState('');

  if (!request) return null;

  const duration = countDurationDays(request.startDate, request.endDate);
  const dateRangeText =
    request.startDate === request.endDate
      ? formatFullDateId(request.startDate)
      : `${formatShortDateId(request.startDate)} – ${formatShortDateId(request.endDate)}`;

  const handleApprove = () => {
    setError('');
    onDecision(request.id, 'Disetujui', note.trim() || 'Disetujui oleh HR.');
  };

  const handleReject = () => {
    if (!note.trim()) {
      setError('Alasan penolakan wajib diisi agar karyawan mengetahui pertimbangannya.');
      return;
    }
    setError('');
    onDecision(request.id, 'Ditolak', note.trim());
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Tinjau Pengajuan"
      subtitle={`Diajukan oleh ${request.employeeName} · ${request.division}`}
      footer={
        request.status === 'Menunggu' ? (
          <>
            <button type="button" className="btn" onClick={onClose}>
              Tutup
            </button>
            <button type="button" className="btn btn-danger" onClick={handleReject}>
              Tolak
            </button>
            <button type="button" className="btn btn-success" onClick={handleApprove}>
              Setujui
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
