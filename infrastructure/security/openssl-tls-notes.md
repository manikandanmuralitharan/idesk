# TLS 1.3 Hybrid Key Exchange & OpenSSL Verification

## Overview
- **Target Protocol**: TLS 1.3
- **Preferred Hybrid Group**: `X25519MLKEM768` (classical X25519 + FIPS 203 ML-KEM-768)
- **Fallback Classical Groups**: `X25519`, `prime256v1`

## Important Distinction
Hybrid key exchange (`X25519MLKEM768`) provides post-quantum confidentiality for the TLS session key establishment. Conventional browser certificate chains still rely on classical signatures (ECDSA P-256 / RSA) until browsers and public CAs standardize PQC X.509 certificates. Do not claim full PQC TLS authentication where only hybrid key exchange is configured.

## Verification Command (Host with OpenSSL 3.5+)
```bash
openssl s_client -connect idesk.internal:443 -tls1_3 -groups X25519MLKEM768
```
Inspect the output for `Negotiated TLS1.3 group: X25519MLKEM768` (or `Server Temp Key: X25519MLKEM768`).
