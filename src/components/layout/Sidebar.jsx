import { ApprovalsIcon, BrandIcon, DashboardIcon, EmployeesIcon } from '../common/Icons.jsx';

const MANAGER_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'employees', label: 'Karyawan', icon: EmployeesIcon },
  { id: 'approvals', label: 'Persetujuan HR', icon: ApprovalsIcon },
];

const EMPLOYEE_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'my-profile', label: 'Profil Saya', icon: EmployeesIcon },
];

export default function Sidebar({ activePage, onNavigate, pendingCount, userRole = 'manager' }) {
  const navItems = userRole === 'employee' ? EMPLOYEE_NAV_ITEMS : MANAGER_NAV_ITEMS;

  return (
    <aside className="sidebar" aria-label="Navigasi utama">
      <div className="sidebar-brand" title="GSU Absensi">
        <BrandIcon />
      </div>
      <nav className="sidebar-nav">
        {navItems.map((item) => {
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
    </aside>
  );
}
