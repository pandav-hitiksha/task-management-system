import { describe, expect, it } from 'vitest';
import {
  decryptPayload,
  encryptPayload,
  isEncryptedEnvelope,
} from './payloadCrypto.js';

describe('AES-256-GCM payloadCrypto', () => {
  it('encrypts and decrypts structured payloads accurately', () => {
    const original = {
      success: true,
      data: { user: { name: 'Asha Patel', role: 3 }, count: 42 },
    };
    const envelope = encryptPayload(original);
    expect(isEncryptedEnvelope(envelope)).toBe(true);
    expect(envelope.data).not.toContain('Asha');

    const restored = decryptPayload<typeof original>(envelope);
    expect(restored).toEqual(original);
  });

  it('produces a unique IV on every encryption call', () => {
    const first = encryptPayload({ hello: 'world' });
    const second = encryptPayload({ hello: 'world' });
    expect(first.iv).not.toBe(second.iv);
    expect(first.data).not.toBe(second.data);
  });

  it('rejects tampered ciphertext via GCM auth tag', () => {
    const envelope = encryptPayload({ secret: 'value' });
    const tampered = { ...envelope, data: Buffer.from('corrupted').toString('base64') };
    expect(() => decryptPayload(tampered)).toThrow();
  });
});
