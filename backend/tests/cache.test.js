import { describe, expect, it } from 'vitest';
import { adaptIoredisClient, createCache } from '../src/lib/redis.js';

function createMockRedisClient({ throwOnCall = false } = {}) {
  const store = new Map();
  const lastOptions = new Map();

  return {
    store,
    lastOptions,
    async get(key) {
      if (throwOnCall) throw new Error('Redis connection lost');
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, value, opts) {
      if (throwOnCall) throw new Error('Redis connection lost');
      store.set(key, value);
      lastOptions.set(key, opts);
      return 'OK';
    },
    async del(...keys) {
      if (throwOnCall) throw new Error('Redis connection lost');
      let removed = 0;
      for (const k of keys) {
        if (store.delete(k)) removed += 1;
      }
      return removed;
    },
    async incr(key) {
      if (throwOnCall) throw new Error('Redis connection lost');
      const next = Number(store.get(key) || 0) + 1;
      store.set(key, next);
      return next;
    },
  };
}

describe('Redis Cache Helper', () => {
  it('safely no-ops when Redis client is not configured', async () => {
    const cache = createCache(null);
    expect(cache.isEnabled).toBe(false);
    expect(await cache.set('k', { ok: true }, 60)).toBe(false);
    expect(await cache.get('k')).toBeNull();
    expect(await cache.getVersion('events')).toBe('1');
    expect(await cache.bumpVersion('events')).toBeNull();
  });

  it('stores and retrieves cached values with TTL and supports version bumping', async () => {
    const mock = createMockRedisClient();
    const cache = createCache(mock);

    expect(cache.isEnabled).toBe(true);
    expect(await cache.set('events:v1:upcoming', [{ id: '1' }], 45)).toBe(true);
    expect(mock.lastOptions.get('events:v1:upcoming')).toEqual({ ex: 45 });
    expect(await cache.get('events:v1:upcoming')).toEqual([{ id: '1' }]);

    expect(await cache.getVersion('events')).toBe('1');
    const nextVer = await cache.bumpVersion('events');
    expect(nextVer).toBe(1);
    expect(await cache.getVersion('events')).toBe('1');

    const bumped = await cache.bumpVersion('events');
    expect(bumped).toBe(2);
    expect(await cache.getVersion('events')).toBe('2');

    await cache.del('events:v1:upcoming');
    expect(await cache.get('events:v1:upcoming')).toBeNull();
  });

  it('degrades gracefully when Redis throws errors', async () => {
    const failingMock = createMockRedisClient({ throwOnCall: true });
    const cache = createCache(failingMock);

    expect(await cache.set('k', 'v', 60)).toBe(false);
    expect(await cache.get('k')).toBeNull();
    expect(await cache.getVersion('events')).toBe('1');
    expect(await cache.bumpVersion('events')).toBeNull();
    expect(await cache.del('k')).toBe(false);
  });

  it('adapts ioredis JSON string storage cleanly', async () => {
    const rawMap = new Map();
    const fakeIoredis = {
      async get(key) {
        return rawMap.has(key) ? rawMap.get(key) : null;
      },
      async set(key, val, mode, ttl) {
        rawMap.set(key, val);
        rawMap.set(`${key}:ttl`, `${mode}:${ttl}`);
        return 'OK';
      },
      async del(...keys) {
        let count = 0;
        for (const k of keys) if (rawMap.delete(k)) count += 1;
        return count;
      },
      async incr(key) {
        const next = Number(rawMap.get(key) || 0) + 1;
        rawMap.set(key, String(next));
        return next;
      },
    };

    const cache = createCache(adaptIoredisClient(fakeIoredis));
    expect(await cache.set('events:v1:upcoming', [{ code: 'EVT-1' }], 60)).toBe(true);
    expect(rawMap.get('events:v1:upcoming:ttl')).toBe('EX:60');
    expect(await cache.get('events:v1:upcoming')).toEqual([{ code: 'EVT-1' }]);
    expect(await cache.bumpVersion('events')).toBe(1);
    expect(await cache.getVersion('events')).toBe('1');
  });
});

