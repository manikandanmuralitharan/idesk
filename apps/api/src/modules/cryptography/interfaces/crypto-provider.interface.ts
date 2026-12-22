export type PqcSignatureAlgorithm = 'ML-DSA-65' | 'SLH-DSA-SHA2-128s';
export type PqcKemAlgorithm = 'ML-KEM-768';

export interface KemKeyPair {
  publicKeyPem: string;
  privateKeyPem: string;
}

export interface SignatureKeyPair {
  publicKeyPem: string;
  privateKeyPem: string;
}

export interface KemEncapsulationResult {
  ciphertext: Buffer;
  sharedSecret: Buffer;
}

export interface SymmetricEncryptionResult {
  iv: Buffer;
  authTag: Buffer;
  ciphertext: Buffer;
}

export interface CryptoProvider {
  readonly name: string;

  sha384(data: Buffer | string): string;

  hkdfSha384(
    ikm: Buffer,
    salt: Buffer,
    info: Buffer,
    lengthBytes?: number,
  ): Buffer;

  encryptAes256Gcm(
    key: Buffer,
    plaintext: Buffer,
    aad?: Buffer,
  ): SymmetricEncryptionResult;

  decryptAes256Gcm(
    key: Buffer,
    encrypted: SymmetricEncryptionResult,
    aad?: Buffer,
  ): Buffer;

  generateKemKeyPair(algorithm?: PqcKemAlgorithm): KemKeyPair;
  encapsulate(publicKeyPem: string): KemEncapsulationResult;
  decapsulate(privateKeyPem: string, ciphertext: Buffer): Buffer;

  generateSignatureKeyPair(
    algorithm?: PqcSignatureAlgorithm,
  ): SignatureKeyPair;
  sign(privateKeyPem: string, message: Buffer): Buffer;
  verify(publicKeyPem: string, message: Buffer, signature: Buffer): boolean;
}

export const CRYPTO_PROVIDER = Symbol('CRYPTO_PROVIDER');
