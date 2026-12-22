# Frontend Architecture

## Feature-Based Organization (`apps/web/src/`)
- `app/`: Application root (`App.tsx`).
- `routes/`: `AppRouter.tsx` and `ProtectedRoute.tsx`.
- `layouts/`: `AppLayout.tsx` (responsive sidebar, role badge, navigation, logout).
- `features/`:
  - `authentication/`: `LoginPage`, `useAuth` hooks, `auth.service.ts`.
  - `requests/`: `RequestsListPage`, `CreateRequestDialog`, `RequestDetailPage`, `useRequests` hooks, `requests.service.ts`.
  - `comments/`: `useComments` hooks, `comments.service.ts`.
  - `dashboard/`: `DashboardPage`, `dashboard.service.ts`.
  - `users/`: `UsersPage`, `users.service.ts`.
  - `audit/`: `AuditLogsPage`, `audit.service.ts`.
- `components/ui/`: Reusable Radix UI + Tailwind CSS v4 primitives.
- `components/common/`: Domain-specific `StatusBadge` and `PriorityBadge`.
- `lib/`: `apiFetch` (cookie credentials + automatic `X-CSRF-Token` header) and `cn()`/`formatDateTime()`.
- `store/`: Redux Toolkit store for UI-only state (`sidebarCollapsed`).
