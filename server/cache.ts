/**
 * Lightweight bounded in-memory TTL cache for server-side API handlers.
 *
 * Keeps warm serverless instances fast, saves web-search credits, and avoids
 * burning Groq per-model rate limits on repeated lookups of the same CIN/LLPIN.
 * Failures and empty results should never be cached by callers.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(options: { maxEntries?: number; ttlMs: number }) {
    this.maxEntries = Math.max(10, options.maxEntries ?? 250);
    this.ttlMs = Math.max(1_000, options.ttlMs);
  }

  get(key: string, now = Date.now()): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh recency for simple LRU eviction.
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, now = Date.now()): void {
    if (this.store.has(key)) this.store.delete(key);
    while (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      this.store.delete(oldestKey);
    }
    this.store.set(key, { value, expiresAt: now + this.ttlMs });
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

export function normalizeCacheKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}
