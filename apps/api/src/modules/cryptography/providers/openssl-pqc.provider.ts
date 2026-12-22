import { Injectable } from '@nestjs/common';
import * as nodeCrypto from 'node:crypto';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  hkdfSync,
  type KeyObject,
  randomBytes,
  sign,
  verify,
} from 'node:crypto';

interface Node24KemSupport {
  encapsulate(publicKey: KeyObject): {
    ciphertext: Buffer;
    sharedKey: Buffer;
  };
  decapsulate(privateKey: KeyObject, ciphertext: Buffer): Buffer;
}

const kemCrypto = nodeCrypto as unknown as Node24KemSupport;
import type {
  CryptoProvider,
  KemEncapsulationResult,
  KemKeyPair,
  PqcKemAlgorithm,
  PqcSignatureAlgorithm,
  SignatureKeyPair,
  SymmetricEncryptionResult,
} from '../interfaces/crypto-provider.interface';

/**
 * Post-quantum and classical cryptography provider backed by Node.js 24+
 * native OpenSSL 3.5+ (FIPS 203 ML-KEM-768, FIPS 204 ML-DSA-65, FIPS 205 SLH-DSA-SHA2-128s,
 * AES-256-GCM, HKDF-SHA-384, and SHA-384).
 */
@Injectable()
export class OpenSslPqcProvider implements CryptoProvider {
  readonly name = 'openssl-pqc';

  sha384(data: Buffer | string): string {
    return createHash('sha384').update(data).digest('hex');
  }

  hkdfSha384(
    ikm: Buffer,
    salt: Buffer,
    info: Buffer,
    lengthBytes = 32,
  ): Buffer {
    const derived = hkdfSync('sha384', ikm, salt, info, lengthBytes);
    return Buffer.from(derived);
  }

  encryptAes256Gcm(
    key: Buffer,
    plaintext: Buffer,
    aad?: Buffer,
  ): SymmetricEncryptionResult {
    if (key.length !== 32) {
      throw new Error('AES-256-GCM requires a 32-byte key');
    }
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    if (aad) {
      cipher.setAAD(aad);
    }
    const ciphertext = Buffer.concat([
      cipher.update(plaintext),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return { iv, authTag, ciphertext };
  }

  decryptAes256Gcm(
    key: Buffer,
    encrypted: SymmetricEncryptionResult,
    aad?: Buffer,
  ): Buffer {
    if (key.length !== 32) {
      throw new Error('AES-256-GCM requires a 32-byte key');
    }
    const decipher = createDecipheriv('aes-256-gcm', key, encrypted.iv);
    if (aad) {
      decipher.setAAD(aad);
    }
    decipher.setAuthTag(encrypted.authTag);
    return Buffer.concat([
      decipher.update(encrypted.ciphertext),
      decipher.final(),
    ]);
  }

  generateKemKeyPair(algorithm: PqcKemAlgorithm = 'ML-KEM-768'): KemKeyPair {
    const opensslAlg = algorithm === 'ML-KEM-768' ? 'ml-kem-768' : 'ml-kem-768';
    const { publicKey, privateKey } = generateKeyPairSync(
      opensslAlg as never,
    );
    return {
      publicKeyPem: publicKey
        .export({ type: 'spki', format: 'pem' })
        .toString(),
      privateKeyPem: privateKey
        .export({ type: 'pkcs8', format: 'pem' })
        .toString(),
    };
  }

  encapsulate(publicKeyPem: string): KemEncapsulationResult {
    const keyObj = createPublicKey(publicKeyPem);
    const { ciphertext, sharedKey } = kemCrypto.encapsulate(keyObj);
    return {
      ciphertext: Buffer.from(ciphertext),
      sharedSecret: Buffer.from(sharedKey),
    };
  }

  decapsulate(privateKeyPem: string, ciphertext: Buffer): Buffer {
    const keyObj = createPrivateKey(privateKeyPem);
    return Buffer.from(kemCrypto.decapsulate(keyObj, ciphertext));
  }

  generateSignatureKeyPair(
    algorithm: PqcSignatureAlgorithm = 'ML-DSA-65',
  ): SignatureKeyPair {
    const opensslAlg =
      algorithm === 'SLH-DSA-SHA2-128s' ? 'slh-dsa-sha2-128s' : 'ml-dsa-65';
    const { publicKey, privateKey } = generateKeyPairSync(
      opensslAlg as never,
    );
    return {
      publicKeyPem: publicKey
        .export({ type: 'spki', format: 'pem' })
        .toString(),
      privateKeyPem: privateKey
        .export({ type: 'pkcs8', format: 'pem' })
        .toString(),
    };
  }

  sign(privateKeyPem: string, message: Buffer): Buffer {
    const keyObj = createPrivateKey(privateKeyPem);
    return Buffer.from(sign(null, message, keyObj));
  }

  verify(
    publicKeyPem: string,
    message: Buffer,
    signature: Buffer,
  ): boolean {
    const keyObj = createPublicKey(publicKeyPem);
    return verify(null, message, keyObj, signature);
  }
}
