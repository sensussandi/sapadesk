import { describe, it, expect, beforeEach } from "vitest";
import {
  checkRateLimit,
  resetRateLimitStore,
  DEFAULT_RATE_LIMIT,
  DEFAULT_RATE_WINDOW_MS,
} from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows 15 requests and rejects the 16th within 10 minutes", async () => {
    const key = "ip-10.0.0.1";
    expect(DEFAULT_RATE_LIMIT).toBe(15);
    expect(DEFAULT_RATE_WINDOW_MS).toBe(10 * 60 * 1000);

    for (let i = 0; i < 15; i += 1) {
      const result = await checkRateLimit(key);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(14 - i);
    }

    const blocked = await checkRateLimit(key);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("tracks separate keys independently", async () => {
    for (let i = 0; i < 15; i += 1) {
      await checkRateLimit("visitor-a");
    }
    const a = await checkRateLimit("visitor-a");
    const b = await checkRateLimit("visitor-b");
    expect(a.allowed).toBe(false);
    expect(b.allowed).toBe(true);
    expect(b.remaining).toBe(14);
  });
});
