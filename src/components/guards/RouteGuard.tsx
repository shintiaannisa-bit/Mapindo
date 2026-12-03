import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { UserRole } from '../../types';
import { PageSkeleton } from '../ui/Skeleton';

interface RouteGuardProps {
  allowedRole?: UserRole;
  children: React.ReactNode;
}

export const RouteGuard: React.FC<RouteGuardProps> = ({
  allowedRole,
  children,
}) => {
  const { user, isLoading } = useAuthStore();

  if (isLoading) {
    return <PageSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }

  return <>{children}</>;
};
