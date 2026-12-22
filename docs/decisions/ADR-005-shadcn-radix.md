# ADR-005: Radix UI + Tailwind CSS v4 (shadcn/ui pattern)
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: Need an accessible, minimal enterprise SaaS interface without heavy runtime component libraries.
- **Decision**: Use Radix UI primitives styled with Tailwind CSS v4 (`@import "tailwindcss";`) and `class-variance-authority`.
- **Consequences**: Full keyboard/screen-reader accessibility, small bundle size, and consistent light-theme design tokens.
