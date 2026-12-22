# File Change Log

| Date | File | Change Type | Description | Task ID |
|---|---|---|---|---|
| 2026-12-22 | `package.json`, `.vscode/*` | MODIFIED / ADDED | Configured `npm` workspaces and VS Code launch/tasks configs | TASK-001 |
| 2026-12-22 | `apps/api/package.json` | MODIFIED | Configured `bcrypt`, `class-validator`, and `class-transformer` | TASK-001, TASK-002 |
| 2026-12-22 | `apps/api/prisma/schema.prisma` | MODIFIED | Configured MySQL 8.0 schema with `CHAR(36)` UUIDs and `Json` permissions | TASK-007 |
| 2026-12-22 | `.env.example` | MODIFIED | Configured MySQL `DATABASE_URL`, `BCRYPT_SALT_ROUNDS`, and `MIN_PASSWORD_LENGTH` | TASK-001, TASK-007 |
| 2026-12-22 | `apps/api/src/config/env.config.ts` | MODIFIED | Validated `BCRYPT_SALT_ROUNDS` and `MIN_PASSWORD_LENGTH` | TASK-001 |
| 2026-12-22 | `apps/api/src/modules/authentication/authentication.service.ts` | MODIFIED | Implemented `bcrypt.compare` and automatic round rehashing | TASK-001 |
| 2026-12-22 | `apps/api/src/modules/users/users.service.ts` | MODIFIED | Implemented `bcrypt.hash` for user creation | TASK-001 |
| 2026-12-22 | `apps/api/prisma/seed.ts` | MODIFIED | Implemented `bcrypt.hash` for demo user seeding | TASK-001 |
| 2026-12-22 | `apps/api/src/main.ts` | MODIFIED | Enabled global `ValidationPipe` with `VALIDATION_ERROR` formatting | TASK-002 |
| 2026-12-22 | `apps/api/src/modules/*/dto/*.ts` | ADDED | Added `class-validator` DTO classes for Auth, Requests, Comments, Users | TASK-002 |
| 2026-12-22 | `apps/api/src/modules/requests/requests.service.ts` | MODIFIED | Restricted assignment to `SUPPORT_AGENT`; added `getRequestAuditLogs`; MySQL-compatible search | TASK-003, TASK-007 |
| 2026-12-22 | `apps/api/src/modules/requests/requests.controller.ts` | MODIFIED | Wired DTOs and added `GET /requests/:id/audit-logs` | TASK-003 |
| 2026-12-22 | `apps/web/src/**/*` | ADDED | Implemented full React 19 + Radix UI + Tailwind v4 frontend | TASK-004 |
| 2026-12-22 | `apps/api/src/**/*.spec.ts` | ADDED | Added Jest unit tests for lifecycle, PQC crypto, and key rotation | TASK-005 |
| 2026-12-22 | `apps/api/test/app.e2e-spec.ts` | ADDED | Added Supertest E2E suite for auth, requests, RBAC, and validation | TASK-006 |
| 2026-12-22 | `infrastructure/**/*` | ADDED | Added native MySQL setup SQL, Nginx TLS 1.3 hybrid config, and TLS notes | TASK-008 |
| 2026-12-22 | `docs/**/*`, `CHANGELOG.md`, `README.md` | ADDED / MODIFIED | Added architecture, API, security, ADR, and project management docs | TASK-008 |
| 2026-12-22 | `apps/api/prisma/schema.prisma`, `apps/api/src/modules/comments/*`, `packages/shared/src/*` | MODIFIED | Added `CommentAttachment` model, multipart upload, and RBAC-checked attachment streaming | TASK-009 |
| 2026-12-22 | `apps/web/src/layouts/AppLayout.tsx`, `apps/web/src/features/comments/*`, `apps/web/src/features/requests/components/RequestDetailPage.tsx` | ADDED / MODIFIED | Cleaned up sidebar/topbar identity display and built `RequestChatThread` with inline photo previews | TASK-009 |
