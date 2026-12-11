import Topbar from './Topbar.jsx';

export default function AppShell({
  activePage,
  onNavigate,
  pendingCount,
  userRole = 'manager',
  userDisplayName = 'Admin HR',
  userRoleLabel = 'Manajer / HR',
  onSignOut,
  children,
}) {
  return (
    <div className="app-shell">
      <main className="app-main">
        <Topbar
          activePage={activePage}
          onNavigate={onNavigate}
          pendingCount={pendingCount}
          userRole={userRole}
          userDisplayName={userDisplayName}
          userRoleLabel={userRoleLabel}
          onSignOut={onSignOut}
        />
        {children}
      </main>
    </div>
  );
}
