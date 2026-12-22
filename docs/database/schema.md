# Database Schema (`apps/api/prisma/schema.prisma`)

MySQL 8.0 managed via Prisma ORM with `CHAR(36)` UUID primary keys and explicit foreign key constraints.

## Models
- **`roles`**: `id`, `name` (unique: `EMPLOYEE`, `SUPPORT_AGENT`, `ADMIN`), `permissions` (`Json`).
- **`users`**: `id`, `name`, `email` (unique), `passwordHash` (bcrypt), `roleId`, `isActive`, timestamps. Indexed on `roleId`, `isActive`.
- **`service_requests`**: `id`, `reference` (unique), `title`, `description`, `priority` (`LOW|MEDIUM|HIGH|CRITICAL`), `status` (`OPEN|IN_PROGRESS|RESOLVED`), `createdById`, `assignedToId`, `createdAt`, `updatedAt`, `resolvedAt`. Indexed on `status`, `priority`, `createdById`, `assignedToId`, `createdAt`.
- **`request_comments`**: `id`, `requestId`, `authorId`, `content`, timestamps. Indexed on `(requestId, createdAt)`, `authorId`.
- **`user_sessions`**: `id`, `userId`, `tokenDigest` (unique SHA-256 hex), `csrfToken`, `expiresAt`, `revokedAt`, `createdAt`.
- **`audit_logs`**: `id`, `actorId`, `requestId`, `action`, `eventPayload` (`Json`), `payloadHash` (SHA-384), `previousHash`, `signature` (base64 ML-DSA-65), `signatureKeyId`, `signatureAlgorithm`, `createdAt`.
- **`crypto_keys`**: `id`, `keyId` (unique), `algorithm`, `purpose` (`SIGNING|KEY_ENCAPSULATION`), `publicKey` (SPKI PEM), `keyVersion`, `status` (`ACTIVE|RETIRED|REVOKED`), `externalKeyReference`, timestamps. **Never stores private keys.**
