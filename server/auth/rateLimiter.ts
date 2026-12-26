export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  count: number;
  windowStart: number;
  blockedUntil: number;
}

/**
 * In-memory sliding/fixed-window rate limiter with bounded storage.
 * Tracks repeated login failures, sign-up attempts, and password reset requests.
 */
export class AuthRateLimiter {
  private readonly buckets = new Map<string, BucketEntry>();
  private readonly maxEntries = 10_000;

  constructor(
    private readonly maxAttempts: number,
    private readonly windowMs: number,
    private readonly lockoutMs: number = windowMs,
    private readonly nowFn: () => number = () => Date.now()
  ) {}

  private pruneIfNeeded(now: number): void {
    if (this.buckets.size < this.maxEntries) return;
    for (const [key, entry] of this.buckets.entries()) {
      const expiredWindow = now - entry.windowStart >= this.windowMs;
      const expiredBlock = now >= entry.blockedUntil;
      if (expiredWindow && expiredBlock) {
        this.buckets.delete(key);
      }
    }
    if (this.buckets.size >= this.maxEntries) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey) this.buckets.delete(oldestKey);
    }
  }

  check(key: string): RateLimitResult {
    const now = this.nowFn();
    const entry = this.buckets.get(key);
    if (!entry) {
      return { allowed: true, remaining: this.maxAttempts, retryAfterSeconds: 0 };
    }
    if (entry.blockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)),
      };
    }
    if (now - entry.windowStart >= this.windowMs) {
      this.buckets.delete(key);
      return { allowed: true, remaining: this.maxAttempts, retryAfterSeconds: 0 };
    }
    return {
      allowed: entry.count < this.maxAttempts,
      remaining: Math.max(0, this.maxAttempts - entry.count),
      retryAfterSeconds:
        entry.count >= this.maxAttempts
          ? Math.max(1, Math.ceil((entry.windowStart + this.windowMs - now) / 1000))
          : 0,
    };
  }

  record(key: string): RateLimitResult {
    const now = this.nowFn();
    this.pruneIfNeeded(now);

    const existing = this.buckets.get(key);
    if (!existing || now - existing.windowStart >= this.windowMs) {
      const entry: BucketEntry = {
        count: 1,
        windowStart: now,
        blockedUntil: this.maxAttempts <= 1 ? now + this.lockoutMs : 0,
      };
      this.buckets.set(key, entry);
      return {
        allowed: entry.count < this.maxAttempts,
        remaining: Math.max(0, this.maxAttempts - entry.count),
        retryAfterSeconds:
          entry.blockedUntil > now ? Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)) : 0,
      };
    }

    if (existing.blockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.blockedUntil - now) / 1000)),
      };
    }

    existing.count += 1;
    if (existing.count >= this.maxAttempts) {
      existing.blockedUntil = now + this.lockoutMs;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(this.lockoutMs / 1000)),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxAttempts - existing.count),
      retryAfterSeconds: 0,
    };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export const loginEmailLimiter = new AuthRateLimiter(5, 15 * 60 * 1000, 15 * 60 * 1000);
export const loginIpLimiter = new AuthRateLimiter(12, 15 * 60 * 1000, 15 * 60 * 1000);
export const registerIpLimiter = new AuthRateLimiter(5, 15 * 60 * 1000, 15 * 60 * 1000);
export const resetEmailLimiter = new AuthRateLimiter(4, 15 * 60 * 1000, 15 * 60 * 1000);
export const resetIpLimiter = new AuthRateLimiter(8, 15 * 60 * 1000, 15 * 60 * 1000);
