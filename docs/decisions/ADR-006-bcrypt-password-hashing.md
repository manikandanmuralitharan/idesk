# ADR-006: bcrypt Password Hashing
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: Passwords must be securely hashed using a battle-tested adaptive hashing function with built-in salt encoding.
- **Decision**: Use the native Node.js `bcrypt` package with configurable `BCRYPT_SALT_ROUNDS` (default `12`) and automatic rehashing on work-factor upgrades.
- **Consequences**: Industry-standard password security without manual salt management.
