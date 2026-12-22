# ADR-003: REST API with NestJS & class-validator
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: Need predictable resource endpoints, OpenAPI documentation, and authoritative DTO validation.
- **Decision**: Use REST under `/api/v1` with NestJS, `class-validator` + `class-transformer` DTOs, global `ValidationPipe`, and `@nestjs/swagger`.
- **Consequences**: Standardized `VALIDATION_ERROR` responses and live Swagger UI at `/api/docs`.
