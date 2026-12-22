# ADR-007: Opaque Server-Side Sessions & CSRF Protection
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: Browser clients must not store bearer tokens in `localStorage`, and admins must be able to immediately revoke sessions on deactivation or role change.
- **Decision**: Issue 32-byte random tokens in `HttpOnly` cookies, store only SHA-256 digests in `user_sessions`, and enforce `X-CSRF-Token` on mutations.
- **Consequences**: Instant session revocation and XSS/CSRF mitigation.
