import { Inject, Injectable } from '@nestjs/common';
import {
  CRYPTO_PROVIDER,
  type CryptoProvider,
} from './interfaces/crypto-provider.interface';
import { KeyManagementService } from './key-management.service';

export interface EncryptedEnvelope {
  keyId: string;
  kemCiphertext: string;
  iv: string;
  authTag: string;
  ciphertext: string;
}

@Injectable()
export class CryptographyService {
  constructor(
    @Inject(CRYPTO_PROVIDER) private readonly crypto: CryptoProvider,
    private readonly keyManagement: KeyManagementService,
  ) {}

  hashPayload(canonicalJson: string): string {
    return this.crypto.sha384(canonicalJson);
  }

  async signAuditHash(payloadHash: string): Promise<{
    signature: string;
    keyId: string;
    algorithm: string;
  }> {
    const activeKey = await this.keyManagement.ensureActiveSigningKey();
    const privateKeyPem = await this.keyManagement.loadPrivateKey(
      activeKey.keyId,
    );
    const sig = this.crypto.sign(
      privateKeyPem,
      Buffer.from(payloadHash, 'utf8'),
    );
    return {
      signature: sig.toString('base64'),
      keyId: activeKey.keyId,
      algorithm: activeKey.algorithm,
    };
  }

  async verifyAuditSignature(
    keyId: string,
    payloadHash: string,
    signatureBase64: string,
  ): Promise<boolean> {
    const publicKeyPem = await this.keyManagement.getPublicKey(keyId);
    if (!publicKeyPem) {
      return false;
    }
    try {
      return this.crypto.verify(
        publicKeyPem,
        Buffer.from(payloadHash, 'utf8'),
        Buffer.from(signatureBase64, 'base64'),
      );
    } catch {
      return false;
    }
  }

  /**
   * Hybrid envelope encryption:
   * 1. ML-KEM-768 encapsulation against recipient public key -> shared secret
   * 2. HKDF-SHA-384 derives a 256-bit AES-GCM content encryption key
   * 3. AES-256-GCM encrypts plaintext with AAD bound to keyId
   */
  async encryptEnvelope(
    kemKeyId: string,
    recipientPublicKeyPem: string,
    plaintext: Buffer,
  ): Promise<EncryptedEnvelope> {
    const { ciphertext: kemCiphertext, sharedSecret } =
      this.crypto.encapsulate(recipientPublicKeyPem);

    const dek = this.crypto.hkdfSha384(
      sharedSecret,
      kemCiphertext.subarray(0, 32),
      Buffer.from(`idesk-envelope-v1:${kemKeyId}`, 'utf8'),
      32,
    );

    const encrypted = this.crypto.encryptAes256Gcm(
      dek,
      plaintext,
      Buffer.from(kemKeyId, 'utf8'),
    );

    return {
      keyId: kemKeyId,
      kemCiphertext: kemCiphertext.toString('base64'),
      iv: encrypted.iv.toString('base64'),
      authTag: encrypted.authTag.toString('base64'),
      ciphertext: encrypted.ciphertext.toString('base64'),
    };
  }

  async decryptEnvelope(
    envelope: EncryptedEnvelope,
    recipientPrivateKeyPem: string,
  ): Promise<Buffer> {
    const kemCiphertext = Buffer.from(envelope.kemCiphertext, 'base64');
    const sharedSecret = this.crypto.decapsulate(
      recipientPrivateKeyPem,
      kemCiphertext,
    );

    const dek = this.crypto.hkdfSha384(
      sharedSecret,
      kemCiphertext.subarray(0, 32),
      Buffer.from(`idesk-envelope-v1:${envelope.keyId}`, 'utf8'),
      32,
    );

    return this.crypto.decryptAes256Gcm(
      dek,
      {
        iv: Buffer.from(envelope.iv, 'base64'),
        authTag: Buffer.from(envelope.authTag, 'base64'),
        ciphertext: Buffer.from(envelope.ciphertext, 'base64'),
      },
      Buffer.from(envelope.keyId, 'utf8'),
    );
  }
}
