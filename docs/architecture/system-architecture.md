# System Architecture

## Overview
`iDesk` is a **Modular Monolith** built with **npm workspaces**:
- `apps/web`: React 19 + TypeScript + Vite + Tailwind CSS v4 + Radix UI + TanStack React Query + Redux Toolkit (UI state).
- `apps/api`: NestJS 11 + TypeScript + Prisma ORM + MySQL 8.0 + `bcrypt` + Node 24 OpenSSL 3.5+ PQC.
- `packages/shared`: Shared domain enums, Zod schemas, TypeScript DTO contracts, RBAC permission mappings, and state transition policies.

## Request Flow
```text
Browser (React SPA)
  │  HttpOnly Session Cookie + X-CSRF-Token
  ▼
Nginx (Optional Production TLS 1.3 + X25519MLKEM768)
  │
  ▼
NestJS Global Prefix (/api/v1)
  ├── CorrelationIdMiddleware & Helmet & Rate Throttler
  ├── ValidationPipe (class-validator / class-transformer)
  ├── SessionAuthGuard (SHA-256 token digest lookup + CSRF check)
  ├── PermissionsGuard (@RequirePermissions)
  ├── Domain Service & Policies (canTransitionStatus, assertCanRead)
  ├── AuditService (Hash-chained + ML-DSA-65 signed)
  └── PrismaService ──▶ MySQL 8.0 (Native Host)
```
