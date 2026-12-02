import { Navigate } from 'react-router-dom';
import usePermissions from '../hooks/usePermissions';
import Loader from './ui/Loader';

const ProtectedRoute = ({ children, requiredPermission, requireSuperAdmin }) => {
  const { hasPermission, isSuperAdmin, loading } = usePermissions();

  if (loading) {
    return <Loader size="lg" fullPage />;
  }

  // If super admin is required, check that first
  if (requireSuperAdmin && !isSuperAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  // Super admin has access to everything
  if (isSuperAdmin()) {
    return children;
  }

  // Check if user has required permission
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;