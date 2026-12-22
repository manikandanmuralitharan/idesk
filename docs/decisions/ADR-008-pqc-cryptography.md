# ADR-008: Post-Quantum Cryptography & Hybrid TLS
- **Date**: 2026-12-22
- **Status**: Accepted
- **Context**: Audit logs and transport security should be prepared for post-quantum threats using NIST-standardized algorithms.
- **Decision**: Use Node.js 24 native OpenSSL 3.5+ (`ML-KEM-768`, `ML-DSA-65`, `SLH-DSA-SHA2-128s`, `AES-256-GCM`, `HKDF-SHA-384`, `SHA-384`) behind `CryptoProvider`, and configure Nginx TLS 1.3 with `X25519MLKEM768` hybrid key exchange.
- **Consequences**: Tamper-evident PQC-signed audit trails; hybrid TLS confidentiality while keeping classical X.509 browser compatibility.
