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
      <div className="flex min-h-screen bg-background">
        <aside className="hidden w-60 shrink-0 border-r border-border bg-card p-4 md:flex md:flex-col md:justify-between">
          <div className="space-y-4">
            <Skeleton className="h-8 w-36" />
            <div className="space-y-2 pt-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
          <Skeleton className="h-10 w-full" />
        </aside>
        <div className="flex-1">
          <div className="flex h-14 items-center justify-end border-b border-border bg-card px-6">
            <Skeleton className="h-8 w-24" />
          </div>
          <div className="space-y-4 p-6">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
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
