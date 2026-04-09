import { useStore } from '../store';

export default function Navbar() {
  const logout = useStore(s => s.logout);

  return (
    <header className="navbar">
      <div className="navbar-left">
        <span className="navbar-brand">OrgMemory</span>
      </div>

      <div className="navbar-center">
        <div className="navbar-tool-badge slack-badge">
          <span className="material-symbols-outlined filled" style={{ fontSize: 14, color: '#4ade80' }}>hub</span>
          <span>Slack Active</span>
        </div>
        <div className="navbar-tool-badge gmail-badge">
          <span className="material-symbols-outlined filled" style={{ fontSize: 14, color: '#60a5fa' }}>mail</span>
          <span>Gmail Synced</span>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-avatar">D</div>
        <button className="navbar-logout" onClick={logout} title="Logout">
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>logout</span>
        </button>
      </div>
    </header>
  );
}
