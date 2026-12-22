# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-12-22
### Added
- Modular Monolith NestJS backend (`apps/api`) with MySQL 8.0, Prisma ORM, and `Authentication`, `Users`, `Permissions`, `Requests`, `Comments`, `Dashboard`, `Audit`, `Sessions`, `Cryptography`, and `Admin` modules.
- Shared contracts, Zod schemas, enums, and transition/RBAC policies in `packages/shared`.
- React 19 + TypeScript + Vite + Tailwind CSS v4 + Radix UI frontend (`apps/web`).
- Post-Quantum Cryptography provider (`OpenSslPqcProvider`) using Node.js 24 native OpenSSL 3.5+ (`ML-KEM-768`, `ML-DSA-65`, `SLH-DSA-SHA2-128s`, `AES-256-GCM`, `HKDF-SHA-384`, `SHA-384`).
- Native MySQL setup script, Nginx TLS 1.3 (`X25519MLKEM768`) configuration, ADRs, and full technical documentation.
- `bcrypt` (`SALT_ROUNDS=12`) password hashing with automatic rehashing on work-factor upgrades.
- `class-validator` and `class-transformer` DTO validation with global `ValidationPipe`.
