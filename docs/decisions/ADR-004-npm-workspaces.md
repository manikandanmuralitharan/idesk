# ADR-004: npm Workspaces Monorepo
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: Frontend (`apps/web`) and backend (`apps/api`) share domain enums, Zod schemas, RBAC policies, and TypeScript types (`packages/shared`).
- **Decision**: Use standard `npm` workspaces (`"workspaces": ["apps/*", "packages/*"]`) with zero extra package manager dependencies.
- **Consequences**: Native Node.js tooling (`npm`), single lockfile (`package-lock.json`), and shared TypeScript contracts.
