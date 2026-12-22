# Implementation Log

## 2026-12-22 — TASK-001, TASK-002, TASK-003
### Module
`authentication`, `users`, `requests`, `audit`, `seed`

### Work Completed
- Configured `bcrypt` (`^5.1.1`) password hashing across `apps/api/package.json`, `.env.example`, `env.config.ts`, `authentication.service.ts`, `users.service.ts`, and `prisma/seed.ts`.
- Added automatic bcrypt round upgrade rehashing in `AuthenticationService.login`.
- Added `class-validator` and `class-transformer` DTOs (`LoginDto`, `CreateRequestDto`, `UpdateRequestStatusDto`, `AssignRequestDto`, `CreateCommentDto`, `CreateUserDto`, `UpdateUserDto`) and enabled global `ValidationPipe` in `main.ts`.
- Restricted `RequestsService.assignRequest` target role strictly to `SUPPORT_AGENT`.
- Added `GET /api/v1/requests/:id/audit-logs` with ownership/RBAC enforcement.

### Tests
- `@idesk/shared` build: PASS
- `@idesk/api` typecheck & `nest build`: PASS

## 2026-12-22 — TASK-004, TASK-005
### Module
`apps/web`, `cryptography`, `requests`

### Work Completed
- Implemented Radix UI + Tailwind CSS v4 component primitives in `apps/web/src/components/ui/`.
- Implemented `AppLayout`, `ProtectedRoute`, `AppRouter`, `LoginPage`, `DashboardPage`, `RequestsListPage`, `CreateRequestDialog`, `RequestDetailPage`, `UsersPage`, and `AuditLogsPage`.
- Added Jest unit tests: `cryptography.spec.ts` (ML-KEM-768, ML-DSA-65, SLH-DSA-SHA2-128s, AES-256-GCM, SHA-384), `key-management.spec.ts` (key rotation & historical verification), and `requests-lifecycle.spec.ts`.
- Added Vitest + RTL tests: `LoginPage.test.tsx` and `CreateRequestDialog.test.tsx`.

### Tests
- `npm run test --workspace=@idesk/api`: 3 suites, 8 tests PASS
- `npm run test --workspace=@idesk/web`: 2 files, 3 tests PASS
- `npm run typecheck && npm run build`: PASS

## 2026-12-22 — TASK-006, TASK-007
### Module
`database`, `e2e`

### Work Completed
- Configured Prisma schema (`apps/api/prisma/schema.prisma`) for MySQL 8.0 (`provider = "mysql"`, `CHAR(36)` UUIDs, `Json` role permissions).
- Created native MySQL setup script (`infrastructure/mysql/setup.sql`) for `service_request_tracker` and `service_request_tracker_test`.
- Applied initial Prisma migration `20261222053046_init` and seeded demo roles, users, and sample requests in both databases.
- Executed Supertest E2E suite (`apps/api/test/app.e2e-spec.ts`) against `service_request_tracker_test`.

### Tests
- `npm run test:e2e`: 1 suite, 4 tests PASS

## 2026-12-22 — TASK-009
### Module
`comments`, `apps/web`, `packages/shared`

### Work Completed
- Added `CommentAttachment` model (`20261222054826_add_comment_attachments` migration) and authenticated attachment upload/serving (`POST /requests/:id/comments` multipart + `GET /requests/:id/comments/attachments/:attachmentId`).
- Updated `AppLayout.tsx` to display user name with lowercase role directly beneath it in the sidebar footer without repeating in the desktop top bar.
- Built `RequestChatThread.tsx` with grouped chat bubbles, date dividers, lowercase role subtitles, inline photo previews, click-to-zoom lightbox, and `Enter`-to-send composer.

### Tests
- `npm run test --workspace=@idesk/web`: 3 files, 4 tests PASS (including `RequestChatThread.test.tsx`)
- `npm run typecheck && npm run build`: PASS
