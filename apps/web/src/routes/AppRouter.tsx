import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Permission } from '@idesk/shared';
import { AppLayout } from '@/layouts/AppLayout';
import { LoginPage } from '@/features/authentication/components/LoginPage';
import { RequestsListPage } from '@/features/requests/components/RequestsListPage';
import { RequestDetailPage } from '@/features/requests/components/RequestDetailPage';
import { UsersPage } from '@/features/users/components/UsersPage';
import { AuditLogsPage } from '@/features/audit/components/AuditLogsPage';
import { ProtectedRoute } from './ProtectedRoute';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Navigate to="/requests" replace />} />
          <Route path="/requests" element={<RequestsListPage />} />
          <Route path="/requests/:id" element={<RequestDetailPage />} />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requiredPermission={Permission.USER_MANAGE}>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute requiredPermission={Permission.AUDIT_READ}>
                <AuditLogsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/requests" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
