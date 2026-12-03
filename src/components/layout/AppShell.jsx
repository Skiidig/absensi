import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppShell({ activePage, onNavigate, pendingCount, children }) {
  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} onNavigate={onNavigate} pendingCount={pendingCount} />
      <main className="app-main">
        <Topbar activePage={activePage} onNavigate={onNavigate} pendingCount={pendingCount} />
        {children}
      </main>
    </div>
  );
}
