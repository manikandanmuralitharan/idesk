# Bug Tracker

| Bug ID | Description | Module | Severity | Priority | Status |
|---|---|---|---|---|---|
| BUG-001 | Vite Rollup build failed resolving CJS re-exports from `@idesk/shared/dist/index.js` | `apps/web` | Medium | High | VERIFIED |
| BUG-002 | Native HTML5 `email` input validation blocked React Hook Form + Zod validation in `LoginPage` | `apps/web` | Low | Medium | VERIFIED |
| BUG-003 | Frontend `fetchDashboardSummary` called `/dashboard` instead of `/dashboard/summary` | `apps/web` | Medium | High | VERIFIED |

### BUG-001 Details
- **Root Cause**: `packages/shared` compiles to CommonJS (`NodeNext`), and Rollup's CJS interop failed on `export *` bindings for `Permission`.
- **Fix**: Added `@idesk/shared` alias in `apps/web/vite.config.ts` pointing to `../../packages/shared/src/index.ts`.
- **Verification**: `npm run build --workspace=@idesk/web` succeeded cleanly.

### BUG-002 Details
- **Root Cause**: Browser/jsdom native constraint validation intercepted form submission before React Hook Form could display Zod field errors.
- **Fix**: Added `noValidate` to the `<form>` element in `LoginPage.tsx`.
- **Verification**: `LoginPage.test.tsx` passed under Vitest + React Testing Library.
