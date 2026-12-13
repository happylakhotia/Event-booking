import { Redis as UpstashRedis } from '@upstash/redis';
import Ioredis from 'ioredis';
import { env } from '../config/env.js';

export function adaptIoredisClient(io) {
  return {
    async get(key) {
      const raw = await io.get(key);
      if (raw === null || raw === undefined) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    },
    async set(key, value, opts = {}) {
      const payload = typeof value === 'string' ? value : JSON.stringify(value);
      if (opts?.ex) {
        return io.set(key, payload, 'EX', opts.ex);
      }
      return io.set(key, payload);
    },
    async del(...keys) {
      return io.del(...keys);
    },
    async incr(key) {
      return io.incr(key);
    },
  };
}

export function createCache(client) {
  const isEnabled = Boolean(client);

  async function get(key) {
    if (!client) return null;
    try {
      const value = await client.get(key);
      return value ?? null;
    } catch {
      return null;
    }
  }

  async function set(key, value, ttlSeconds = 60) {
    if (!client) return false;
    try {
      await client.set(key, value, { ex: ttlSeconds });
      return true;
    } catch {
      return false;
    }
  }

  async function del(...keys) {
    if (!client || keys.length === 0) return false;
    try {
      await client.del(...keys);
      return true;
    } catch {
      return false;
    }
  }

  async function getVersion(namespace) {
    if (!client) return '1';
    try {
      const version = await client.get(`cache:ver:${namespace}`);
      return version ? String(version) : '1';
    } catch {
      return '1';
    }
  }

  async function bumpVersion(namespace) {
    if (!client) return null;
    try {
      return await client.incr(`cache:ver:${namespace}`);
    } catch {
      return null;
    }
  }

  return { isEnabled, get, set, del, getVersion, bumpVersion };
}

const globalForRedis = globalThis;

function buildRedisClient() {
  if (env.NODE_ENV === 'test') return null;

  if (env.REDIS_URL) {
    if (!globalForRedis.__ioredis) {
      const io = new Ioredis(env.REDIS_URL, {
        maxRetriesPerRequest: 1,
        connectTimeout: 5000,
        commandTimeout: 3000,
        retryStrategy: (times) => (times > 2 ? null : times * 500),
      });
      io.on('error', () => {
        // Degrade gracefully when Redis is unavailable
      });
      globalForRedis.__ioredis = io;
    }
    return adaptIoredisClient(globalForRedis.__ioredis);
  }

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    return new UpstashRedis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    });
  }

  return null;
}

export const cache = createCache(buildRedisClient());
