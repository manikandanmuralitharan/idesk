# iDesk — Service Request Tracker

A production-oriented internal **Service Request Tracker** built with a **Modular Monolith** architecture using **React, TypeScript, Vite, Tailwind CSS v4, Radix UI, NestJS, Prisma, MySQL, bcrypt, and Post-Quantum Cryptography (PQC)**.

> **Native Host Execution Only**: This project runs directly on the host operating system with native MySQL and Node.js. Docker is not used.

## Technology Stack
- **Frontend (`apps/web`)**: React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI primitives, Lucide React, React Router v7, TanStack React Query, Redux Toolkit (UI state), React Hook Form, Zod, Sonner.
- **Backend (`apps/api`)**: Node.js 24, NestJS 11, TypeScript, REST (`/api/v1`), Prisma ORM, MySQL 8.0, `bcrypt`, `class-validator` + `class-transformer`, Swagger/OpenAPI (`/api/docs`).
- **Shared (`packages/shared`)**: Domain enums, Zod schemas, RBAC permission policies, request lifecycle rules, and TypeScript contracts.
- **Package Manager**: `npm` workspaces.
- **Testing**: Jest, Supertest, Vitest, React Testing Library.

## Prerequisites (Native Installation)
1. **Node.js 22+ / 24 LTS** (Node.js 24+ includes OpenSSL 3.5+ for native ML-KEM-768, ML-DSA-65, and SLH-DSA-SHA2-128s) and **npm 10+**.
2. **MySQL 8.0+** installed and running as a native OS service.
3. **Git**.

## Native MySQL Setup
Connect to MySQL as a privileged user and run [infrastructure/mysql/setup.sql](infrastructure/mysql/setup.sql):
```bash
mysql -u root -p < infrastructure/mysql/setup.sql
```
This creates:
- User: `service_tracker`
- Development database: `service_request_tracker`
- Isolated test database: `service_request_tracker_test`

## Environment Configuration
Copy `.env.example` to `.env` at the repository root and update `DATABASE_URL` and `CRYPTO_MASTER_KEY` (at least 32 characters):
```bash
cp .env.example .env
```

## Installation, Migrations & Seeding
```bash
npm install
npm run build --workspace=@idesk/shared
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## Running & Debugging
### Terminal
```bash
# Terminal 1 — Backend API (http://localhost:4000/api/v1, Swagger: http://localhost:4000/api/docs)
npm run dev:api

# Terminal 2 — Frontend Web App (http://localhost:5173)
npm run dev:web
```

### VS Code (`.vscode/launch.json` & `.vscode/tasks.json`)
Open **Run and Debug (`Ctrl+Shift+D`)** and select:
- **Debug API (NestJS)** — launches NestJS with Node debugger attached.
- **Debug Web (Chrome)** — starts Vite and attaches Chrome debugger.
- **Full Stack (API + Web)** — launches both together.
- **Debug API Tests (Jest)** — runs Jest in-band with breakpoints.

## Demo Credentials (Local Development Only)
| Role | Email | Password |
|---|---|---|
| `ADMIN` | `admin@example.com` | `Admin@12345` |
| `SUPPORT_AGENT` | `support@example.com` | `Support@12345` |
| `EMPLOYEE` | `employee@example.com` | `Employee@12345` |

## Testing & Verification
```bash
# Typecheck & production build across all workspaces
npm run typecheck
npm run build

# Backend unit & PQC cryptography tests + Frontend RTL tests
npm test

# Backend Supertest E2E tests (configure DATABASE_URL to service_request_tracker_test)
npm run test:e2e
```

## Security & PQC Implementation
- **Authentication**: `bcrypt` password hashing (`BCRYPT_SALT_ROUNDS=12`, automatic rehashing on work-factor upgrade), opaque 32-byte server-side sessions stored as SHA-256 digests in MySQL, `HttpOnly` cookies, and `X-CSRF-Token` validation.
- **RBAC**: Centralized permissions (`EMPLOYEE`, `SUPPORT_AGENT`, `ADMIN`) enforced by `SessionAuthGuard`, `PermissionsGuard`, and service-level ownership checks (`SUPPORT_AGENT` only sees requests assigned to them).
- **Post-Quantum Cryptography (`OpenSslPqcProvider`)**:
  - **ML-KEM-768** (FIPS 203), **ML-DSA-65** (FIPS 204), **SLH-DSA-SHA2-128s** (FIPS 205), **AES-256-GCM**, **HKDF-SHA-384**, **SHA-384**.
  - Private keys are never stored in MySQL; local development uses an AES-256-GCM encrypted keystore (`CRYPTO_KEYSTORE_PATH`).
  - **PQC Limitations**: Production Nginx TLS configuration ([infrastructure/nginx/idesk.conf](infrastructure/nginx/idesk.conf)) enables hybrid key exchange (`X25519MLKEM768`) where OpenSSL 3.5+ is linked; browser certificate chains still use classical X.509 signatures for compatibility.

## Documentation
- [System Architecture](docs/architecture/system-architecture.md)
- [API Contract](docs/api/api-contract.md)
- [Database Schema](docs/database/schema.md)
- [Security: Authentication, RBAC & Cryptography](docs/security/cryptography.md)
- [Architecture Decision Records](docs/decisions/ADR-001-modular-monolith.md)
- [Project Management & Logs](docs/project-management/TASK-TRACKER.md)
