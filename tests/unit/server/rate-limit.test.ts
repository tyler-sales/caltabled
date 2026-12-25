import { beforeEach, describe, expect, it } from "vitest";
import "./helpers";
import { rateLimitSize, resetRateLimits, takeToken } from "@/server/rate-limit";

describe("rate limiter", () => {
  beforeEach(resetRateLimits);

  it("allows up to the limit, then says how long to wait", () => {
    expect([0, 10_000, 20_000].map((t) => takeToken("k", 3, 60_000, t))).toEqual([0, 0, 0]);
    expect(takeToken("k", 3, 60_000, 30_000)).toBe(30);
    expect(takeToken("k", 3, 60_000, 60_001)).toBe(0); // the first one has left the window
    expect(takeToken("k", 3, 60_000, 60_002)).toBe(10);
  });

  it("keeps clients apart and stays bounded", () => {
    for (let i = 0; i < 5000; i++) takeToken(`client-${i}`, 1, 60_000, 0);
    expect(rateLimitSize()).toBeLessThanOrEqual(2000);
    expect(takeToken("client-4999", 1, 60_000, 1)).toBe(60);
    expect(takeToken("someone-else", 1, 60_000, 1)).toBe(0);
  });
});
