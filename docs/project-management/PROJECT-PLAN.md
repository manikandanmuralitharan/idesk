# Project Plan — Service Request Tracker (`iDesk`)

## Objective
Build a production-oriented, native-host internal Service Request Tracker using a Modular Monolith architecture with React, TypeScript, Vite, Tailwind CSS v4, shadcn/ui + Radix UI, NestJS, Prisma, MySQL, bcrypt, and Post-Quantum Cryptography (PQC).

## Phases
1. **Phase 1 — Core Domain & Backend Alignment**: Prisma schema for MySQL, `bcrypt` password hashing, `class-validator`/`class-transformer` DTOs, request lifecycle (`OPEN` → `IN_PROGRESS` → `RESOLVED`), error catalog, Swagger/OpenAPI.
2. **Phase 2 — Authentication, Sessions & RBAC**: Opaque SHA-256 digested sessions, HttpOnly cookies, CSRF tokens, `EMPLOYEE` / `SUPPORT_AGENT` / `ADMIN` permissions, ownership policies.
3. **Phase 3 — Frontend Application**: Feature-based React 19 app with Radix UI + Tailwind v4 components, React Hook Form + Zod, TanStack Query, Redux Toolkit UI state, Sonner toasts.
4. **Phase 4 — Post-Quantum Cryptography & Audit Logging**: `OpenSslPqcProvider` (ML-KEM-768, ML-DSA-65, SLH-DSA-SHA2-128s, AES-256-GCM, HKDF-SHA-384, SHA-384), encrypted external dev keystore, hash-chained signed audit logs.
5. **Phase 5 — Testing, Infrastructure & Documentation**: Jest unit tests, Supertest E2E suite, Vitest + RTL tests, Nginx/MySQL native configs, ADRs, and full documentation.
