import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Permission } from '@idesk/shared';
import { Skeleton } from '@/components/ui/skeleton';
import { useCurrentUser } from '@/features/authentication/hooks/useAuth';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: Permission;
}

export function ProtectedRoute({
  children,
  requiredPermission,
}: ProtectedRouteProps) {
  const { data: user, isLoading } = useCurrentUser();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <Skeleton className="h-10 w-64" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (
    requiredPermission &&
    !user.permissions.includes(requiredPermission)
  ) {
    return <Navigate to="/requests" replace />;
  }

  return <>{children}</>;
}
