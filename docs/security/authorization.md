# Authorization & RBAC

Authorization is enforced exclusively on the backend using `SessionAuthGuard`, `PermissionsGuard`, `@RequirePermissions(...)`, and service-level ownership policies.

## Roles & Permissions
- **`EMPLOYEE`**: `request:create`, `request:read:own`, `comment:create:own`. Cannot view other employees' requests, update request status, assign requests, or manage users/roles.
- **`SUPPORT_AGENT`**: `EMPLOYEE` permissions + `request:read:all`, `request:update:status`, `comment:create:all`. Cannot assign requests or manage users/roles.
- **`ADMIN`**: `SUPPORT_AGENT` permissions + `request:assign`, `user:manage`, `role:manage`, `audit:read`, `dashboard:admin`.
