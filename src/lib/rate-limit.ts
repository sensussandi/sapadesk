export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export const DEFAULT_RATE_LIMIT = 15;
export const DEFAULT_RATE_WINDOW_MS = 10 * 60 * 1000;

const globalStore = globalThis as typeof globalThis & {
  __sapadeskRateLimitStore?: Map<string, number[]>;
};

const memoryStore: Map<string, number[]> =
  globalStore.__sapadeskRateLimitStore ?? new Map<string, number[]>();
globalStore.__sapadeskRateLimitStore = memoryStore;

export function resetRateLimitStore(): void {
  memoryStore.clear();
}

function checkMemoryRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number,
): RateLimitResult {
  const cutoff = now - windowMs;
  const timestamps = (memoryStore.get(key) ?? []).filter((timestamp) => timestamp > cutoff);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + windowMs - now);
    memoryStore.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  timestamps.push(now);
  memoryStore.set(key, timestamps);

  return {
    allowed: true,
    remaining: Math.max(0, limit - timestamps.length),
    retryAfterSeconds: 0,
  };
}

type UpstashPipelineItem = { result?: unknown; error?: string };

async function checkUpstashRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  url: string,
  token: string,
): Promise<RateLimitResult> {
  const now = Date.now();
  const redisKey = `sapadesk:rl:${key}`;
  const member = `${now}-${Math.random().toString(36).slice(2, 10)}`;

  const send = async (commands: Array<Array<string>>) => {
    const response = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Upstash request gagal dengan status ${response.status}`);
    }
    return (await response.json()) as UpstashPipelineItem[];
  };

  const results = await send([
    ["ZREMRANGEBYSCORE", redisKey, "0", String(now - windowMs)],
    ["ZCARD", redisKey],
    ["ZRANGE", redisKey, "0", "0", "WITHSCORES"],
    ["ZADD", redisKey, String(now), member],
    ["PEXPIRE", redisKey, String(windowMs), "NX"],
  ]);

  const countBefore = Number(results[1]?.result ?? 0);

  if (countBefore >= limit) {
    await send([["ZREM", redisKey, member]]).catch(() => undefined);
    const oldestRaw = results[2]?.result;
    const oldestScore =
      Array.isArray(oldestRaw) && oldestRaw.length >= 2 ? Number(oldestRaw[1]) : now;
    const retryAfterMs = Math.max(1000, oldestScore + windowMs - now);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - (countBefore + 1)),
    retryAfterSeconds: 0,
  };
}

/**
 * Rate limiter sliding window. Memakai Upstash Redis REST bila kedua env
 * UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN terisi, dan otomatis
 * jatuh ke penyimpanan memori saat tidak tersedia atau terjadi kegagalan jaringan.
 */
export async function checkRateLimit(
  key: string,
  limit: number = DEFAULT_RATE_LIMIT,
  windowMs: number = DEFAULT_RATE_WINDOW_MS,
): Promise<RateLimitResult> {
  const safeLimit = Math.max(1, Math.floor(limit));
  const safeWindow = Math.max(1, Math.floor(windowMs));
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      return await checkUpstashRateLimit(key, safeLimit, safeWindow, url, token);
    } catch {
      // Jatuh ke penyimpanan memori agar chat tetap terlindungi saat Upstash bermasalah.
    }
  }

  return checkMemoryRateLimit(key, safeLimit, safeWindow, Date.now());
}
