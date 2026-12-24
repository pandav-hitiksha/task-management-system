import { env } from '../../config/env.js';
import { getRedisClient } from '../../config/redis.js';

export interface StoredRefreshToken {
  userId: string;
  familyId: string;
  userAgent: string | null;
  revoked: boolean;
  expiresAt: number;
}

const tokenKey = (tokenHash: string) => `auth:rt:${tokenHash}`;
const familyKey = (familyId: string) => `auth:rt:family:${familyId}`;
const userKey = (userId: string) => `auth:rt:user:${userId}`;

// In-memory fallback used solely inside unit/integration tests when Redis is not booted.
const memoryTokens = new Map<string, StoredRefreshToken>();

export function clearMemoryRefreshStore(): void {
  memoryTokens.clear();
}

export async function saveRefreshToken(
  tokenHash: string,
  record: StoredRefreshToken,
  ttlSeconds: number,
): Promise<void> {
  if (env.isTest) {
    memoryTokens.set(tokenHash, { ...record });
    return;
  }

  const redis = getRedisClient();
  const pipeline = redis.multi();
  pipeline.set(tokenKey(tokenHash), JSON.stringify(record), 'EX', ttlSeconds);
  pipeline.sadd(familyKey(record.familyId), tokenHash);
  pipeline.expire(familyKey(record.familyId), ttlSeconds);
  pipeline.sadd(userKey(record.userId), tokenHash);
  pipeline.expire(userKey(record.userId), ttlSeconds);
  await pipeline.exec();
}

export async function getRefreshToken(
  tokenHash: string,
): Promise<StoredRefreshToken | null> {
  if (env.isTest) {
    const entry = memoryTokens.get(tokenHash);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      memoryTokens.delete(tokenHash);
      return null;
    }
    return { ...entry };
  }

  const raw = await getRedisClient().get(tokenKey(tokenHash));
  if (!raw) return null;
  return JSON.parse(raw) as StoredRefreshToken;
}

export async function markRefreshTokenRevoked(
  tokenHash: string,
  record: StoredRefreshToken,
): Promise<void> {
  const updated: StoredRefreshToken = { ...record, revoked: true };
  if (env.isTest) {
    memoryTokens.set(tokenHash, updated);
    return;
  }

  // Use EX with remaining seconds (compatible with Redis 5.x as well as 6/7/8+).
  const remainingSeconds = Math.max(1, Math.ceil((record.expiresAt - Date.now()) / 1000));
  await getRedisClient().set(tokenKey(tokenHash), JSON.stringify(updated), 'EX', remainingSeconds);
}

export async function deleteRefreshToken(tokenHash: string): Promise<void> {
  if (env.isTest) {
    memoryTokens.delete(tokenHash);
    return;
  }

  const existing = await getRefreshToken(tokenHash);
  const redis = getRedisClient();
  const pipeline = redis.multi();
  pipeline.del(tokenKey(tokenHash));
  if (existing) {
    pipeline.srem(familyKey(existing.familyId), tokenHash);
    pipeline.srem(userKey(existing.userId), tokenHash);
  }
  await pipeline.exec();
}

export async function revokeTokenFamily(familyId: string): Promise<void> {
  if (env.isTest) {
    for (const [hash, record] of memoryTokens.entries()) {
      if (record.familyId === familyId) {
        memoryTokens.delete(hash);
      }
    }
    return;
  }

  const redis = getRedisClient();
  const hashes = await redis.smembers(familyKey(familyId));
  if (hashes.length === 0) return;

  const pipeline = redis.multi();
  for (const hash of hashes) {
    pipeline.del(tokenKey(hash));
  }
  pipeline.del(familyKey(familyId));
  await pipeline.exec();
}

export async function revokeAllUserTokens(userId: string): Promise<void> {
  if (env.isTest) {
    for (const [hash, record] of memoryTokens.entries()) {
      if (record.userId === userId) {
        memoryTokens.delete(hash);
      }
    }
    return;
  }

  const redis = getRedisClient();
  const hashes = await redis.smembers(userKey(userId));
  if (hashes.length === 0) return;

  const pipeline = redis.multi();
  for (const hash of hashes) {
    pipeline.del(tokenKey(hash));
  }
  pipeline.del(userKey(userId));
  await pipeline.exec();
}
