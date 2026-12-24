export interface EncryptedEnvelope {
  encrypted: true;
  iv: string;
  tag: string;
  data: string;
}

const DEFAULT_SECRET = 'cadence-dev-payload-key-change-in-production-32';
const ENCRYPTION_SECRET =
  import.meta.env.VITE_PAYLOAD_ENCRYPTION_KEY || DEFAULT_SECRET;
export const PAYLOAD_ENCRYPTION_ENABLED =
  import.meta.env.VITE_PAYLOAD_ENCRYPTION_ENABLED !== 'false';

let cachedKeyPromise: Promise<CryptoKey> | null = null;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getCryptoKey(): Promise<CryptoKey> {
  if (!cachedKeyPromise) {
    cachedKeyPromise = (async () => {
      const encoded = new TextEncoder().encode(ENCRYPTION_SECRET);
      const hash = await crypto.subtle.digest('SHA-256', encoded);
      return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, [
        'encrypt',
        'decrypt',
      ]);
    })();
  }
  return cachedKeyPromise;
}

export function isEncryptedEnvelope(value: unknown): value is EncryptedEnvelope {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    candidate.encrypted === true &&
    typeof candidate.iv === 'string' &&
    typeof candidate.tag === 'string' &&
    typeof candidate.data === 'string'
  );
}

export async function encryptPayload(payload: unknown): Promise<EncryptedEnvelope> {
  const key = await getCryptoKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const combined = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext),
  );
  // Web Crypto appends the 16-byte GCM auth tag at the end of ciphertext.
  const tag = combined.slice(combined.length - 16);
  const data = combined.slice(0, combined.length - 16);

  return {
    encrypted: true,
    iv: toBase64(iv),
    tag: toBase64(tag),
    data: toBase64(data),
  };
}

export async function decryptPayload<T = unknown>(
  envelope: EncryptedEnvelope,
): Promise<T> {
  const key = await getCryptoKey();
  const iv = fromBase64(envelope.iv);
  const data = fromBase64(envelope.data);
  const tag = fromBase64(envelope.tag);

  const combined = new Uint8Array(data.length + tag.length);
  combined.set(data, 0);
  combined.set(tag, data.length);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(iv) },
    key,
    combined,
  );
  return JSON.parse(new TextDecoder().decode(decrypted)) as T;
}
