# REST API Contract (`/api/v1`)

Interactive OpenAPI/Swagger documentation is served at `/api/docs` when the API is running.

## Authentication
| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/login` | Public (Throttled) | Authenticate with email/password, sets HttpOnly session cookie |
| `POST` | `/api/v1/auth/logout` | Session + CSRF | Revokes current session and clears cookie |
| `GET` | `/api/v1/auth/me` | Session | Returns authenticated user profile, permissions, and CSRF token |

## Service Requests
| Method | Path | Permission | Description |
|---|---|---|---|
| `POST` | `/api/v1/requests` | `request:create` | Create request (starts as `OPEN`) |
| `GET` | `/api/v1/requests` | `request:read:own` | Paginated, filtered list (scoped to own unless `request:read:all`) |
| `GET` | `/api/v1/requests/:id` | `request:read:own` | Request details (ownership enforced) |
| `GET` | `/api/v1/requests/:id/audit-logs` | `request:read:own` | Request-specific audit trail (ownership enforced) |
| `PATCH` | `/api/v1/requests/:id/status` | `request:update:status` | Transition `OPEN → IN_PROGRESS → RESOLVED` |
| `PATCH` | `/api/v1/requests/:id/assign` | `request:assign` | Assign to active `SUPPORT_AGENT` (or `null` to unassign) |

## Comments, Users & Administration
| Method | Path | Permission | Description |
|---|---|---|---|
| `GET` | `/api/v1/requests/:id/comments` | `request:read:own` | List comments on request |
| `POST` | `/api/v1/requests/:id/comments` | `comment:create:own` | Add comment to request |
| `GET` | `/api/v1/users` | `user:manage` | List users (optional `?role=`) |
| `POST` | `/api/v1/users` | `user:manage`, `role:manage` | Create user |
| `PATCH` | `/api/v1/users/:id` | `user:manage`, `role:manage` | Update user name, role, or `isActive` |
| `GET` | `/api/v1/dashboard` | Session | Role-appropriate summary metrics |
| `GET` | `/api/v1/admin/dashboard` | `dashboard:admin` | Admin summary metrics |
| `GET` | `/api/v1/admin/audit-logs` | `audit:read` | Paginated, verified audit logs |
| `GET` | `/api/v1/admin/users` | `user:manage` | List all users |

## Standard Error Format
```json
{
  "statusCode": 400,
  "error": "VALIDATION_ERROR",
  "message": "Title is required",
  "timestamp": "2026-12-22T10:00:00.000Z",
  "path": "/api/v1/requests"
}
```
