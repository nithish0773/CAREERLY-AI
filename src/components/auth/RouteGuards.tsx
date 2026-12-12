import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { AILoadingPulse } from '../ui/LoadingSkeleton';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, profileLoading, signingOut } = useAuth();
  const location = useLocation();

  if (loading || signingOut || (user && profileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#080B16]">
        <AILoadingPulse label="Verifying authentication session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // Admins belong in /admin/dashboard, never student /dashboard/* routes
  if (profile?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <>{children}</>;
}

export function PublicAuthRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, profileLoading, signingOut } = useAuth();

  if (loading || signingOut || (user && profileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#080B16]">
        <AILoadingPulse label="Checking session..." />
      </div>
    );
  }

  if (user) {
    return <Navigate to={profile?.role === 'admin' ? '/admin/dashboard' : '/dashboard'} replace />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, profileLoading, signingOut } = useAuth();
  const location = useLocation();

  if (loading || signingOut || (user && profileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#080B16]">
        <AILoadingPulse label="Verifying administrator privileges..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (profile?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export function PublicAdminRoute({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, profileLoading, signingOut } = useAuth();

  if (loading || signingOut || (user && profileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#080B16]">
        <AILoadingPulse label="Checking administrator session..." />
      </div>
    );
  }

  if (user && profile?.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <>{children}</>;
}
