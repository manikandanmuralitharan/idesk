# Backend Architecture

## Modular Monolith Structure
`apps/api/src/modules/` is organized by business domain:
- `authentication`: Login, logout, current user (`/auth/*`), `bcrypt` verification & automatic work-factor rehashing.
- `sessions`: Opaque 32-byte random tokens stored as SHA-256 digests in `user_sessions`, plus CSRF tokens and revocation.
- `users`: User CRUD, role assignment, account activation/deactivation, session revocation on deactivation/role change.
- `permissions`: `@RequirePermissions` decorator and `PermissionsGuard`.
- `requests`: Service request creation, server-side paginated/filtered listing, `OPEN → IN_PROGRESS → RESOLVED` lifecycle enforcement, `SUPPORT_AGENT` assignment, and request audit logs.
- `comments`: Request comments with ownership/read-all enforcement.
- `dashboard`: Role-scoped summary metrics.
- `audit`: Append-only, hash-chained, ML-DSA-65 signed audit log recording & verification.
- `cryptography`: `CryptoProvider` abstraction, `OpenSslPqcProvider` (Node 24 + OpenSSL 3.5+), and `KeyManagementService`.
- `admin`: Administrative dashboard, user list, and audit log endpoints.
