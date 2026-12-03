import { ApprovalsIcon, BrandIcon, DashboardIcon, EmployeesIcon } from '../common/Icons.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'employees', label: 'Karyawan', icon: EmployeesIcon },
  { id: 'approvals', label: 'Persetujuan HR', icon: ApprovalsIcon },
];

export default function Sidebar({ activePage, onNavigate, pendingCount }) {
  return (
    <aside className="sidebar" aria-label="Navigasi utama">
      <div className="sidebar-brand" title="GSU Absensi">
        <BrandIcon />
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-btn ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-label={item.label}
              title={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon />
              {item.id === 'approvals' && pendingCount > 0 && (
                <span className="sidebar-badge" aria-label={`${pendingCount} pengajuan menunggu`}>
                  {pendingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      <div className="sidebar-spacer" />
      <span
        className="sidebar-demo-tag"
        title="Penyimpanan lokal browser (belum tersinkron ke pengguna/perangkat lain)"
      >
        Lokal
      </span>
    </aside>
  );
}
