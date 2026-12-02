import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Loader } from './ui.jsx';

// <ProtectedRoute role="CUSTOMER"> or role="ADMIN": wraps pages that need a login.
// (The real security is on the server – this only gives a friendly redirect.)
export default function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loader />;
  if (!user) return <Navigate to={role === 'ADMIN' ? '/admin/login' : '/login'} state={{ from: loc.pathname + loc.search }} replace />;
  if (user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/account'} replace />;
  return <Outlet />;
}
