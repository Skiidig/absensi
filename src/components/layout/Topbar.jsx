import { ApprovalsIcon, DashboardIcon, EmployeesIcon } from '../common/Icons.jsx';

const TOP_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'employees', label: 'Karyawan', icon: EmployeesIcon },
  { id: 'approvals', label: 'Persetujuan HR', icon: ApprovalsIcon },
];

export default function Topbar({ activePage, onNavigate, pendingCount }) {
  return (
    <header className="topbar">
      <nav className="topbar-nav" aria-label="Menu utama">
        {TOP_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-pill ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon />
              <span>{item.label}</span>
              {item.id === 'approvals' && pendingCount > 0 && (
                <span className="nav-pill-count">{pendingCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="topbar-meta">
        <span
          className="demo-banner-pill"
          title="Data hanya disimpan secara lokal di browser ini dan belum tersinkron ke pengguna atau perangkat lain."
        >
          Penyimpanan Lokal Browser (Belum Sinkron Cloud)
        </span>
        <div className="user-chip">
          <div className="avatar-circle" aria-hidden="true">
            HR
          </div>
          <div className="user-chip-text">
            <strong>Admin HR</strong>
            <span>Mode Lokal Browser</span>
          </div>
        </div>
      </div>
    </header>
  );
}
