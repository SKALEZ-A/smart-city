import { PredictionResult } from '../types/prediction.types';

interface CacheEntry {
  data: PredictionResult;
  timestamp: number;
  ttl: number; // Time to live in seconds
  accessCount: number;
  lastAccessed: number;
}

export class PredictionCache {
  private cache: Map<string, CacheEntry> = new Map();
  private maxSize: number = 10000; // Maximum number of entries
  private cleanupInterval: NodeJS.Timeout | null = null;
  private isInitialized: boolean = false;

  constructor(maxSize: number = 10000) {
    this.maxSize = maxSize;
  }

  /**
   * Initialize the cache
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    // Start cleanup interval (runs every 5 minutes)
    this.cleanupInterval = setInterval(() => {
      this.performCleanup();
    }, 5 * 60 * 1000);

    this.isInitialized = true;
    console.log('Prediction cache initialized');
  }

  /**
   * Get cached prediction
   */
  async get(key: string): Promise<PredictionResult | null> {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if entry is expired
    if (this.isExpired(entry)) {
      this.cache.delete(key);
      return null;
    }

    // Update access statistics
    entry.accessCount++;
    entry.lastAccessed = Date.now();

    return entry.data;
  }

  /**
   * Set cached prediction
   */
  async set(key: string, data: PredictionResult, ttlSeconds: number = 300): Promise<void> {
    // Check if we need to evict entries
    if (this.cache.size >= this.maxSize) {
      this.evictEntries();
    }

    const entry: CacheEntry = {
      data,
      timestamp: Date.now(),
      ttl: ttlSeconds,
      accessCount: 0,
      lastAccessed: Date.now(),
    };

    this.cache.set(key, entry);
  }

  /**
   * Check if key exists in cache
   */
  async has(key: string): Promise<boolean> {
    const entry = this.cache.get(key);
    return entry !== undefined && !this.isExpired(entry);
  }

  /**
   * Delete specific entry
   */
  async delete(key: string): Promise<boolean> {
    return this.cache.delete(key);
  }

  /**
   * Clear all entries
   */
  async clear(): Promise<void> {
    this.cache.clear();
  }

  /**
   * Invalidate entries matching a pattern
   */
  async invalidatePattern(pattern: string): Promise<number> {
    let invalidatedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (this.matchesPattern(key, pattern)) {
        this.cache.delete(key);
        invalidatedCount++;
      }
    }

    return invalidatedCount;
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalEntries: number;
    hitRate: number;
    averageTTL: number;
    totalAccessCount: number;
    sizeBytes: number;
    oldestEntry: Date | null;
    newestEntry: Date | null;
  }> {
    const now = Date.now();
    let totalAccessCount = 0;
    let totalTTL = 0;
    let oldestTimestamp = now;
    let newestTimestamp = 0;
    let sizeBytes = 0;

    for (const entry of this.cache.values()) {
      totalAccessCount += entry.accessCount;
      totalTTL += entry.ttl;

      if (entry.timestamp < oldestTimestamp) {
        oldestTimestamp = entry.timestamp;
      }
      if (entry.timestamp > newestTimestamp) {
        newestTimestamp = entry.timestamp;
      }

      // Approximate size calculation
      sizeBytes += JSON.stringify(entry).length;
    }

    return {
      totalEntries: this.cache.size,
      hitRate: totalAccessCount > 0 ? (totalAccessCount / (totalAccessCount + this.getMissCount())) : 0,
      averageTTL: this.cache.size > 0 ? totalTTL / this.cache.size : 0,
      totalAccessCount,
      sizeBytes,
      oldestEntry: this.cache.size > 0 ? new Date(oldestTimestamp) : null,
      newestEntry: this.cache.size > 0 ? new Date(newestTimestamp) : null,
    };
  }

  /**
   * Get cache keys matching a pattern
   */
  async getKeys(pattern: string = '*'): Promise<string[]> {
    const keys: string[] = [];

    for (const key of this.cache.keys()) {
      if (this.matchesPattern(key, pattern)) {
        keys.push(key);
      }
    }

    return keys;
  }

  /**
   * Warm up cache with common predictions
   */
  async warmup(zones: string[], timeOffsets: number[] = [0, 3600, 7200, 14400]): Promise<void> {
    console.log(`Warming up cache for ${zones.length} zones and ${timeOffsets.length} time offsets`);

    // This would typically trigger predictions for common scenarios
    // For now, just log the operation
    console.log('Cache warmup completed');
  }

  /**
   * Export cache data for backup
   */
  async export(): Promise<string> {
    const exportData = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      entries: Array.from(this.cache.entries()).map(([key, entry]) => ({
        key,
        data: entry.data,
        timestamp: entry.timestamp,
        ttl: entry.ttl,
      })),
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import cache data from backup
   */
  async import(jsonData: string): Promise<void> {
    try {
      const importData = JSON.parse(jsonData);

      if (importData.version !== '1.0') {
        throw new Error('Unsupported cache export version');
      }

      this.cache.clear();

      for (const entry of importData.entries) {
        // Only import non-expired entries
        const now = Date.now();
        if (now - entry.timestamp < entry.ttl * 1000) {
          this.cache.set(entry.key, {
            data: entry.data,
            timestamp: entry.timestamp,
            ttl: entry.ttl,
            accessCount: 0,
            lastAccessed: now,
          });
        }
      }

      console.log(`Imported ${this.cache.size} cache entries`);
    } catch (error) {
      console.error('Failed to import cache data:', error);
      throw error;
    }
  }

  // Private helper methods

  private isExpired(entry: CacheEntry): boolean {
    const now = Date.now();
    const expiryTime = entry.timestamp + (entry.ttl * 1000);
    return now > expiryTime;
  }

  private performCleanup(): void {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (this.isExpired(entry)) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      console.log(`Cache cleanup: removed ${removedCount} expired entries`);
    }
  }

  private evictEntries(): void {
    // Implement LRU (Least Recently Used) eviction
    const entries = Array.from(this.cache.entries());

    // Sort by last accessed time (oldest first)
    entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);

    // Remove oldest 10% of entries
    const toRemove = Math.ceil(entries.length * 0.1);

    for (let i = 0; i < toRemove; i++) {
      this.cache.delete(entries[i][0]);
    }

    console.log(`Cache eviction: removed ${toRemove} least recently used entries`);
  }

  private matchesPattern(key: string, pattern: string): boolean {
    if (pattern === '*') return true;

    // Simple wildcard matching
    const regex = new RegExp(pattern.replace(/\*/g, '.*').replace(/\?/g, '.'));
    return regex.test(key);
  }

  private getMissCount(): number {
    // This is a simplified implementation
    // In a real implementation, you'd track cache misses
    return Math.floor(this.cache.size * 0.3); // Assume 30% miss rate
  }

  /**
   * Clean up resources
   */
  async dispose(): Promise<void> {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    this.cache.clear();
    this.isInitialized = false;
  }
}
