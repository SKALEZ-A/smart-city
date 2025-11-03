import { getRedisClient } from '../config/redis';
import logger from '../utils/logger';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
  compress?: boolean;
}

export interface CacheStats {
  totalKeys: number;
  memoryUsage: string;
  hitRate: number;
  missRate: number;
  evictionRate: number;
  uptime: number;
}

class CacheService {
  private redis: any;
  private defaultTTL = 3600; // 1 hour
  private stats = {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0,
    evictions: 0
  };

  constructor() {
    this.redis = getRedisClient();
    this.initializeEventHandlers();
  }

  private initializeEventHandlers() {
    // Monitor Redis events for statistics
    this.redis.on('ready', () => {
      logger.info('Cache service connected to Redis');
    });

    this.redis.on('error', (error: any) => {
      logger.error('Cache service Redis error:', error);
    });

    this.redis.on('end', () => {
      logger.warn('Cache service disconnected from Redis');
    });
  }

  async get(key: string, options: CacheOptions = {}): Promise<any> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      const value = await this.redis.get(prefixedKey);

      if (value) {
        this.stats.hits++;
        return JSON.parse(value);
      } else {
        this.stats.misses++;
        return null;
      }
    } catch (error) {
      logger.error('Cache get error:', error);
      return null;
    }
  }

  async set(key: string, value: any, ttl?: number, options: CacheOptions = {}): Promise<boolean> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      const serializedValue = JSON.stringify(value);
      const expirationTime = ttl || options.ttl || this.defaultTTL;

      const result = await this.redis.setex(prefixedKey, expirationTime, serializedValue);
      this.stats.sets++;

      return result === 'OK';
    } catch (error) {
      logger.error('Cache set error:', error);
      return false;
    }
  }

  async delete(key: string, options: CacheOptions = {}): Promise<boolean> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      const result = await this.redis.del(prefixedKey);

      if (result > 0) {
        this.stats.deletes++;
        return true;
      }

      return false;
    } catch (error) {
      logger.error('Cache delete error:', error);
      return false;
    }
  }

  async exists(key: string, options: CacheOptions = {}): Promise<boolean> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      const result = await this.redis.exists(prefixedKey);
      return result === 1;
    } catch (error) {
      logger.error('Cache exists error:', error);
      return false;
    }
  }

  async expire(key: string, ttl: number, options: CacheOptions = {}): Promise<boolean> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      const result = await this.redis.expire(prefixedKey, ttl);
      return result === 1;
    } catch (error) {
      logger.error('Cache expire error:', error);
      return false;
    }
  }

  async ttl(key: string, options: CacheOptions = {}): Promise<number> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      return await this.redis.ttl(prefixedKey);
    } catch (error) {
      logger.error('Cache TTL error:', error);
      return -1;
    }
  }

  async increment(key: string, options: CacheOptions = {}): Promise<number> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      const result = await this.redis.incr(prefixedKey);

      // Set expiration if not exists
      if (options.ttl) {
        await this.redis.expire(prefixedKey, options.ttl);
      }

      return result;
    } catch (error) {
      logger.error('Cache increment error:', error);
      return 0;
    }
  }

  async decrement(key: string, options: CacheOptions = {}): Promise<number> {
    try {
      const prefixedKey = this.getPrefixedKey(key, options.prefix);
      return await this.redis.decr(prefixedKey);
    } catch (error) {
      logger.error('Cache decrement error:', error);
      return 0;
    }
  }

  async getMultiple(keys: string[], options: CacheOptions = {}): Promise<any[]> {
    try {
      const prefixedKeys = keys.map(key => this.getPrefixedKey(key, options.prefix));
      const values = await this.redis.mget(prefixedKeys);

      return values.map((value: string | null, index: number) => {
        if (value) {
          this.stats.hits++;
          try {
            return JSON.parse(value);
          } catch (parseError) {
            logger.error(`Cache parse error for key ${keys[index]}:`, parseError);
            return null;
          }
        } else {
          this.stats.misses++;
          return null;
        }
      });
    } catch (error) {
      logger.error('Cache getMultiple error:', error);
      return new Array(keys.length).fill(null);
    }
  }

  async setMultiple(data: Record<string, any>, ttl?: number, options: CacheOptions = {}): Promise<boolean> {
    try {
      const pipeline = this.redis.multi();
      const expirationTime = ttl || options.ttl || this.defaultTTL;

      Object.entries(data).forEach(([key, value]) => {
        const prefixedKey = this.getPrefixedKey(key, options.prefix);
        const serializedValue = JSON.stringify(value);
        pipeline.setex(prefixedKey, expirationTime, serializedValue);
      });

      await pipeline.exec();
      this.stats.sets += Object.keys(data).length;

      return true;
    } catch (error) {
      logger.error('Cache setMultiple error:', error);
      return false;
    }
  }

  async deleteMultiple(keys: string[], options: CacheOptions = {}): Promise<number> {
    try {
      const prefixedKeys = keys.map(key => this.getPrefixedKey(key, options.prefix));
      const result = await this.redis.del(prefixedKeys);
      this.stats.deletes += result;
      return result;
    } catch (error) {
      logger.error('Cache deleteMultiple error:', error);
      return 0;
    }
  }

  async clear(pattern: string = '*', options: CacheOptions = {}): Promise<{ keysCleared: number }> {
    try {
      const prefixedPattern = this.getPrefixedKey(pattern, options.prefix);
      const keys = await this.redis.keys(prefixedPattern);

      if (keys.length === 0) {
        return { keysCleared: 0 };
      }

      const result = await this.redis.del(keys);
      this.stats.deletes += result;

      logger.info(`Cache cleared: ${result} keys matching pattern ${prefixedPattern}`);

      return { keysCleared: result };
    } catch (error) {
      logger.error('Cache clear error:', error);
      return { keysCleared: 0 };
    }
  }

  async getKeys(pattern: string = '*', options: CacheOptions = {}): Promise<string[]> {
    try {
      const prefixedPattern = this.getPrefixedKey(pattern, options.prefix);
      const keys = await this.redis.keys(prefixedPattern);

      // Remove prefix from returned keys
      const prefix = options.prefix || this.getDefaultPrefix();
      return keys.map(key => key.replace(`${prefix}:`, ''));
    } catch (error) {
      logger.error('Cache getKeys error:', error);
      return [];
    }
  }

  async getStats(): Promise<CacheStats> {
    try {
      const info = await this.redis.info();
      const totalRequests = this.stats.hits + this.stats.misses;
      const hitRate = totalRequests > 0 ? (this.stats.hits / totalRequests) * 100 : 0;

      return {
        totalKeys: await this.redis.dbsize(),
        memoryUsage: this.parseMemoryUsage(info),
        hitRate: Math.round(hitRate * 100) / 100,
        missRate: Math.round((100 - hitRate) * 100) / 100,
        evictionRate: this.stats.evictions,
        uptime: this.parseUptime(info)
      };
    } catch (error) {
      logger.error('Cache stats error:', error);
      return {
        totalKeys: 0,
        memoryUsage: '0MB',
        hitRate: 0,
        missRate: 0,
        evictionRate: 0,
        uptime: 0
      };
    }
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latency: number }> {
    const startTime = Date.now();

    try {
      await this.redis.ping();
      const latency = Date.now() - startTime;

      return {
        status: 'healthy',
        latency
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        latency: -1
      };
    }
  }

  // Advanced caching with tags
  async tagSet(key: string, value: any, tags: string[], ttl?: number): Promise<boolean> {
    try {
      const success = await this.set(key, value, ttl);

      if (success) {
        // Store tags for this key
        for (const tag of tags) {
          await this.redis.sadd(`tag:${tag}`, key);
          await this.redis.expire(`tag:${tag}`, ttl || this.defaultTTL);
        }
      }

      return success;
    } catch (error) {
      logger.error('Cache tagSet error:', error);
      return false;
    }
  }

  async tagGet(key: string): Promise<any> {
    // Regular get operation
    return this.get(key);
  }

  async tagDelete(tag: string): Promise<number> {
    try {
      const keys = await this.redis.smembers(`tag:${tag}`);
      if (keys.length > 0) {
        const result = await this.redis.del(keys);
        await this.redis.del(`tag:${tag}`);
        this.stats.deletes += result;
        return result;
      }
      return 0;
    } catch (error) {
      logger.error('Cache tagDelete error:', error);
      return 0;
    }
  }

  async invalidateByTag(tag: string): Promise<number> {
    return this.tagDelete(tag);
  }

  async getByTag(tag: string): Promise<any[]> {
    try {
      const keys = await this.redis.smembers(`tag:${tag}`);
      if (keys.length === 0) {
        return [];
      }

      const values = await this.redis.mget(keys);
      return values.map((value: string | null) => {
        if (value) {
          try {
            return JSON.parse(value);
          } catch (error) {
            return null;
          }
        }
        return null;
      }).filter(value => value !== null);
    } catch (error) {
      logger.error('Cache getByTag error:', error);
      return [];
    }
  }

  // Cache warming utilities
  async warmCache(data: Record<string, any>, tags?: Record<string, string[]>): Promise<void> {
    try {
      for (const [key, value] of Object.entries(data)) {
        const keyTags = tags?.[key] || [];
        await this.tagSet(key, value, keyTags);
      }

      logger.info(`Cache warmed with ${Object.keys(data).length} entries`);
    } catch (error) {
      logger.error('Cache warming error:', error);
    }
  }

  // Cache locking for critical operations
  async acquireLock(lockKey: string, ttl: number = 30): Promise<boolean> {
    try {
      const result = await this.redis.set(`lock:${lockKey}`, 'locked', 'EX', ttl, 'NX');
      return result === 'OK';
    } catch (error) {
      logger.error('Cache lock acquire error:', error);
      return false;
    }
  }

  async releaseLock(lockKey: string): Promise<boolean> {
    try {
      const result = await this.redis.del(`lock:${lockKey}`);
      return result === 1;
    } catch (error) {
      logger.error('Cache lock release error:', error);
      return false;
    }
  }

  // Batch operations for better performance
  async batchGet(keys: string[], options: CacheOptions = {}): Promise<Map<string, any>> {
    const result = new Map<string, any>();

    try {
      const values = await this.getMultiple(keys, options);

      keys.forEach((key, index) => {
        if (values[index] !== null) {
          result.set(key, values[index]);
        }
      });

      return result;
    } catch (error) {
      logger.error('Cache batchGet error:', error);
      return result;
    }
  }

  async batchSet(data: Map<string, any>, ttl?: number, options: CacheOptions = {}): Promise<boolean> {
    try {
      const dataObject: Record<string, any> = {};
      data.forEach((value, key) => {
        dataObject[key] = value;
      });

      return this.setMultiple(dataObject, ttl, options);
    } catch (error) {
      logger.error('Cache batchSet error:', error);
      return false;
    }
  }

  private getPrefixedKey(key: string, prefix?: string): string {
    const keyPrefix = prefix || this.getDefaultPrefix();
    return `${keyPrefix}:${key}`;
  }

  private getDefaultPrefix(): string {
    return process.env.CACHE_PREFIX || 'smartcity';
  }

  private parseMemoryUsage(info: string): string {
    const match = info.match(/used_memory_human:([^\r\n]+)/);
    return match ? match[1].trim() : 'Unknown';
  }

  private parseUptime(info: string): number {
    const match = info.match(/uptime_in_seconds:([^\r\n]+)/);
    return match ? parseInt(match[1].trim()) : 0;
  }

  // Cache invalidation patterns
  async invalidatePattern(pattern: string, options: CacheOptions = {}): Promise<number> {
    return this.clear(pattern, options).then(result => result.keysCleared);
  }

  async invalidateUserCache(userId: string): Promise<void> {
    await this.clear(`user:${userId}:*`);
  }

  async invalidateTrafficCache(intersectionId?: string): Promise<void> {
    if (intersectionId) {
      await this.clear(`traffic:${intersectionId}:*`);
    } else {
      await this.clear('traffic:*');
    }
  }

  async invalidateAnalyticsCache(type?: string): Promise<void> {
    if (type) {
      await this.clear(`analytics:${type}:*`);
    } else {
      await this.clear('analytics:*');
    }
  }

  // Reset statistics
  resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      evictions: 0
    };
  }

  // Get raw statistics
  getRawStats() {
    return { ...this.stats };
  }
}

// Create singleton instance
const cacheService = new CacheService();

// Export individual functions for convenience
export const cacheGet = cacheService.get.bind(cacheService);
export const cacheSet = cacheService.set.bind(cacheService);
export const cacheDelete = cacheService.delete.bind(cacheService);
export const cacheExists = cacheService.exists.bind(cacheService);
export const cacheExpire = cacheService.expire.bind(cacheService);
export const cacheTTL = cacheService.ttl.bind(cacheService);
export const cacheIncrement = cacheService.increment.bind(cacheService);
export const cacheDecrement = cacheService.decrement.bind(cacheService);
export const cacheClear = cacheService.clear.bind(cacheService);
export const getCacheStats = cacheService.getStats.bind(cacheService);

export default cacheService;
export { cacheService as CacheService };
