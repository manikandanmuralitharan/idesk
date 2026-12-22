import { OpenSslPqcProvider } from './providers/openssl-pqc.provider';

describe('OpenSslPqcProvider (Node 24 + OpenSSL 3.5+)', () => {
  const provider = new OpenSslPqcProvider();

  it('performs ML-KEM-768 encapsulation and decapsulation', () => {
    const keyPair = provider.generateKemKeyPair('ML-KEM-768');
    const { ciphertext, sharedSecret } = provider.encapsulate(
      keyPair.publicKeyPem,
    );
    const decapsulated = provider.decapsulate(
      keyPair.privateKeyPem,
      ciphertext,
    );

    expect(sharedSecret.length).toBeGreaterThanOrEqual(32);
    expect(decapsulated.equals(sharedSecret)).toBe(true);
  });

  it('signs and verifies with ML-DSA-65 and rejects modified messages', () => {
    const { publicKeyPem, privateKeyPem } =
      provider.generateSignatureKeyPair('ML-DSA-65');
    const message = Buffer.from('canonical-audit-event-v1');
    const signature = provider.sign(privateKeyPem, message);

    expect(provider.verify(publicKeyPem, message, signature)).toBe(true);
    expect(
      provider.verify(
        publicKeyPem,
        Buffer.from('canonical-audit-event-tampered'),
        signature,
      ),
    ).toBe(false);
  });

  it('signs and verifies with SLH-DSA-SHA2-128s', () => {
    const { publicKeyPem, privateKeyPem } =
      provider.generateSignatureKeyPair('SLH-DSA-SHA2-128s');
    const message = Buffer.from('checkpoint-hash-sha384');
    const signature = provider.sign(privateKeyPem, message);

    expect(provider.verify(publicKeyPem, message, signature)).toBe(true);
  });

  it('encrypts and decrypts with AES-256-GCM and rejects tampered auth tags', () => {
    const ikm = Buffer.from('shared-secret-material-for-hkdf-test');
    const key = provider.hkdfSha384(
      ikm,
      Buffer.from('idesk-salt'),
      Buffer.from('aes-256-gcm-key'),
      32,
    );
    const aad = Buffer.from('keyId:test-v1');
    const plaintext = Buffer.from('sensitive-private-key-material');

    const encrypted = provider.encryptAes256Gcm(key, plaintext, aad);
    const decrypted = provider.decryptAes256Gcm(key, encrypted, aad);
    expect(decrypted.equals(plaintext)).toBe(true);

    const tamperedTag = Buffer.from(encrypted.authTag);
    tamperedTag[0] = (tamperedTag[0] ?? 0) ^ 0xff;
    expect(() =>
      provider.decryptAes256Gcm(
        key,
        { ...encrypted, authTag: tamperedTag },
        aad,
      ),
    ).toThrow();
  });

  it('produces deterministic SHA-384 digests', () => {
    const d1 = provider.sha384('hello-idesk');
    const d2 = provider.sha384('hello-idesk');
    const d3 = provider.sha384('hello-idesk-2');

    expect(d1).toHaveLength(96);
    expect(d1).toBe(d2);
    expect(d1).not.toBe(d3);
  });
});
