import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function ProtectedRoute() {
  const { user, token, loading } = useAuth();
  if (loading) return <div className="page-center">Loading...</div>;
  if (!token || !user || user.role !== 'ADMIN') return <Navigate to="/login" replace />;
  return <Outlet />;
}
