# Post-Quantum Cryptography & Key Management

## Implemented Algorithms (`OpenSslPqcProvider`)
Backed by Node.js 24+ native OpenSSL 3.5+:
- **ML-KEM-768** (FIPS 203): Key encapsulation (`generateKemKeyPair`, `encapsulate`, `decapsulate`).
- **ML-DSA-65** (FIPS 204): Primary audit log digital signatures (`sign`, `verify`).
- **SLH-DSA-SHA2-128s** (FIPS 205): Alternative stateless hash-based signatures.
- **AES-256-GCM**: Authenticated symmetric encryption for private key wrapping.
- **HKDF-SHA-384** & **SHA-384**: Key derivation and canonical audit payload hashing.

## Key Management (`KeyManagementService`)
- Private keys are **never** stored in MySQL or source code.
- Public keys (SPKI PEM) and metadata (`keyVersion`, `status`, `externalKeyReference`) are stored in `crypto_keys`.
- In local development, private keys are encrypted with AES-256-GCM using a key derived from `CRYPTO_MASTER_KEY` and written to `CRYPTO_KEYSTORE_PATH` (`./infrastructure/security/dev-keystore`).
- Key rotation marks previous active keys as `RETIRED` while keeping their public keys in `crypto_keys` so historical audit signatures remain verifiable.
- `AUDIT_FAIL_CLOSED=true` aborts state-changing transactions if signing infrastructure is unavailable.
