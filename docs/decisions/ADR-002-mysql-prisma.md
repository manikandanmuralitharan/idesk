# ADR-002: Native MySQL & Prisma ORM
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: The system requires relational integrity, UUID primary keys, indexed filtering/pagination, and ACID transactions for audit chaining.
- **Decision**: Use MySQL 8.0 installed natively on the host OS (no Docker) with Prisma ORM for type-safe queries and versioned migrations.
- **Consequences**: Reproducible schema history via `prisma migrate` and zero container runtime overhead.
