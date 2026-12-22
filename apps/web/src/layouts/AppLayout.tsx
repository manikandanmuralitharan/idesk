import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Permission } from '@idesk/shared';
import { useAppDispatch, useAppSelector } from '@/store';
import { toggleSidebar } from '@/store/uiSlice';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

function formatRoleLowercase(role: string): string {
  return role.toLowerCase().replace(/_/g, ' ');
}
import {
  useCurrentUser,
  useLogoutMutation,
} from '@/features/authentication/hooks/useAuth';

export function AppLayout() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null);

  const canManageUsers = user?.permissions.includes(Permission.USER_MANAGE);
  const canReadAudit = user?.permissions.includes(Permission.AUDIT_READ);

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    navigate('/login', { replace: true });
  };

  const navItems = [
    { to: '/requests', label: 'Service Requests', icon: ClipboardList, show: true },
    { to: '/admin/users', label: 'Users & Roles', icon: Users, show: Boolean(canManageUsers) },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldAlert, show: Boolean(canReadAudit) },
  ].filter((item) => item.show);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          'relative z-40 hidden shrink-0 border-r border-border bg-card md:sticky md:top-0 md:flex md:h-screen md:flex-col transition-all duration-200',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        <button
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => dispatch(toggleSidebar())}
          className="absolute -right-3 top-4 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:bg-secondary hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
        <div className="flex h-14 items-center gap-2.5 border-b border-border px-4">
          <Link to="/requests" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
            </div>
            {!collapsed && (
              <span className="text-sm font-semibold tracking-tight">
                iDesk Tracker
              </span>
            )}
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                onMouseEnter={(e) => {
                  if (!collapsed) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setTooltip({
                    label: item.label,
                    top: rect.top + rect.height / 2,
                    left: rect.right + 10,
                  });
                }}
                onMouseLeave={() => setTooltip(null)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    collapsed && 'justify-center px-0',
                    isActive
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {collapsed && tooltip && (
          <div
            role="tooltip"
            style={{ top: tooltip.top, left: tooltip.left }}
            className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white shadow-md"
          >
            {tooltip.label}
          </div>
        )}

        {user && !collapsed && (
          <div className="border-t border-border px-4 py-3">
            <p className="truncate text-sm font-medium text-foreground">
              {user.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {formatRoleLowercase(user.role)}
            </p>
          </div>
        )}
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <nav className="flex items-center gap-2 md:hidden">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'rounded-md px-2.5 py-1.5 text-xs font-medium',
                      isActive
                        ? 'bg-secondary text-foreground'
                        : 'text-muted-foreground',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="flex flex-col text-right md:hidden">
                <span className="text-xs font-medium text-foreground">
                  {user.name}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {formatRoleLowercase(user.role)}
                </span>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
