# ADR-001: Modular Monolith Architecture
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: An internal service request tracker needs clear domain boundaries without the operational overhead of distributed microservices.
- **Decision**: Implement a NestJS Modular Monolith (`authentication`, `users`, `permissions`, `requests`, `comments`, `dashboard`, `audit`, `sessions`, `cryptography`, `admin`) deployed as one backend unit.
- **Consequences**: Strong module boundaries, atomic MySQL transactions across domain + audit writes, and zero network/service-discovery complexity.
