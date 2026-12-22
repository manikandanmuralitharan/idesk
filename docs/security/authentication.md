# Authentication & Session Security

## Password Hashing (`bcrypt`)
- Uses asynchronous `bcrypt.hash` and `bcrypt.compare` with configurable `BCRYPT_SALT_ROUNDS` (default `12`).
- Salts are automatically generated and embedded by `bcrypt`.
- On successful login, if `bcrypt.getRounds(user.passwordHash)` differs from `BCRYPT_SALT_ROUNDS`, the password is automatically rehashed at the new work factor.
- Password hashes are never logged or returned in API responses.

## Opaque Server-Side Sessions
- Login generates a 32-byte cryptographically random token (`crypto.randomBytes(32).toString('hex')`).
- Only the **SHA-256 digest** of the token is stored in `user_sessions.tokenDigest` in MySQL.
- The raw token is sent in an `HttpOnly`, `SameSite=Lax` (configurable) cookie (`idesk_sid`).
- State-changing requests (`POST`, `PATCH`, `PUT`, `DELETE`) require the matching `X-CSRF-Token` header.
- Inactive accounts (`isActive = false`) and expired/revoked sessions are rejected.
- Deactivating a user or changing their role immediately revokes all active sessions for that user.
