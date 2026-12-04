import { useState } from 'react';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { PlusIcon, SearchIcon } from '../../components/common/Icons.jsx';
import { countDurationDays, formatShortDateId } from '../../services/attendanceService.js';
import EmployeeFormModal from '../employees/EmployeeFormModal.jsx';
import ApprovalDetailModal from './ApprovalDetailModal.jsx';

const TABS = ['Menunggu', 'Disetujui', 'Ditolak'];

export default function ApprovalsPage({ requests, onDecision, onSaveEmployee }) {
  const [activeTab, setActiveTab] = useState('Menunggu');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [isEmployeeFormOpen, setIsEmployeeFormOpen] = useState(false);

  const counts = TABS.reduce((acc, tab) => {
    acc[tab] = requests.filter((r) => r.status === tab).length;
    return acc;
  }, {});

  const filteredRequests = requests.filter((req) => {
    const matchesTab = req.status === activeTab;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      req.employeeName.toLowerCase().includes(q) ||
      req.type.toLowerCase().includes(q) ||
      req.division.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const selectedRequest = requests.find((r) => r.id === selectedRequestId) || null;

  const handleDecision = (requestId, nextStatus, note) => {
    onDecision(requestId, nextStatus, note);
    setSelectedRequestId(null);
  };

  const handleEmployeeSave = (employeeData) => {
    onSaveEmployee(employeeData);
    setIsEmployeeFormOpen(false);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Persetujuan HR</h1>
          <p>Tinjau pengajuan cuti dan izin sakit karyawan (penyimpanan lokal browser)</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setIsEmployeeFormOpen(true)}
          >
            <PlusIcon />
            <span>Tambah Karyawan</span>
          </button>
        </div>
      </div>

      <section className="panel" aria-label="Daftar pengajuan persetujuan HR">
        <div className="filter-bar">
          <div className="tabs-bar" role="tablist" aria-label="Filter status pengajuan">
            {TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                <span>{tab}</span>
                <span className="nav-pill-count">{counts[tab]}</span>
              </button>
            ))}
          </div>

          <div className="search-box">
            <SearchIcon />
            <input
              type="search"
              aria-label="Cari pengajuan"
              placeholder="Cari nama karyawan atau jenis pengajuan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nama Karyawan</th>
                <th>Jenis Pengajuan</th>
                <th>Tanggal / Durasi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    {requests.length === 0
                      ? 'Belum ada pengajuan cuti atau izin sakit.'
                      : `Belum ada pengajuan dengan status ${activeTab}.`}
                  </td>
                </tr>
              ) : (
                filteredRequests.map((req) => {
                  const duration = countDurationDays(req.startDate, req.endDate);
                  const dateLabel =
                    req.startDate === req.endDate
                      ? formatShortDateId(req.startDate)
                      : `${formatShortDateId(req.startDate)} – ${formatShortDateId(req.endDate)}`;

                  return (
                    <tr key={req.id}>
                      <td>
                        <div className="emp-cell">
                          <div>
                            <strong>{req.employeeName}</strong>
                            <span>{req.division}</span>
                          </div>
                        </div>
                      </td>
                      <td>{req.type}</td>
                      <td>
                        <div>{dateLabel}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {duration} hari
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={req.status} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => setSelectedRequestId(req.id)}
                        >
                          Tinjau
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isEmployeeFormOpen && (
        <EmployeeFormModal
          key="new-employee-approvals"
          isOpen={isEmployeeFormOpen}
          onClose={() => setIsEmployeeFormOpen(false)}
          employee={null}
          onSaveEmployee={handleEmployeeSave}
        />
      )}

      {selectedRequest && (
        <ApprovalDetailModal
          key={selectedRequest.id}
          request={selectedRequest}
          isOpen={Boolean(selectedRequest)}
          onClose={() => setSelectedRequestId(null)}
          onDecision={handleDecision}
        />
      )}
    </>
  );
}
