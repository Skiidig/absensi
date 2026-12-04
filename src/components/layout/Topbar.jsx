import { useEffect, useRef, useState } from 'react';
import {
  ApprovalsIcon,
  CloseIcon,
  DashboardIcon,
  EmployeesIcon,
  MenuIcon,
} from '../common/Icons.jsx';

const TOP_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: DashboardIcon },
  { id: 'employees', label: 'Karyawan', icon: EmployeesIcon },
  { id: 'approvals', label: 'Persetujuan HR', icon: ApprovalsIcon },
];

export default function Topbar({ activePage, onNavigate, pendingCount }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const topbarRef = useRef(null);

  useEffect(() => {
    if (!isMenuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (topbarRef.current && !topbarRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleNavigate = (pageId) => {
    setIsMenuOpen(false);
    onNavigate(pageId);
  };

  return (
    <header className="topbar" ref={topbarRef}>
      <nav className="topbar-nav" aria-label="Menu utama">
        {TOP_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-pill ${isActive ? 'active' : ''}`}
              onClick={() => handleNavigate(item.id)}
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
        <div className="user-chip">
          <div className="avatar-circle" aria-hidden="true">
            HR
          </div>
          <div className="user-chip-text">
            <strong>Admin HR</strong>
            <span>Mode Lokal Browser</span>
          </div>
        </div>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={isMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-nav-menu"
          onClick={() => setIsMenuOpen((prev) => !prev)}
        >
          {isMenuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {isMenuOpen && (
        <nav id="mobile-nav-menu" className="mobile-menu" aria-label="Menu navigasi mobile">
          {TOP_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-menu-item ${isActive ? 'active' : ''}`}
                onClick={() => handleNavigate(item.id)}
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
      )}
    </header>
  );
}
