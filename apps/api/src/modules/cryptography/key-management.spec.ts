import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { CryptographyService } from './cryptography.service';
import { KeyManagementService } from './key-management.service';
import { OpenSslPqcProvider } from './providers/openssl-pqc.provider';
import type { PrismaService } from '../../database/prisma.service';

describe('KeyManagementService & Historical Signature Verification', () => {
  let tmpDir: string;
  let kms: KeyManagementService;
  let cryptoService: CryptographyService;
  const storedKeys = new Map<
    string,
    {
      keyId: string;
      algorithm: string;
      purpose: string;
      publicKey: string;
      keyVersion: number;
      status: string;
      externalKeyReference: string;
      retiredAt: Date | null;
    }
  >();

  beforeEach(async () => {
    storedKeys.clear();
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'idesk-kms-'));
    const provider = new OpenSslPqcProvider();

    const prismaMock = {
      cryptoKey: {
        findFirst: jest.fn(async ({ where }) => {
          const all = Array.from(storedKeys.values())
            .filter(
              (k) =>
                (!where.purpose || k.purpose === where.purpose) &&
                (!where.status || k.status === where.status),
            )
            .sort((a, b) => b.keyVersion - a.keyVersion);
          return all[0] ?? null;
        }),
        findUnique: jest.fn(async ({ where }) => {
          return storedKeys.get(where.keyId) ?? null;
        }),
        create: jest.fn(async ({ data }) => {
          const record = { ...data, retiredAt: null };
          storedKeys.set(data.keyId, record);
          return record;
        }),
        updateMany: jest.fn(async ({ where, data }) => {
          for (const k of storedKeys.values()) {
            if (
              (!where.purpose || k.purpose === where.purpose) &&
              (!where.status || k.status === where.status)
            ) {
              k.status = data.status;
              k.retiredAt = data.retiredAt;
            }
          }
          return { count: 1 };
        }),
        update: jest.fn(async ({ where, data }) => {
          const existing = storedKeys.get(where.keyId);
          if (existing) {
            Object.assign(existing, data);
          }
          return existing;
        }),
      },
    } as unknown as PrismaService;

    const configMock = {
      get: jest.fn((key: string, def: unknown) =>
        key === 'CRYPTO_KEYSTORE_PATH' ? tmpDir : def,
      ),
      getOrThrow: jest.fn(() => 'test-master-secret-key-at-least-32-chars!!'),
    } as unknown as ConfigService;

    kms = new KeyManagementService(prismaMock, configMock, provider);
    cryptoService = new CryptographyService(provider, kms);
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('rotates signing keys and still verifies historical signatures', async () => {
    const payloadHash1 = cryptoService.hashPayload('{"event":"v1"}');
    const sig1 = await cryptoService.signAuditHash(payloadHash1);

    const rotated = await kms.rotateSigningKey('ML-DSA-65');
    expect(rotated.keyId).not.toBe(sig1.keyId);

    const payloadHash2 = cryptoService.hashPayload('{"event":"v2"}');
    const sig2 = await cryptoService.signAuditHash(payloadHash2);
    expect(sig2.keyId).toBe(rotated.keyId);

    expect(
      await cryptoService.verifyAuditSignature(
        sig1.keyId,
        payloadHash1,
        sig1.signature,
      ),
    ).toBe(true);
    expect(
      await cryptoService.verifyAuditSignature(
        sig2.keyId,
        payloadHash2,
        sig2.signature,
      ),
    ).toBe(true);
  });
});
