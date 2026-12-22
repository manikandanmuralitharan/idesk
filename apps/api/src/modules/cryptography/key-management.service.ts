import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CryptoKeyPurpose, CryptoKeyStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { PrismaService } from '../../database/prisma.service';
import {
  CRYPTO_PROVIDER,
  type CryptoProvider,
  type PqcKemAlgorithm,
  type PqcSignatureAlgorithm,
} from './interfaces/crypto-provider.interface';

interface EncryptedKeyRecord {
  keyId: string;
  algorithm: string;
  iv: string;
  authTag: string;
  ciphertext: string;
  createdAt: string;
}

/**
 * Manages cryptographic key lifecycle (generation, activation, rotation,
 * retirement, revocation) while keeping private keys outside MySQL in a
 * local encrypted development keystore (or external KMS/HSM in production).
 */
@Injectable()
export class KeyManagementService {
  private readonly logger = new Logger(KeyManagementService.name);
  private readonly keystoreDir: string;
  private readonly masterKey: Buffer;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject(CRYPTO_PROVIDER) private readonly crypto: CryptoProvider,
  ) {
    const rawPath = this.config.get<string>(
      'CRYPTO_KEYSTORE_PATH',
      './infrastructure/security/dev-keystore',
    );
    this.keystoreDir = path.isAbsolute(rawPath)
      ? rawPath
      : path.resolve(process.cwd(), rawPath);

    const masterSecret = this.config.getOrThrow<string>('CRYPTO_MASTER_KEY');
    // Derive a 32-byte key wrapping key from the configured master key using SHA-384
    const digestHex = this.crypto.sha384(masterSecret);
    this.masterKey = Buffer.from(digestHex, 'hex').subarray(0, 32);
  }

  async ensureActiveSigningKey(): Promise<{
    keyId: string;
    algorithm: string;
    publicKey: string;
  }> {
    const existing = await this.prisma.cryptoKey.findFirst({
      where: {
        purpose: CryptoKeyPurpose.SIGNING,
        status: CryptoKeyStatus.ACTIVE,
      },
      orderBy: { keyVersion: 'desc' },
    });

    if (existing) {
      return {
        keyId: existing.keyId,
        algorithm: existing.algorithm,
        publicKey: existing.publicKey,
      };
    }

    return this.generateSigningKey('ML-DSA-65');
  }

  async generateSigningKey(
    algorithm: PqcSignatureAlgorithm = 'ML-DSA-65',
  ): Promise<{ keyId: string; algorithm: string; publicKey: string }> {
    const latest = await this.prisma.cryptoKey.findFirst({
      where: { purpose: CryptoKeyPurpose.SIGNING },
      orderBy: { keyVersion: 'desc' },
    });
    const nextVersion = (latest?.keyVersion ?? 0) + 1;
    const keyId = `sig-${algorithm.toLowerCase()}-v${nextVersion}-${randomUUID().slice(0, 8)}`;

    const { publicKeyPem, privateKeyPem } =
      this.crypto.generateSignatureKeyPair(algorithm);

    const externalRef = await this.storeEncryptedPrivateKey(
      keyId,
      algorithm,
      privateKeyPem,
    );

    await this.prisma.cryptoKey.create({
      data: {
        keyId,
        algorithm,
        purpose: CryptoKeyPurpose.SIGNING,
        publicKey: publicKeyPem,
        keyVersion: nextVersion,
        status: CryptoKeyStatus.ACTIVE,
        externalKeyReference: externalRef,
      },
    });

    this.logger.log(`Generated and activated signing key ${keyId} (${algorithm})`);
    return { keyId, algorithm, publicKey: publicKeyPem };
  }

  async rotateSigningKey(
    algorithm: PqcSignatureAlgorithm = 'ML-DSA-65',
  ): Promise<{ keyId: string; algorithm: string; publicKey: string }> {
    await this.prisma.cryptoKey.updateMany({
      where: {
        purpose: CryptoKeyPurpose.SIGNING,
        status: CryptoKeyStatus.ACTIVE,
      },
      data: {
        status: CryptoKeyStatus.RETIRED,
        retiredAt: new Date(),
      },
    });
    return this.generateSigningKey(algorithm);
  }

  async revokeKey(keyId: string): Promise<void> {
    await this.prisma.cryptoKey.update({
      where: { keyId },
      data: {
        status: CryptoKeyStatus.REVOKED,
        retiredAt: new Date(),
      },
    });
  }

  async generateKemKey(
    algorithm: PqcKemAlgorithm = 'ML-KEM-768',
  ): Promise<{ keyId: string; algorithm: string; publicKey: string }> {
    const latest = await this.prisma.cryptoKey.findFirst({
      where: { purpose: CryptoKeyPurpose.KEY_ENCAPSULATION },
      orderBy: { keyVersion: 'desc' },
    });
    const nextVersion = (latest?.keyVersion ?? 0) + 1;
    const keyId = `kem-${algorithm.toLowerCase()}-v${nextVersion}-${randomUUID().slice(0, 8)}`;

    const { publicKeyPem, privateKeyPem } =
      this.crypto.generateKemKeyPair(algorithm);

    const externalRef = await this.storeEncryptedPrivateKey(
      keyId,
      algorithm,
      privateKeyPem,
    );

    await this.prisma.cryptoKey.create({
      data: {
        keyId,
        algorithm,
        purpose: CryptoKeyPurpose.KEY_ENCAPSULATION,
        publicKey: publicKeyPem,
        keyVersion: nextVersion,
        status: CryptoKeyStatus.ACTIVE,
        externalKeyReference: externalRef,
      },
    });

    return { keyId, algorithm, publicKey: publicKeyPem };
  }

  async getPublicKey(keyId: string): Promise<string | null> {
    const key = await this.prisma.cryptoKey.findUnique({
      where: { keyId },
      select: { publicKey: true },
    });
    return key?.publicKey ?? null;
  }

  async loadPrivateKey(keyId: string): Promise<string> {
    const filePath = this.getKeyFilePath(keyId);
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as EncryptedKeyRecord;
    const plaintext = this.crypto.decryptAes256Gcm(
      this.masterKey,
      {
        iv: Buffer.from(parsed.iv, 'base64'),
        authTag: Buffer.from(parsed.authTag, 'base64'),
        ciphertext: Buffer.from(parsed.ciphertext, 'base64'),
      },
      Buffer.from(keyId, 'utf8'),
    );
    return plaintext.toString('utf8');
  }

  private async storeEncryptedPrivateKey(
    keyId: string,
    algorithm: string,
    privateKeyPem: string,
  ): Promise<string> {
    await fs.mkdir(this.keystoreDir, { recursive: true });
    const encrypted = this.crypto.encryptAes256Gcm(
      this.masterKey,
      Buffer.from(privateKeyPem, 'utf8'),
      Buffer.from(keyId, 'utf8'),
    );

    const record: EncryptedKeyRecord = {
      keyId,
      algorithm,
      iv: encrypted.iv.toString('base64'),
      authTag: encrypted.authTag.toString('base64'),
      ciphertext: encrypted.ciphertext.toString('base64'),
      createdAt: new Date().toISOString(),
    };

    const filePath = this.getKeyFilePath(keyId);
    await fs.writeFile(filePath, JSON.stringify(record, null, 2), {
      mode: 0o600,
    });
    return `dev-keystore://${keyId}.enc.json`;
  }

  private getKeyFilePath(keyId: string): string {
    const safeId = keyId.replace(/[^a-zA-Z0-9_-]/g, '');
    return path.join(this.keystoreDir, `${safeId}.enc.json`);
  }
}
