import { useAuth } from '../auth/AuthContext.jsx';

export default function Topbar() {
  const { user, logout } = useAuth();
  return (
    <header className="topbar">
      <div>
        <strong>{user?.name || 'Admin'}</strong>
        <span className="muted"> Store manager</span>
      </div>
      <button className="btn secondary" onClick={logout}>Logout</button>
    </header>
  );
}
